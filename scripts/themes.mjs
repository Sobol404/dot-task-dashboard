import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const ids=['orchestrator','hq-architecture','hq-interface','hq-testing','hq-marketing','hq-copy','hq-analysis'];
const keys=['bg','surface','card','elevated','border','text','secondary','muted','accent','accent-dim','green','yellow','orange','blue','gray','queue','working','attention','done','blocked'];
const poses=['idle','think','search','work','verify','done','neutral','avatar'];
const effects=['navigation','gear','science','check','dots','scan'];
const slug=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,39}$/.test(s);
async function readRegular(p,max){const st=await fs.lstat(p);if(!st.isFile()||st.isSymbolicLink()||st.size>max)throw Error('Invalid theme file: '+path.basename(p));return fs.readFile(p)}
async function readDir(p){const st=await fs.lstat(p);if(!st.isDirectory()||st.isSymbolicLink())throw Error('Invalid theme directory: '+path.basename(p))}
function cleanName(v){if(typeof v!=='string'||!v.trim()||v.length>80||/[\u0000-\u001f<>]/.test(v))throw Error('Invalid display name');return v.trim()}
export async function loadTheme(folder){
 await readDir(folder);const raw=JSON.parse(await readRegular(path.join(folder,'theme.json'),32_768));
 if(raw.schema_version!==1||!slug(raw.id)||['classic','forest','slate'].includes(raw.id))throw Error('Invalid theme schema/id');
 const name=cleanName(raw.name);if(!raw.palette||typeof raw.palette!=='object')throw Error('Missing palette');
 const palette={};for(const k of keys){const v=raw.palette[k];if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error('Invalid palette token: '+k);palette[k]=v}
 if(!Array.isArray(raw.characters)||!raw.characters.length||raw.characters.length>7)throw Error('A theme must define 1–7 characters');
 const used=new Set(),chars=new Set(),characters=[],files={};const hash=createHash('sha256');let bytes=0;
 await readDir(path.join(folder,'assets'));
 for(const c of raw.characters){
  if(!slug(c.id)||chars.has(c.id)||!Array.isArray(c.agents)||!c.agents.length||c.agents.some(id=>!ids.includes(id)||used.has(id))||new Set(c.agents).size!==c.agents.length||!effects.includes(c.effect))throw Error('Invalid character or agent role');
  chars.add(c.id);c.agents.forEach(id=>used.add(id));characters.push({id:c.id,name:cleanName(c.name),agents:c.agents,effect:c.effect});
  await readDir(path.join(folder,'assets',c.id));
  for(const pose of poses){const key=c.id+'/'+pose+'.webp',b=await readRegular(path.join(folder,'assets',key),512_000);
   if(b.length<16||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.readUInt32LE(4)+8!==b.length||!['VP8 ','VP8L','VP8X'].includes(b.toString('ascii',12,16)))throw Error('Expected WebP image: '+key);
   hash.update(key).update(b);files[key]=b;bytes+=b.length;
  }
 }
 if(used.size!==ids.length)throw Error('Every stable agent role must be represented exactly once');
 if(bytes>3_000_000)throw Error('Theme exceeds 3 MB image budget; optimize WebP files');
 const theme={schema_version:1,id:raw.id,name,palette,characters,version:hash.digest('hex').slice(0,12)};return {theme,files,bytes}
}
export async function loadThemes(dir){
 const themes=[],assets={};let total=0;
 let entries;try{entries=await fs.readdir(dir,{withFileTypes:true})}catch(e){if(e.code==='ENOENT')return{themes,assets,total};throw e}
 for(const d of entries.sort((a,b)=>a.name.localeCompare(b.name))){
  if(!d.isDirectory()||!slug(d.name))continue;
  const result=await loadTheme(path.join(dir,d.name));if(result.theme.id!==d.name)throw Error('Theme folder ID mismatch');
  themes.push(result.theme);for(const [k,b] of Object.entries(result.files))assets[result.theme.id+'/'+k]=b.toString('base64');total+=result.bytes;
 }
 if(total>4_500_000)throw Error('Combined themes exceed 4.5 MB image budget');
 return {themes,assets,total}
}
