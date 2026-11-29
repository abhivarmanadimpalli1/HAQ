import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceSession} from '../public/voice-session.js';

test('worklet capture sends on a pause and quiet room speech does not cancel transcription',async()=>{
  const originalWindow=globalThis.window,originalNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator'),originalNode=globalThis.AudioWorkletNode;
  let capture,resolveResponse,posted,trackStopped=false;
  const connected={connect(){},disconnect(){}};
  class Context{
    sampleRate=16000;destination={};audioWorklet={async addModule(){}};
    async resume(){} async close(){}
    createMediaStreamSource(){return connected;}
    createBiquadFilter(){return {...connected,frequency:{value:0}};}
  }
  globalThis.window={AudioContext:Context};
  globalThis.AudioWorkletNode=class{port={onmessage:null};constructor(){capture=this;}connect(){}disconnect(){}};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{
    async getUserMedia(options){assert.equal(options.audio.autoGainControl,false);return {getTracks:()=>[{stop(){trackStopped=true;}}]};},
    async enumerateDevices(){return [];}
  }}});
  const starts=[],transcripts=[];
  const session=createVoiceSession({getLanguage:()=> 'te-IN',onSpeechStart:turn=>starts.push(turn),onTranscript:turn=>transcripts.push(turn),fetcher:async(url,options)=>{
    posted={url,options,body:JSON.parse(options.body)};
    return new Promise(resolve=>{resolveResponse=resolve;});
  }});
  const tone=amplitude=>Float32Array.from({length:1600},(_,i)=>Math.sin(2*Math.PI*220*i/16000)*amplitude);
  try{
    session.setSensitivity(0.022);
    await session.start();
    for(let i=0;i<10;i++)capture.port.onmessage({data:tone(.14)});
    for(let i=0;i<35;i++)capture.port.onmessage({data:tone(.025)});
    assert.equal(starts.length,1);
    assert.equal(posted.url,'/api/v1/speech/transcribe');
    assert.equal(posted.body.mime,'audio/wav');
    assert.equal(posted.body.language,'te-IN');
    assert.equal(posted.options.signal.aborted,false);
    assert.equal(Buffer.from(posted.body.audio,'base64').toString('ascii',0,4),'RIFF');
    resolveResponse({ok:true,json:async()=>({transcript:'Synthetic voice test'})});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(transcripts,[{text:'Synthetic voice test',sequence:1}]);
    assert.equal(session.isActive(),true,'microphone stays active after sending');
    session.setPlayback(true);
    for(let i=0;i<10;i++)capture.port.onmessage({data:tone(.14)});
    assert.equal(starts.length,2,'speaking during playback signals an interruption');
    session.setPlayback(false);
    for(let i=0;i<10;i++)capture.port.onmessage({data:tone(0)});
    resolveResponse({ok:true,json:async()=>({transcript:'Second automatic turn'})});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(transcripts[1],{text:'Second automatic turn',sequence:2});
    assert.equal(session.isActive(),true,'no restart is required between turns');
    session.setSensitivity(0.008);
    for(let i=0;i<10;i++)capture.port.onmessage({data:tone(.014)});
    for(let i=0;i<10;i++)capture.port.onmessage({data:tone(0)});
    resolveResponse({ok:true,json:async()=>({transcript:'Normal microphone level'})});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(transcripts.at(-1).text,'Normal microphone level','normal speech below the old gate must auto-send');
    for(let attempt=0;attempt<4;attempt++){
      for(let i=0;i<10;i++)capture.port.onmessage({data:tone(.14)});
      for(let i=0;i<10;i++)capture.port.onmessage({data:tone(0)});
      resolveResponse({ok:false,json:async()=>({error:{code:'NO_SPEECH',message:'No clear speech'}})});
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(session.isActive(),true,'unrecognized speech must not end the call');
    }
  }finally{
    session.destroy();assert.equal(trackStopped,true);
    globalThis.window=originalWindow;globalThis.AudioWorkletNode=originalNode;
    if(originalNavigator)Object.defineProperty(globalThis,'navigator',originalNavigator);else delete globalThis.navigator;
  }
});
