import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const config=JSON.parse(await fs.readFile(new URL('../vercel.json',import.meta.url),'utf8'));
assert.equal(config.outputDirectory,'frontend/dist');
const apiNames=(await fs.readdir(new URL('../backend/api/',import.meta.url))).filter(name=>name.endsWith('.js'));
for(const name of apiNames){
  const entry=await import(new URL('../api/'+name,import.meta.url));
  const backend=await import(new URL('../backend/api/'+name,import.meta.url));
  assert.equal(entry.default,backend.default,'Deployment entry differs: '+name);
}
const code=(await fs.readFile(new URL('../frontend/src/domestic.ts',import.meta.url),'utf8'));
assert.ok(code.includes('../../shared/domestic.json'));
const guard=fileURLToPath(new URL('./check-build-root.mjs',import.meta.url));
const wrong=spawnSync(process.execPath,[guard],{env:{...process.env,VERCEL:'1',JUKKA_BUILD_FROM_ROOT:''},encoding:'utf8'});
assert.equal(wrong.status,1,'An old frontend-only Vercel build must fail before publishing missing APIs');
const correct=spawnSync(process.execPath,[guard],{env:{...process.env,VERCEL:'1',JUKKA_BUILD_FROM_ROOT:'1'},encoding:'utf8'});
assert.equal(correct.status,0,'A root Vercel build must be accepted');
console.log('PASS: '+apiNames.length+' Vercel entries resolve to backend handlers; shared catalog resolves.');
