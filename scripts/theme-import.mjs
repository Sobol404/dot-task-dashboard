import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadTheme} from './themes.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),source=process.argv[2];
if(!source){console.error('Usage: npm run theme:import -- ./my-theme');process.exit(1)}
const input=await loadTheme(path.resolve(source)),target=path.join(root,'worker/themes',input.theme.id);
await fs.mkdir(path.dirname(target),{recursive:true});await fs.mkdir(target); // no overwrite
await fs.writeFile(path.join(target,'theme.json'),JSON.stringify(input.theme,null,2)+'\n');
for(const [k,b] of Object.entries(input.files)){const p=path.join(target,'assets',k);await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,b)}
console.log('Imported '+input.theme.name+' ('+Object.keys(input.files).length+' checked WebP images). Build and publish when ready.');
