import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
// Explicit server settings take priority. The old private development file remains a fallback.
for(const relative of ['../.env.local','../.env','../../frontend/.env.local']){
  const file=fileURLToPath(new URL(relative,import.meta.url));
  if(existsSync(file))process.loadEnvFile(file);
}
