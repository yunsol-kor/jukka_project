import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const frontend=fileURLToPath(new URL('../frontend/',import.meta.url));
const children=[
  spawn(process.execPath,['backend/server/dev-server.mjs'],{cwd:root,stdio:'inherit'}),
  spawn(process.execPath,['../node_modules/vite/bin/vite.js','--host','127.0.0.1','--configLoader','runner'],{cwd:frontend,stdio:'inherit'}),
];
let closing=false;
function close(code=0){if(closing)return;closing=true;for(const child of children)child.kill();process.exitCode=code;}
for(const child of children){child.on('error',error=>{console.error(error.message);close(1);});child.on('exit',code=>close(code??0));}
process.on('SIGINT',()=>close());process.on('SIGTERM',()=>close());
