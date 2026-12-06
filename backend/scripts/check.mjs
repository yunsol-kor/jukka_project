import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');let count=0;
for(const folder of ['api','server'])for(const name of await fs.readdir(path.join(root,folder))){
  if(!/\.(js|mjs)$/.test(name)||name.includes('.test.'))continue;
  const result=spawnSync(process.execPath,['--check',path.join(root,folder,name)],{stdio:'inherit'});
  if(result.status!==0)process.exit(result.status||1);count++;
}
for(const name of await fs.readdir(path.join(root,'api')))if(name.endsWith('.js'))await import(new URL('../api/'+name,import.meta.url));
console.log('Checked '+count+' backend modules and all API imports.');
