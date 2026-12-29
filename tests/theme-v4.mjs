import test from 'node:test';
import assert from 'node:assert/strict';
import {loadThemes,loadTheme} from '../scripts/themes.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),source=path.join(root,'examples/neutral-theme'),pack=await loadTheme(source);
async function withTemp(fn){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'dashboard-public-theme-'));try{return await fn(dir)}finally{await fs.rm(dir,{recursive:true,force:true})}}
test('neutral sample covers all 7 stable public roles once with 8 poses per character',()=>{
 assert.equal(pack.theme.characters.length,2);
 assert.equal(new Set(pack.theme.characters.flatMap(c=>c.agents)).size,7);
 assert.equal(pack.theme.characters[0].agents[0],'orchestrator');
 assert.equal(Object.keys(pack.files).length,16);
 assert.ok(pack.bytes<3_000_000)
});
test('clean checkout: actual import command, validated build, asset bytes and HEAD',()=>withTemp(async dir=>{
 for(const f of ['package.json','.openai','scripts','worker','drizzle','examples'])await fs.cp(path.join(root,f),path.join(dir,f),{recursive:true,filter:p=>!p.endsWith('hosting.json')});
 await fs.rm(path.join(dir,'worker/themes'),{recursive:true,force:true});
 const run=(...args)=>execFileSync(process.execPath,args,{cwd:dir,stdio:'pipe',encoding:'utf8'});
 assert.match(run('scripts/theme-import.mjs','examples/neutral-theme'),/Imported Neutral Studio/);
 assert.throws(()=>run('scripts/theme-import.mjs','examples/neutral-theme'));
 run('scripts/compose.mjs');run('scripts/validate-artifact.mjs');
 const installed=await loadThemes(path.join(dir,'worker/themes'));
 assert.equal(installed.themes[0].id,'neutral-studio');
 const {default:worker}=await import(pathToFileURL(path.join(dir,'dist/server/index.js')).href);
 const request=new Request('https://test.local/theme-assets/neutral-studio/pilot/work.webp');
 const r=await worker.fetch(request,{},{}),digest=x=>createHash('sha256').update(x).digest('hex');
 assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');
 assert.equal(digest(Buffer.from(await r.arrayBuffer())),digest(pack.files['pilot/work.webp']));
 const head=await worker.fetch(new Request(request.url,{method:'HEAD'}),{},{});assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
 assert.equal((await worker.fetch(new Request(request.url,{method:'POST'}),{},{})).status,405);
 assert.equal((await worker.fetch(new Request('https://test.local/theme-assets/neutral-studio/nope.svg'),{},{})).status,404);
 const html=await(await worker.fetch(new Request('https://test.local/'),{},{})).text();
 assert.match(html,/Neutral Studio/);assert.match(html,/id="theme-select"/);assert.match(html,/function normalizePreferences/);assert.doesNotMatch(html,/__THEME_RUNTIME__|__THEMES_JSON__|__THEME_CSS__/)
}));
test('unsafe theme slug, custom CSS values, duplicate roles, missing pose rejected',()=>withTemp(async dir=>{
 const copy=path.join(dir,'copy');await fs.cp(source,copy,{recursive:true});
 const manifest=path.join(copy,'theme.json'),raw=JSON.parse(await fs.readFile(manifest,'utf8'));
 const mutate=async value=>fs.writeFile(manifest,JSON.stringify(value));
 await mutate({...raw,id:'../escape'});await assert.rejects(loadTheme(copy),/schema\/id/);
 await mutate({...raw,palette:{...raw.palette,bg:'url(https://example.test)'}});await assert.rejects(loadTheme(copy),/palette token/);
 await mutate({...raw,characters:[raw.characters[0],{...raw.characters[1],agents:['orchestrator']}]});await assert.rejects(loadTheme(copy),/Invalid character or agent role/);
 await mutate(raw);await fs.unlink(path.join(copy,'assets','pilot','work.webp'));await assert.rejects(loadTheme(copy));
 const themes=path.join(dir,'themes');await fs.mkdir(themes);await fs.rename(copy,path.join(themes,raw.id));await assert.rejects(loadThemes(themes));
}));
test('theme labels cannot change actual actor IDs, role/assignee identity or stored audit text',async()=>{
 const html=await fs.readFile(path.join(root,'worker/ui.html'),'utf8'),runtime=await fs.readFile(path.join(root,'worker/theme-runtime.js'),'utf8');
 assert.match(html,/function sourceRole\(a\)\{return DEFAULT_OFFICE_ROLES/);
 assert.match(html,/function assigneeMatches\(a,step\).*sourceRole\(a\)/);
 assert.match(html,/function actorText\(v\).*a\.name\|\|a\.id/);
 assert.match(runtime,/characters\.find\(c=>c\.agents\.includes\(role\.id\)\)/)
});
