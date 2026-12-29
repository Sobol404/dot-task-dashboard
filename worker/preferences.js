// Only local display preferences; never an account identity or task/agent record.
const PREF_KEY='dot.dashboard.preferences.v1';
const MASCOT_KINDS=['human','tall','tower','round','oval','book','wide'];
const KIND_LABELS={human:'Человек',tall:'Высокий робот',tower:'Робот-башня',round:'Круглый робот',oval:'Овальный робот',book:'Квадратный робот',wide:'Широкий робот'};
const THEMES=['forest','slate'];
function normalizePreferences(value){
 const v=value&&typeof value==='object'?value:{};
 return {theme:THEMES.includes(v.theme)?v.theme:'forest',characters:DEFAULT_OFFICE_ROLES.map((r,i)=>{
  const c=v.characters?.[i]||{};
  return {name:typeof c.name==='string'&&c.name.trim()?c.name.trim().slice(0,64):r.name,kind:MASCOT_KINDS.includes(c.kind)?c.kind:null};
 })};
}
function readPreferences(){try{return normalizePreferences(JSON.parse(localStorage.getItem(PREF_KEY)||'{}'))}catch{return normalizePreferences({})}}
let officePrefs=readPreferences();
let OFFICE_ROLES=[];
function applyPreferences(){
 if(!document.documentElement.dataset.artTheme)document.documentElement.dataset.theme=officePrefs.theme;
 OFFICE_ROLES=DEFAULT_OFFICE_ROLES.map((r,i)=>({...r,name:officePrefs.characters[i]?.name||r.name}));
}
applyPreferences();
function showPreferences(){
 popupTask=null;
 const kinds=(i)=>['',...MASCOT_KINDS].map(k=>'<option value="'+esc(k)+'"'+((officePrefs.characters[i]?.kind||'')===k?' selected':'')+'>'+esc(KIND_LABELS[k]||'По умолчанию')+'</option>').join('');
 openDialog(modalHeader('Настройки оформления')+'<div class="modal-body"><form id="preferences-form" class="form-grid"><p class="preference-caption">Настройки сохраняются только в этом браузере и не изменяют данные задач, агентов и владельца.</p><label>Цветовая тема<select name="theme" class="select"><option value="forest"'+(officePrefs.theme==='forest'?' selected':'')+'>Лес и дерево</option><option value="slate"'+(officePrefs.theme==='slate'?' selected':'')+'>Сланец и синий</option></select></label><h3 class="detail-heading">Персонажи офиса</h3>'+OFFICE_ROLES.map((r,i)=>'<fieldset class="character-prefs"><legend>'+esc(r.role)+'</legend><label>Имя<input class="input" maxlength="64" name="name-'+i+'" value="'+esc(r.name)+'"></label><label>Образ<select class="select" name="kind-'+i+'">'+kinds(i)+'</select></label></fieldset>').join('')+'<div class="form-foot"><button class="button" type="button" data-act="close">Отмена</button><button class="primary button" type="submit">Сохранить</button></div></form></div>');
}
function savePreferences(form){
 const f=new FormData(form);
 officePrefs=normalizePreferences({theme:f.get('theme'),characters:DEFAULT_OFFICE_ROLES.map((r,i)=>({name:f.get('name-'+i),kind:f.get('kind-'+i)}))});
 try{localStorage.setItem(PREF_KEY,JSON.stringify(officePrefs))}catch{/* storage may be unavailable */}
 applyPreferences();dialog.close();render();
}
