import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ui=fs.readFileSync(new URL('../worker/ui.html',import.meta.url),'utf8');
const theme=fs.readFileSync(new URL('../worker/theme-runtime.js',import.meta.url),'utf8');
const cut=(text,start,end)=>{const a=text.indexOf(start),b=text.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return text.slice(a,b)};
const time=Date.parse('2026-12-29T12:10:00Z'),at=m=>new Date(time-m*60000).toISOString();
const elements={freshness:{},'sync-banner':{}};
const ctx=vm.createContext({console,Date,stamp:v=>Number.isFinite(Date.parse(v))?Date.parse(v):0,now:()=>time,age:v=>Math.floor((time-Date.parse(v))/60000)+' мин назад',esc:s=>String(s),$:s=>elements[s.slice(1)],Icon:()=>'',data:{meta:{},tasks:[],agents:[]},loaded:true,fetchError:'',prioritySort:{},sorted:x=>x,taskById:id=>ctx.data.tasks.find(x=>x.id===id),assigneeMatches:()=>false});
const functions=[cut(ui,'const fresh=','const taskStatus='),cut(ui,'function renderFreshness()','function empty('),cut(ui,'const ACTIVE_AGENT_STATES=','function mascot('),cut(ui,'function assignedTask(','function assignedProgress('),cut(theme,'function themePose(','const POSE_LABELS='),cut(theme,'function themeCaption(','function themeStatus(')].join('\n');
vm.runInContext(functions,ctx);const call=(expr)=>vm.runInContext(expr,ctx);
const set=(state,m=20,linked=true)=>{ctx.a={id:'agent',role:'Контент-менеджер',status:state,current_task_id:linked?'task':null,updated_at:at(m)};ctx.data.tasks=[{id:'task',title:'Точный результат',agent_id:'agent',status:state==='done'?'done':state==='waiting'?'review':state,steps:[]}];};
test('snapshot freshness is separate from active observation freshness',()=>{
 for(const [m,expected] of [[15,true],[121,true],[130,false]]){ctx.data.meta.updated_at=at(m); assert.equal(call('snapshotFresh(data.meta.updated_at)'),expected)}
 ctx.data.meta.updated_at=at(30);call('renderFreshness()');assert.equal(elements['sync-banner'].hidden,true);assert.match(elements.freshness.textContent,/Связь есть/);
 ctx.data.meta.updated_at=at(131);call('renderFreshness()');assert.equal(elements['sync-banner'].hidden,false);assert.match(elements['sync-banner'].innerHTML,/Связь есть, новых событий пока нет/);
});
test('observed stable states persist, show last confirmation and do not animate stale work',()=>{
 for(const [state,label] of [['review','На проверке'],['waiting','Ожидание'],['needs_input','Нужно решение'],['blocked','Заблокировано'],['done','Готово'],['idle','Был свободен']]){
  set(state);assert.equal(call('agentState(a).label'),label,state);assert.equal(call('themePose(a,assignedTask(a))'),'neutral',state);assert.match(call('agentConfirmed(a)'),/Подтверждено: 20 мин назад/)
  if(state!=='idle')assert.equal(call('themeCaption({a,t:assignedTask(a)})'),'Точный результат',state);
 }
});
test('stale active is not presented as actively working and stale stable cannot select unrelated task',()=>{
 set('working');assert.equal(call('agentWorking(a)'),false);assert.equal(call('agentState(a).label'),'Нет свежих данных');assert.equal(call('assignedTask(a)'),null);assert.equal(call('themePose(a,assignedTask(a))'),'neutral');
 set('review',20,false);assert.equal(call('assignedTask(a)'),null);assert.equal(call('themeCaption({a,t:assignedTask(a)})'),'Нет назначенной задачи');
 set('working',1);assert.equal(call('agentWorking(a)'),true);assert.equal(call('themePose(a,assignedTask(a))'),'work');
 set('idle',1,false);assert.equal(call('agentState(a).label'),'Филонит');assert.equal(call('themePose(a,assignedTask(a))'),'idle');
});
test('dynamic role takes precedence over default visual role',()=>{
 set('working',1);assert.equal(call("actualRole({role:'Копирайтер'},a)"),'Контент-менеджер');assert.equal(call("actualRole({role:'Копирайтер'},null)"),'Копирайтер');
});
