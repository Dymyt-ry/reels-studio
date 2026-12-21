import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, FONT, SAFE} from '../theme';
import type {Timeline} from '../types';

type Key = 'day' | 'people' | 'temp';
type Ev = {f: number; key: Key; value: number};

const events = (tl: Timeline): Ev[] => {
  const out: Ev[] = [];
  for (const b of tl.beats) {
    if (!b.hud) continue;
    const f = b.startF + Math.round(((b.hudAtMs ?? 0) / 1000) * tl.fps);
    for (const k of ['day', 'people', 'temp'] as Key[]) if (b.hud[k] !== undefined) out.push({f, key: k, value: b.hud[k]!});
  }
  return out.sort((a, b) => a.f - b.f);
};

export const hudAt = (tl: Timeline, frame: number, key: Key) => {
  let value = tl.hud?.[key] ?? 0;
  let changedAt = -999;
  for (const e of events(tl)) if (e.key === key && e.f <= frame) (value = e.value), (changedAt = e.f);
  return {value, changedAt};
};

const Pill: React.FC<{label: string; value: string; flash: number}> = ({label, value, flash}) => {
  const shake = flash > 0 ? Math.sin(flash * 40) * 8 * flash : 0;
  return (
    <div
      style={{
        width: 260,
        borderRadius: 26,
        padding: '10px 0 12px',
        textAlign: 'center',
        background: flash > 0 ? `rgba(255,77,90,${0.55 + flash * 0.4})` : 'rgba(11,15,30,0.82)',
        border: `6px solid ${flash > 0 ? '#fff' : '#3a4572'}`,
        transform: `translateX(${shake}px) scale(${1 + flash * 0.16})`,
        boxShadow: '0 8px 0 rgba(0,0,0,.35)',
      }}
    >
      <div style={{fontSize: 26, fontWeight: 900, letterSpacing: 3, color: flash > 0 ? '#fff' : '#9fb0e6'}}>{label}</div>
      <div style={{fontSize: 60, fontWeight: 900, color: '#fff', lineHeight: 1.05}}>{value}</div>
    </div>
  );
};

export const Hud: React.FC<{tl: Timeline}> = ({tl}) => {
  const frame = useCurrentFrame();
  if (!tl.hud) return null;
  const flashOf = (key: Key) => {
    const {changedAt} = hudAt(tl, frame, key);
    return interpolate(frame - changedAt, [0, 24], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  };
  const d = hudAt(tl, frame, 'day').value;
  const p = hudAt(tl, frame, 'people').value;
  const t = hudAt(tl, frame, 'temp').value;
  return (
    <div style={{position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, top: SAFE.top + 20, display: 'flex', justifyContent: 'space-between', fontFamily: FONT}}>
      <Pill label={tl.labels?.day ?? 'DAY'} value={String(d)} flash={flashOf('day')} />
      <Pill label={tl.labels?.people ?? 'PEOPLE'} value={String(p)} flash={flashOf('people')} />
      <Pill label={tl.labels?.temp ?? 'TEMP'} value={`${t}°C`.replace('-', '−')} flash={flashOf('temp')} />
    </div>
  );
};
export {C};
