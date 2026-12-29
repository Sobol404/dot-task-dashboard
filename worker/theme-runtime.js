/* Presentation only: themed names and images never change tasks, agent IDs or status. */
const RASTER_THEMES = /*__THEMES_JSON__*/ [];
const THEME_STORAGE='dot.dashboard.art-theme.v1';
let themeSelection='classic',themeExpanded=false;
function currentTheme(){return RASTER_THEMES.find(x=>x.id===themeSelection)||null}
function setTheme(id,{persist=true,draw=true}={}){
 if(id!=='classic'&&!RASTER_THEMES.some(t=>t.id===id))id='classic';
 themeSelection=id;const theme=currentTheme(),root=document.documentElement;
 root.dataset.theme=theme?id:officePrefs.theme;if(theme)root.dataset.artTheme='raster';else delete root.dataset.artTheme;
 const tokens=new Set(RASTER_THEMES.flatMap(t=>Object.keys(t.palette)));for(const k of tokens)root.style.removeProperty('--'+k);
 if(theme)for(const [k,v] of Object.entries(theme.palette))root.style.setProperty('--'+k,v);
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme?.palette.bg||'#eee8dc';
 const sel=document.getElementById('theme-select');if(sel)sel.value=id;
 if(persist)try{localStorage.setItem(THEME_STORAGE,id)}catch{}
 if(draw){themeExpanded=false;render()}
}
function setupTheme(){
 const select=document.getElementById('theme-select');
 if(!select)return;
 select.replaceChildren(new Option('Классическая','classic'),...RASTER_THEMES.map(t=>new Option(t.name,t.id)));
 let previous;try{previous=localStorage.getItem(THEME_STORAGE)}catch{}
 setTheme(previous||'classic',{persist:false,draw:false});
 select.addEventListener('change',()=>setTheme(select.value));
}
function characterForRole(role){return role&&currentTheme()?.characters.find(c=>c.agents.includes(role.id))||null}
function roleDisplay(role){return characterForRole(role)?.name||role?.name||''}
function themeAsset(c,pose){
 const t=currentTheme();return '/theme-assets/'+encodeURIComponent(t.id)+'/'+encodeURIComponent(c.id)+'/'+pose+'.webp?v='+t.version
}
function themeAvatar(a){
 const r=actorRole(a),c=characterForRole(r);
 return c?'<img class="theme-avatar" width="38" height="38" alt="" decoding="async" loading="lazy" src="'+esc(themeAsset(c,'avatar'))+'">':null
}
function themePose(a,t){
 if(!a||!fresh(a.updated_at))return 'neutral';
 const st=String(a.status||'').toLowerCase();
 if(['idle','available','free'].includes(st))return 'idle';
 if(['done','completed'].includes(st)&&t?.status==='done')return now()-stamp(a.updated_at)<120000?'done':'neutral';
 if(!agentWorking(a)||!t)return 'neutral';
 const action=String(a.current_action||t.steps?.find(s=>s.state==='working'&&assigneeMatches(a,s))?.title||'').toLowerCase();
 if(/провер|тест|валид|аудит|test|verify|audit|\bqa\b/.test(action))return 'verify';
 if(/ищ|поиск|исслед|сбор|search|research|browse/.test(action))return 'search';
 if(/дум|план|проектир|архитект|think|plan/.test(action))return 'think';
 return 'work';
}
const POSE_LABELS={idle:'Филонит',think:'Думает',search:'Ищет',work:'Работает',verify:'Проверяет',done:'Готово'};
function fxMarkup(pose,effect){
 let main='',spark='';
 if(pose==='think'||(pose==='work'&&effect==='dots'))main='<i></i><i></i><i></i>';
 if(pose==='idle')main='<i>z</i><i>Z</i><i>Z</i>';
 if(pose==='work'&&effect!=='dots')main={navigation:'◎',gear:'⚙︎',science:'✧',check:'✓',scan:'⌖'}[effect]||'⚙︎';
 if(pose==='verify'||pose==='done')main='✓';
 if(pose==='work'||pose==='done')spark='<span>✦</span><span>✧</span><span>✦</span>';
 return '<div class="theme-fx" data-pose="'+pose+'" data-effect="'+effect+'" aria-hidden="true"><div class="fx-main">'+main+'</div><div class="fx-spark">'+spark+'</div></div>'
}
function roleRecord(role,used){
 const a=roomAgent(role,used);if(a)used.add(a.id);
 const t=assignedTask(a),st=agentState(a),pose=themePose(a,t),p=assignedProgress(t,a);
 const current=agentWorking(a)?a?.current_action||t?.steps?.find(s=>s.state==='working'&&assigneeMatches(a,s))?.title||'':'';
 return {role,a,t,st,pose,p,current,work:agentWorking(a)&&!!t};
}
function themeCaption(x){
 if(x.t)return x.t.title||'Без названия';
 if(!x.a)return 'Роль не назначена';
 if(agentUnconfirmed(x.a))return 'Текущая задача не подтверждена';
 if(agentWorking(x.a))return 'Задача не указана';
 return 'Нет назначенной задачи';
}
function themeStatus(x){return POSE_LABELS[x.pose]||x.st.label}
function themeTask(x){let caption=esc(themeCaption(x));return x.t?'<button class="theme-task" data-task="'+esc(x.t.id)+'" title="'+caption+'">'+caption+'</button>':'<div class="theme-task">'+caption+'</div>'}
function choosePrimary(records){
 return [...records].sort((a,b)=>Number(b.work)-Number(a.work)||Number(!!b.t)-Number(!!a.t)||(prioritySort[a.t?.priority]??4)-(prioritySort[b.t?.priority]??4))[0];
}
function themeDesk(c,records){
 const x=choosePrimary(records),p=x.p,pose=x.pose,multiple=records.length>1;
 const roleLabel=records.map(r=>actualRole(r.role,r.a)).join(' · ');
 const extra=multiple?records.filter(z=>z!==x).map(y=>'<div class="theme-role-row"><small>'+esc(actualRole(y.role,y.a))+' · '+esc(themeStatus(y))+'</small>'+agentConfirmed(y.a)+themeTask(y)+'</div>').join(''):'';
 return '<article class="theme-desk" data-character="'+esc(c.id)+'" data-pose="'+pose+'" data-state="'+esc(x.st.cls)+'"><div class="theme-scene"><img class="theme-pose" src="'+esc(themeAsset(c,pose))+'" alt="" width="640" height="448" decoding="async" loading="lazy">'+
 '<div class="room-status"><span class="badge s-'+esc(x.st.cls)+'"><span class="dot"></span>'+esc(themeStatus(x))+'</span></div>'+roomProgress(x.t,x.a)+fxMarkup(pose,c.effect)+'</div>'+
 '<div class="theme-copy"><div class="theme-name">'+esc(c.name)+'</div><div class="theme-role">'+esc(roleLabel)+'</div>'+
 (multiple?'<div class="theme-role-row"><small>'+esc(actualRole(x.role,x.a))+' · '+esc(themeStatus(x))+'</small>'+agentConfirmed(x.a)+themeTask(x)+'</div>':agentConfirmed(x.a)+themeTask(x))+
 (p?'<div class="room-step-count">'+p.done+' из '+p.total+' этапов'+(multiple?' · '+esc(actualRole(x.role,x.a)):'')+'</div>':'')+
 (x.current&&x.t?'<p class="room-now">'+esc(x.current)+'</p>':'')+extra+'</div></article>';
}
function themeOffice(){
 const theme=currentTheme(),used=new Set(),byRole=new Map(OFFICE_ROLES.map(r=>[r.id,roleRecord(r,used)]));
 const cards=theme.characters.map(c=>({c,records:c.agents.map(id=>byRole.get(id)).filter(Boolean)})),chief=cards.find(c=>c.c.agents.includes('orchestrator')),others=cards.filter(c=>c!==chief);
 const second=[...others].sort((a,b)=>Number(b.records.some(x=>x.work))-Number(a.records.some(x=>x.work))||(prioritySort[choosePrimary(a.records)?.t?.priority]??4)-(prioritySort[choosePrimary(b.records)?.t?.priority]??4))[0];
 const pinned=[chief,second].filter(Boolean),rest=others.filter(c=>c!==second),active=data.agents.filter(agentWorking),valid=data.agents.some(agentKnown),extra=data.agents.filter(a=>!used.has(a.id));
 const renderCard=x=>themeDesk(x.c,x.records);
 return '<section class="panel office-panel theme-office"><div class="heading"><div><h2 class="section-title">Офис команды</h2><p class="subline">'+(valid?'Рабочие места и подтверждённые статусы':'Рабочие места · нет подтверждённых данных')+'</p></div></div><div class="office-window"><div class="theme-floor">'+pinned.map(renderCard).join('')+'</div>'+
 (rest.length?'<div class="theme-more"><button class="link-button" data-act="theme-more" aria-expanded="'+themeExpanded+'" aria-controls="theme-extra">'+(themeExpanded?'Свернуть команду':'Показать остальных · '+rest.length)+'</button></div><div class="theme-floor theme-extra" id="theme-extra"'+(themeExpanded?'':' hidden')+'>'+(themeExpanded?rest.map(renderCard).join(''):'')+'</div>':'')+
 '<div class="office-legend'+(valid?'':' stale')+'"><span><span class="dot"></span>'+esc(valid?(active.length?'В работе: '+active.length:'Нет подтверждённой активности сейчас'):'Нет данных об агентах')+'</span><span>'+theme.characters.length+' персонажей · '+OFFICE_ROLES.length+' ролей</span></div></div>'+
 (extra.length?'<div class="office-list">'+extra.map(x=>'<div class="agent-card"><strong>'+esc(x.name||x.role||'Агент')+'</strong><p>'+esc(x.role||'')+'</p><span class="badge s-'+agentState(x).cls+'">'+esc(agentState(x).label)+'</span></div>').join('')+'</div>':'')+'</section>';
}
