import fs from 'node:fs/promises';
import path from 'node:path';
const root = new URL('../', import.meta.url);
const read = (n) => fs.readFile(new URL(n, root),'utf8');
const [template, html, api] = await Promise.all([read('worker/index.js'),read('worker/ui.html'),read('worker/api.mjs')]);
const optional = async (n, fallback='') => { try { return await read(n) } catch(e) { if (e.code==='ENOENT') return fallback; throw e } };
const [mascotCSS, mascotJS] = await Promise.all([optional('worker/mascots.css'),optional('worker/mascots.js')]);
let css=mascotCSS;
if(css.includes('__HQ_ROOM_BG__')) { try { const img=await fs.readFile(new URL('worker/assets/rooms.webp',root)); css=css.replace('__HQ_ROOM_BG__',img.toString('base64')).replace('__HQ_ROOM_FALLBACK_OPACITY__','0'); } catch(e) { if(e.code!=='ENOENT') throw e; css=css.replace('__HQ_ROOM_BG__','').replace('__HQ_ROOM_FALLBACK_OPACITY__','1'); } }
const [prefsCSS,prefsJS]=await Promise.all([read('worker/preferences.css'),read('worker/preferences.js')]);
let page=html.replace('/*__MASCOTS_CSS__*/',()=>css).replace('/*__MASCOTS_JS__*/',()=>mascotJS).replace('/*__PREFERENCES_CSS__*/',()=>prefsCSS).replace('/*__PREFERENCES_JS__*/',()=>prefsJS);
if (page.includes('__HQ_ROOM_FALLBACK_OPACITY__') || page.includes('__HQ_ROOM_BG__') || page.includes('__MASCOTS_CSS__') || page.includes('__MASCOTS_JS__')) throw new Error('Unresolved dashboard assets');
if (!page.includes('manifest.webmanifest')) page=page.replace('</head>','<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><meta name="theme-color" content="#1b2d25"></head>');
const bundle = template.replace('"__UI_HTML__"', () => JSON.stringify(page)).replace('/*__API_MODULE__*/', () => api);
await fs.mkdir(new URL('dist/server/',root),{recursive:true}); await fs.mkdir(new URL('dist/.openai/',root),{recursive:true});
await fs.writeFile(new URL('dist/server/index.js',root),bundle);
try { await fs.copyFile(new URL('.openai/hosting.json',root),new URL('dist/.openai/hosting.json',root)); } catch(e) { if(e.code!=='ENOENT') throw e; await fs.copyFile(new URL('.openai/hosting.example.json',root),new URL('dist/.openai/hosting.json',root)); }
await fs.cp(new URL('drizzle/',root),new URL('dist/drizzle/',root),{recursive:true});
console.log('Built Worker ESM including migrations and UI');
