import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT, SAFE} from '../theme';

/** two balanced lines: break at the space closest to the middle */
const twoLines = (t: string): [string, string] => {
  const mid = t.length / 2;
  const spaces = [...t].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i >= 0);
  if (!spaces.length || t.length < 11) return [t, ''];
  const at = spaces.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
  return [t.slice(0, at), t.slice(at + 1)];
};

export const VoteCard: React.FC<{title: string; options: [string, string]; comment: string; part: string}> = ({title, options, comment, part}) => {
  const [l1, l2] = twoLines(title);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = (delay: number) => spring({frame: frame - delay, fps, config: {damping: 12, stiffness: 170}});
  const colors = [C.blue, C.red];
  const glow = 0.5 + 0.5 * Math.sin(frame / 6);
  return (
    <div style={{position: 'absolute', left: SAFE.left - 40, width: SAFE.right - SAFE.left + 80, top: 450, fontFamily: FONT, textAlign: 'center'}}>
      <div style={{transform: `scale(${0.8 + 0.2 * s(0)})`, opacity: s(0), fontSize: 92, fontWeight: 900, color: '#fff', WebkitTextStroke: `12px ${C.ink}`, paintOrder: 'stroke fill', lineHeight: 1.05}}>
        {l1}
        {l2 && <br />}
        {l2}
      </div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 28, marginTop: 44}}>
        {options.map((o, i) => (
          <div
            key={o}
            style={{
              transform: `scale(${0.7 + 0.3 * s(26 + i * 8)})`,
              opacity: Math.min(1, s(26 + i * 8) * 1.5),
              background: colors[i],
              border: `9px solid ${i === 0 ? '#9db6ff' : '#ff9aa2'}`,
              boxShadow: `0 10px 0 ${C.ink}, 0 0 ${20 + glow * 24}px ${colors[i]}`,
              borderRadius: 100,
              padding: '26px 20px',
              fontSize: 58,
              fontWeight: 900,
              color: '#fff',
              letterSpacing: 1,
            }}
          >
            {o}
          </div>
        ))}
      </div>
      <div style={{opacity: s(52), marginTop: 40, fontSize: 48, fontWeight: 800, color: '#fff', WebkitTextStroke: `8px ${C.ink}`, paintOrder: 'stroke fill'}}>{comment}</div>
      <div style={{opacity: s(60), marginTop: 24, display: 'inline-block', fontSize: 32, fontWeight: 900, color: '#fff', background: C.red, padding: '8px 26px', borderRadius: 14, letterSpacing: 3}}>
        {part}
      </div>
    </div>
  );
};
