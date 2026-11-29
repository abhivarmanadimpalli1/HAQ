import { spawn } from 'node:child_process';

// Probe from a separate client process; a listening socket alone is not readiness.
export function checkLocalReadiness(url){
  return new Promise(resolve=>{
    let settled=false,output='';
    const script=`fetch(process.argv[1]+'/api/v1/health',{signal:AbortSignal.timeout(4000)}).then(async response=>{const health=await response.json();if(response.ok&&health.app==='HaqVoice'){console.log('HAQVOICE_READY');process.exitCode=0;}else process.exitCode=1;}).catch(()=>{process.exitCode=1;});`;
    const child=spawn(process.execPath,['-e',script,url],{windowsHide:true,stdio:['ignore','pipe','ignore']});
    const timer=setTimeout(()=>{child.kill();finish(false);},6500);
    function finish(ready){if(settled)return;settled=true;clearTimeout(timer);resolve(ready);}
    child.stdout.on('data',chunk=>{output=(output+chunk.toString()).slice(-200);});
    child.on('error',()=>finish(false));child.on('close',code=>finish(code===0&&output.includes('HAQVOICE_READY')));
  });
}
