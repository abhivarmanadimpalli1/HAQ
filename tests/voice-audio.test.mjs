import test from 'node:test';
import assert from 'node:assert/strict';
import {VoiceActivity,pcmWav,rms} from '../public/voice-audio.js';

function tone({rate=16000,ms=100,amplitude=.1}={}){return Float32Array.from({length:rate*ms/1000},(_,i)=>Math.sin(2*Math.PI*220*i/rate)*amplitude);}
function silence(ms=100){return new Float32Array(16000*ms/1000);}
test('a natural pause automatically ends each utterance; silence alone never sends a message',()=>{
  const detector=new VoiceActivity();let starts=0;const utterances=[];
  function feed(blocks){for(const samples of blocks){const result=detector.push(samples);if(result.started)starts++;if(result.utterance)utterances.push(result.utterance);}}
  feed(Array.from({length:40},()=>silence()));assert.equal(starts,0);assert.equal(utterances.length,0);
  feed(Array.from({length:6},()=>tone()));feed(Array.from({length:4},()=>silence()));assert.equal(utterances.length,0,'a short pause stays inside the same sentence');
  feed(Array.from({length:5},()=>tone()));feed(Array.from({length:11},()=>silence()));assert.equal(starts,1);assert.equal(utterances.length,1);assert.ok(rms(utterances[0])>.01);
  feed(Array.from({length:6},()=>tone()));feed(Array.from({length:11},()=>silence()));assert.equal(starts,2);assert.equal(utterances.length,2);
});
test('a brief click and low background noise do not create voice messages',()=>{
  const detector=new VoiceActivity();const outputs=[];
  for(const samples of [tone({ms:64}),...Array.from({length:40},()=>tone({amplitude:.02}))]){const result=detector.push(samples);if(result.utterance)outputs.push(result.utterance);}
  assert.equal(outputs.length,0);
});

test('quieter background speech ends a loud turn and cannot start a second turn',()=>{
  const detector=new VoiceActivity();let starts=0,sends=0;
  for(const block of [...Array.from({length:10},()=>tone({amplitude:.14})),...Array.from({length:50},()=>tone({amplitude:.025}))]){
    const result=detector.push(block);if(result.started)starts++;if(result.utterance)sends++;
  }
  assert.equal(sends,1,'a quiet background voice counts as a pause');
  assert.equal(starts,1,'background speech cannot cancel the pending transcription');
});
test('barge-in rejects low playback spill but detects sustained user speech',()=>{
  const detector=new VoiceActivity();let starts=0;
  for(let i=0;i<20;i++)if(detector.push(tone({amplitude:.012}),{playback:true}).started)starts++;
  assert.equal(starts,0);
  for(let i=0;i<6;i++)if(detector.push(tone({amplitude:.12}),{playback:true}).started)starts++;
  assert.equal(starts,1);
});
test('captured speech is encoded as nonempty mono 16 kHz 16-bit PCM WAV',()=>{
  const audio=pcmWav(tone({rate:48000,ms:1000}),48000);const view=new DataView(audio.buffer);
  assert.equal(new TextDecoder().decode(audio.subarray(0,4)),'RIFF');assert.equal(new TextDecoder().decode(audio.subarray(8,12)),'WAVE');
  assert.equal(view.getUint16(20,true),1);assert.equal(view.getUint16(22,true),1);assert.equal(view.getUint32(24,true),16000);assert.equal(view.getUint16(34,true),16);
  assert.equal(audio.length,32044);assert.equal(view.getUint32(40,true),32000);
  assert.ok(Array.from({length:16000},(_,i)=>view.getInt16(44+i*2,true)).some(sample=>Math.abs(sample)>2000));
});
test('long speech is split before the provider REST duration limit',()=>{
  const detector=new VoiceActivity();let emitted;
  for(let i=0;i<250;i++){const result=detector.push(tone());if(result.utterance){emitted=result.utterance;break;}}
  assert.ok(emitted);assert.ok(emitted.length/16000<=24.2);assert.ok(emitted.length/16000<30);
});
