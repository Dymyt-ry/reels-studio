import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {camAt, clamp01, ease, makeCam, toPx} from '../three/camera';
import {FONT, H, SAFE, W} from '../theme';
import type {Beat, Over, Timeline} from '../types';

const backOut = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const num = (v: number, lang: string) => Math.round(v).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US');

const Pill: React.FC<{x: number; y: number; text: string; scale: number; w: number}> = ({x, y, text, scale, w}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      transform: `translate(-50%,-50%) scale(${scale})`,
      textAlign: 'center',
      fontFamily: FONT,
      fontWeight: 900,
      fontSize: 50,
      lineHeight: 1,
      color: '#fff',
      background: '#ff7a1a',
      border: '6px solid #fff',
      borderRadius: 34,
      padding: '14px 0',
      boxShadow: '0 8px 0 rgba(60,25,0,.35)',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </div>
);

export const Overlay3D: React.FC<{tl: Timeline; beat: Beat; local: number}> = ({tl, beat, local}) => {
  const sc = beat.scene;
  if (sc.kind !== 'three' || !sc.over?.length) return null;
  const cam = makeCam(camAt(sc.cam, local / beat.durF));
  const ms = (local / tl.fps) * 1000;
  const f = (o: Over) => (ms - (o.atMs ?? 0)) / 1000 * tl.fps; // frames since the cue
  const lines: React.ReactNode[] = [];
  const boxes: React.ReactNode[] = [];
  sc.over.forEach((o, i) => {
    const since = f(o);
    if (since < 0) return;
    if (o.t === 'callout') {
      const q = ease(clamp01(local / beat.durF));
      const at: [number, number, number] = o.at2 ? [o.at[0] + (o.at2[0] - o.at[0]) * q, o.at[1] + (o.at2[1] - o.at[1]) * q, o.at[2] + (o.at2[2] - o.at[2]) * q] : o.at;
      const a = toPx(cam, at);
      if (!a.vis) return;
      const w = Math.max(200, o.text.length * 28 + 60);
      const x = Math.min(SAFE.right - w / 2, Math.max(SAFE.left + w / 2, a.x + o.dx));
      const y = Math.min(SAFE.bottom - 60, Math.max(SAFE.top + 40, a.y + o.dy));
      const k = clamp01(since / 8);
      lines.push(
        <g key={i} opacity={k}>
          <line x1={x} y1={y} x2={a.x} y2={a.y} stroke="#fff" strokeWidth={8} strokeLinecap="round" />
          <line x1={x} y1={y} x2={a.x} y2={a.y} stroke="#ff7a1a" strokeWidth={3} strokeLinecap="round" />
          <circle cx={a.x} cy={a.y} r={13} fill="#ff7a1a" stroke="#fff" strokeWidth={5} />
        </g>,
      );
      boxes.push(<Pill key={i} x={x} y={y} text={o.text} w={w} scale={Math.max(0, backOut(clamp01(since / 9)))} />);
    }
    if (o.t === 'ruler') {
      const a = toPx(cam, o.a);
      const b = toPx(cam, o.b);
      const k = ease(clamp01(since / 16));
      const ox = 70;
      const y2 = a.y + (b.y - a.y) * k;
      const xa = Math.min(W - 150, a.x + ox);
      const xb = Math.min(W - 150, b.x + ox);
      const x2 = xa + (xb - xa) * k;
      const w = Math.max(180, o.text.length * 30 + 60);
      lines.push(
        <g key={i} stroke="#fff" strokeWidth={9} strokeLinecap="round">
          <line x1={xa} y1={a.y} x2={x2} y2={y2} />
          <line x1={xa - 26} y1={a.y} x2={xa + 26} y2={a.y} />
          <line x1={x2 - 26} y1={y2} x2={x2 + 26} y2={y2} />
        </g>,
      );
      if (k > 0.55) boxes.push(<Pill key={i} x={(xa + x2) / 2} y={(a.y + y2) / 2} text={o.text} w={w} scale={Math.max(0, backOut(clamp01((k - 0.55) / 0.45)))} />);
    }
    if (o.t === 'pop') {
      const dur = ((o.durMs ?? 1000) / 1000) * tl.fps;
      if (since > dur + 4) return;
      const sIn = Math.max(0, backOut(clamp01(since / 9)));
      const sOut = since > dur ? 1 - clamp01((since - dur) / 4) : 1;
      const wob = Math.sin(since * 0.9) * 1.8;
      boxes.push(
        <div
          key={i}
          style={{
            position: 'absolute',
            left: o.x,
            top: o.y,
            transform: `translate(-50%,-50%) rotate(${(o.rot ?? -8) + wob}deg) scale(${sIn * sOut})`,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: o.size ?? 150,
            lineHeight: 1,
            color: o.color ?? '#ffd93b',
            WebkitTextStroke: '20px #2a1200',
            paintOrder: 'stroke fill',
            whiteSpace: 'nowrap',
            textShadow: '0 12px 0 rgba(0,0,0,.25)',
          }}
        >
          {o.text}
        </div>,
      );
    }
    if (o.t === 'counter') {
      const dur = ((o.durMs ?? 1600) / 1000) * tl.fps;
      const v = o.from + (o.to - o.from) * ease(clamp01(since / dur));
      const enter = Math.max(0, backOut(clamp01(since / 8)));
      const done = since >= dur;
      boxes.push(
        <div
          key={i}
          style={{
            position: 'absolute',
            left: W / 2,
            top: o.y ?? 390,
            transform: `translate(-50%,-50%) scale(${enter * (done ? 1 + Math.max(0, 0.12 - (since - dur) * 0.02) : 1)})`,
            fontFamily: FONT,
            textAlign: 'center',
            background: 'rgba(20,28,61,.92)',
            border: '7px solid #fff',
            borderRadius: 40,
            padding: '12px 44px 18px',
            boxShadow: '0 10px 0 rgba(0,0,0,.3)',
            whiteSpace: 'nowrap',
          }}
        >
          {o.label && <div style={{fontSize: 34, fontWeight: 900, letterSpacing: 3, color: '#a9b8f2'}}>{o.label}</div>}
          <div style={{fontSize: 104, fontWeight: 900, lineHeight: 1.02, color: done ? '#ffd93b' : '#fff'}}>
            {o.prefix ?? ''}
            {num(v, tl.lang)}
            {o.suffix ?? ''}
          </div>
        </div>,
      );
    }
  });
  return (
    <>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {lines}
      </svg>
      {boxes}
    </>
  );
};
export {interpolate};
