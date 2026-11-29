import { createReadStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// First live smoke test. The SDK must be installed before running this file.
const key=process.env.SARVAM_API_KEY;
if(!key){console.error('SARVAM_API_KEY is missing. Add it to the local .env file; never paste it into frontend code.');process.exit(1);}
const path=resolve(process.argv[2]||'fixtures/synthetic-pension.wav');
if(!existsSync(path)){console.error('Audio file not found. Supply a synthetic WAV recording under 30 seconds.');process.exit(1);}
let SarvamAIClient;
try{({SarvamAIClient}=await import('sarvamai'));}
catch{console.error('Sarvam SDK is not installed. Run npm install sarvamai when registry connectivity is available.');process.exit(1);}
try{
  const client=new SarvamAIClient({apiSubscriptionKey:key});
  const result=await client.speechToText.transcribe({file:createReadStream(path),model:process.env.SARVAM_STT_MODEL||'saaras:v4',mode:'transcribe'});
  console.log(JSON.stringify({mode:'live',provider:'Sarvam',transcript:result.transcript},null,2));
}catch(error){console.error(`Sarvam call failed${Number.isInteger(error.statusCode)?` (HTTP ${error.statusCode})`:''}. Verify connectivity, key, credits and audio format. Provider details are withheld to protect credentials.`);process.exit(1);}
