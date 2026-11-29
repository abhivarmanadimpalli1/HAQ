import { existsSync,readFileSync,mkdirSync,writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { checkLocalReadiness } from '../lib/local-ready.mjs';
const root=resolve(import.meta.dirname,'..');process.chdir(root);
if(existsSync('.env'))Object.assign(process.env,parseEnv(readFileSync('.env','utf8')));
process.env.APP_MODE=process.env.APP_MODE||'local';
const {createApp}=await import('../server.mjs');
const server=createApp();
const initial=Number(process.env.PORT||4317);
if(!Number.isInteger(initial)||initial<1024||initial>65525)throw new Error('Set PORT to an integer between 1024 and 65525.');
let selected=null;
for(let port=initial;port<initial+10;port++){
  try{await new Promise((resolve,reject)=>{const onError=error=>{server.removeListener('listening',onReady);reject(error);};const onReady=()=>{server.removeListener('error',onError);resolve();};server.once('error',onError);server.once('listening',onReady);server.listen(port,'127.0.0.1');});selected=port;break;}
  catch(error){if(!['EADDRINUSE','EACCES'].includes(error.code))throw error;}
}
if(!selected){console.error('The requested localhost ports are unavailable. Set another PORT in .env.');process.exit(1);}
const url=`http://127.0.0.1:${selected}`;
console.log(`Checking HaqVoice at ${url} from a separate local client...`);
if(!await checkLocalReadiness(url)){
  console.error('\nThe server opened a port, but a separate local client could not reach it.\nLaunch Start-HaqVoice.cmd directly from Windows File Explorer or run npm start in your own PowerShell window.\nDo not change DNS or firewall settings based on this message.\n');
  await new Promise(resolve=>server.close(resolve));process.exit(1);
}
if(process.argv.includes('--check-only')){await new Promise(resolve=>server.close(resolve));process.exit(0);}
mkdirSync('data',{recursive:true});writeFileSync('data/local-server.json',JSON.stringify({url,pid:process.pid,startedAt:new Date().toISOString()},null,2));
console.log(`\nHaqVoice is running at ${url}\nKeep this terminal open. Press Ctrl+C to stop.\nProvider requests run on this computer using the saved server configuration.\n`);
if(!process.argv.includes('--no-browser')&&process.platform==='win32'){
  const browser=spawn('cmd.exe',['/c','start','',url],{windowsHide:true,stdio:'ignore'});browser.on('error',()=>console.log(`Open ${url} in your browser.`));browser.unref();
}
process.on('SIGINT',()=>server.close(()=>process.exit(0)));process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
