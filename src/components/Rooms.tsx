import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, H, W} from '../theme';
import {Character} from './Character';
import type {CharSpec} from '../types';

const Rivets: React.FC<{cx: number; cy: number; r: number; n: number; size?: number}> = ({cx, cy, r, n, size = 9}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return <circle key={i} cx={cx + Math.cos(a) * r} cy={cy + Math.sin(a) * r} r={size} fill="#8fa0cf" stroke={C.ink} strokeWidth="3" />;
    })}
  </g>
);

const Panels: React.FC<{base: string; line: string}> = ({base, line}) => (
  <g>
    <rect width={W} height={1560} fill={base} />
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x={i * 270 + 8} y={170} width={254} height={1380} fill="none" stroke={line} strokeWidth="5" opacity="0.6" />
        <circle cx={i * 270 + 30} cy={196} r="6" fill={line} />
        <circle cx={i * 270 + 240} cy={196} r="6" fill={line} />
      </g>
    ))}
    <rect x="0" y="120" width={W} height="34" fill="#2c3a6e" stroke={C.ink} strokeWidth="6" />
    <rect x="0" y="60" width={W} height="26" fill="#2c3a6e" stroke={C.ink} strokeWidth="6" />
  </g>
);

export const HatchRoom: React.FC<{chars?: CharSpec[]; shakeFrames?: number[]; popIn?: boolean}> = ({chars = [], shakeFrames = [], popIn}) => {
  const f = useCurrentFrame();
  const since = shakeFrames.filter((s) => f >= s && f < s + 7).map((s) => f - s)[0];
  const shake = since === undefined ? 0 : Math.sin(since * 2.6) * (9 - since) * 1.4;
  const lamp = 0.55 + 0.45 * Math.sin(f / 7);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="hatchBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25366f" />
          <stop offset="1" stopColor="#101838" />
        </linearGradient>
        <radialGradient id="lampGlow">
          <stop offset="0" stopColor="#ff4d5a" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ff4d5a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#hatchBg)" />
      <Panels base="none" line="#6f84c9" />
      <g transform={`translate(${shake} 0)`}>
        <circle cx="690" cy="800" r="350" fill="#34426f" stroke={C.ink} strokeWidth="12" />
        <circle cx="690" cy="800" r="285" fill="#4a5c92" stroke={C.ink} strokeWidth="8" />
        <Rivets cx={690} cy={800} r={318} n={16} />
        <g transform="translate(690 800)">
          {[0, 60, 120].map((a) => (
            <rect key={a} x="-170" y="-14" width="340" height="28" rx="14" fill="#c7d2f5" stroke={C.ink} strokeWidth="7" transform={`rotate(${a})`} />
          ))}
          <circle r="62" fill="#dfe6ff" stroke={C.ink} strokeWidth="8" />
        </g>
        {[[520, 650, 60], [810, 980, 80], [860, 560, 44], [560, 1030, 50]].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx={r * 1.4} ry={r} fill="#e8f3ff" opacity="0.55" />
        ))}
      </g>
      <circle cx="940" cy="205" r="150" fill="url(#lampGlow)" opacity={lamp} />
      <circle cx="940" cy="205" r="34" fill="#ff4d5a" stroke={C.ink} strokeWidth="7" />
      <rect x="0" y="1560" width={W} height="360" fill="#141a33" />
      <rect x="0" y="1560" width={W} height="26" fill={C.yellow} />
      {Array.from({length: 14}, (_, i) => (
        <path key={i} d={`M${i * 90} 1560 l45 0 l-22 26 l-45 0 z`} fill={C.ink} />
      ))}
      {chars.map((c, i) => (
        <Character key={i} {...c} y={1560} index={i} popIn={popIn} />
      ))}
    </svg>
  );
};

export const TableRoom: React.FC<{chars?: CharSpec[]; people: number; popIn?: boolean; dim?: number; hideSensor?: boolean}> = ({chars = [], people, popIn, dim = 0, hideSensor}) => {
  const f = useCurrentFrame();
  const alarm = people !== 5;
  const blink = alarm ? (Math.floor(f / 6) % 2 === 0 ? 1 : 0.35) : 1;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="tableBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a5a" />
          <stop offset="1" stopColor="#1b1430" />
        </linearGradient>
        <radialGradient id="warm" cx="0.5" cy="0.15" r="0.7">
          <stop offset="0" stopColor="#ffb347" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#tableBg)" />
      <rect width={W} height={H} fill="url(#warm)" />
      <rect x="0" y="60" width={W} height="26" fill="#47346e" stroke={C.ink} strokeWidth="6" />
      {/* bunk shelves */}
      {[480, 700].map((y) => (
        <g key={y}>
          <rect x="60" y={y} width="330" height="18" fill="#6b4f3a" stroke={C.ink} strokeWidth="6" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={86 + i * 100} y={y - 70} width="80" height="70" rx="8" fill={['#c0392b', '#2980b9', '#27ae60'][(i + y) % 3]} stroke={C.ink} strokeWidth="6" />
          ))}
        </g>
      ))}
      {/* wall door-sensor */}
      {!hideSensor && <g opacity={blink}>
        <rect x="640" y="450" width="360" height="250" rx="26" fill="#0d1226" stroke={alarm ? C.red : '#6f84c9'} strokeWidth="9" />
        <text x="820" y="500" textAnchor="middle" fontSize="34" fontWeight="900" fill="#9fb0e6" fontFamily="Arial Black, sans-serif">DOOR SENSOR</text>
        <text x="820" y="640" textAnchor="middle" fontSize="130" fontWeight="900" fill={alarm ? C.red : '#5dffa1'} fontFamily="Arial Black, sans-serif">{people}</text>
        <text x="820" y="682" textAnchor="middle" fontSize="28" fontWeight="900" fill="#9fb0e6" fontFamily="Arial Black, sans-serif">INSIDE</text>
      </g>}
      {chars.map((c, i) => (
        <Character key={i} {...c} y={1190} scale={c.scale ?? 1.12} index={i} popIn={popIn} />
      ))}
      {/* table in front of the bodies */}
      <rect x="0" y="1110" width={W} height="40" fill="#a2704a" stroke={C.ink} strokeWidth="8" />
      <rect x="0" y="1150" width={W} height="770" fill="#6e4a33" stroke={C.ink} strokeWidth="8" />
      <rect x="140" y="1070" width="62" height="40" rx="10" fill="#f5f5f5" stroke={C.ink} strokeWidth="6" />
      <rect x="880" y="1074" width="52" height="36" rx="8" fill="#ffd93b" stroke={C.ink} strokeWidth="6" />
      {dim > 0 && <rect width={W} height={H} fill="#050814" opacity={dim} />}
    </svg>
  );
};
