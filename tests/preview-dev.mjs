// Synthetic QA fixture. This file is used only by the managed local preview,
// never copied into dist or deployed. No real identity, data, or network calls.
import { createServer } from 'node:http';
import { createD1 } from './d1-mock.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync('bash',['scripts/build.sh'],{cwd:root,stdio:'inherit'});
const { default: worker } = await import('../dist/server/index.js');
const env = createD1();
const ctx = {waitUntil(){},passThroughOnException(){}};
const identity = {'oai-authenticated-user-id':'preview-local','oai-authenticated-user-email':'preview@example.test'};
const now = new Date().toISOString(), stale = new Date(Date.now()-48*3600e3).toISOString();
const fixture = {
 projects:[{id:'p-demo',name:'Демонстрационный проект',updated_at:now},{id:'p-alt',name:'Второй проект',updated_at:now},{id:'p-empty',name:'Проект без задач',updated_at:now}],
 agents:[
 {id:'orchestrator',name:'Оркестратор',role:'Координатор',status:'working',current_task_id:'t-complex',current_action:'Проверяет готовые этапы',updated_at:now},
 {id:'hq-architecture',name:'Архитектор',role:'Архитектор',status:'working',current_task_id:'t-nosteps',current_action:'Изучает архитектуру',updated_at:now},
 {id:'hq-interface',name:'Дизайнер',role:'Дизайнер',status:'idle',updated_at:now},
 {id:'hq-testing',name:'Тестировщик',role:'Тестировщик',status:'working',current_task_id:'t-complex',current_action:'Старое действие не показывать',updated_at:stale},
 {id:'hq-marketing',name:'Маркетолог',role:'Маркетолог',status:'idle',updated_at:now},
 {id:'hq-copy',name:'Редактор',role:'Копирайтер',status:'working',current_task_id:'t-copy',current_action:'Пишет черновик',updated_at:now},
 {id:'hq-analysis',name:'Аналитик',role:'Аналитик-монтажёр',status:'blocked',current_task_id:'t-blocked',updated_at:now}
 ],
 tasks:[
 {id:'t-complex',title:'Проверка интерфейса и зависимостей',description:'Синтетические данные, тест.',project_id:'p-demo',status:'working',priority:'high',agent_id:'orchestrator',updated_at:now,steps:[
 {id:'st-design',title:'Эскиз',state:'done',assignee:'Оркестратор',depends_on:[]},
 {id:'st-ui',title:'Сборка',state:'done',assignee:'Оркестратор',depends_on:['st-design'],result:'Принятый результат этапа',result_url:'https://example.test/step-build'},
 {id:'st-check',title:'Проверка',state:'working',assignee:'Тестировщик',depends_on:['st-ui']}
 ]},
 {id:'t-nosteps',title:'Исследование без подтверждённых этапов',project_id:'p-demo',status:'working',priority:'normal',agent_id:'hq-architecture',updated_at:now},
 {id:'t-copy',title:'Синтетическая редактура',project_id:'p-alt',status:'working',priority:'normal',agent_id:'hq-copy',updated_at:now,steps:[{id:'st-copy',title:'Черновик',state:'working',assignee:'Редактор',depends_on:[],result:'Точный тестовый результат',result_url:'https://example.test/step'}]},
 {id:'t-review',title:'Материал на приёмку',project_id:'p-demo',status:'review',priority:'normal',agent_id:'orchestrator',updated_at:now,result:'Демонстрационный результат.'},
 {id:'t-rework',title:'Вторая задача на приёмку',project_id:'p-demo',status:'review',priority:'low',agent_id:'orchestrator',updated_at:now,result:'Можно вернуть на доработку.'},
 {id:'t-queue',title:'Следующая задача',project_id:'p-demo',status:'queued',priority:'normal',updated_at:now},
 {id:'t-done',title:'Завершённая задача',project_id:'p-demo',status:'done',priority:'normal',updated_at:now},
 {id:'t-blocked',title:'Заблокированная задача',project_id:'p-alt',status:'blocked',priority:'urgent',agent_id:'hq-analysis',updated_at:now,description:'Ожидается подтверждение'},
 {id:'t-paused',title:'Отложенная задача',project_id:'p-alt',status:'paused',priority:'low',updated_at:now},
 {id:'t-failure',title:'Проверка ошибки сохранения',project_id:'p-alt',status:'queued',priority:'normal',updated_at:now},
 {id:'t-input',title:'Требуется решение владельца',project_id:'p-alt',status:'needs_input',priority:'high',updated_at:now,description:'Необходимо уточнение'}
 ],
 automations:[{id:'auto-demo',title:'Синтетическая автоматизация',state:'scheduled',next_run_at:new Date(Date.now()+3600e3).toISOString(),summary:'Только чтение',schedule_text:'Каждый день в 09:00',last_result:'Последняя проверка завершена',updated_at:now},{id:'auto-ext',title:'Внешняя автоматизация',state:'paused',summary:'Синтетический внешний источник',source_url:'https://example.test/automation',updated_at:now}],
 events:[{id:'event-demo',task_id:'t-complex',actor:'Оркестратор',action:'working',detail:'Сборка готова к проверке',created_at:now}]
};
const seed = await worker.fetch(new Request('https://preview.local/mcp',{method:'POST',headers:{...identity,'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:'fixture',method:'tools/call',params:{name:'sync_snapshot',arguments:fixture}})}),env,ctx);
const seedData = await seed.json();
if (!seed.ok || seedData.error || seedData.result?.isError) throw new Error('Synthetic fixture failed: '+JSON.stringify(seedData));
const owner = await worker.fetch(new Request('https://preview.local/mcp',{method:'POST',headers:{...identity,'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:'fixture-owner',method:'tools/call',params:{name:'set_owner_name',arguments:{name:'Демо-владелец'}}})}),env,ctx);
const ownerData=await owner.json();
if (!owner.ok || ownerData.error || ownerData.result?.isError) throw new Error('Synthetic owner setup failed: '+JSON.stringify(ownerData));
const harness = '<!doctype html><html lang="ru"><meta charset="utf-8"><title>QA адаптив</title><style>body{margin:0;background:#223044;color:white;font:14px system-ui;display:flex;flex-wrap:wrap;gap:12px;padding:6px;overflow:auto}section{flex:none}iframe{border:0;display:block;margin-top:4px;height:850px}</style><section>360 px<iframe title="360" width="360" src="/"></iframe></section><section>393 px (iPhone 15 CSS viewport)<iframe title="393" width="393" src="/"></iframe></section><section>430 px<iframe title="430" width="430" src="/"></iframe></section><section>606 px (annotation Tasks)<iframe title="606" width="606" src="/"></iframe></section><section>696 px (annotation HQ)<iframe title="696" width="696" src="/"></iframe></section><section>1280 px desktop<iframe title="1280" width="1280" src="/"></iframe></section></html>';
const args = process.argv.slice(2);
const portFlag = args.indexOf('--port');
const port = Number(portFlag>=0?args[portFlag+1]:process.env.PORT||3000);
createServer(async (req,res)=>{
 try {
  if (req.url==='/qa-mobile') {
   res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});res.end(harness);return;
  }
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const headers = new Headers(req.headers);
  for(const [k,v] of Object.entries(identity))headers.set(k,v);
  const host=String(req.headers['x-forwarded-host']||req.headers.host||'preview.local').split(',')[0].trim();
  const scheme=String(req.headers['x-forwarded-proto']||'http').split(',')[0].trim();
  const request=new Request(scheme+'://'+host+req.url,{method:req.method,headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
  // Synthetic fault injection only for a dedicated fixture record.
  if (req.method==='PATCH' && new URL(request.url).pathname==='/api/tasks/t-failure') {
   let body={};try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{}
   if(body.priority) {
    res.writeHead(503,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({error:'Синтетическая ошибка сохранения'}));return;
   }
  }
  const r=await worker.fetch(request,env,ctx);
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){res.writeHead(500,{'content-type':'text/plain'});res.end('Preview error: '+e.message);}
}).listen(port,'127.0.0.1',()=>console.log('Local synthetic preview listening on '+port));
