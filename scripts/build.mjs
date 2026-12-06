import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
if(!process.env.npm_execpath)throw Error('Run this script with npm run build from the repository root.');
for(const workspace of ['backend','frontend']){
  const result=spawnSync(process.execPath,[process.env.npm_execpath,'run','build','--workspace',workspace],{
    cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:'inherit',env:{...process.env,JUKKA_BUILD_FROM_ROOT:'1'},
  });
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status||1);
}
