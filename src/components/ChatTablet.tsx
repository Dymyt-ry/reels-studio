import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT, SAFE} from '../theme';
import type {ChatMsg} from '../types';

const AVATARS = ['#5f9cff', '#ff6b81', '#ff9f43', '#2ed573', '#a29bfe'];

const Bubble: React.FC<{m: ChatMsg}> = ({m}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const at = m.atMs < 0 ? -999 : Math.round((m.atMs / 1000) * fps);
  const p = m.atMs < 0 ? 1 : spring({frame: frame - at, fps, config: {damping: 13, stiffness: 190}});
  const visible = m.atMs < 0 || frame >= at;
  const pulse = m.flag && visible ? 0.5 + 0.5 * Math.sin((frame - at) / 5) : 0;
  const mine = !!m.me;
  return (
    <div
      style={{
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: 640,
        opacity: visible ? Math.min(1, p * 1.6) * (m.old ? 0.55 : 1) : 0,
        transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + 0.15 * p})`,
        transformOrigin: mine ? 'right bottom' : 'left bottom',
      }}
    >
      {!mine && <div style={{fontSize: 28, fontWeight: 800, color: '#5b6794', margin: '0 0 6px 10px'}}>{m.from}</div>}
      <div
        style={{
          background: mine ? C.blue : '#fff',
          color: mine ? '#fff' : C.ink,
          fontSize: 42,
          lineHeight: 1.18,
          fontWeight: 700,
          padding: '22px 30px',
          borderRadius: 34,
          border: m.flag ? `7px solid ${C.yellow}` : '4px solid #d5dbf3',
          boxShadow: m.flag ? `0 0 ${20 + pulse * 30}px ${C.yellow}` : '0 6px 0 #c4cbe8',
        }}
      >
        {m.text}
      </div>
      {m.flag && <div style={{fontSize: 27, fontWeight: 900, color: C.red, margin: '10px 0 0 12px', letterSpacing: 1}}>{m.flag}</div>}
    </div>
  );
};

export const ChatTablet: React.FC<{title: string; sub: string; messages: ChatMsg[]}> = ({title, sub, messages}) => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [0, 8], [60, 0], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 90, top: 430, width: 900, height: 710, transform: `translateY(${slide}px)`, fontFamily: FONT}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 64, background: '#0b0f1e', border: '8px solid #3a4572', boxShadow: '0 30px 60px rgba(0,0,0,.5)'}} />
      <div style={{position: 'absolute', inset: 26, borderRadius: 44, background: '#eef2ff', overflow: 'hidden'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '28px 34px', background: '#fff', borderBottom: '4px solid #d5dbf3'}}>
          <div style={{fontSize: 56, color: '#5b6794', lineHeight: 1}}>‹</div>
          <div style={{display: 'flex'}}>
            {AVATARS.map((c, i) => (
              <div key={i} style={{width: 58, height: 58, borderRadius: 29, background: c, border: '5px solid #fff', marginLeft: i ? -20 : 0}} />
            ))}
          </div>
          <div>
            <div style={{fontSize: 46, fontWeight: 900, color: C.ink, lineHeight: 1}}>{title}</div>
            <div style={{fontSize: 27, fontWeight: 700, color: '#7a85ad', marginTop: 4}}>{sub}</div>
          </div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 26, padding: '34px 34px'}}>
          {messages.map((m, i) => (
            <Bubble key={i} m={m} />
          ))}
        </div>
      </div>
    </div>
  );
};
