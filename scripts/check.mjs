import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const paths=[];
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){if(['data','node_modules','.git'].includes(e.name))continue;const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(mjs|js)$/.test(p))paths.push(p);}}
walk('.');for(const p of paths){const r=spawnSync(process.execPath,['--check',p],{encoding:'utf8'});if(r.status){console.error(r.stderr);process.exit(r.status);}}
for(const p of ['public/app.js','public/styles.css','public/index.html','public/mesh.svg','public/live-app.js','public/guest-voice.js','public/live.css','public/workspace.css'])if(!readFileSync(p).length)throw new Error(`Empty asset ${p}`);
console.log(`Syntax passed for ${paths.length} modules; application assets present. No compilation or dependency download required.`);
