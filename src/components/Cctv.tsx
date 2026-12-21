import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, H, W, hash} from '../theme';
import {Character} from './Character';

export const Cctv: React.FC<{thermal?: boolean; day: number}> = ({thermal, day}) => {
  const f = useCurrentFrame();
  const flicker = 0.92 + hash(f) * 0.08;
  const secs = 9 + Math.floor(f / 30);
  const tc = `02:14:${String(secs).padStart(2, '0')}`;
  const flakes = Array.from({length: 46}, (_, i) => ({
    x: (hash(i) * W + Math.sin((f + i * 9) / 30) * 25) % W,
    y: ((hash(i + 99) * H + f * (4 + hash(i + 5) * 7)) % (H + 40)) - 20,
    r: 3 + hash(i + 7) * 6,
  }));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, opacity: flicker}}>
      <defs>
        <linearGradient id="cam" x1="0" y1="0" x2="0" y2="1">
          {thermal ? (
            <>
              <stop offset="0" stopColor="#3b0a6b" />
              <stop offset="0.55" stopColor="#d6361f" />
              <stop offset="1" stopColor="#ffb300" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#1d2b2a" />
              <stop offset="1" stopColor="#3f5a52" />
            </>
          )}
        </linearGradient>
        <radialGradient id="vig">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
        <pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="3" fill="#000" opacity="0.22" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#cam)" />
      {/* far wall + hatch frame seen from outside */}
      <rect x="90" y="520" width="900" height="1000" fill={thermal ? '#7a1d6b' : '#26413b'} opacity="0.7" stroke={C.ink} strokeWidth="8" />
      <rect x="200" y="640" width="680" height="880" fill={thermal ? '#ffcf3a' : '#3d5e55'} stroke={C.ink} strokeWidth="8" />
      <path d="M0 1560 L260 1330 M1080 1560 L820 1330" stroke={C.ink} strokeWidth="6" opacity="0.5" />
      <rect y="1500" width={W} height="420" fill={thermal ? '#5a1560' : '#14221f'} opacity="0.85" />
      {flakes.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={thermal ? 0.35 : 0.8} />
      ))}
      {/* the visitor */}
      {thermal ? (
        <g>
          <Character x={540} y={1530} scale={1.75} color="#1e3fd1" expr="smile" tint="#1e3fd1" />
          <rect x="250" y="590" width="580" height="80" rx="14" fill="#0b0f1e" opacity="0.9" stroke={C.red} strokeWidth="6" />
          <text x="540" y="646" textAnchor="middle" fontSize="44" fontWeight="900" fill={C.red} fontFamily="Arial Black, sans-serif">BODY HEAT: NONE</text>
        </g>
      ) : (
        <g style={{filter: 'saturate(0.35) brightness(0.95)'}}>
          <Character x={540} y={1530} scale={1.75} color="#ff6b81" expr="smile" />
        </g>
      )}
      <rect width={W} height={H} fill="url(#scan)" />
      <rect width={W} height={H} fill="url(#vig)" />
      <g fontFamily="Courier New, monospace" fontWeight="700" fill="#e7fff3">
        <circle cx="150" cy="450" r="14" fill={C.red} opacity={Math.floor(f / 15) % 2 ? 1 : 0.2} />
        <text x="178" y="465" fontSize="44">REC  {thermal ? 'HATCH CAM / THERMAL' : 'HATCH CAM'}</text>
        <text x="150" y="516" fontSize="38" opacity="0.85">DAY {day}  {tc}</text>
      </g>
    </svg>
  );
};
