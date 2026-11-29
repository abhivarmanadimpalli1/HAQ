import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fault,event } from './domain.mjs';
import { runConversation } from './conversation.mjs';

export async function liveRoutes({req,res,parts,body,c,token,store,services,send,activeTurns,directory}){
  function cancellation(){const controller=new AbortController();res.on('close',()=>{if(!res.writableEnded)controller.abort();});return controller;}
  if(req.method==='GET'&&parts[4]==='chat-status'){
    const active=activeTurns.get(c.id);
    send(200,{turnId:active?.turnId||null,stage:active?.stage||'idle'});return true;
  }
  if(req.method==='POST'&&parts[4]==='chat-cancel'){
    const active=activeTurns.get(c.id);
    if(active&&(!body.turnId||body.turnId===active.turnId)){active.controller.abort();await active.done;}
    send(200,store.get(c.id,token));return true;
  }
  if(req.method==='POST'&&parts[4]==='chat'){
    if(body.externalConsent!==true)fault('AI_CONSENT_REQUIRED','Consent to AI processing and official-source research is required.');
    if(typeof body.text!=='string'||!body.text.trim()||body.text.length>4000||typeof body.turnId!=='string'||!/^[a-zA-Z0-9_-]{8,100}$/.test(body.turnId))fault('INVALID_MESSAGE','Enter a message up to 4,000 characters.');
    const profile=store.profile(token);if(!profile)fault('PROFILE_REQUIRED','Choose your state and language first.');
    c.chat ||= [];
    let existing=c.chat.find(turn=>turn.id===body.turnId);
    if(existing?.status==='completed'){send(200,c);return true;}
    if(activeTurns.has(c.id))fault('TURN_IN_PROGRESS','A reply is already being prepared. Wait or cancel it first.',409);
    if(c.chat.length>=40&&!existing)fault('CONVERSATION_LIMIT','Start a new case to continue.',429);
    if(!Number.isInteger(body.version)||body.version!==c.version)fault('STALE_VERSION','This conversation changed. Reload and retry.',409);
    const controller=cancellation(),signal=AbortSignal.any([controller.signal,AbortSignal.timeout(150000)]);
    let complete;const done=new Promise(resolve=>{complete=resolve;});
    const active={controller,done,turnId:body.turnId,stage:'thinking'};
    activeTurns.set(c.id,active);
    try{
      if(!existing){existing={id:body.turnId,role:'user',text:body.text.trim(),status:'processing',at:new Date().toISOString()};c.chat.push(existing);}
      else if(existing.text!==body.text.trim())fault('TURN_ID_REUSED','Retry identifiers cannot be used for a different message.',409);
      existing.status='processing';delete existing.error;
      const version=c.version++;c.aiConsent={at:new Date().toISOString(),providers:['Gemini','Firecrawl'],notice:'ai-processing-v1'};
      if(!store.save(c,token,version))fault('STALE_VERSION','The case changed. Reload.',409);
      const reply=await runConversation({services,message:existing.text,profile,history:c.chat.filter(t=>t.id!==existing.id).flatMap(t=>[{role:'user',text:t.text},...(t.reply?[{role:'assistant',text:t.reply.answer}]:[])]),documents:c.documents,facts:c.facts,signal,onProgress:stage=>{active.stage=stage;}});
      if(signal.aborted)fault('CANCELED','Request canceled.',499);
      const latest=store.get(c.id,token);if(!latest)fault('NOT_FOUND','Case no longer exists.',404);
      if(latest.version!==c.version)fault('STALE_VERSION','Case details changed while preparing the answer. Reload and retry.',409);
      const saved=latest.chat.find(t=>t.id===body.turnId);saved.status='completed';saved.reply=reply;
      latest.proposedFacts=reply.facts;const old=latest.version++;event(latest,'AI reply saved','Answer and source references saved. No official submission made.');
      if(!store.save(latest,token,old))fault('STALE_VERSION','The case changed. Reload.',409);
      send(200,latest);return true;
    }catch(error){
      const latest=store.get(c.id,token);if(latest){const saved=latest.chat?.find(t=>t.id===body.turnId);if(saved?.status==='processing'){saved.status='failed';saved.error=signal.aborted?'Interrupted by a new voice turn.':error.status?error.message:'Reply preparation failed. Please retry.';const old=latest.version++;store.save(latest,token,old);}}
      throw error;
    }finally{activeTurns.delete(c.id);complete();}
  }
  if(req.method==='POST'&&parts[4]==='speak'){
    if(body.externalConsent!==true)fault('SPEECH_CONSENT_REQUIRED','Consent to sending the reply to Sarvam is required.');
    const reply=c.chat?.find(t=>t.id===body.turnId&&t.status==='completed')?.reply;if(!reply)fault('NOT_FOUND','Saved reply not found.',404);
    send(200,await services.speak(reply.spoken,reply.language,cancellation().signal));return true;
  }
  if(req.method==='GET'&&parts[4]==='summary'){
    const reply=[...(c.chat||[])].reverse().find(t=>t.reply)?.reply;if(!reply)fault('NOT_FOUND','No saved summary yet.',404);
    const text=`HaqVoice — AI-generated summary, not an official document\n\n${reply.summary}\n\n${reply.question}\n\nSources\n${reply.sources.map(s=>`${s.id}. ${s.title}\n${s.url}\nRetrieved: ${s.retrievedAt}; publication: ${s.publishedAt||'not stated'}`).join('\n\n')}`;
    send(200,text,{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':`attachment; filename="HaqVoice-summary-${c.id.slice(0,8)}.txt"`});return true;
  }
  if(req.method==='POST'&&parts[4]==='documents'&&parts[5]&&parts[6]==='analyze'){
    if(body.externalConsent!==true)fault('DOCUMENT_CONSENT_REQUIRED','Consent to sending this document to Gemini is required.');
    if(body.version!==c.version)fault('STALE_VERSION','The case changed. Reload before analyzing.',409);
    const document=c.documents.find(d=>d.id===parts[5]);if(!document)fault('NOT_FOUND','Document not found.',404);
    const bytes=await readFile(resolve(directory,'quarantine',document.id));
    const mime=bytes.subarray(0,5).toString()==='%PDF-'?'application/pdf':bytes[0]===137?'image/png':'image/jpeg';
    const controller=cancellation();
    const analysis=await services.extract(bytes,mime,store.profile(token)?.language||'en-IN',controller.signal);
    if(controller.signal.aborted)fault('CANCELED','Document analysis canceled.',499);
    const latest=store.get(c.id,token);if(!latest)fault('NOT_FOUND','Case no longer exists.',404);
    if(latest.version!==c.version)fault('STALE_VERSION','Case changed during analysis. Reload and retry.',409);
    latest.documents.find(d=>d.id===document.id).analysis=analysis;
    latest.draft=null;latest.plan=null;const old=latest.version++;event(latest,'Document text extracted','Gemini extraction saved for citizen review. Authenticity remains unverified.');
    if(!store.save(latest,token,old))fault('STALE_VERSION','The case changed. Reload.',409);
    send(200,latest);return true;
  }
  return false;
}
