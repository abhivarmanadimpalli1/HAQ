export function rms(samples){let energy=0;for(const sample of samples)energy+=sample*sample;return Math.sqrt(energy/Math.max(samples.length,1));}
export function joinSamples(chunks){const result=new Float32Array(chunks.reduce((sum,c)=>sum+c.length,0));let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;}
export function pcmWav(samples,inputRate,outputRate=16000){
  if(!Number.isFinite(inputRate)||inputRate<8000||inputRate>192000)throw new Error('Unsupported microphone sample rate.');
  const length=Math.max(1,Math.floor(samples.length*outputRate/inputRate));
  const bytes=new ArrayBuffer(44+length*2),view=new DataView(bytes);
  const text=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
  text(0,'RIFF');view.setUint32(4,36+length*2,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,outputRate,true);view.setUint32(28,outputRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,length*2,true);
  const ratio=inputRate/outputRate;
  for(let i=0;i<length;i++){const start=Math.floor(i*ratio),end=Math.min(samples.length,Math.max(start+1,Math.floor((i+1)*ratio)));let value=0;for(let j=start;j<end;j++)value+=samples[j];value/=Math.max(end-start,1);value=Math.max(-1,Math.min(1,Number.isFinite(value)?value:0));view.setInt16(44+i*2,value<0?value*32768:value*32767,true);}
  return new Uint8Array(bytes);
}

export class VoiceActivity{
  constructor({sampleRate=16000,silenceMs=800,startMs=180,minVoicedMs=240,maxMs=24000,minLevel=0.022}={}){Object.assign(this,{sampleRate,silenceMs,startMs,minVoicedMs,maxMs,minLevel});this.noise=0.002;this.reset();}
  reset(){this.active=false;this.frames=[];this.pre=[];this.preMs=0;this.candidateMs=0;this.quietMs=0;this.voicedMs=0;this.durationMs=0;this.speechLevel=0;}
  push(samples,{playback=false}={}){
    const level=rms(samples),ms=samples.length/this.sampleRate*1000;
    // Keep the same minimum gate after speech begins: quieter room voices must
    // count as a pause, rather than extending the user's turn indefinitely.
    const threshold=Math.max(this.minLevel,playback?0.04:0,this.noise*(playback?5.5:3.2),this.active?this.speechLevel*.28:0);
    const voiced=level>threshold;
    if(voiced)this.speechLevel=Math.max(level,this.speechLevel*.99);
    let started=false,utterance=null;
    if(!this.active){
      const copy=samples.slice();
      this.pre.push(copy);this.preMs+=ms;while(this.preMs>360&&this.pre.length>1)this.preMs-=this.pre.shift().length/this.sampleRate*1000;
      if(!voiced){this.candidateMs=0;this.noise=this.noise*.97+Math.min(level,0.012)*.03;}
      else this.candidateMs+=ms;
      if(this.candidateMs>=(playback?300:this.startMs)){this.active=true;started=true;this.frames=this.pre.slice();this.durationMs=this.preMs;this.voicedMs=this.candidateMs;this.quietMs=0;}
    }else{
      this.frames.push(samples.slice());this.durationMs+=ms;
      if(voiced){this.voicedMs+=ms;this.quietMs=0;}else this.quietMs+=ms;
      if(this.quietMs>=this.silenceMs||this.durationMs>=this.maxMs){
        if(this.voicedMs>=this.minVoicedMs)utterance=joinSamples(this.frames);
        this.reset();
      }
    }
    return {level,started,utterance,voiced:this.active};
  }
}
