#!/usr/bin/env node
// Voice audition: node scripts/audition.mjs "text" <voiceId>:<label> [...]   (needs ELEVENLABS_API_KEY in env)
// Writes out/auditions/<label>.mp3 with Eleven v4. A few hundred characters per run.
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(resolve(root, '.env'))) process.loadEnvFile?.(resolve(root, '.env'));
const [text, ...voices] = process.argv.slice(2);
const key = process.env.ELEVENLABS_API_KEY;
if (!key || !text || !voices.length) throw new Error('usage: ELEVENLABS_API_KEY=... node scripts/audition.mjs "text" id:label ...');
const out = resolve(root, 'out/auditions');
mkdirSync(out, {recursive: true});
for (const v of voices) {
  const [id, label] = v.split(':');
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {'xi-api-key': key, 'content-type': 'application/json'},
    body: JSON.stringify({text, model_id: 'eleven_v4'}),
  });
  if (!res.ok) throw new Error(`${label}: ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  writeFileSync(resolve(out, `${label}.mp3`), Buffer.from(await res.arrayBuffer()));
  console.log('wrote', `out/auditions/${label}.mp3`);
}
