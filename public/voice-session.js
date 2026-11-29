import { VoiceActivity,pcmWav } from './voice-audio.js';

export function createVoiceSession({getLanguage,onState=()=>{},onLevel=()=>{},onSpeechStart=()=>{},onTranscript=()=>{},onActive=()=>{},onDevices=()=>{},fetcher=fetch}={}){
  let context,stream,source,filter,node,detector,active=false,starting=false,destroyed=false,epoch=0,sequence=0,request=null,playback=false,level=0,lastSignal=0,minLevel=0.008;
  let currentState='idle',currentMessage='Tap Start voice, then speak naturally.',hadSignal=false;
  function state(name,message){if(currentState===name&&currentMessage===message)return;currentState=name;currentMessage=message;onState(name,message);}
  function stop({silent=false}={}){
    epoch++;request?.abort();request=null;active=false;starting=false;
    if(node){node.port.onmessage=null;node.disconnect();node=null;}source?.disconnect();filter?.disconnect();source=null;filter=null;
    stream?.getTracks().forEach(track=>track.stop());stream=null;context?.close().catch(()=>{});context=null;detector=null;level=0;onLevel(0);onActive(false);
    if(!silent)state('idle','Voice is off. Tap Start voice to continue.');
  }
  async function sendAudio(samples,rate,utterance,run){
    request?.abort();const controller=new AbortController();request=controller;
    state('transcribing','Sending your message…');
    try{
      const wav=pcmWav(samples,rate);let binary='';for(let i=0;i<wav.length;i+=8192)binary+=String.fromCharCode(...wav.subarray(i,i+8192));
      const response=await fetcher('/api/v1/speech/transcribe',{method:'POST',headers:{'Content-Type':'application/json','X-HaqVoice-Request':'1'},body:JSON.stringify({audio:btoa(binary),mime:'audio/wav',language:getLanguage(),externalConsent:true}),signal:controller.signal});
      const result=await response.json();if(!response.ok){const error=new Error(result.error?.message||'Speech recognition failed.');error.code=result.error?.code;throw error;}
      if(!active||destroyed||run!==epoch||utterance!==sequence)return;
      request=null;state('listening','Speech recognized. Preparing your answer.');onTranscript({text:result.transcript,sequence:utterance});
    }catch(error){
      if(!active||destroyed||run!==epoch||utterance!==sequence||error.name==='AbortError')return;
      if(error.code==='NO_SPEECH'){state('listening','I did not catch that. Please speak again, a little closer to the microphone.');return;}
      stop({silent:true});state('error',error.message);
    }finally{if(request===controller)request=null;}
  }
  async function start(deviceId){
    if(active||starting||destroyed)return;
    if(!navigator.mediaDevices?.getUserMedia){state('error','Microphone access is unavailable. Open the localhost address in Chrome, or use Type instead.');return;}
    starting=true;const run=++epoch;state('requesting_permission','Allow microphone access to start your conversation.');
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      try{context=new Audio({sampleRate:16000});}catch{context=new Audio();}
      await context.resume();
      const captured=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:false,...(deviceId?{deviceId:{exact:deviceId}}:{})}});
      if(run!==epoch||destroyed){captured.getTracks().forEach(track=>track.stop());return;}
      stream=captured;
      if(!context.audioWorklet)throw new Error('This browser does not support continuous voice. Use a current Chrome version or Type instead.');
      await context.audioWorklet.addModule('/voice-processor.js');
      if(run!==epoch||destroyed)return;
      source=context.createMediaStreamSource(stream);filter=context.createBiquadFilter();filter.type='highpass';filter.frequency.value=120;
      node=new AudioWorkletNode(context,'haqvoice-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      detector=new VoiceActivity({sampleRate:context.sampleRate,minLevel});source.connect(filter);filter.connect(node);node.connect(context.destination);
      active=true;starting=false;hadSignal=false;lastSignal=performance.now();onActive(true);state('listening','Listening for a nearby voice. Pause to send automatically.');
      navigator.mediaDevices.enumerateDevices().then(devices=>{if(run===epoch&&active)onDevices(devices.filter(d=>d.kind==='audioinput'));}).catch(()=>{});
      node.port.onmessage=event=>{
        if(!active||run!==epoch)return;
        const result=detector.push(event.data,{playback});
        const target=Math.min(1,result.level*28);level=target>level?level*.3+target*.7:level*.7+target*.3;onLevel(level);
        if(result.level>0.003){lastSignal=performance.now();hadSignal=true;}
        else if(!hadSignal&&performance.now()-lastSignal>10000&&currentState==='listening')state('listening','No microphone signal yet. Check Microphone settings below, then speak.');
        if(result.started){sequence++;request?.abort();request=null;state('listening','Hearing you…');onSpeechStart({sequence});}
        if(result.utterance){const current=sequence;sendAudio(result.utterance,context.sampleRate,current,run);}
      };
    }catch(error){if(run!==epoch||destroyed)return;stop({silent:true});state('error',error.name==='NotAllowedError'?'Microphone permission was denied. Allow it from the browser address bar, or use Type instead.':error.name==='NotFoundError'?'No microphone was found. Connect a microphone or use Type instead.':error.message);}
  }
  return {start,stop,setSensitivity(value){const selected=Number(value);if(![0.0035,0.008,0.022].includes(selected))return;minLevel=selected;if(detector){detector.minLevel=selected;detector.noise=0.002;}},isActive:()=>active||starting,snapshot:()=>({state:currentState,message:currentMessage,active:active||starting,level,minLevel}),setReplyStatus(message){if(!detector?.active&&!request){const stage=/researching/i.test(message)?'researching':/thinking|preparing.*answer|checking whether/i.test(message)?'thinking':/speaking/i.test(message)?'speaking':/failed|unavailable|could not|denied|HTTP|configuration needed/i.test(message)?'error':active?'listening':'idle';state(stage,message);}},setPlayback(value){playback=Boolean(value);if(active&&!detector?.active)state(playback?'speaking':'listening',playback?'Speaking. You can interrupt by talking.':'Listening. Pause when you finish to send your message.');},destroy(){destroyed=true;stop({silent:true});}};
}
