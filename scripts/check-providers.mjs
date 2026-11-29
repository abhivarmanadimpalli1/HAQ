import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
const settings=parseEnv(await readFile(resolve('.env'),'utf8'));
const output=[];
async function check(name,key,request){
  if(!key){output.push({provider:name,status:'missing_key'});return;}
  try{
    const response=await request(AbortSignal.timeout(12000));
    if(!response.ok){output.push({provider:name,status:'rejected',httpStatus:response.status});await response.body?.cancel();return;}
    const body=await response.json();
    const valid=name==='Sarvam'?typeof body.transcript==='string'&&body.transcript.trim().length>0:name==='Gemini'?Array.isArray(body.models):body.success===true;
    output.push({provider:name,status:valid?'verified':'unexpected_response',httpStatus:response.status,...(name==='Sarvam'&&valid?{transcript:body.transcript}:{}),...(name==='Gemini'&&valid?{modelCount:body.models.length}:{})});
  }catch(error){const code=error.cause?.code||error.code;output.push({provider:name,status:'connection_failed',reason:['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT'].includes(code)?code:error.name==='TimeoutError'?'timeout':'network_or_response_error'});}
}
await Promise.allSettled([
  check('Sarvam',settings.SARVAM_API_KEY,async signal=>{
    const bytes=await readFile(resolve('fixtures/synthetic-pension.wav'));const form=new FormData();
    form.append('file',new Blob([bytes],{type:'audio/wav'}),'synthetic-pension.wav');
    form.append('model',settings.SARVAM_STT_MODEL||'saaras:v4');form.append('mode','transcribe');form.append('language_code','en-IN');
    return fetch('https://api.sarvam.ai/speech-to-text',{method:'POST',headers:{'api-subscription-key':settings.SARVAM_API_KEY},body:form,signal});
  }),
  check('Gemini',settings.GEMINI_API_KEY,signal=>fetch('https://generativelanguage.googleapis.com/v1beta/models',{headers:{'x-goog-api-key':settings.GEMINI_API_KEY},signal})),
  check('Firecrawl',settings.FIRECRAWL_API_KEY,signal=>fetch('https://api.firecrawl.dev/v2/team/credit-usage',{headers:{Authorization:`Bearer ${settings.FIRECRAWL_API_KEY}`},signal}))
]);
const report={checkedAt:new Date().toISOString(),checks:output.sort((a,b)=>a.provider.localeCompare(b.provider)),scope:'Sarvam: synthetic STT; Gemini: model listing only; Firecrawl: account access only. No end-to-end pipeline verification.'};
await mkdir('data',{recursive:true});await writeFile('data/provider-check.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
if(output.some(item=>item.status!=='verified'))process.exitCode=1;
