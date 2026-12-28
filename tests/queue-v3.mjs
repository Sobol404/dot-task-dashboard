import test from 'node:test';
import assert from 'node:assert/strict';
import {createD1} from './d1-mock.mjs';
import {handle} from '../worker/api.mjs';
const base='https://hq.test';
const owner='owner-v3';
const headers={'oai-authenticated-user-id':owner,'content-type':'application/json',origin:base};
const fresh=()=>createD1();
async function req(env,path,method='GET',body,extra={}){
 const r=await handle(new Request(base+path,{method,headers:{...headers,...extra},...(body===undefined?{}:{body:JSON.stringify(body)})}),env,{});
 return {status:r.status,data:await r.json()};
}
async function rpc(env,name,args,extra={}){
 const {data}=await req(env,'/mcp','POST',{jsonrpc:'2.0',method:'tools/call',id:1,params:{name,arguments:args}},extra);
 assert.equal(data.result?.isError,false,JSON.stringify(data));return data.result.structuredContent;
}
async function snapshot(env,extra={}){const r=await req(env,'/api/snapshot','GET',undefined,extra);assert.equal(r.status,200);return r.data}
async function create(env,id,description,priority='normal',extra={}){
 const r=await req(env,'/api/tasks','POST',{id,description,priority,...extra});assert.equal(r.status,201,JSON.stringify(r));return r.data.task
}
test('queue claims only verified user requests, ordered and idempotent, preserves original text',async()=>{
 const env=fresh();
 const raw=' \t Задача длиннее заголовка.\r\n\nСохраняем полный текст\u00a0со всеми деталями.\t  \n';
 await create(env,'normal','Обычная задача');
 const urgent=await create(env,'urgent',raw,'urgent');
 assert.equal(urgent.description,raw);assert.equal(urgent.request_text,raw);
 await create(env,'future','Позже','urgent',{scheduled_at:'2099-01-01T00:00:00Z'});
 await create(env,'demo-nonlaunchable','Не запускать','urgent');
 await rpc(env,'create_task',{id:'mcp-only',title:'MCP test',priority:'urgent'});
 await rpc(env,'sync_snapshot',{tasks:[{id:'imported',title:'Импорт',status:'queued',priority:'urgent'},{id:'paused',title:'Paused',status:'paused',priority:'urgent'}]});
 const one=await rpc(env,'claim_next_task',{request_id:'wake-a'});assert.equal(one.task.id,'urgent');assert.equal(one.task.status,'working');assert.equal(one.task.description,raw);
 const retry=await rpc(env,'claim_next_task',{request_id:'wake-a'});assert.deepEqual(retry,{task:null,verified:true,already_claimed:true});
 await rpc(env,'update_task',{id:'urgent',patch:{title:'Уточнённый заголовок',status:'working'}});
 const rejected=await req(env,'/mcp','POST',{jsonrpc:'2.0',method:'tools/call',id:2,params:{name:'update_task',arguments:{id:'urgent',patch:{description:'Текст переписан'}}}});assert.equal(rejected.data.result.isError,true);
 const same=await create(env,'urgent',raw,'urgent');assert.equal(same.title,'Уточнённый заголовок');
 const two=await rpc(env,'claim_next_task',{request_id:'wake-b'});assert.equal(two.task.id,'normal');
 assert.equal((await rpc(env,'claim_next_task',{request_id:'wake-c'})).task,null);
 const snap=await snapshot(env);assert.equal(snap.events.filter(e=>e.action==='claimed').length,2);
 assert.equal(snap.tasks.find(t=>t.id==='urgent').description,raw);
 assert.equal(snap.tasks.find(t=>t.id==='future').status,'queued');
});
test('owner rework reopens imported reviewed task; old wake cannot claim twice',async()=>{
 const env=fresh();
 await rpc(env,'sync_snapshot',{tasks:[{id:'review',title:'Review task',description:'Actual source',status:'review',priority:'urgent'}]});
 assert.equal((await rpc(env,'claim_next_task',{request_id:'before'})).task,null);
 assert.equal((await req(env,'/api/tasks/review','PATCH',{action:'rework'})).status,200);
 await rpc(env,'sync_snapshot',{tasks:[{id:'review',title:'Stale title',status:'review',priority:'urgent'}]});
 const claim=await rpc(env,'claim_next_task',{request_id:'wake-rework'});assert.equal(claim.task.id,'review');assert.equal(claim.task.title,'Review task');
 await rpc(env,'update_task',{id:'review',patch:{status:'review',result:'Revised'}});
 assert.equal((await req(env,'/api/tasks/review','PATCH',{action:'rework'})).status,200);
 assert.equal((await rpc(env,'claim_next_task',{request_id:'wake-rework'})).task,null);
 assert.equal((await rpc(env,'claim_next_task',{request_id:'wake-rework-2'})).task.id,'review');
 assert.equal((await rpc(env,'claim_next_task',{request_id:'wake-none'})).task,null);
});
test('owner isolation and name fallback; explicit name takes precedence and historical names stay',async()=>{
 const env=fresh();
 assert.equal((await snapshot(env)).meta.owner_name,'Владелец');
 const display={'oai-authenticated-user-full-name':encodeURIComponent('Тестовое имя'),'oai-authenticated-user-full-name-encoding':'percent-encoded-utf-8'};
 assert.equal((await snapshot(env,display)).meta.owner_name,'Тестовое имя');
 await create(env,'before-name','Before explicit override');
 const initialChange=await req(env,'/api/tasks/before-name','PATCH',{priority:'high'},display);
 assert.equal(initialChange.status,200);
 await rpc(env,'set_owner_name',{name:'QA owner'});
 await create(env,'owned','Owner request');
 assert.equal((await snapshot(env)).events.find(e=>e.task_id==='owned').actor,'QA owner');
 assert.equal((await snapshot(env)).meta.owner_name,'QA owner');
 const outsider={'oai-authenticated-user-id':'other'};
 assert.equal((await rpc(env,'claim_next_task',{request_id:'foreign'},outsider)).task,null);
 assert.equal((await snapshot(env,outsider)).meta.owner_name,'Владелец');
 assert.equal((await snapshot(env,display)).meta.owner_name,'QA owner');
 assert.equal((await req(env,'/api/tasks/owned','PATCH',{priority:'high'},display)).status,200);
 const events=(await snapshot(env)).events.filter(e=>e.task_id==='owned');
 assert.equal(events.length,2);assert.ok(events.every(e=>e.actor==='QA owner'));
 const historical=(await snapshot(env)).events.filter(e=>e.task_id==='before-name');
 assert.ok(historical.some(e=>e.actor==='Тестовое имя'));
 assert.ok(historical.some(e=>e.actor==='Владелец'));
 assert.equal((await rpc(env,'claim_next_task',{request_id:'owner'})).task.id,'before-name');
});
test('automation details and clickable verified step results are retained',async()=>{
 const env=fresh();
 await rpc(env,'sync_snapshot',{automations:[{id:'a',title:'Checked',state:'scheduled',schedule_text:'Every morning',last_result:'Verified result'}],tasks:[{id:'t',title:'Done',status:'done',steps:[{id:'s',title:'Step',state:'done',result:'Output',result_url:'https://example.test/result'}]}]});
 const snap=await snapshot(env);
 assert.equal(snap.automations[0].schedule_text,'Every morning');assert.equal(snap.automations[0].last_result,'Verified result');
 assert.equal(snap.tasks[0].steps[0].result_url,'https://example.test/result');
});
test('overlapping wakes cannot claim the same eligible task twice',async()=>{
 const env=fresh();
 // D1 batches serialize transactions. Mimic that serialization in SQLite mock.
 const original=env.DB.batch.bind(env.DB);let tail=Promise.resolve();
 env.DB.batch=commands=>{const pending=tail.then(()=>original(commands));tail=pending.catch(()=>{});return pending};
 await create(env,'one','Only pending task');
 const both=await Promise.all([rpc(env,'claim_next_task',{request_id:'overlap-a'}),rpc(env,'claim_next_task',{request_id:'overlap-b'})]);
 assert.equal(both.filter(x=>x.task).length,1);
 assert.equal((await snapshot(env)).events.filter(x=>x.action==='claimed').length,1);
});
test('agent current action reflects explicit observations and clears without one',async()=>{
 const env=fresh();
 const agent={id:'a',name:'Observed',role:'Test',status:'working',current_task_id:'t'};
 await rpc(env,'upsert_agent',{...agent,current_action:'Checking a real result',updated_at:'2026-12-28T01:00:00Z'});
 assert.equal((await snapshot(env)).agents[0].current_action,'Checking a real result');
 await rpc(env,'upsert_agent',{...agent,current_action:'Older observation',updated_at:'2026-12-28T00:00:00Z'});
 assert.equal((await snapshot(env)).agents[0].current_action,'Checking a real result');
 await rpc(env,'upsert_agent',{...agent,status:'idle',current_task_id:null,updated_at:'2026-12-28T02:00:00Z'});
 assert.equal((await snapshot(env)).agents[0].current_action,null);
});
