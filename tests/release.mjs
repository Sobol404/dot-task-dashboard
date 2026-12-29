import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const text = path => readFile(new URL('../'+path,import.meta.url),'utf8');
test('release config has no project identity', async()=>{
 const manifest=JSON.parse(await text('.openai/hosting.example.json'));
 assert.deepEqual(manifest,{d1:'DB',r2:null,capabilities:['mcp']});
 assert.match(await text('.gitignore'),/\.openai\/hosting\.json/);
});
test('themes and configurable characters normalize and apply only local display state',async()=>{
 const preferences=await text('worker/preferences.js');
 const html=await text('worker/ui.html');
 const roster=html.match(/const DEFAULT_OFFICE_ROLES=\[[^\n]+\];/)[0];
 const context=vm.createContext({document:{documentElement:{dataset:{}}},localStorage:{getItem(){return JSON.stringify({theme:'slate',characters:[{name:'Custom name',kind:'book'},{name:'',kind:'<script>'}]})}}});
 vm.runInContext(roster+'\n'+preferences,context);
 assert.equal(context.document.documentElement.dataset.theme,'slate');
 assert.equal(vm.runInContext('OFFICE_ROLES[0].name',context),'Custom name');
 assert.equal(vm.runInContext('OFFICE_ROLES[0].id',context),'orchestrator');
 assert.equal(vm.runInContext('officePrefs.characters[0].kind',context),'book');
 assert.equal(vm.runInContext('officePrefs.characters[1].kind',context),null);
 assert.equal(vm.runInContext('normalizePreferences({theme:"evil"}).theme',context),'forest');
 assert.equal(vm.runInContext('normalizePreferences({}).characters.length',context),7);
 vm.runInContext(await text('worker/mascots.js'),context);
 assert.equal(vm.runInContext('hqMascotSpec(0).kind',context),'book');
 assert.match(vm.runInContext('renderMascot(0,"working","test")',context),/mq-work/);
 const css=await text('worker/preferences.css');
 assert.match(css,/\[data-theme="slate"\]/);
});
test('bundled frontend parses and all new modules are composed',async()=>{
 const {default:worker}=await import('../dist/server/index.js');
 const html=await (await worker.fetch(new Request('http://localhost/'),{},{})).text();
 assert.doesNotMatch(html,/__MASCOTS_|__PREFERENCES_|__HQ_ROOM_BG__|__THEME_RUNTIME__|__THEMES_JSON__|__THEME_CSS__/);
 assert.match(html,/data-act="settings"/);
 assert.match(html,/function normalizePreferences/);
 const source=html.match(/<script>([\s\S]+)<\/script>/)?.[1];
 assert.ok(source); new vm.Script(source);
});
