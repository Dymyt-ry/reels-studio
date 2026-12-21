import React, {useLayoutEffect} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import type * as THREE from 'three';
import {timelines} from './generated';
import type {Beat, Timeline} from './types';
import {Cctv} from './components/Cctv';
import {Captions} from './components/Captions';
import {ChatTablet} from './components/ChatTablet';
import {Hud, hudAt} from './components/Hud';
import {HatchRoom, TableRoom} from './components/Rooms';
import {SafeZone} from './components/SafeZone';
import {VoteCard} from './components/VoteCard';
import {Overlay3D} from './components/Overlay3D';
import {H, W} from './theme';
import {camAt} from './three/camera';
import type {CamState} from './three/camera';
import {World3D} from './three/World';

export const allTimelines = timelines as unknown as Timeline[];

const BeatScene: React.FC<{beat: Beat; index: number; tl: Timeline}> = ({beat, index, tl}) => {
  const frame = useCurrentFrame(); // local to the Sequence
  const abs = beat.startF + frame;
  const people = hudAt(tl, abs, 'people').value;
  const day = hudAt(tl, abs, 'day').value;
  const first = index === 0;
  const punch = first ? 1 : interpolate(frame, [0, 7], [1.1, 1], {extrapolateRight: 'clamp'});
  const drift = interpolate(frame, [0, beat.durF], [1, 1.05]);
  const sc = beat.scene;
  const knocks = (beat.sfxMs ?? []).filter((s) => s.clip === 'thud').map((s) => Math.round((s.ms / 1000) * tl.fps));
  return (
    <AbsoluteFill style={{transform: `scale(${punch * drift})`, transformOrigin: '50% 45%'}}>
      {sc.kind === 'room' && sc.room === 'hatch' && <HatchRoom chars={sc.chars} shakeFrames={knocks} popIn={!first} />}
      {sc.kind === 'room' && sc.room === 'table' && <TableRoom chars={sc.chars} people={people} popIn={!first} />}
      {sc.kind === 'chat' && (
        <>
          <TableRoom chars={[]} people={people} dim={0.55} hideSensor />
          <ChatTablet {...sc.chat} />
        </>
      )}
      {sc.kind === 'cctv' && <Cctv thermal={sc.thermal} day={day} />}
      {sc.kind === 'vote' && (
        <>
          <TableRoom
            chars={[{x: 540, color: '#ff9f43', expr: 'shocked', hat: 'beanie', scale: 1.5}]}
            people={people}
            dim={0.8}
            hideSensor
          />
          <VoteCard {...sc} title={beat.text} />
        </>
      )}
    </AbsoluteFill>
  );
};

/** moves the R3F camera from the JSON shot; everything is driven by the Remotion frame, never by useFrame */
const Rig: React.FC<{cs: CamState}> = ({cs}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...cs.pos);
    camera.fov = cs.fov;
    camera.aspect = W / H;
    camera.near = 0.1;
    camera.far = 700;
    camera.lookAt(...cs.look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};

/** one ThreeCanvas for the whole episode: the world state of the current beat, hard cuts between beats */
const Episode3D: React.FC<{tl: Timeline; safe?: boolean}> = ({tl, safe}) => {
  const frame = useCurrentFrame();
  let bi = tl.beats.findIndex((b) => frame >= b.startF && frame < b.startF + b.durF);
  if (bi < 0) bi = tl.beats.length - 1;
  const beat = tl.beats[bi];
  const local = frame - beat.startF;
  const p = Math.min(1, local / beat.durF);
  const sc = beat.scene;
  if (sc.kind !== 'three') return null;
  const cs = camAt(sc.cam, p);
  const punch = bi === 0 ? 1 : interpolate(local, [0, 6], [1.06, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: '#dff0ff'}}>
      <Audio src={staticFile(tl.audio)} />
      <AbsoluteFill style={{transform: `scale(${punch})`, transformOrigin: '50% 50%'}}>
        <ThreeCanvas width={W} height={H} shadows flat camera={{fov: cs.fov, near: 0.1, far: 700, position: cs.pos}}>
          <Rig cs={cs} />
          <World3D world={sc.world} p={p} t={local / tl.fps} cam={cs.pos} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Overlay3D tl={tl} beat={beat} local={local} />
      <Captions tl={tl} />
      {safe && <SafeZone />}
    </AbsoluteFill>
  );
};

export const Episode: React.FC<{id: string; safe?: boolean}> = ({id, safe}) => {
  const tl = allTimelines.find((t) => t.id === id)!;
  if (tl.beats.some((b) => b.scene.kind === 'three')) return <Episode3D tl={tl} safe={safe} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Audio src={staticFile(tl.audio)} />
      {tl.beats.map((b, i) => (
        <Sequence key={b.id} from={b.startF} durationInFrames={b.durF}>
          <BeatScene beat={b} index={i} tl={tl} />
        </Sequence>
      ))}
      <Hud tl={tl} />
      <Captions tl={tl} />
      {safe && <SafeZone />}
    </AbsoluteFill>
  );
};
