export const speechLanguages = ['en-IN','te-IN','hi-IN','ta-IN','kn-IN','ml-IN','mr-IN','bn-IN','gu-IN','pa-IN','od-IN'];
export function speechError(code,message,status=400){const error=new Error(message);Object.assign(error,{code,status});return error;}
export function audioInput(body){
  if(body.externalConsent!==true)throw speechError('SPEECH_CONSENT_REQUIRED','Consent to sending this recording to Sarvam is required.');
  if(!speechLanguages.includes(body.language))throw speechError('UNSUPPORTED_LANGUAGE','Choose a supported speech language.');
  if(typeof body.audio!=='string'||body.audio.length>6*1024*1024)throw speechError('INVALID_AUDIO','Record a short message of up to 25 seconds.');
  const bytes=Buffer.from(body.audio,'base64');
  if(bytes.length<44||bytes.length>4*1024*1024)throw speechError('INVALID_AUDIO','Audio must be a nonempty recording under 4 MB.');
  const formats={ 'audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/wav':'wav' };
  const mime=String(body.mime||'').split(';')[0];
  if(!formats[mime])throw speechError('UNSUPPORTED_AUDIO','This recording format is unsupported. Use the text alternative.');
  const looksValid=mime==='audio/wav'?bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WAVE':mime==='audio/ogg'?bytes.subarray(0,4).toString()==='OggS':mime==='audio/webm'?bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])):bytes.subarray(4,8).toString()==='ftyp';
  if(!looksValid)throw speechError('INVALID_AUDIO','The recording content does not match its format.');
  return {bytes,mime,extension:formats[mime]};
}
export async function transcribe(body,{key=process.env.SARVAM_API_KEY,fetcher=fetch,signal}={}){
  const audio=audioInput(body);
  if(!key)throw speechError('SPEECH_UNAVAILABLE','Sarvam speech is not configured. Type your message to continue.',503);
  const form=new FormData();
  form.append('file',new Blob([audio.bytes],{type:audio.mime}),`recording.${audio.extension}`);
  form.append('model',process.env.SARVAM_STT_MODEL||'saaras:v4');
  form.append('mode','transcribe');form.append('language_code','unknown');
  let response;
  try{response=await fetcher('https://api.sarvam.ai/speech-to-text',{method:'POST',headers:{'api-subscription-key':key},body:form,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(30000)]):AbortSignal.timeout(30000)});}
  catch{throw speechError('SPEECH_CONNECTION_FAILED','Speech service could not be reached. Retry or type your message.',503);}
  if(!response.ok)throw speechError(response.status===429?'SPEECH_RATE_LIMIT':'SPEECH_PROVIDER_ERROR',response.status===429?'Speech is busy. Please try again shortly.':'Speech service rejected this recording. Check the server configuration or use text.',response.status===429?429:502);
  const result=await response.json();
  if(typeof result.transcript!=='string'||!result.transcript.trim())throw speechError('NO_SPEECH','Speech was not understood. Please speak again or select another microphone.');
  if(result.transcript.length>4000)throw speechError('TRANSCRIPT_TOO_LONG','Please use a shorter message.');
  return {transcript:result.transcript,language:result.language_code||body.language,provider:'Sarvam',mode:'live'};
}
