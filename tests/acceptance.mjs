import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from './d1-mock.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const base = 'https://orchestrator.test';
const headers = { 'content-type': 'application/json', 'oai-authenticated-user-id': 'qa-test', 'oai-authenticated-user-email': 'qa@example.test', origin: base };
const apiModule = new URL('../worker/api.mjs', import.meta.url);
const skip = !existsSync(apiModule);
let handle, env;
async function setup() {
  if (env) return;
  const mod = await import(apiModule.href);
  handle = mod.handle ?? mod.default?.fetch;
  assert.equal(typeof handle, 'function');
  env = createD1();
}
async function req(path, method='GET', body=null, opts = {}) {
  const h = opts.headers === false ? {} : {...headers, ...opts.headers};
  const init = {method, headers: h};
  if (body != null) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  const response = await handle(new Request(base+path, init), env, {waitUntil(){},passThroughOnException(){}});
  assert.ok(response instanceof Response, path + ' should return a Response');
  const text = await response.text();
  let data;
  try { data=JSON.parse(text); } catch {}
  return {response,data,text};
}
function success(r, message='') { assert.ok(r.response.ok, `${message}: HTTP ${r.response.status}: ${r.text}`); assert.ok(r.data, r.text); return r.data; }
function denial(r, message='') { assert.ok(r.response.status>=400, `${message}: expected denial, got ${r.response.status} ${r.text}`); }
async function snapshot() {
  const r=await req('/api/snapshot');
  const data=success(r,'snapshot');
  for (const key of ['agents','tasks','projects','automations','events']) assert.ok(Array.isArray(data[key]), key+' must be an array');
  assert.ok(data.meta && typeof data.meta==='object');
  return data;
}
async function rpc(method,params={}) {
  return req('/mcp','POST',{jsonrpc:'2.0',id:'qa-rpc',method,params});
}
function rpcOK(r) {
  const obj=success(r, 'MCP transport');
  assert.ok(obj.result, r.text);
  assert.equal(obj.error, undefined, r.text);
  assert.notEqual(obj.result.isError, true,r.text);
  return obj.result;
}

test('API real readback, validation, persistence, auth, MCP discover', {skip}, async t => {
  await setup();
  let initial, created, tools=[];
  await t.test('unauthenticated data read denied', async()=> {
    denial(await req('/api/snapshot','GET',null,{headers:false}),'anon snapshot');
  });
  await t.test('empty snapshot no demo tasks or telemetry', async()=>{
    initial=await snapshot();
    assert.equal(initial.tasks.length,0);
    assert.equal(initial.events.length,0);
  });
  await t.test('cross-origin browser write is denied', async()=>{
    const r=await req('/api/tasks','POST',{title:'bad origin',priority:'normal'},{headers:{origin:'https://external.example'}});
    denial(r,'cross-origin write');
    assert.equal((await snapshot()).tasks.length,0);
  });
  await t.test('anonymous create is denied; claimed owner in body not auth', async()=>{
    const r=await req('/api/tasks','POST',{title:'anon',owner_id:'qa-test',priority:'normal'}, {headers:false});
    denial(r,'anon write');
  });
  await t.test('invalid title and invalid priority rejected', async()=>{
    denial(await req('/api/tasks','POST',{title:' ',priority:'normal'}),'blank title');
    denial(await req('/api/tasks','POST',{title:'Invalid Priority',priority:'ROOT'}),'unknown priority');
    assert.equal((await snapshot()).tasks.length,0);
  });
  await t.test('create task and retrieve it in separate request', async()=>{
    const title='Synthetic QA — <img src=x onerror=alert(1)> ; DROP TABLE tasks;';
    const r=await req('/api/tasks','POST',{title,description:'Тест без реальных данных',priority:'normal'});
    success(r, 'create');
    const data=await snapshot();
    const task=data.tasks.find(t=>t.title===title);
    assert.ok(task, 'task absent from subsequent snapshot');
    assert.equal(task.priority,'normal');
    assert.equal(task.status,'queued');
    assert.equal(data.tasks.length,1);
    assert.ok(task.id);
    created=task;
  });
  await t.test('priority mutation persists; invalid values do not change state', async()=>{
    assert.ok(created,'create scenario required');
    success(await req('/api/tasks/'+encodeURIComponent(created.id),'PATCH',{priority:'high'}),'change priority');
    const task=(await snapshot()).tasks.find(t=>t.id===created.id);
    assert.equal(task.priority,'high');
    denial(await req('/api/tasks/'+encodeURIComponent(created.id),'PATCH',{priority:'invalid'}),'invalid priority');
    assert.equal((await snapshot()).tasks.find(t=>t.id===created.id).priority,'high');
  });
  await t.test('user cannot mark queued task working or completed by forged status', async()=>{
    assert.ok(created,'create scenario required');
    const r=await req('/api/tasks/'+encodeURIComponent(created.id),'PATCH',{status:'done'});
    // A backend can either reject extraneous fields or ignore the forbidden field.
    if (r.response.ok) assert.equal((await snapshot()).tasks.find(t=>t.id===created.id).status,'queued');
    else denial(r,'invalid direct status transition');
    assert.equal((await snapshot()).tasks.find(t=>t.id===created.id).status,'queued');
  });
  await t.test('automations endpoint cannot be changed from browser', async()=>{
    denial(await req('/api/automations','POST',{id:'auto',title:'unauthorized automation mutation'}),'automation mutation');
    assert.equal((await snapshot()).automations.length,0);
  });
  await t.test('MCP server discovery and schemas', async()=>{
    const discover=rpcOK(await rpc('server/discover'));
    assert.ok(discover.supportedVersions.includes('2026-07-28'));
    assert.ok(discover.capabilities.tools !== undefined);
    const listing=rpcOK(await rpc('tools/list'));
    assert.ok(Array.isArray(listing.tools));
    assert.ok(listing.tools.length>=3);
    for(const tool of listing.tools) {
      assert.equal(typeof tool.name,'string');
      assert.ok(tool.inputSchema&&typeof tool.inputSchema==='object');
    }
    tools=listing.tools;
    assert.ok(tools.some(x=>/snapshot|list_tasks|get_tasks/i.test(x.name)), 'read snapshot tool absent');
    assert.ok(tools.some(x=>/upsert|update|sync/i.test(x.name)), 'status writer absent');
  });
  await t.test('MCP snapshot tool agrees with HTTP persisted record',async()=>{
    const tool=tools.find(x=>/snapshot|list_tasks|get_tasks/i.test(x.name)&&!(/sync|update|upsert/i.test(x.name)));
    assert.ok(tool,'read MCP tool');
    const result=rpcOK(await rpc('tools/call',{name:tool.name,arguments:{}}));
    assert.ok(Array.isArray(result.content), 'MCP content missing');
    assert.ok(JSON.stringify(result).includes(created.id),'MCP result lacks persisted task id');
  });
  await t.test('MCP unknown tool fails, no data mutation',async()=>{
    const before=(await snapshot()).tasks.length;
    const bad=await rpc('tools/call',{name:'arbitrary_unauthorized_tool',arguments:{}});
    assert.ok(!bad.response.ok || bad.data?.error || bad.data?.result?.isError === true, bad.text);
    assert.equal((await snapshot()).tasks.length,before);
  });
  await t.test('MCP sync persists genuine snapshot, tasks with dependencies, events and automations',async()=>{
    const sourceTime='2026-12-28T06:00:00.000Z';
    const records={
      projects:[{id:'p-qa',name:'Synthetic project',updated_at:sourceTime}],
      agents:[{id:'a-qa',name:'QA Agent',role:'Test',status:'working',current_task_id:'complex-qa',updated_at:sourceTime}],
      tasks:[{id:'complex-qa',title:'Synthetic complex task',description:'QA only',project_id:'p-qa',project:'Synthetic project',status:'review',priority:'normal',agent_id:'a-qa',agent:'QA Agent',updated_at:sourceTime,result:'Synthetic output',source_url:'https://example.test/result',steps:[
        {id:'step-design',title:'Design',state:'done',assignee:'QA',depends_on:[]},
        {id:'step-check',title:'Check',state:'done',assignee:'QA',depends_on:['step-design']},
        {id:'step-approve',title:'Approve',state:'queued',assignee:'Owner',depends_on:['step-check']}
      ]}],
      automations:[{id:'auto-qa',title:'Synthetic automation',state:'scheduled',next_run_at:'2026-12-29T02:00:00Z',last_run_at:null,summary:'Dry-run only',updated_at:sourceTime}],
      events:[{id:'event-qa',task_id:'complex-qa',actor:'QA Agent',action:'review',detail:'Synthetic complete',created_at:sourceTime,result_url:'https://example.test/result'}]
    };
    const r=await rpc('tools/call',{name:'sync_snapshot',arguments:records});
    rpcOK(r);
    const data=await snapshot();
    assert.equal(data.projects.find(x=>x.id==='p-qa')?.name,'Synthetic project');
    assert.equal(data.agents.find(x=>x.id==='a-qa')?.current_task_id,'complex-qa');
    const task=data.tasks.find(x=>x.id==='complex-qa');
    assert.ok(task,'synced task missing');
    assert.equal(task.status,'review');
    assert.deepEqual(task.steps.map(s=>s.depends_on),[[],['step-design'],['step-check']]);
    assert.equal(task.steps.filter(s=>s.state==='done').length,2);
    assert.equal(data.automations.find(x=>x.id==='auto-qa')?.next_run_at?.slice(0,19),'2026-12-29T02:00:00');
    assert.ok(data.events.some(x=>x.id==='event-qa'),'event did not persist');
    // A repeated source snapshot can't duplicate events or task rows.
    rpcOK(await rpc('tools/call',{name:'sync_snapshot',arguments:records}));
    const again=await snapshot();
    assert.equal(again.tasks.filter(x=>x.id==='complex-qa').length,1);
    assert.equal(again.events.filter(x=>x.id==='event-qa').length,1);
  });
  await t.test('user review/approval and priority survive later stale source sync',async()=>{
    const before=(await snapshot()).tasks.find(x=>x.id==='complex-qa');
    assert.ok(before,'sync scenario required');
    success(await req('/api/tasks/complex-qa','PATCH',{priority:'urgent'}),'user priority');
    success(await req('/api/tasks/complex-qa','PATCH',{action:'approve'}),'approve reviewed task');
    const approved=(await snapshot()).tasks.find(x=>x.id==='complex-qa');
    assert.equal(approved.status,'done');
    assert.equal(approved.priority,'urgent');
    // A previously observed source snapshot arrives after owner approved.
    rpcOK(await rpc('tools/call',{name:'sync_snapshot',arguments:{tasks:[{...before,priority:'low'}]}}));
    const after=(await snapshot()).tasks.find(x=>x.id==='complex-qa');
    assert.equal(after.status,'done','stale sync reopened owner-approved task');
    assert.equal(after.priority,'urgent','stale sync overwrote explicit user priority');
  });
  await t.test('user return for revision changes actual review state and writes history',async()=>{
    rpcOK(await rpc('tools/call',{name:'update_task',arguments:{id:'complex-qa',status:'review',updated_at:'2030-01-01T00:00:00Z',result:'Revised synthetic result'}}));
    const before=(await snapshot()).tasks.find(x=>x.id==='complex-qa');
    assert.equal(before.status,'review');
    const count=(await snapshot()).events.length;
    success(await req('/api/tasks/complex-qa','PATCH',{action:'rework'}),'return for revision');
    const after=await snapshot();
    assert.ok(['queued','working'].includes(after.tasks.find(x=>x.id==='complex-qa').status),'task should no longer be review/done');
    assert.ok(after.events.length>count,'revision action must be auditable');
  });
  await t.test('owner isolation for the same task id',async()=>{
    const outsider={headers:{'oai-authenticated-user-id':'qa-other','oai-authenticated-user-email':'other@example.test'}};
    const view=success(await req('/api/snapshot','GET',null,outsider));
    assert.equal(view.tasks.length,0,'separate owner scope leaked existing tasks');
    denial(await req('/api/tasks/complex-qa','PATCH',{priority:'low'},outsider),'foreign task write');
    assert.equal((await snapshot()).tasks.find(x=>x.id==='complex-qa').priority,'urgent');
  });
  await t.test('create retry with stable request_id is idempotent',async()=>{
    const body={title:'Idempotency QA',priority:'low',request_id:'qa-create-retry'};
    const a=success(await req('/api/tasks','POST',body)), b=success(await req('/api/tasks','POST',body));
    assert.equal(a.task.id,b.task.id);
    const data=await snapshot();
    assert.equal(data.tasks.filter(t=>t.title===body.title).length,1);
    assert.equal(data.events.filter(e=>e.task_id===a.task.id).length,1);
  });
  await t.test('stable browser mutation request_id prevents duplicate audit events',async()=>{
    const task=(await snapshot()).tasks.find(t=>t.title==='Idempotency QA');
    const before=(await snapshot()).events.length, body={priority:'urgent',request_id:'qa-change-retry'};
    success(await req('/api/tasks/'+encodeURIComponent(task.id),'PATCH',body));
    success(await req('/api/tasks/'+encodeURIComponent(task.id),'PATCH',body));
    const snap=await snapshot();
    assert.equal(snap.tasks.find(t=>t.id===task.id).priority,'urgent');
    assert.equal(snap.events.length,before+1);
  });
  await t.test('cyclic or missing dependency is rejected without partial writes',async()=>{
    const id='dag-invalid';
    for(const steps of [[{id:'a',title:'A',state:'queued',depends_on:['a']}],[{id:'a',title:'A',state:'queued',depends_on:['missing']}]]) {
      const r=await rpc('tools/call',{name:'sync_snapshot',arguments:{tasks:[{id,title:'Invalid graph',status:'queued',steps}]}});
      assert.ok(!r.response.ok || r.data?.error || r.data?.result?.isError===true,r.text);
      assert.ok(!(await snapshot()).tasks.some(t=>t.id===id));
    }
  });
  await t.test('unsafe link is rejected without storage',async()=>{
    const r=await rpc('tools/call',{name:'sync_snapshot',arguments:{tasks:[{id:'bad-link',title:'Unsafe link',status:'queued',source_url:'javascript:alert(1)'}]}});
    assert.ok(!r.response.ok || r.data?.error || r.data?.result?.isError===true,r.text);
    assert.ok(!(await snapshot()).tasks.some(t=>t.id==='bad-link'));
  });
  await t.test('read-only HTTP snapshot does not mutate data on repeated fetch',async()=>{
    const a=await snapshot(), b=await snapshot();
    assert.deepEqual(b.tasks,a.tasks);
    assert.deepEqual(b.events,a.events);
  });
});

test('frontend script syntax and required controls', {skip: !existsSync(new URL('../worker/ui.html',import.meta.url))}, () => {
  const html=readFileSync(new URL('../worker/ui.html',import.meta.url),'utf8');
  assert.match(html,/name=["']viewport["']/i);
  assert.match(html,/lang=["']ru["']/i);
  for(const word of ['Штаб','Задачи','Проекты','Расписание','История','Канбан','Приоритет']) assert.ok(html.includes(word), 'missing UI term: '+word);
  assert.match(html,/\/api\/snapshot/);
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
  assert.ok(scripts.length>0,'no inline scripts');
  for (const script of scripts) assert.doesNotThrow(()=>new Function(script),'frontend has JS parse errors');
});
