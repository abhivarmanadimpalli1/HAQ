import { createReadStream, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { readFile } from 'node:fs/promises';
import { SarvamAIClient } from 'sarvamai';

// Load .env
let env = process.env;
if (existsSync('.env')) {
  env = Object.assign({}, env, parseEnv(await readFile('.env', 'utf8')));
}

const key = env.SARVAM_API_KEY;
if (!key) {
  console.error('Error: SARVAM_API_KEY is not set in .env');
  process.exit(1);
}

const client = new SarvamAIClient({ apiSubscriptionKey: key });

console.log('--- 1. Testing Sarvam Speech-to-Text (saaras:v4) ---');
const audioPath = resolve('fixtures/synthetic-pension.wav');
if (!existsSync(audioPath)) {
  console.error(`Audio fixture not found: ${audioPath}`);
} else {
  try {
    const sttResult = await client.speechToText.transcribe({
      file: createReadStream(audioPath),
      model: env.SARVAM_STT_MODEL || 'saaras:v4',
      mode: 'transcribe',
    });
    console.log('STT Success!');
    console.log('Transcript:', sttResult.transcript);
  } catch (err) {
    console.error('STT Error:', err.message || err);
  }
}

console.log('\n--- 2. Testing Sarvam Text-to-Speech (bulbul:v3) ---');
try {
  const ttsResponse = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'api-subscription-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: 'నమస్కారం, హక్ వాయిస్ కి స్వాగతం. మీ హక్కులు మీ బలం.',
      language_code: 'te-IN',
      model: 'bulbul:v3',
      speaker: 'kavya',
    }),
  });

  if (ttsResponse.ok) {
    const ttsData = await ttsResponse.json();
    if (ttsData.audios && ttsData.audios[0]) {
      const outPath = resolve('fixtures/welcome-output.wav');
      writeFileSync(outPath, Buffer.from(ttsData.audios[0], 'base64'));
      console.log('TTS Success!');
      console.log(`Audio saved to: ${outPath} (${Buffer.from(ttsData.audios[0], 'base64').length} bytes)`);
    }
  } else {
    console.error(`TTS HTTP ${ttsResponse.status}:`, await ttsResponse.text());
  }
} catch (err) {
  console.error('TTS Error:', err.message || err);
}
