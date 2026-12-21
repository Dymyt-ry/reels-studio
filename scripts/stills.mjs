#!/usr/bin/env node
// Fast shot review without a full render: one bundle, one browser, stills at chosen beat positions.
// Usage: node scripts/stills.mjs ep02-pyramida [spec=all] [scale=0.5] [safe]
//   spec: "all" (each beat at 25% and 85%) or comma list  beatIndex@fraction  e.g. "0@0.1,3@0.5"
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {mkdirSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2];
const spec = process.argv[3] ?? 'all';
const scale = Number(process.argv[4] ?? 0.5);
const safe = process.argv[5] === 'safe'; // draw the Meta safe-zone overlay
const tl = JSON.parse(readFileSync(join(root, `src/generated/${id}.timeline.json`), 'utf8'));
const picks = spec === 'all' ? tl.beats.flatMap((_, i) => [`${i}@0.25`, `${i}@0.85`]) : spec.split(',');

const serveUrl = await bundle({entryPoint: join(root, 'src/index.ts'), webpackOverride: (c) => c});
const comp = await selectComposition({serveUrl, id, inputProps: {id, safe}});
const outDir = join(root, 'out/qa/stills');
mkdirSync(outDir, {recursive: true});
for (const pk of picks) {
  const [bi, fr] = pk.split('@');
  const b = tl.beats[Number(bi)];
  const frame = Math.min(tl.totalF - 1, b.startF + Math.round(b.durF * Number(fr)));
  const out = join(outDir, `${id}-b${String(bi).padStart(2, '0')}-${String(Math.round(Number(fr) * 100)).padStart(3, '0')}.png`);
  await renderStill({composition: comp, serveUrl, frame, output: out, scale, inputProps: {id, safe}});
  console.log(pk, '->', out);
}
