#!/usr/bin/env node
// One episode end to end:  npm run make -- ep01 [--say]   (audio -> render -> QA contact sheet)
// --say = offline voice (macOS `say`), no API key needed
import {execFileSync} from 'node:child_process';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2] ?? 'ep01';
const run = (cmd, args) => execFileSync(cmd, args, {cwd: root, stdio: 'inherit'});
run('node', ['scripts/build-audio.mjs', `episodes/${id}.json`, ...process.argv.slice(3)]);
run('npx', ['remotion', 'render', 'src/index.ts', id, `out/${id}.mp4`, '--codec=h264', '--crf=18']);
run('node', ['scripts/qa-contact-sheet.mjs', `out/${id}.mp4`]);
