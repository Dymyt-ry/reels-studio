import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CharSpec} from '../types';
import {C} from '../theme';

const Eyes: React.FC<{expr: CharSpec['expr']; blink: boolean; frame: number}> = ({expr = 'neutral', blink, frame}) => {
  const ey = blink ? 1.5 : 9;
  switch (expr) {
    case 'asleep': {
      const zf = (frame % 60) / 60;
      return (
        <g>
          <path d="M-42 -392 q14 12 28 0" stroke={C.ink} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M14 -392 q14 12 28 0" stroke={C.ink} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M-14 -352 q14 8 28 0" stroke={C.ink} strokeWidth="6" fill="none" strokeLinecap="round" />
          <text x={70 + zf * 18} y={-440 - zf * 40} fontSize="46" fontWeight="900" fill="#cfe0ff" opacity={1 - zf * 0.8} fontFamily="Arial Black, sans-serif">z</text>
        </g>
      );
    }
    case 'shocked':
      return (
        <g>
          <circle cx="-30" cy="-392" r="19" fill="#fff" stroke={C.ink} strokeWidth="5" />
          <circle cx="30" cy="-392" r="19" fill="#fff" stroke={C.ink} strokeWidth="5" />
          <circle cx="-30" cy="-392" r="7" fill={C.ink} />
          <circle cx="30" cy="-392" r="7" fill={C.ink} />
          <path d="M-52 -428 l 22 -8 M52 -428 l -22 -8" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="0" cy="-340" rx="13" ry="18" fill="#6b1d2a" stroke={C.ink} strokeWidth="5" />
        </g>
      );
    case 'worried':
      return (
        <g>
          <ellipse cx="-30" cy="-390" rx="9" ry={ey} fill={C.ink} />
          <ellipse cx="30" cy="-390" rx="9" ry={ey} fill={C.ink} />
          <path d="M-52 -418 l 26 -12 M52 -418 l -26 -12" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
          <path d="M-22 -342 q 11 -12 22 0 t 22 0" stroke={C.ink} strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'smile':
      return (
        <g>
          <ellipse cx="-30" cy="-390" rx="9" ry={ey} fill={C.ink} />
          <ellipse cx="30" cy="-390" rx="9" ry={ey} fill={C.ink} />
          <path d="M-30 -352 q 30 32 60 0" stroke={C.ink} strokeWidth="6" fill="#fff" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="-30" cy="-390" rx="9" ry={ey} fill={C.ink} />
          <ellipse cx="30" cy="-390" rx="9" ry={ey} fill={C.ink} />
          <path d="M-18 -346 h36" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
        </g>
      );
  }
};

/** Capsule body, round head, stick arms. Origin = feet centre. ~465 units tall at scale 1. */
export const Character: React.FC<CharSpec & {popIn?: boolean; index?: number; tint?: string}> = ({
  x,
  y = 1560,
  scale = 1,
  color,
  expr = 'neutral',
  hat,
  flip,
  popIn = false,
  index = 0,
  tint,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = popIn ? spring({frame: frame - index * 3, fps, config: {damping: 12, stiffness: 180}}) : 1;
  const bob = Math.sin((frame + index * 11) / 14) * 4;
  const blink = (frame + index * 23) % 96 < 4;
  const armSwing = Math.sin((frame + index * 7) / 18) * 5;
  const fill = tint ?? color;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${(flip ? -1 : 1) * scale * (0.6 + 0.4 * pop)} ${scale * (0.6 + 0.4 * pop)})`} opacity={Math.min(1, pop * 1.5)}>
      <ellipse cx="0" cy="6" rx="78" ry="12" fill="#000" opacity="0.25" />
      <path d="M-28 -80 V-6 M28 -80 V-6" stroke={C.ink} strokeWidth="22" strokeLinecap="round" />
      <path d="M-28 -80 V-6 M28 -80 V-6" stroke="#2b3563" strokeWidth="10" strokeLinecap="round" />
      <rect x="-62" y="-310" width="124" height="250" rx="62" fill={fill} stroke={C.ink} strokeWidth="7" />
      <rect x="-62" y="-200" width="124" height="22" fill="#000" opacity="0.14" />
      <path d={`M-58 -250 L-104 ${-160 + armSwing}`} stroke={C.ink} strokeWidth="20" strokeLinecap="round" />
      <path d={`M-58 -250 L-104 ${-160 + armSwing}`} stroke={fill} strokeWidth="9" strokeLinecap="round" />
      <path d={`M58 -250 L104 ${-160 - armSwing}`} stroke={C.ink} strokeWidth="20" strokeLinecap="round" />
      <path d={`M58 -250 L104 ${-160 - armSwing}`} stroke={fill} strokeWidth="9" strokeLinecap="round" />
      <circle cx="0" cy="-385" r="78" fill={C.skin} stroke={C.ink} strokeWidth="7" />
      <circle cx="-48" cy="-365" r="12" fill="#ff8fa3" opacity="0.5" />
      <circle cx="48" cy="-365" r="12" fill="#ff8fa3" opacity="0.5" />
      {hat === 'beanie' && (
        <g>
          <path d="M-80 -400 a80 80 0 0 1 160 0 z" fill="#ff4757" stroke={C.ink} strokeWidth="7" />
          <rect x="-84" y="-412" width="168" height="26" rx="12" fill="#ff6b81" stroke={C.ink} strokeWidth="7" />
          <circle cx="0" cy="-478" r="16" fill="#fff" stroke={C.ink} strokeWidth="6" />
        </g>
      )}
      <Eyes expr={expr} blink={blink} frame={frame} />
    </g>
  );
};
