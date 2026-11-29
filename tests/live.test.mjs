import { request as httpRequest } from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProviders,officialUrl} from '../lib/providers.mjs';
import {createApp} from '../server.mjs';
import {runConversation} from '../lib/conversation.mjs';

test('a direct Gemini reply uses one generation and no Firecrawl requests',async()=>{
  const calls=[];
  const services=createProviders({env:{GEMINI_API_KEY:'fixture-only'},fetcher:async(url,options)=>{
    calls.push(url);assert.match(url,/:generateContent$/);
    const body=JSON.parse(options.body);
    assert.equal(body.generationConfig.responseSchema.properties.needsResearch.type,'BOOLEAN');
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({needsResearch:false,topic:'general',answer:'Hello. Which pension scheme do you mean?',spoken:'Hello. Which pension scheme do you mean?',summary:'Scheme name needed.',question:'Which scheme?',facts:[],claims:[]})}]}}]});
  }});
  const result=await runConversation({services,message:'Hello',profile:{state:'Andhra Pradesh',language:'en-IN'},history:[],documents:[],facts:{}});
  assert.equal(calls.length,1);assert.equal(result.researchUsed,false);
  assert.deepEqual(result.sources,[]);assert.equal(result.researchWarning,null);
  assert.match(result.answer,/Hello/);
});

const quote='Ask the responsible office to review the interruption.';
function fixtureProvider(){
  const calls=[];
  const services=createProviders({env:{SARVAM_API_KEY:'fixture-only',GEMINI_API_KEY:'fixture-only',FIRECRAWL_API_KEY:'fixture-only'},fetcher:async(url,options={})=>{
    const body=options.body?JSON.parse(options.body):null;calls.push({url,body});
    if(url.includes('/models?'))return Response.json({models:[{name:'models/test-flash',supportedGenerationMethods:['generateContent']}]});
    if(url.endsWith(':generateContent')){
      const properties=body.generationConfig.responseSchema.properties;
      let output;
      if(properties.topic)output={topic:'interruption',needsResearch:true};
      else if(properties.pages)output={summary:'Synthetic document explanation',pages:[{page:1,text:'Synthetic notice: review required.'}],uncertainties:['Synthetic example; authenticity not verified.']};
      else output={answer:'మీ వివరాలను పరిశీలిద్దాం.',spoken:'మీ జిల్లా ఏది?',summary:'Synthetic summary based on the supplied fixture page.',question:'మీ జిల్లా ఏది?',facts:[{field:'district',value:'Kakinada'}],claims:[{text:'Request a review from the responsible office.',sourceId:'S1',quote}]};
      return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(output)}]}}]});
    }
    if(url.endsWith('/v2/search'))return Response.json({success:true,data:{web:[{url:'https://ap.gov.in/synthetic-guidance',title:'Synthetic official-source fixture'},{url:'https://untrusted.example/info',title:'Reject this site'}]}});
    if(url.endsWith('/v2/scrape'))return Response.json({success:true,data:{markdown:`Synthetic fixture — not a real government rule. ${quote}`,metadata:{title:'Synthetic official-source fixture',sourceURL:body.url}}});
    if(url.endsWith('/text-to-speech'))return Response.json({audios:[Buffer.from('RIFF synthetic test-only audio').toString('base64')]});
    throw new Error(`Unexpected fixture request`);
  }});
  return {services,calls};
}

test('real route flow uses provider adapters for research, native reply, saved sources, speech and document extraction',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'haqvoice-live-test-')),{services,calls}=fixtureProvider();
  const server=createApp({directory,services});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
  async function request(path,body,cookie,method){const response=await fetch(base+'/api/v1'+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json','X-HaqVoice-Request':'1',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});return {response,data:response.headers.get('content-type').includes('application/json')?await response.json():await response.text()};}
  try{
    const guest=await request('/guest-sessions',{}),cookie=guest.response.headers.get('set-cookie').split(';')[0];
    await request('/me',{name:'Private Citizen Name',state:'Andhra Pradesh',language:'te-IN',storageConsent:true},cookie);
    let c=(await request('/cases',{storageConsent:true,journey:'voice'},cookie)).data;
    const path=`/cases/${c.id}`,turnId='fixture-turn-001';
    assert.equal((await request(path+'/chat',{version:c.version,turnId,text:'My pension stopped.'},cookie)).response.status,400);
    c=(await request(path+'/chat',{version:c.version,turnId,text:'Private Citizen Name: my pension stopped.',externalConsent:true},cookie)).data;
    assert.equal(c.chat[0].status,'completed');assert.equal(c.chat[0].reply.language,'te-IN');assert.equal(c.chat[0].reply.sources.length,1);
    assert.equal(c.proposedFacts[0].confirmed,false);assert.deepEqual(c.facts,{});
    assert.equal(c.chat[0].reply.sources[0].content,undefined);
    const search=calls.find(call=>call.url.endsWith('/v2/search'));assert.ok(!search.body.query.includes('Private Citizen Name'));assert.match(search.body.query,/Andhra Pradesh/);
    assert.equal(calls.filter(call=>call.url.endsWith('/v2/scrape')).length,1);
    const count=calls.length;
    const retry=await request(path+'/chat',{version:1,turnId,text:'Private Citizen Name: my pension stopped.',externalConsent:true},cookie);assert.equal(retry.data.chat.length,1);assert.equal(calls.length,count);
    const summary=await request(path+'/summary',null,cookie);assert.match(summary.data,/AI-generated summary/);assert.match(summary.data,/https:\/\/ap.gov.in/);
    const voice=await request(path+'/speak',{turnId,externalConsent:true},cookie);assert.equal(voice.response.status,200);assert.equal(voice.data.mime,'audio/wav');
    assert.equal(calls.find(call=>call.url.endsWith('/text-to-speech')).body.language_code,'te-IN');
    c=(await request(path+'/documents',{version:c.version,name:'fixture.pdf',documentConsent:true,base64:Buffer.from('%PDF-1.4\nSynthetic fixture only.').toString('base64')},cookie)).data;
    const doc=c.documents[0];
    assert.equal((await request(path+`/documents/${doc.id}/analyze`,{version:c.version},cookie)).response.status,400);
    c=(await request(path+`/documents/${doc.id}/analyze`,{version:c.version,externalConsent:true},cookie)).data;
    assert.equal(c.documents[0].analysis.pages[0].page,1);assert.equal(c.documents[0].analysis.status,'unverified_extraction');
    const other=await request('/guest-sessions',{}),otherCookie=other.response.headers.get('set-cookie').split(';')[0];
    assert.equal((await request(path+'/speak',{turnId,externalConsent:true},otherCookie)).response.status,404);
    assert.equal((await request(path+'/summary',null,otherCookie)).response.status,404);
    const rejected=await new Promise((resolve,reject)=>{const req=httpRequest(base+'/api/v1/health',{headers:{Host:'attacker.invalid'}},res=>{res.resume();resolve(res.statusCode);});req.on('error',reject);req.end();});assert.equal(rejected,403);
  }finally{await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}
});

test('official URL policy rejects lookalikes, non-HTTPS URLs, credentials and private targets',()=>{
  assert.equal(officialUrl('https://ap.gov.in/pensions'),'https://ap.gov.in/pensions');
  for(const url of ['http://ap.gov.in','https://ap.gov.in.evil.test','https://127.0.0.1','https://user:pass@ap.gov.in','https://ap.gov.in:8080','javascript:alert(1)'])assert.equal(officialUrl(url),null);
});

test('hallucinated quotations are rejected before an answer is saved',async()=>{
  const {services}=fixtureProvider();
  await assert.rejects(services.answer({message:'pension issue',history:[],profile:{state:'Andhra Pradesh',language:'en-IN'},sources:[{id:'S1',title:'Fixture',content:'Different official text without that quote.'}],documents:[],confirmedFacts:{}},new AbortController().signal),{code:'SOURCE_VERIFICATION_FAILED'});
});

test('network failures produce a safe provider error with no fixture answer',async()=>{
  const services=createProviders({env:{GEMINI_API_KEY:'must-not-leak'},fetcher:async()=>{throw new Error('must-not-leak');}});
  await assert.rejects(services.plan({message:'Hello',history:[],profile:{state:'Andhra Pradesh'}},new AbortController().signal),error=>error.code==='PROVIDER_CONNECTION'&&!error.message.includes('must-not-leak'));
});

test('a failed provider turn stays retryable and a retry does not duplicate the user message',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'haqvoice-retry-'));let fail=true,attempts=0;
  const services={configured:()=>({}),plan:async()=>{attempts++;if(fail){const error=new Error('Gemini is temporarily unavailable.');error.status=503;throw error;}return {topic:'interruption'};},research:async()=>({sources:[],warning:'No official source available.'}),answer:async()=>({answer:'Please confirm your district.',spoken:'Please confirm your district.',summary:'District still needed.',question:'Which district?',facts:[],claims:[],language:'en-IN'}),speak:async()=>({audios:[]})};
  const server=createApp({directory,services});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/v1`;
  let cookie;
  async function request(path,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-HaqVoice-Request':'1',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});return {response,data:await response.json()};}
  try{
    const guest=await request('/guest-sessions',{});cookie=guest.response.headers.get('set-cookie').split(';')[0];
    await request('/me',{state:'Andhra Pradesh',language:'en-IN',storageConsent:true});let c=(await request('/cases',{storageConsent:true})).data;
    const turnId='retryable-turn-123',path=`/cases/${c.id}`;
    assert.equal((await request(path+'/chat',{version:c.version,turnId,text:'Pension problem',externalConsent:true})).response.status,503);
    c=(await request(path)).data;assert.equal(c.chat[0].status,'failed');assert.equal(c.chat.length,1);
    fail=false;c=(await request(path+'/chat',{version:c.version,turnId,text:'Pension problem',externalConsent:true})).data;
    assert.equal(c.chat[0].status,'completed');assert.equal(c.chat.length,1);assert.equal(attempts,2);
    assert.equal(c.chat[0].reply.researchWarning,'No official source available.');
  }finally{await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}
});

test('voice interruption cancels generation, waits for cleanup and accepts the next message without a stale answer',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'haqvoice-interrupt-'));let first=true,started,aborted=0;
  const ready=new Promise(resolve=>{started=resolve;});
  const services={configured:()=>({}),plan:async(_,signal)=>{
    if(!first)return {topic:'interruption'};first=false;started();
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>{aborted++;const error=new Error('Canceled');error.status=499;reject(error);},{once:true}));
  },research:async()=>({sources:[],warning:null}),answer:async()=>({answer:'Answer to the new message only.',spoken:'New answer.',summary:'New summary.',question:'Next question?',facts:[],claims:[],language:'en-IN'})};
  const server=createApp({directory,services});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/v1`;
  let cookie;
  async function request(path,body,withCookie=cookie){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-HaqVoice-Request':'1',...(withCookie?{cookie:withCookie}:{})},...(body?{body:JSON.stringify(body)}:{})});return {response,data:await response.json()};}
  try{
    const guest=await request('/guest-sessions',{});cookie=guest.response.headers.get('set-cookie').split(';')[0];
    await request('/me',{state:'Andhra Pradesh',language:'en-IN',storageConsent:true});let c=(await request('/cases',{storageConsent:true})).data;
    const path=`/cases/${c.id}`,oldId='interrupted-turn-001';
    const pending=request(path+'/chat',{version:c.version,turnId:oldId,text:'First question',externalConsent:true});await ready;
    const other=await request('/guest-sessions',{},'');const foreign=other.response.headers.get('set-cookie').split(';')[0];
    assert.equal((await request(path+'/chat-cancel',{turnId:oldId},foreign)).response.status,404);assert.equal(aborted,0);
    c=(await request(path+'/chat-cancel',{turnId:oldId})).data;
    assert.equal((await pending).response.status,499);assert.equal(aborted,1);assert.equal(c.chat[0].status,'failed');assert.equal(c.chat[0].reply,undefined);
    c=(await request(path+'/chat',{version:c.version,turnId:'new-voice-turn-002',text:'The corrected question',externalConsent:true})).data;
    assert.equal(c.chat.length,2);assert.equal(c.chat[1].status,'completed');assert.equal(c.chat[0].reply,undefined);assert.equal(c.chat[1].reply.answer,'Answer to the new message only.');
    // A late cancellation of the old turn must not remove the new answer.
    const latest=(await request(path+'/chat-cancel',{turnId:oldId})).data;assert.equal(latest.chat[1].status,'completed');
  }finally{await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}
});

test('non-pension government questions use sanitized searchTerms and state context',async()=>{
  const queries=[];
  const services=createProviders({env:{GEMINI_API_KEY:'fixture-only',FIRECRAWL_API_KEY:'fixture-only'},fetcher:async(url,options={})=>{
    const body=options.body?JSON.parse(options.body):null;
    if(url.endsWith(':generateContent')){
      const properties=body.generationConfig.responseSchema.properties;
      if(properties.topic)return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({topic:'welfare',searchTerms:'ration card new application Private Citizen 123456',needsResearch:true,answer:'',spoken:'',summary:'',question:'',facts:[],claims:[]})}]}}]});
      return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({answer:'Apply through the official portal.',spoken:'Apply through the official portal.',summary:'Use the official portal.',question:'Which district?',facts:[],claims:[{text:'Apply online.',sourceId:'S1',quote:'Apply through the official state portal.'}]})}]}}]});
    }
    if(url.endsWith('/v2/search')){queries.push(body.query);return Response.json({success:true,data:{web:[{url:'https://ap.gov.in/ration',title:'Ration Card Portal'}]}});};
    if(url.endsWith('/v2/scrape'))return Response.json({success:true,data:{markdown:'Apply through the official state portal.',metadata:{title:'Ration Card Portal',sourceURL:body.url}}});
    throw new Error('Unexpected request');
  }});
  const result=await runConversation({services,message:'How do I apply for a new ration card?',profile:{name:'Private Citizen',state:'Telangana',language:'en-IN'},history:[],documents:[],facts:{}});
  assert.equal(result.researchUsed,true);
  assert.match(queries[0],/^Telangana ration card new application \(site:gov\.in OR site:nic\.in\)$/);
  assert.ok(!queries[0].includes('Private Citizen'));
  assert.ok(!queries[0].includes('123456'));
});
