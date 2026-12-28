/* Dot Task Dashboard: owner-scoped D1 data, stateless Sites MCP + same-origin browser API.
   No external calls; events and states are reported facts, not agent execution. */
const TASK_STATES = ['queued','working','review','needs_input','done','blocked','paused'];
const PRIORITIES = ['low','normal','high','urgent'];
const AGENT_STATES = ['idle','working','waiting','done','blocked','offline','unknown','review','paused'];
const AUTO_STATES = ['scheduled','running','completed','failed','paused','disabled','unknown','active','finished','no_update'];
const MAX_BODY = 2_000_000;
const MAX_BULK = 400;
class HQError extends Error { constructor(message,status=400){super(message);this.status=status;} }
const fail = (msg,status)=>{throw new HQError(msg,status)};
const isoNow = ()=>new Date().toISOString();
const own = (o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const obj=(v,label)=>{if(!v||typeof v!=='object'||Array.isArray(v))fail(label+' должен быть объектом');return v};
function str(v,label,max=200,nullable=false,required=false){
  if(v===undefined||v===null){if(required)fail(label+' обязателен');return nullable?null:'';}
  if(typeof v!=='string') fail(label+' должен быть строкой');
  const s=v.trim(); if(s.length>max)fail(label+' слишком длинный');
  if(required&&!s)fail(label+' обязателен');
  return nullable&&!s?null:s;
}
function ident(v,label='id',required=true){const s=str(v,label,180,!required,required);if(s!==null&&!/^[A-Za-z0-9_.:~@/-]+$/.test(s))fail(label+' содержит недопустимый символ');return s}
function enumval(v,label,allowed,def){if(v===undefined||v===null){if(def!==undefined)return def;fail(label+' обязателен')}if(!allowed.includes(v))fail(label+' вне допустимого списка');return v}
function date(v,label='дата',required=false){if(v===undefined||v===null||v===''){if(required)fail(label+' обязательна');return null}if(typeof v!=='string'||!/T\d\d:\d\d/.test(v)||!/(Z|[+-]\d\d:\d\d)$/i.test(v))fail(label+' должна быть ISO-8601 с часовым поясом');const n=Date.parse(v);if(!Number.isFinite(n))fail(label+' некорректна');return new Date(n).toISOString()}
function url(v,label='ссылка'){const s=str(v,label,1600,true);if(!s)return null;try{const u=new URL(s);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error();return u.href}catch{fail(label+' должна быть HTTP(S) URL без учётных данных')}}
function stepArray(v){
  if(v===undefined||v===null)return [];
  if(!Array.isArray(v)||v.length>64)fail('steps должен быть массивом до 64 элементов');
  const alias={todo:'queued',pending:'queued',in_progress:'working',complete:'done',completed:'done',waiting:'needs_input'};
  const s=v.map(item=>{const x=obj(item,'step');const raw=x.state??x.status??'queued';return {id:ident(x.id,'step.id'),title:str(x.title,'step.title',240,false,true),state:enumval(alias[raw]??raw,'step.state',TASK_STATES),assignee:str(x.assignee,'step.assignee',140,true),depends_on:array(x.depends_on,'depends_on',64).map(y=>ident(y,'dependency')),...(x.result!=null?{result:str(x.result,'step.result',12000,true)}:{}),...(x.result_url!=null?{result_url:url(x.result_url,'step.result_url')}:{})}});
  const ids=new Set(s.map(x=>x.id));if(ids.size!==s.length)fail('Дублирующиеся id этапов');
  const map=new Map(s.map(x=>[x.id,x.depends_on]));
  const seen=new Set(),stack=new Set();
  function visit(id){if(stack.has(id))fail('Цикл зависимостей этапов');if(seen.has(id))return;stack.add(id);for(const next of map.get(id)){if(!ids.has(next))fail('Указан отсутствующий этап зависимости');visit(next)}stack.delete(id);seen.add(id)}
  for(const id of ids)visit(id);
  return s;
}
function array(v,label,max=MAX_BULK){if(v===undefined||v===null)return [];if(!Array.isArray(v)||v.length>max)fail(label+' должен быть массивом до '+max+' элементов');return v}
function taskNorm(v,{isNew=false,id:forceId}={}){
  const x=obj(v,'task');
  return {
    id:forceId??ident(x.id,'id'),title:str(x.title,'название',240,false,true),
    description:str(x.description,'описание',12000),
    project_id:ident(x.project_id,'project_id',false),project:str(x.project,'проект',180,true),
    status:enumval(x.status,'status',TASK_STATES,isNew?'queued':undefined),
    priority:enumval(x.priority,'priority',PRIORITIES,'normal'),
    agent_id:ident(x.agent_id,'agent_id',false),agent:str(x.agent,'агент',180,true),
    updated_at:date(x.updated_at,'updated_at'),due_at:date(x.due_at,'due_at'),scheduled_at:date(x.scheduled_at,'scheduled_at'),
    result:str(x.result,'результат',20000,true),source_url:url(x.source_url),steps:stepArray(x.steps)
  };
}
function projectNorm(x){obj(x,'project');return {id:ident(x.id),name:str(x.name,'название проекта',180,false,true),updated_at:date(x.updated_at,'updated_at')}}
function agentNorm(x){obj(x,'agent');const alias={active:'working',running:'working',busy:'working',completed:'done',available:'idle',needs_input:'waiting'};const state=alias[x.status]??x.status;return {id:ident(x.id),name:str(x.name,'имя агента',180,false,true),role:str(x.role,'роль',240),status:enumval(state,'status',AGENT_STATES,'unknown'),current_task_id:ident(x.current_task_id,'current_task_id',false),current_action:str(x.current_action,'действие агента',1000,true),updated_at:date(x.updated_at,'updated_at')}}
function automationNorm(x){obj(x,'automation');const state=x.state??x.status;return {id:ident(x.id),title:str(x.title,'название автоматизации',240,false,true),state:enumval(state,'state',AUTO_STATES,'unknown'),next_run_at:date(x.next_run_at,'next_run_at'),last_run_at:date(x.last_run_at,'last_run_at'),summary:str(x.summary,'описание автоматизации',4000,true),schedule_text:str(x.schedule_text,'расписание',1000,true),last_result:str(x.last_result,'последний результат',12000,true),source_url:url(x.source_url),updated_at:date(x.updated_at,'updated_at')}}
function eventNorm(x,{generate=false}={}){obj(x,'event');return {id:x.id?ident(x.id):generate?crypto.randomUUID():fail('event.id обязателен для идемпотентной синхронизации'),task_id:ident(x.task_id,'task_id',false),actor:str(x.actor,'исполнитель',160,false,true),action:str(x.action,'событие',160,false,true),detail:str(x.detail,'результат события',12000,true),created_at:x.created_at?date(x.created_at,'created_at',true):generate?isoNow():fail('event.created_at обязателен'),result_url:url(x.result_url)}}
function dbOf(env){if(!env||!env.DB||typeof env.DB.prepare!=='function')fail('База HQ ещё не привязана',503);return env.DB}
const stmt=(db,sql,args=[])=>db.prepare(sql).bind(...args);
async function rows(db,sql,args){const r=await stmt(db,sql,args).all();return r?.results??[]}
const taskSelect=`SELECT id,title,description,project_id,
   COALESCE((SELECT p.name FROM hq_projects p WHERE p.owner_id=t.owner_id AND p.id=t.project_id),project) AS project,
   status,COALESCE(user_priority,priority) AS priority,agent_id,
   COALESCE((SELECT a.name FROM hq_agents a WHERE a.owner_id=t.owner_id AND a.id=t.agent_id),agent) AS agent,
   updated_at,due_at,scheduled_at,result,source_url,steps_json,origin,source_updated_at,decision_at,launch_requested,request_text
   FROM hq_tasks t`;
const taskRow=x=>{const {steps_json,...r}=x;let steps=[];try{steps=JSON.parse(steps_json)}catch{}return {...r,steps:Array.isArray(steps)?steps:[]}};
async function getTask(db,owner,id){
  const r=await stmt(db,taskSelect+' WHERE t.owner_id=? AND t.id=?',[owner,id]).first();
  return r?taskRow(r):null;
}
async function snapshot(db,owner,displayName=null){
  const [projects,agents,tasks,automations,events,meta]=await Promise.all([
    rows(db,'SELECT id,name,updated_at FROM hq_projects WHERE owner_id=? ORDER BY name,id',[owner]),
    rows(db,'SELECT id,name,role,status,current_task_id,current_action,updated_at FROM hq_agents WHERE owner_id=? ORDER BY name,id',[owner]),
    rows(db,taskSelect+' WHERE t.owner_id=? ORDER BY t.updated_at DESC,t.id',[owner]),
    rows(db,'SELECT id,title,state,next_run_at,last_run_at,summary,schedule_text,last_result,source_url,updated_at FROM hq_automations WHERE owner_id=? ORDER BY next_run_at IS NULL,next_run_at,id',[owner]),
    rows(db,'SELECT id,task_id,actor,action,detail,created_at,result_url FROM hq_events WHERE owner_id=? ORDER BY created_at DESC,id',[owner]),
    stmt(db,'SELECT updated_at,owner_name FROM hq_meta WHERE owner_id=?',[owner]).first()
  ]);
  return {agents,tasks:tasks.map(taskRow),projects,automations,events,meta:{updated_at:meta?.updated_at??null,owner_name:meta?.owner_name??displayName??'Владелец'}};
}
const touch=(db,owner,at=isoNow())=>stmt(db,'INSERT INTO hq_meta(owner_id,updated_at) VALUES (?,?) ON CONFLICT(owner_id) DO UPDATE SET updated_at=excluded.updated_at',[owner,at]);
function eventStmt(db,owner,x){return stmt(db,`INSERT INTO hq_events(owner_id,id,task_id,actor,action,detail,created_at,result_url) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,id) DO NOTHING`,[owner,x.id,x.task_id,x.actor,x.action,x.detail,x.created_at,x.result_url])}
function guardedEventStmt(db,owner,x,at){return stmt(db,`INSERT INTO hq_events(owner_id,id,task_id,actor,action,detail,created_at,result_url)
  SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM hq_tasks WHERE owner_id=? AND id=? AND updated_at=?)
  ON CONFLICT(owner_id,id) DO NOTHING`,[owner,x.id,x.task_id,x.actor,x.action,x.detail,x.created_at,x.result_url,owner,x.task_id,at])}
function projStmt(db,owner,x){return stmt(db,`INSERT INTO hq_projects(owner_id,id,name,updated_at) VALUES (?,?,?,?) ON CONFLICT(owner_id,id) DO UPDATE SET name=excluded.name,updated_at=COALESCE(excluded.updated_at,hq_projects.updated_at) WHERE hq_projects.updated_at IS NULL OR (excluded.updated_at IS NOT NULL AND excluded.updated_at>=hq_projects.updated_at)`,[owner,x.id,x.name,x.updated_at])}
function agentStmt(db,owner,x){return stmt(db,`INSERT INTO hq_agents(owner_id,id,name,role,status,current_task_id,current_action,updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,id) DO UPDATE SET name=excluded.name,role=excluded.role,status=excluded.status,current_task_id=excluded.current_task_id,current_action=excluded.current_action,updated_at=COALESCE(excluded.updated_at,hq_agents.updated_at) WHERE hq_agents.updated_at IS NULL OR (excluded.updated_at IS NOT NULL AND excluded.updated_at>=hq_agents.updated_at)`,[owner,x.id,x.name,x.role,x.status,x.current_task_id,x.current_action,x.updated_at])}
function autoStmt(db,owner,x){return stmt(db,`INSERT INTO hq_automations(owner_id,id,title,state,next_run_at,last_run_at,summary,schedule_text,last_result,source_url,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,id) DO UPDATE SET title=excluded.title,state=excluded.state,next_run_at=excluded.next_run_at,last_run_at=excluded.last_run_at,summary=excluded.summary,schedule_text=COALESCE(excluded.schedule_text,hq_automations.schedule_text),last_result=COALESCE(excluded.last_result,hq_automations.last_result),source_url=excluded.source_url,updated_at=COALESCE(excluded.updated_at,hq_automations.updated_at) WHERE hq_automations.updated_at IS NULL OR (excluded.updated_at IS NOT NULL AND excluded.updated_at>=hq_automations.updated_at)`,[owner,x.id,x.title,x.state,x.next_run_at,x.last_run_at,x.summary,x.schedule_text,x.last_result,x.source_url,x.updated_at])}
function syncTaskStmt(db,owner,x){return stmt(db,`INSERT INTO hq_tasks(owner_id,id,title,description,project_id,project,status,priority,agent_id,agent,updated_at,source_updated_at,due_at,scheduled_at,result,source_url,steps_json,origin)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'sync')
  ON CONFLICT(owner_id,id) DO UPDATE SET
   title=excluded.title,description=excluded.description,project_id=excluded.project_id,project=excluded.project,
   status=CASE WHEN hq_tasks.decision_at IS NOT NULL THEN hq_tasks.status ELSE excluded.status END,
   priority=excluded.priority,agent_id=excluded.agent_id,agent=excluded.agent,
   updated_at=CASE WHEN hq_tasks.updated_at IS NULL THEN excluded.updated_at WHEN excluded.updated_at IS NULL OR hq_tasks.updated_at>=excluded.updated_at THEN hq_tasks.updated_at ELSE excluded.updated_at END,
   source_updated_at=COALESCE(excluded.source_updated_at,hq_tasks.source_updated_at),
   due_at=excluded.due_at,scheduled_at=excluded.scheduled_at,result=excluded.result,source_url=excluded.source_url,steps_json=excluded.steps_json
  WHERE hq_tasks.origin='sync' AND hq_tasks.claim_id IS NULL AND hq_tasks.launch_requested=0 AND (hq_tasks.source_updated_at IS NULL OR (excluded.source_updated_at IS NOT NULL AND excluded.source_updated_at>=hq_tasks.source_updated_at))`,
  [owner,x.id,x.title,x.description,x.project_id,x.project,x.status,x.priority,x.agent_id,x.agent,x.updated_at,x.updated_at,x.due_at,x.scheduled_at,x.result,x.source_url,JSON.stringify(x.steps)])}
async function batch(db,commands){for(let i=0;i<commands.length;i+=40)await db.batch(commands.slice(i,i+40))}
async function createTask(db,owner,args,actor='Владелец',launch=false){
  const raw=obj(args,'task');
  // Keep the complete dictated/typed request in description, independently of caption.
  const description=raw.description??(launch?raw.title:undefined);
  const caption=raw.title??(typeof description==='string'?description.trim().split(/\r?\n/)[0].slice(0,240):undefined);
  if(launch&&(typeof description!=='string'||!description.trim()||description.length>12000))fail('Введите задачу (до 12000 символов)');
  const x={...raw,title:caption,description};let id=x.id?ident(x.id):x.request_id?('user:'+ident(x.request_id,'request_id')):crypto.randomUUID();
  const old=await getTask(db,owner,id);
  if(old){if(launch&&old.request_text!=null?old.request_text!==description:old.title!==str(x.title,'название',240,false,true))fail('Такой id уже занят другой задачей',409);return {task:old,verified:true,already_exists:true}}
  const at=isoNow();const t=taskNorm({...x,id,status:'queued',updated_at:at,agent_id:null,agent:null,steps:[]},{isNew:true,id:id});
  if(launch)t.description=description;
  if(t.project_id){const p=await stmt(db,'SELECT id,name FROM hq_projects WHERE owner_id=? AND id=?',[owner,t.project_id]).first();if(!p)fail('Проект не найден',404);t.project=p.name}
  const e=eventNorm({id:'created:'+id,task_id:id,actor,action:'created',detail:'Задача добавлена в очередь',created_at:at},{generate:true});
  await db.batch([stmt(db,`INSERT INTO hq_tasks(owner_id,id,title,description,project_id,project,status,priority,updated_at,due_at,scheduled_at,origin,launch_requested,request_text) VALUES (?,?,?,?,?,?,'queued',?,?,?,?,'user',?,?) ON CONFLICT(owner_id,id) DO NOTHING`,[owner,id,t.title,t.description,t.project_id,t.project,t.priority,at,t.due_at,t.scheduled_at,launch&&!['demo-nonlaunchable','user:demo-nonlaunchable'].includes(id)?1:0,launch?description:null]),eventStmt(db,owner,e),touch(db,owner,at)]);
  const task=await getTask(db,owner,id);if(!task||task.title!==t.title)fail('Не удалось подтвердить запись',409);return {task,verified:true};
}
async function browserPatch(db,owner,id,args,actor='Владелец'){
  const x=obj(args,'patch');if(!own(x,'priority')&&!own(x,'action'))fail('Нет допустимого изменения');
  if(Object.keys(x).some(k=>!['priority','action','request_id'].includes(k)))fail('Недопустимое поле изменения');
  const old=await getTask(db,owner,id);if(!old)fail('Задача не найдена',404);
  const priority=own(x,'priority')?enumval(x.priority,'priority',PRIORITIES):null;
  const action=own(x,'action')?enumval(x.action,'action',['approve','rework']):null;
  if(action&&!(action==='approve'&&old.status==='done')&&!['review','needs_input','done'].includes(old.status))fail('Задача сейчас не на приёмке',409);
  const status=action==='approve'?'done':action==='rework'?'queued':old.status;
  const at=isoNow();
  // CAS guards a concurrent worker update of task status.
  const eventId=x.request_id?('user:'+ident(x.request_id,'request_id')):crypto.randomUUID();
  const exists=await stmt(db,'SELECT id,task_id FROM hq_events WHERE owner_id=? AND id=?',[owner,eventId]).first();
  if(exists){if(exists.task_id!==id)fail('request_id уже использован',409);return {task:old,verified:true,already_exists:true}}
  const e=eventNorm({id:eventId,task_id:id,actor,action:action??'priority',detail:action==='approve'?'Результат принят':action==='rework'?'Возвращено на доработку':'Приоритет: '+priority,created_at:at},{generate:true});
  const result=await db.batch([
    stmt(db,`UPDATE hq_tasks SET user_priority=COALESCE(?,user_priority), status=?, updated_at=?, decision_at=CASE WHEN ?=1 THEN ? ELSE decision_at END,launch_requested=CASE WHEN ?='rework' AND id NOT IN ('demo-nonlaunchable','user:demo-nonlaunchable') THEN 1 WHEN ?='approve' THEN 0 ELSE launch_requested END,claim_id=CASE WHEN ?='rework' THEN NULL ELSE claim_id END WHERE owner_id=? AND id=? AND status=? AND updated_at IS ?`,[priority,status,at,action?1:0,at,action,action,action,owner,id,old.status,old.updated_at]),
    guardedEventStmt(db,owner,e,at),
    touch(db,owner,at)
  ]);
  if(result[0]?.meta?.changes===0)fail('Карточка уже обновилась; повторите после обновления страницы',409);
  const task=await getTask(db,owner,id);if(!task||task.status!==status||(priority&&task.priority!==priority))fail('Не удалось подтвердить изменение',409);
  return {task,verified:true};
}
async function updateTask(db,owner,args){
  const x=obj(args,'task update');const id=ident(x.id??x.task_id);
  const old=await getTask(db,owner,id);if(!old)fail('Задача не найдена',404);
  const fields=['title','description','project_id','project','status','priority','agent_id','agent','due_at','scheduled_at','result','source_url','steps'];
  const patch=obj(x.patch??x,'patch');if(!fields.some(k=>own(patch,k)))fail('Нет полей для обновления');
  let merged={...old};for(const k of fields)if(own(patch,k))merged[k]=patch[k];
  if(old.request_text!=null&&own(patch,'description')&&patch.description!==old.description)fail('Исходный текст владельца неизменяем; используйте этапы или результат',409);
  const at=isoNow(),t=taskNorm({...merged,id,updated_at:at},{id:id});
  if(old.request_text!=null)t.description=old.description;
  if(t.project_id){const p=await stmt(db,'SELECT name FROM hq_projects WHERE owner_id=? AND id=?',[owner,t.project_id]).first();if(p)t.project=p.name}
  const event=x.event?eventNorm({...obj(x.event,'event'),task_id:id},{generate:true}):eventNorm({task_id:id,actor:str(x.actor,'actor',160)||t.agent||'Оркестратор',action:str(x.action,'action',160)||'updated',detail:str(x.detail,'detail',12000,true)??(old.status!==t.status?'Статус: '+old.status+' → '+t.status:'Данные задачи обновлены'),result_url:url(x.result_url),created_at:at},{generate:true});
  // When root updates a queued task, the agent is acknowledging the owner decision; subsequent stale bulk reports cannot undo it.
  const changed=await db.batch([
    stmt(db,`UPDATE hq_tasks SET title=?,description=?,project_id=?,project=?,status=?,priority=?,agent_id=?,agent=?,updated_at=?,source_updated_at=?,due_at=?,scheduled_at=?,result=?,source_url=?,steps_json=?,decision_at=CASE WHEN ?=1 THEN NULL ELSE decision_at END,launch_requested=CASE WHEN ?='queued' THEN launch_requested ELSE 0 END,claim_id=CASE WHEN ?='working' THEN claim_id ELSE NULL END WHERE owner_id=? AND id=? AND updated_at IS ?`,[t.title,t.description,t.project_id,t.project,t.status,t.priority,t.agent_id,t.agent,at,at,t.due_at,t.scheduled_at,t.result,t.source_url,JSON.stringify(t.steps),own(patch,'status')?1:0,t.status,t.status,owner,id,old.updated_at]),
    guardedEventStmt(db,owner,event,at),touch(db,owner,at)
  ]);
  if(changed[0]?.meta?.changes===0)fail('Карточка уже обновилась; сначала перечитайте её',409);
  const task=await getTask(db,owner,id);if(!task)fail('Не удалось подтвердить изменение',409);
  return {task,verified:true};
}
// Single D1 transaction performs selection, compare-and-set, and audit. A
// claimed task is not a capability to act outside the owner's authorization.
// A repeated wake token never returns executable work even after rework.
async function claimNextTask(db,owner,args){
  const x=obj(args,'claim request');
  const requestId=ident(x.request_id,'request_id');
  if(requestId.length>150)fail('request_id слишком длинный');
  const claimId='claim:'+requestId;
  const requestedAgent=ident(x.agent_id,'agent_id',false);
  const at=isoNow();
  const assignee=requestedAgent?await stmt(db,'SELECT id,name FROM hq_agents WHERE owner_id=? AND id=?',[owner,requestedAgent]).first():null;
  if(requestedAgent&&!assignee)fail('Агент не найден',404);
  const result=await db.batch([
    stmt(db,`UPDATE hq_tasks
       SET status='working',launch_requested=0,claim_id=?,updated_at=?,source_updated_at=?,decision_at=NULL,
           agent_id=COALESCE(?,agent_id),agent=COALESCE(?,agent)
       WHERE owner_id=? AND id=(
         SELECT id FROM hq_tasks WHERE owner_id=? AND status='queued' AND launch_requested=1 AND claim_id IS NULL
         AND id NOT IN ('demo-nonlaunchable','user:demo-nonlaunchable')
         AND (scheduled_at IS NULL OR scheduled_at<=?)
         AND NOT EXISTS(SELECT 1 FROM hq_events WHERE owner_id=? AND id=?)
         ORDER BY CASE COALESCE(user_priority,priority) WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,
                  updated_at ASC,id ASC LIMIT 1
       ) AND status='queued' AND launch_requested=1 AND claim_id IS NULL`,
       [claimId,at,at,assignee?.id??null,assignee?.name??null,owner,owner,at,owner,claimId]),
    stmt(db,`INSERT INTO hq_events(owner_id,id,task_id,actor,action,detail,created_at,result_url)
             SELECT owner_id,?,id,?,'claimed','Задача принята из очереди',?,NULL FROM hq_tasks
             WHERE owner_id=? AND claim_id=? AND updated_at=?
             ON CONFLICT(owner_id,id) DO NOTHING`,[claimId,assignee?.name??'Оркестратор',at,owner,claimId,at]),
    touch(db,owner,at)
  ]);
  const e=await stmt(db,'SELECT task_id,action FROM hq_events WHERE owner_id=? AND id=?',[owner,claimId]).first();
  if(!result[0]?.meta?.changes)return {task:null,verified:true,...(e?{already_claimed:true}:{})};
  if(!e||e.action!=='claimed'||!e.task_id)fail('Не удалось подтвердить взятие задачи',409);
  const task=await getTask(db,owner,e.task_id);
  if(!task||task.status!=='working')fail('Задача уже изменилась; не запускайте повторно',409);
  return {task,verified:true};
}
function verifiedDisplayName(request){
  let name=request.headers.get('oai-authenticated-user-full-name');
  if(!name)return null;
  if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8'){
    try{name=decodeURIComponent(name)}catch{return null}
  }
  name=name.trim();
  return name&&name.length<=160&&!/[\u0000-\u001f\u007f]/.test(name)?name:null;
}
async function ownerActor(db,owner,request){
  const configured=await stmt(db,'SELECT owner_name FROM hq_meta WHERE owner_id=?',[owner]).first();
  return configured?.owner_name??verifiedDisplayName(request)??'Владелец';
}
async function setOwnerName(db,owner,args){
  const name=str(obj(args,'settings').name,'имя владельца',160,false,true);
  if(/[\u0000-\u001f\u007f]/.test(name))fail('Недопустимый символ имени');
  await stmt(db,'INSERT INTO hq_meta(owner_id,updated_at,owner_name) VALUES(?,?,?) ON CONFLICT(owner_id) DO UPDATE SET updated_at=excluded.updated_at,owner_name=excluded.owner_name',[owner,isoNow(),name]).run();
  const row=await stmt(db,'SELECT owner_name FROM hq_meta WHERE owner_id=?',[owner]).first();
  if(row?.owner_name!==name)fail('Не удалось подтвердить имя',409);
  return {verified:true,owner_name:row.owner_name};
}
async function sync(db,owner,args){
  const x=obj(args,'snapshot');
  const p=array(x.projects,'projects').map(projectNorm);
  const a=array(x.agents,'agents').map(agentNorm);
  const t=array(x.tasks,'tasks').map(v=>taskNorm(v));
  const m=array(x.automations,'automations').map(automationNorm);
  const e=array(x.events,'events').map(v=>eventNorm(v));
  const total=p.length+a.length+t.length+m.length+e.length;if(total>MAX_BULK)fail('Синхронизация не более '+MAX_BULK+' записей за вызов');
  for(const group of [p,a,t,m,e])if(new Set(group.map(y=>y.id)).size!==group.length)fail('Повторяющиеся id в пакете');
  if(!total)return {verified:true,upserted:0,snapshot:await snapshot(db,owner)};
  await batch(db,[...p.map(y=>projStmt(db,owner,y)),...a.map(y=>agentStmt(db,owner,y)),...t.map(y=>syncTaskStmt(db,owner,y)),...m.map(y=>autoStmt(db,owner,y)),...e.map(y=>eventStmt(db,owner,y)),touch(db,owner)]);
  const data=await snapshot(db,owner);
  const verified=[['projects',p],['agents',a],['tasks',t],['automations',m],['events',e]].every(([key,group])=>group.every(g=>data[key].some(row=>row.id===g.id)));
  if(!verified)fail('Не удалось подтвердить все записи',409);
  return {verified:true,upserted:total,snapshot:data};
}
async function upsertOne(db,owner,args,key){const x=obj(args,key);return sync(db,owner,{[key]:[x]})}
function auth(request){const owner=request.headers.get('oai-authenticated-user-id');return owner&&owner.length<=300?owner:null}
function sameOrigin(request){
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))fail('Ожидается application/json',415);
  if(request.headers.get('sec-fetch-site')==='cross-site')fail('Запрос с другого сайта',403);
  const origin=request.headers.get('origin');
  if(!origin||origin!==new URL(request.url).origin)fail('Не подтверждён источник запроса',403);
}
async function body(request){
  if(Number(request.headers.get('content-length'))>MAX_BODY)fail('Запрос слишком большой',413);
  const text=await request.text();if(text.length>MAX_BODY)fail('Запрос слишком большой',413);
  try{return JSON.parse(text)}catch{fail('Некорректный JSON')}
}
const response=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const input=(props,required=[])=>({type:'object',properties:props,required,additionalProperties:true});
const S={type:'string'},N={type:['string','null']},ID={type:'string'},ar=items=>({type:'array',items});
const STEP=input({id:ID,title:S,state:{type:'string',enum:TASK_STATES},assignee:N,depends_on:ar(ID),result:N,result_url:N},['id','title','state']);
const TASK_FIELDS={id:ID,title:S,description:S,project_id:N,project:N,status:{type:'string',enum:TASK_STATES},priority:{type:'string',enum:PRIORITIES},agent_id:N,agent:N,updated_at:N,due_at:N,scheduled_at:N,result:N,source_url:N,steps:ar(STEP)};
const TASK=input(TASK_FIELDS,['id','title','status']);
const PROJECT=input({id:ID,name:S,updated_at:N},['id','name']);
const AGENT=input({id:ID,name:S,role:S,status:{type:'string',enum:AGENT_STATES},current_task_id:N,current_action:N,updated_at:N},['id','name']);
const AUTO=input({id:ID,title:S,state:{type:'string',enum:AUTO_STATES},next_run_at:N,last_run_at:N,summary:N,schedule_text:N,last_result:N,source_url:N,updated_at:N},['id','title']);
const EVENT=input({id:ID,task_id:N,actor:S,action:S,detail:N,created_at:S,result_url:N},['id','actor','action','created_at']);
const TOOLS=[
 {name:'claim_next_task',description:'Atomically claim one owner-requested eligible task (browser creation or owner rework), never an imported queue. Use a fresh stable request_id per real automation wake; a duplicate request never returns executable work. Nothing executed by this tool. Follow normal owner approval rules before external or consequential actions.',inputSchema:input({request_id:ID,agent_id:N},['request_id'])},
 {name:'set_owner_name',description:'Set the owner display-name fallback for future actions. Historical actor names are not rewritten. The explicit owner name takes precedence over the verified site display name.',inputSchema:input({name:S},['name'])},
 {name:'get_snapshot',description:'Read Dot Task Dashboard records for the authenticated owner. Shows reported task/agent status and timestamps; does not launch work.',inputSchema:input({})},
 {name:'create_task',description:'Create a task in the queue, not start an agent. Use a stable request_id for retry. Readback verifies the write.',inputSchema:input({title:S,description:S,project_id:N,priority:{type:'string',enum:PRIORITIES},request_id:ID,id:ID,due_at:N,scheduled_at:N},['title'])},
 {name:'update_task',description:'Patch an existing task after a real observed event. Support actual steps and dependency graph; appends an audit event and reads back. Never invent status, progress or results.',inputSchema:input({...TASK_FIELDS,patch:input(TASK_FIELDS),actor:S,action:S,detail:N,result_url:N,event:input({id:ID,actor:S,action:S,detail:N,created_at:S,result_url:N})},['id'])},
 {name:'sync_snapshot',description:'Upsert verified source records with stable identifiers and actual update timestamps. Does not delete records or override owner-created tasks. Duplicate events ignored. Reads back all records.',inputSchema:input({projects:ar(PROJECT),agents:ar(AGENT),tasks:ar(TASK),automations:ar(AUTO),events:ar(EVENT)})},
 {name:'upsert_project',description:'Upsert a verified project by stable ID and confirm readback.',inputSchema:PROJECT},
 {name:'upsert_agent',description:'Upsert a reported agent state and timestamp; never fake active work.',inputSchema:AGENT},
 {name:'upsert_automation',description:'Upsert factual automation status; cannot change or execute the automation itself.',inputSchema:AUTO},
 {name:'append_event',description:'Append a verified status/event with stable id, actual timestamp and optional result link. Idempotent.',inputSchema:EVENT}
];
async function toolCall(db,owner,name,args,request){
  switch(name){
    case 'get_snapshot':return snapshot(db,owner,verifiedDisplayName(request));
    case 'claim_next_task':return claimNextTask(db,owner,args);
    case 'set_owner_name':return setOwnerName(db,owner,args);
    case 'create_task':return createTask(db,owner,args,'Оркестратор');
    case 'update_task':return updateTask(db,owner,args);
    case 'sync_snapshot':return sync(db,owner,args);
    case 'upsert_project':return upsertOne(db,owner,args,'projects');
    case 'upsert_agent':return upsertOne(db,owner,args,'agents');
    case 'upsert_automation':return upsertOne(db,owner,args,'automations');
    case 'append_event':return upsertOne(db,owner,args,'events');
    default:fail('Неизвестный инструмент',404);
  }
}
const rpcResult=(id,result)=>response({jsonrpc:'2.0',id:id??null,result});
const rpcError=(id,code,message)=>response({jsonrpc:'2.0',id:id??null,error:{code,message}});
async function mcp(request,env){
  if(request.method!=='POST')return response({error:'Method not allowed'},405);
  let msg;try{msg=await body(request);obj(msg,'JSON-RPC')}catch{return rpcError(null,-32700,'Некорректный JSON-RPC')}
  if(msg.jsonrpc!=='2.0'||typeof msg.method!=='string')return rpcError(msg.id,-32600,'Invalid request');
  switch(msg.method){
    case 'server/discover':return rpcResult(msg.id,{supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
    case 'initialize':return rpcResult(msg.id,{protocolVersion:'2026-07-28',capabilities:{tools:{}},serverInfo:{name:'Dot Task Dashboard',version:'1.0.0'}});
    case 'notifications/initialized':return new Response(null,{status:204});
    case 'tools/list':return rpcResult(msg.id,{tools:TOOLS});
    case 'ping':return rpcResult(msg.id,{});
    case 'tools/call':{
      try{
        const owner=auth(request);if(!owner)fail('Требуется авторизованный владелец Site',401);
        const params=obj(msg.params,'params');const data=await toolCall(dbOf(env),owner,params.name,params.arguments??{},request);
        return rpcResult(msg.id,{content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data,isError:false});
      }catch(e){const message=e instanceof HQError?e.message:'Внутренняя ошибка при обращении к базе HQ';return rpcResult(msg.id,{isError:true,content:[{type:'text',text:message}]})}
    }
    default:return rpcError(msg.id,-32601,'Method not found')
  }
}
export async function handle(request,env,ctx){
  void ctx;
  try{
    const path=new URL(request.url).pathname;
    if(path==='/mcp'||path==='/mcp/')return await mcp(request,env);
    if(!path.startsWith('/api/'))return response({error:'Not found'},404);
    const owner=auth(request);if(!owner)fail('Войдите в ChatGPT для доступа к HQ',401);
    const db=dbOf(env);
    if(path==='/api/snapshot'&&request.method==='GET')return response(await snapshot(db,owner,verifiedDisplayName(request)));
    if(path==='/api/tasks'&&request.method==='POST'){
      sameOrigin(request);const x=await body(request);return response(await createTask(db,owner,x,await ownerActor(db,owner,request),true),201);
    }
    const match=path.match(/^\/api\/tasks\/(.+)$/);
    if(match&&request.method==='PATCH'){
      sameOrigin(request);let id;try{id=decodeURIComponent(match[1])}catch{fail('Некорректный идентификатор')}return response(await browserPatch(db,owner,ident(id),await body(request),await ownerActor(db,owner,request)));
    }
    return response({error:'Неизвестный маршрут'},404);
  }catch(e){if(e instanceof HQError)return response({error:e.message},e.status);return response({error:'Внутренняя ошибка при обращении к базе HQ'},500)}
}
