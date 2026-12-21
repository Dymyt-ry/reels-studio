#!/usr/bin/env node
// Voice first, timings second.
//   1. one TTS clip per beat: ElevenLabs /with-timestamps (exact char-level timings) when episode.tts is set,
//      otherwise macOS `say` (offline fallback, estimated word timings)
//   2. measure each clip -> scene lengths in frames (never guessed by eye)
//   3. word timings inside a line = proportional to characters (+ pause weight on punctuation)
//   4. procedural SFX library (ffmpeg, no assets, no keys) + drone bed, sidechain-ducked
//   5. master mixed to -14 LUFS  ->  public/audio/master.wav
// Outputs: src/generated/<id>.timeline.json, public/audio/master.wav
import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// optional local .env (gitignored); a variable already set in the environment always wins
if (existsSync(join(root, '.env'))) process.loadEnvFile?.(join(root, '.env'));
const epPath = resolve(root, process.argv[2] ?? 'episodes/ep01.json');
const offline = process.argv.includes('--say'); // no API: macOS `say` voice, estimated word timings
const ep = JSON.parse(readFileSync(epPath, 'utf8'));
const fps = ep.fps ?? 30;

const work = join(root, 'build/audio');
const sfxDir = join(root, 'assets/sfx');
const outAudio = join(root, 'public/audio');
const genDir = join(root, 'src/generated');
for (const d of [work, sfxDir, outAudio, genDir]) mkdirSync(d, {recursive: true});

const run = (cmd, args) => execFileSync(cmd, args, {stdio: ['ignore', 'pipe', 'pipe']}).toString();
const ff = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args]);
const duration = (file) =>
  parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());

// ---------------------------------------------------------------- SFX library
// Generated once, reused across episodes (library-first, like the reference repo).
const sfxDefs = {
  // name: [lavfi source, optional audio filter]
  whoosh: ['anoisesrc=d=0.55:c=pink:a=0.7', 'highpass=f=450,lowpass=f=5200,afade=t=in:d=0.18:curve=qsin,afade=t=out:st=0.2:d=0.35:curve=exp'],
  pop: ["aevalsrc='sin(2*PI*(380+1100*exp(-t*45))*t)*exp(-t*26)*0.9':d=0.2:s=44100", null],
  ding: ["aevalsrc='(sin(2*PI*1318*t)+0.5*sin(2*PI*1976*t))*exp(-t*8)*0.55':d=0.7:s=44100", null],
  thud: ["aevalsrc='sin(2*PI*(62+70*exp(-t*28))*t)*exp(-t*14)*1.0':d=0.4:s=44100", 'lowpass=f=420'],
  tick: ["aevalsrc='sin(2*PI*2400*t)*exp(-t*170)*0.8':d=0.06:s=44100", null],
  beep: ["aevalsrc='sin(2*PI*1760*t)*0.5*between(t,0,0.16)':d=0.2:s=44100", 'afade=t=out:st=0.14:d=0.05'],
  riser: ['anoisesrc=d=1.8:c=white:a=0.6', 'highpass=f=900,lowpass=f=7000,afade=t=in:d=1.7:curve=exp,afade=t=out:st=1.7:d=0.1'],
  // bouncy D-phrygian pentatonic arpeggio (100 bpm eighths) + bass, for the 3D explainers
  pluck: [
    "aevalsrc='st(0,mod(t,0.3));st(1,mod(floor(t/0.3),8));st(2,293.66*eq(ld(1),0)+369.99*eq(ld(1),1)+440*eq(ld(1),2)+369.99*eq(ld(1),3)+311.13*eq(ld(1),4)+369.99*eq(ld(1),5)+392*eq(ld(1),6)+369.99*eq(ld(1),7));st(3,if(lt(mod(t,4.8),2.4),73.42,98));(0.55*(sin(2*PI*ld(2)*ld(0))+0.4*sin(4*PI*ld(2)*ld(0)))*exp(-9*ld(0))+0.5*sin(2*PI*ld(3)*mod(t,0.6))*exp(-3*mod(t,0.6)))*0.5':d=60:s=44100",
    'lowpass=f=3200',
  ],
  drone: ["aevalsrc='0.5*sin(2*PI*55*t)+0.35*sin(2*PI*58.4*t)+0.18*sin(2*PI*82.4*t)':d=60:s=44100", 'lowpass=f=360,tremolo=f=0.22:d=0.45'],
};
for (const [name, [src, filt]] of Object.entries(sfxDefs)) {
  const file = join(sfxDir, `${name}.wav`);
  if (existsSync(file)) continue;
  const lavfi = ['-f', 'lavfi', '-i', src];
  ff(...lavfi, ...(filt ? ['-af', filt] : []), '-ar', '44100', '-ac', '1', file);
  console.log('sfx  +', name);
}

// ---------------------------------------------------------------- voice
const tts = offline ? {provider: 'say'} : ep.tts ?? {provider: 'say'};
const sayVoice = ep.voice ?? (ep.lang === 'cs' ? 'Zuzana' : 'Samantha');
const stats = {requested: 0, cached: 0, chars: 0};

function say(text, wavOut) {
  const aiff = wavOut.replace(/\.wav$/, '.aiff');
  run('say', ['-v', sayVoice, '-r', String(ep.rate ?? 175), '-o', aiff, '--', text]);
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse';
  ff('-i', aiff, '-af', trim, '-ar', '44100', '-ac', '1', wavOut);
  return {alignment: null};
}

// ElevenLabs needs ELEVENLABS_API_KEY in the environment. It is never read from or written to the repo.
async function elevenlabs(text, wavOut) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set (environment or .env). Offline alternative on macOS: add --say');
  const cacheDir = join(work, 'cache');
  mkdirSync(cacheDir, {recursive: true});
  const h = createHash('sha1').update(JSON.stringify([tts.model, tts.voiceId, ep.lang, tts.voice_settings ?? null, text])).digest('hex').slice(0, 16);
  const mp3 = join(cacheDir, `${h}.mp3`);
  const meta = join(cacheDir, `${h}.json`);
  if (existsSync(mp3) && existsSync(meta)) {
    stats.cached++;
  } else {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${tts.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {'xi-api-key': key, 'content-type': 'application/json'},
      body: JSON.stringify({
        text,
        model_id: tts.model,
        ...(ep.lang ? {language_code: ep.lang} : {}),
        ...(tts.voice_settings ? {voice_settings: tts.voice_settings} : {}),
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = await res.json();
    writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
    writeFileSync(meta, JSON.stringify({alignment: j.alignment ?? null}));
    stats.requested++;
    stats.chars += text.length;
  }
  const {alignment} = JSON.parse(readFileSync(meta, 'utf8'));
  const lastEnd = alignment ? Math.max(...alignment.character_end_times_seconds) : null;
  ff('-i', mp3, ...(lastEnd ? ['-t', String(lastEnd + 0.12)] : []), '-ar', '44100', '-ac', '1', wavOut);
  return {alignment};
}

const synthesize = (text, wavOut) => (tts.provider === 'elevenlabs' ? elevenlabs(text, wavOut) : say(text, wavOut));

/** Exact word times from ElevenLabs character alignment; null if the characters do not line up. */
function timesFromAlignment(toks, al) {
  if (!al) return null;
  const idx = al.characters.map((c, i) => (c.trim() ? i : -1)).filter((i) => i >= 0);
  if (idx.length !== toks.reduce((a, t) => a + [...t].length, 0)) return null;
  let p = 0;
  return toks.map((t) => {
    const n = [...t].length;
    const first = idx[p];
    const last = idx[p + n - 1];
    p += n;
    return [al.character_start_times_seconds[first], al.character_end_times_seconds[last]];
  });
}

const clean = (w) => w.replace(/[^\p{L}\p{N}']/gu, '').toLowerCase();
const isEnd = (w) => /[.!?…]$/.test(w);
const weight = (w) => {
  let n = clean(w).length || 1;
  if (/[,;:]$/.test(w)) n += 2;
  return n;
};

// Real pauses inside a clip (clips are already trimmed, so every silence is internal).
function pauses(wav, voiceDur) {
  const out = spawnSync('ffmpeg', ['-nostats', '-i', wav, '-af', 'silencedetect=n=-38dB:d=0.06', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const starts = [...out.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...out.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  return starts.map((st, i) => ({s: st, e: ends[i] ?? voiceDur})).filter((x) => x.s > 0.12 && x.e < voiceDur - 0.05);
}

/**
 * Word timings (seconds from voice start). Sentence boundaries are anchored on the measured pauses;
 * inside a sentence words are spread by character weight. (Swap for whisper.cpp / ElevenLabs
 * timestamps when you need true per-word alignment.)
 */
function alignWords(toks, wav, voiceDur) {
  const sentences = [];
  let cur = [];
  for (const t of toks) {
    cur.push(t);
    if (isEnd(t)) (sentences.push(cur), (cur = []));
  }
  if (cur.length) sentences.push(cur);
  const need = sentences.length - 1;
  let segs = [[0, voiceDur]];
  if (need > 0) {
    const ps = pauses(wav, voiceDur);
    if (ps.length >= need) {
      const pick = [...ps].sort((a, b) => b.e - b.s - (a.e - a.s)).slice(0, need).sort((a, b) => a.s - b.s);
      segs = sentences.map((_, k) => [k === 0 ? 0 : pick[k - 1].e, k === need ? voiceDur : pick[k].s]);
    } else {
      // fall back: whole clip, proportional, with a pause weight on sentence ends
      segs = null;
    }
  }
  const out = [];
  if (!segs) {
    const w = (t) => weight(t) + (isEnd(t) ? 3 : 0);
    const sum = toks.reduce((a, t) => a + w(t), 0);
    let acc = 0;
    for (const t of toks) {
      const s = (acc / sum) * voiceDur;
      acc += w(t);
      out.push([s, (acc / sum) * voiceDur]);
    }
    return out;
  }
  sentences.forEach((sent, k) => {
    const [a, b] = segs[k];
    const sum = sent.reduce((x, t) => x + weight(t), 0);
    let acc = 0;
    for (const t of sent) {
      const s = a + (acc / sum) * (b - a);
      acc += weight(t);
      out.push([s, a + (acc / sum) * (b - a)]);
    }
  });
  return out;
}

let cursor = 0; // seconds
const beats = [];
for (const [i, b] of ep.beats.entries()) {
  const wav = join(work, `line-${String(i).padStart(2, '0')}.wav`);
  const syn = await synthesize(b.text, wav);
  const voiceDur = duration(wav);
  const lead = b.lead ?? 0.08;
  const pad = b.pad ?? 0.3;
  const total = lead + voiceDur + pad;

  const toks = b.text.split(/\s+/).filter(Boolean);
  const kws = new Set((b.keywords ?? []).map((k) => k.toLowerCase()));
  const exact = timesFromAlignment(toks, syn.alignment);
  if (!exact && tts.provider === 'elevenlabs') console.warn(`WARN beat "${b.id}": alignment did not match the text, word timings are estimated`);
  const times = exact ?? alignWords(toks, wav, voiceDur);
  // karaoke without flicker: a word stays active until the next one starts when the gap is tiny
  for (let k = 0; k < times.length - 1; k++) if (times[k + 1][0] - times[k][1] < 0.25) times[k][1] = times[k + 1][0];
  const words = toks.map((t, k) => ({
    text: t,
    startF: Math.round((cursor + lead + times[k][0]) * fps),
    endF: Math.round((cursor + lead + times[k][1]) * fps),
    kw: kws.has(clean(t)),
  }));

  // cues anchored to a spoken word survive a change of voice
  const wordMs = (w) => {
    const k = toks.findIndex((t) => clean(t) === w.toLowerCase());
    if (k < 0) throw new Error(`atWord "${w}" not found in beat "${b.id}"`);
    return Math.round((lead + times[k][0]) * 1000);
  };
  const sfxMs = (b.sfx ?? []).map((s) => ({
    clip: s.clip,
    gain: s.gain ?? -8,
    ms: s.atWord ? wordMs(s.atWord) + (s.offsetMs ?? 0) : s.at === 'start' || s.at === undefined ? 0 : s.at,
  }));
  const hudAtMs = b.hudAtWord ? wordMs(b.hudAtWord) : b.hudAtMs;
  // 3D scenes: overlay cues (callouts, pops, counters, rulers) anchor to spoken words too
  const over = b.scene.over?.map((o) => ({...o, atMs: (o.atWord ? wordMs(o.atWord) : o.atMs ?? 0) + (o.offsetMs ?? 0)}));
  for (const o of over ?? []) if (o.sfx) sfxMs.push({clip: o.sfx, gain: o.sfxGain ?? -8, ms: o.atMs});
  beats.push({
    ...b,
    ...(over ? {scene: {...b.scene, over}} : {}),
    wav,
    startSec: cursor,
    leadSec: lead,
    voiceSec: voiceDur,
    sfxMs,
    hudAtMs,
    startF: Math.round(cursor * fps),
    durF: Math.round((cursor + total) * fps) - Math.round(cursor * fps),
    words,
  });
  cursor += total;
}
const totalF = Math.round(cursor * fps);

// ---------------------------------------------------------------- SFX events
const events = [];
for (const b of beats) {
  for (const s of b.sfxMs) events.push({clip: s.clip, t: b.startSec + s.ms / 1000, gain: s.gain});
  for (const m of b.scene.chat?.messages ?? []) {
    if (m.atMs >= 0) events.push({clip: m.me ? 'pop' : 'ding', t: b.startSec + m.atMs / 1000, gain: -8});
  }
}

// ---------------------------------------------------------------- mix
const inputs = [];
const chains = [];
const voiceLabels = [];
const sfxLabels = [];
const addInput = (file) => {
  inputs.push('-i', file);
  return inputs.length / 2 - 1;
};
for (const b of beats) {
  const idx = addInput(b.wav);
  const ms = Math.round((b.startSec + b.leadSec) * 1000);
  chains.push(`[${idx}:a]adelay=${ms}:all=1,volume=0dB[v${idx}]`);
  voiceLabels.push(`[v${idx}]`);
}
for (const e of events) {
  const idx = addInput(join(sfxDir, `${e.clip}.wav`));
  const ms = Math.max(0, Math.round(e.t * 1000));
  chains.push(`[${idx}:a]adelay=${ms}:all=1,volume=${e.gain}dB[s${idx}]`);
  sfxLabels.push(`[s${idx}]`);
}
const bedName = ep.bed ?? 'drone'; // 'drone' (horror storytime) | 'pluck' (3D explainers) | 'none'
const T = cursor.toFixed(3);
chains.push(`${voiceLabels.join('')}amix=inputs=${voiceLabels.length}:normalize=0:duration=longest,apad=whole_dur=${T},atrim=0:${T}[voice]`);
chains.push(
  sfxLabels.length
    ? `${sfxLabels.join('')}amix=inputs=${sfxLabels.length}:normalize=0:duration=longest,apad=whole_dur=${T},atrim=0:${T}[sfx]`
    : `anullsrc=r=44100:cl=mono,atrim=0:${T}[sfx]`, // episode without any SFX cue
);
if (bedName === 'none') {
  chains.push(`[voice]anull[vo1]`);
  chains.push(`[vo1][sfx]amix=inputs=2:normalize=0:duration=longest[out]`);
} else {
  const bedIdx = addInput(join(sfxDir, `${bedName}.wav`));
  chains.push(`[voice]asplit=2[vo1][vo2]`);
  chains.push(`[${bedIdx}:a]atrim=0:${T},volume=${ep.bedGain ?? (bedName === 'pluck' ? 0.2 : 0.2)},afade=t=in:d=0.8,afade=t=out:st=${(cursor - 1.2).toFixed(2)}:d=1.2[bgm]`);
  chains.push(`[bgm][vo2]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=250[bgmd]`);
  chains.push(`[vo1][sfx][bgmd]amix=inputs=3:normalize=0:duration=longest[out]`);
}

const pre = join(work, `${ep.id}.pre.wav`);
ff(...inputs, '-filter_complex', chains.join(';'), '-map', '[out]', '-ar', '44100', '-ac', '2', '-t', T, pre);

// two-pass loudnorm: measure, then apply linearly (single pass undershoots by ~1-2 LU on short clips)
const target = 'I=-14:TP=-1.5:LRA=11';
const probe = spawnSync('ffmpeg', ['-nostats', '-i', pre, '-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
const m = JSON.parse(probe.slice(probe.lastIndexOf('{'), probe.lastIndexOf('}') + 1));
const master = join(outAudio, `${ep.id}.master.wav`);
ff('-i', pre, '-af', `loudnorm=${target}:measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`, '-ar', '44100', '-ac', '2', master);

// ---------------------------------------------------------------- timeline for Remotion
const timeline = {
  id: ep.id,
  title: ep.title,
  lang: ep.lang,
  fps,
  width: 1080,
  height: 1920,
  hud: ep.hud,
  labels: ep.labels,
  capBottom: ep.capBottom,
  capLetterPx: ep.capLetterPx,
  audio: `audio/${ep.id}.master.wav`,
  totalF,
  beats: beats.map(({wav, startSec, leadSec, voiceSec, ...rest}) => rest),
};
writeFileSync(join(genDir, `${ep.id}.timeline.json`), JSON.stringify(timeline, null, 2));

const ids = readdirSync(genDir).filter((f) => f.endsWith('.timeline.json')).map((f) => f.replace('.timeline.json', '')).sort();
writeFileSync(
  join(genDir, 'index.ts'),
  `// generated by scripts/build-audio.mjs, do not edit\n${ids.map((id, i) => `import t${i} from './${id}.timeline.json';`).join('\n')}\nexport const timelines = [${ids.map((_, i) => `t${i}`).join(', ')}];\n`,
);

const loud = spawnSync('ffmpeg', ['-nostats', '-i', master, '-af', 'ebur128=peak=true', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
const lufs = /I:\s+(-?[\d.]+) LUFS/.exec(loud.split('Summary:')[1] ?? '')?.[1];
console.log(`tts=${tts.provider}${tts.model ? ' ' + tts.model : ''}  requested=${stats.requested} (${stats.chars} chars) cached=${stats.cached}`);
console.log(`beats=${beats.length}  duration=${T}s  frames=${totalF}`);
console.log('master:', master);
console.log('timeline:', join(genDir, `${ep.id}.timeline.json`));
console.log(`integrated loudness: ${lufs} LUFS (target -14)`);
