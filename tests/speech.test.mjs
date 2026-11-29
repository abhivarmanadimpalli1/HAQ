import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { transcribe } from '../lib/speech.mjs';
import { createApp } from '../server.mjs';

function recording(){const wav=Buffer.alloc(100);wav.write('RIFF');wav.writeUInt32LE(92,4);wav.write('WAVE',8);return {externalConsent:true,language:'te-IN',mime:'audio/wav',audio:wav.toString('base64')};}

test('speech validation, consent and unavailable configuration',async()=>{
  await assert.rejects(transcribe({...recording(),externalConsent:false},{key:'fixture'}),{code:'SPEECH_CONSENT_REQUIRED'});
  await assert.rejects(transcribe({...recording(),language:'invalid'},{key:'fixture'}),{code:'UNSUPPORTED_LANGUAGE'});
  await assert.rejects(transcribe({...recording(),audio:Buffer.alloc(100).toString('base64')},{key:'fixture'}),{code:'INVALID_AUDIO'});
  await assert.rejects(transcribe(recording(),{key:''}),{code:'SPEECH_UNAVAILABLE'});
});
test('speech adapter posts only to Sarvam and returns editable transcript',async()=>{
  let calls=0;
  const result=await transcribe(recording(),{key:'synthetic-key',fetcher:async(url,options)=>{
    calls++;assert.equal(url,'https://api.sarvam.ai/speech-to-text');assert.equal(options.headers['api-subscription-key'],'synthetic-key');
    assert.equal(options.body.get('language_code'),'unknown');assert.equal(options.body.get('mode'),'transcribe');
    return Response.json({transcript:'Synthetic pension concern',language_code:'te-IN'});
  }});
  assert.equal(calls,1);assert.equal(result.transcript,'Synthetic pension concern');assert.equal(result.provider,'Sarvam');
});
test('provider details and credentials do not escape safe errors',async()=>{
  await assert.rejects(transcribe(recording(),{key:'secret-fixture',fetcher:async()=>new Response('secret-fixture raw provider payload',{status:403})}),error=>error.code==='SPEECH_PROVIDER_ERROR'&&!error.message.includes('secret-fixture'));
  await assert.rejects(transcribe(recording(),{key:'fixture',fetcher:async()=>Response.json({transcript:''})}),{code:'NO_SPEECH'});
});
test('guest onboarding requires state, language and consent; profiles are session-scoped',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'haqvoice-profile-'));const server=createApp({directory});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${server.address().port}/api/v1`;
  async function request(path,body,cookie,method){const response=await fetch(base+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json','X-HaqVoice-Request':'1',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});return {response,data:await response.json()};}
  try{
    const a=await request('/guest-sessions',{}),b=await request('/guest-sessions',{}),cookie=a.response.headers.get('set-cookie').split(';')[0],other=b.response.headers.get('set-cookie').split(';')[0];
    assert.equal((await request('/me',{state:'Andhra Pradesh',language:'te-IN'},cookie)).response.status,400);
    assert.equal((await request('/me',{state:'',language:'te-IN',storageConsent:true},cookie)).response.status,400);
    const saved=await request('/me',{state:'Andhra Pradesh',language:'te-IN',storageConsent:true},cookie);
    assert.equal(saved.data.profile.name,'');assert.equal(saved.data.profile.state,'Andhra Pradesh');
    assert.equal((await request('/me',null,other)).data.profile,null);
    assert.equal((await request('/me',null,cookie)).data.profile.language,'te-IN');
    const speech=await request('/speech/status',null,cookie);assert.equal(speech.data.verified,false);assert.ok(speech.data.languages.includes('te-IN'));
    await request('/me',null,cookie,'DELETE');assert.equal((await request('/me',null,cookie)).data.profile,null);
  }finally{await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}
});
