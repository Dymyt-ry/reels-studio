import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, FONT, H, SAFE} from '../theme';
import type {Timeline, Word} from '../types';

type Chunk = {words: Word[]; from: number; to: number; until: number};

/** <=3 words per chunk and no wrapping inside a chunk, break after sentence ends: the phone-scale karaoke look. */
export const buildChunks = (tl: Timeline): Chunk[] => {
  const chunks: Chunk[] = [];
  for (const b of tl.beats) {
    if (b.scene.kind === 'vote') continue;
    let cur: Word[] = [];
    const flush = () => {
      if (cur.length) chunks.push({words: cur, from: cur[0].startF, to: cur[cur.length - 1].endF, until: b.startF + b.durF});
      cur = [];
    };
    for (const w of b.words) {
      // estimated pixel width of the chunk (88 px caps ~58 px/char + 36 px gaps) must fit the 840 px safe width
      const letters = cur.reduce((a, x) => a + x.text.length, 0) + w.text.length;
      if (cur.length >= 3 || letters * (tl.capLetterPx ?? 58) + cur.length * 36 > 800) flush();
      cur.push(w);
      if (/[.!?…]$/.test(w.text)) flush();
    }
    flush();
  }
  // the hook frame doubles as the thumbnail: the first chunk must already be on screen at frame 0
  if (chunks[0]) chunks[0].from = 0;
  return chunks;
};

export const Captions: React.FC<{tl: Timeline}> = ({tl}) => {
  const frame = useCurrentFrame();
  const chunks = React.useMemo(() => buildChunks(tl), [tl]);
  const idx = chunks.findIndex((c, i) => frame >= c.from && frame < (chunks[i + 1] ? chunks[i + 1].from : c.to + 10) && frame < c.to + 14 && frame < c.until);
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const enter = interpolate(frame - chunk.from, [0, 4], [0.85, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, bottom: H - (tl.capBottom ?? SAFE.bottom), display: 'flex', justifyContent: 'center', alignItems: 'flex-end', fontFamily: FONT}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 36px', transform: `scale(${enter})`, transformOrigin: 'center bottom'}}>
        {chunk.words.map((w, i) => {
          const active = (frame >= w.startF || (idx === 0 && i === 0)) && frame < w.endF;
          const spoken = frame >= w.endF;
          const pop = active ? interpolate(frame - w.startF, [0, 5], [1.14, 1.04], {extrapolateRight: 'clamp'}) : 1;
          const color = active ? C.yellow : w.kw && (spoken || active) ? '#ff6b6b' : '#fff';
          const shown = frame >= w.startF - 2;
          return (
            <span
              key={i}
              style={{
                fontSize: 88,
                fontWeight: 900,
                textTransform: 'uppercase',
                color,
                opacity: shown ? 1 : 0.28,
                WebkitTextStroke: `12px ${C.ink}`,
                paintOrder: 'stroke fill',
                transform: `scale(${pop})`,
                display: 'inline-block',
                lineHeight: 1.12,
                letterSpacing: 1,
              }}
            >
              {w.text.replace(/[.,]$/, '')}
            </span>
          );
        })}
      </div>
    </div>
  );
};
