import React from 'react';
import {H, SAFE, W} from '../theme';

/** QA overlay: red = Meta ad-safe-zone margins (14% / 35% / 6%), orange dashed = TikTok right rail. */
export const SafeZone: React.FC = () => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <path d={`M0 0H${W}V${H}H0Z M65 269H1015V1248H65Z`} fill="rgba(255,0,0,.22)" fillRule="evenodd" />
    <rect x={SAFE.left} y={SAFE.top} width={SAFE.right - SAFE.left} height={SAFE.bottom - SAFE.top} fill="none" stroke="#00ffa2" strokeWidth="4" strokeDasharray="14 10" />
    <line x1="960" y1="840" x2="960" y2={H} stroke="#ffa200" strokeWidth="4" strokeDasharray="10 8" />
  </svg>
);
