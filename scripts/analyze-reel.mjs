#!/usr/bin/env node
// Measure a reference reel/short instead of guessing: length, cuts per minute, loudness, contact sheet.
//   node scripts/analyze-reel.mjs <video-file | https-url> [outDir]
// A URL is downloaded with yt-dlp into its OWN fresh directory (downloads are untrusted data), a file is only read.
// Output: out/reference/<name>/{hook.png, sheet.png, info.json?}  and a markdown table row on stdout.
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, readFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) throw new Error('usage: node scripts/analyze-reel.mjs <video-file | https-url> [outDir]');
const run = (cmd, args) => execFileSync(cmd, args, {stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20}).toString();
const stderrOf = (cmd, args) => spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 256 << 20}).stderr;

let video;
let name;
let outDir;
let info = null;
if (/^https?:\/\//.test(src)) {
  name = (src.match(/([A-Za-z0-9_-]{6,})\/?(?:\?.*)?$/)?.[1] ?? 'download').slice(0, 40);
  outDir = resolve(process.argv[3] ?? join(root, 'out/reference', name));
  if (existsSync(outDir) && readdirSync(outDir).length) throw new Error(`${outDir} is not empty: downloads go into a fresh directory`);
  mkdirSync(outDir, {recursive: true});
  run('yt-dlp', ['--no-playlist', '--write-info-json', '-f', 'bv*[height<=1080]+ba/b[height<=1080]/b', '-o', join(outDir, 'video.%(ext)s'), '--', src]);
  video = join(outDir, readdirSync(outDir).find((f) => /^video\.(mp4|mkv|webm|mov)$/.test(f)));
  info = JSON.parse(readFileSync(join(outDir, 'video.info.json'), 'utf8'));
} else {
  video = resolve(src);
  name = basename(video).replace(/\.[^.]+$/, '');
  outDir = resolve(process.argv[3] ?? join(root, 'out/reference', name));
  mkdirSync(outDir, {recursive: true});
}

const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', video]));
const dur = parseFloat(probe.format.duration);
const [w, h] = [probe.streams[0].width, probe.streams[0].height];

// scene cuts at several sensitivities. Flat-colour 3D scenes (same palette before and after a cut) score LOW, so a
// low threshold is needed to see them: always compare videos at the SAME thresholds, never a design-time scene count.
const cuts = (thr) => {
  const out = stderrOf('ffmpeg', ['-hide_banner', '-nostats', '-i', video, '-vf', `select='gt(scene,${thr})',showinfo`, '-an', '-f', 'null', '-']);
  return [...out.matchAll(/pts_time:([\d.]+)/g)].map((m) => +m[1]);
};
const THR = [0.12, 0.18, 0.25, 0.4];
const found = THR.map((t) => cuts(t));
const perMin = (c) => ((c.length / dur) * 60).toFixed(1);

const loud = stderrOf('ffmpeg', ['-hide_banner', '-nostats', '-i', video, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-']).split('Summary:')[1] ?? '';
const lufs = /I:\s+(-?[\d.]+) LUFS/.exec(loud)?.[1] ?? '?';
const lra = /LRA:\s+([\d.]+) LU/.exec(loud)?.[1] ?? '?';
const peak = /Peak:\s+(-?[\d.]+) dBFS/.exec(loud)?.[1] ?? '?';

execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-frames:v', '1', join(outDir, 'hook.png')]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', 'fps=1/2,scale=270:-1,tile=8x4', '-frames:v', '1', join(outDir, 'sheet.png')]);

console.log(`\n${name}: ${w}x${h}, ${dur.toFixed(1)} s`);
console.log('cuts per minute by detector threshold: ' + THR.map((t, i) => `${t}: ${perMin(found[i])}`).join('  |  '));
console.log(`loudness: ${lufs} LUFS integrated, LRA ${lra} LU, peak ${peak} dBFS`);
if (info) {
  const posted = info.timestamp ? new Date(info.timestamp * 1000) : null;
  const ageH = posted ? (Date.now() - posted.getTime()) / 3.6e6 : null;
  console.log(`posted: ${posted?.toISOString() ?? '?'} (${ageH ? ageH.toFixed(0) + ' h old when measured' : 'age unknown'}), likes ${info.like_count ?? '?'}, views ${info.view_count ?? '?'}`);
  console.log('Compare engagement only between posts of similar age: likes/views grow with time.');
}
console.log(`\n| ${name} | ${dur.toFixed(0)} s | ${THR.map((t, i) => perMin(found[i])).join(' / ')} (thr ${THR.join(' / ')}) | ${lufs} LUFS |`);
console.log(`files: ${join(outDir, 'hook.png')}, ${join(outDir, 'sheet.png')} (open them: layout, captions and pacing are judged by eye)`);
