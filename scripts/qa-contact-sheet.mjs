#!/usr/bin/env node
// Frame-by-frame QA at phone scale: one contact sheet per N seconds + the hook frame (frame 0).
// Usage: node scripts/qa-contact-sheet.mjs out/ep01.mp4 [everySeconds=1]
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';

const video = resolve(process.argv[2]);
const every = Number(process.argv[3] ?? 1);
const outDir = join(dirname(video), 'qa');
mkdirSync(outDir, {recursive: true});
const name = basename(video, '.mp4');
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
ff('-i', video, '-frames:v', '1', join(outDir, `${name}-hook.png`));
ff('-i', video, '-vf', `fps=1/${every},scale=270:-1,tile=8x4`, '-frames:v', '1', join(outDir, `${name}-sheet.png`));
console.log('QA written to', outDir);
