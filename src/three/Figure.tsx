import React from 'react';
import {hash} from '../theme';
import type {Pose, V3} from '../types';
import {BOX, mat, P} from './kit';

type Props = {pos: V3; ry?: number; s?: number; pose: Pose; t: number; kind: 'hero' | 'worker'; seed?: number};

const Part: React.FC<{p?: V3; s: V3; c: string; r?: V3}> = ({p = [0, 0, 0], s, c, r}) => (
  <mesh geometry={BOX} material={mat(c)} position={p} scale={s} rotation={r} castShadow />
);

type Rig = {armL: number; armR: number; legL: number; legR: number; bob: number; lean: number; jitter: number};

const rigFor = (pose: Pose, t: number): Rig => {
  const w = Math.sin(t * 9);
  switch (pose) {
    case 'walk':
      return {armL: -0.7 * w, armR: 0.7 * w, legL: 0.7 * w, legR: -0.7 * w, bob: Math.abs(w) * 0.05, lean: 0.08, jitter: 0};
    case 'pull': {
      const s = Math.sin(t * 6);
      return {armL: -1.25, armR: -1.25, legL: 0.5 * s, legR: -0.5 * s, bob: Math.abs(s) * 0.04, lean: 0.5, jitter: 0};
    }
    case 'strain':
      return {armL: -1.45, armR: -1.45, legL: 0.5, legR: -0.35, bob: 0, lean: 0.6, jitter: Math.sin(t * 38) * 0.012};
    case 'hammer': {
      const sw = Math.max(0, Math.sin(t * 9.5));
      return {armL: -1.2, armR: -2.6 + 2.3 * (1 - sw) * (1 - sw), legL: 0.15, legR: -0.15, bob: 0, lean: 0.12 + 0.25 * (1 - sw), jitter: 0};
    }
    case 'cheer': {
      const j = Math.abs(Math.sin(t * 6));
      return {armL: -2.9 + Math.sin(t * 12) * 0.25, armR: -2.9 - Math.sin(t * 12) * 0.25, legL: 0.15 * j, legR: -0.15 * j, bob: j * 0.22, lean: -0.05, jitter: 0};
    }
    case 'pour':
      return {armL: -0.3, armR: -1.35, legL: 0.5 * w, legR: -0.5 * w, bob: Math.abs(w) * 0.04, lean: 0.18, jitter: 0};
    case 'point':
      return {armL: 0.05, armR: -1.5, legL: 0, legR: 0, bob: Math.sin(t * 2.4) * 0.012, lean: 0, jitter: 0};
    default:
      return {armL: 0.05 + Math.sin(t * 2) * 0.04, armR: -0.05 - Math.sin(t * 2) * 0.04, legL: 0, legR: 0, bob: Math.sin(t * 2.4) * 0.012, lean: 0, jitter: 0};
  }
};

/** blocky mascot (orange hoodie) or Egyptian worker (kilt). Faces +z. Height ~1.2 units. */
export const Figure: React.FC<Props> = ({pos, ry = 0, s = 1, pose, t, kind, seed = 0}) => {
  const hero = kind === 'hero';
  const r = rigFor(pose, t + seed * 0.37);
  const skin = hero ? P.skin : P.skinWorker[Math.floor(hash(seed + 3) * 3)];
  const top = hero ? P.hoodie : skin;
  const bottom = hero ? P.pants : P.kilt;
  const hair = hero ? '#3a2418' : '#1d1612';
  return (
    <group position={[pos[0] + r.jitter, pos[1] + r.bob * s, pos[2]]} rotation={[0, ry, 0]} scale={s}>
      {/* legs: pivot at the hip */}
      <group position={[-0.1, 0.4, 0]} rotation={[r.legL, 0, 0]}>
        <Part p={[0, -0.2, 0]} s={[0.15, 0.4, 0.17]} c={hero ? P.pants : skin} />
      </group>
      <group position={[0.1, 0.4, 0]} rotation={[r.legR, 0, 0]}>
        <Part p={[0, -0.2, 0]} s={[0.15, 0.4, 0.17]} c={hero ? P.pants : skin} />
      </group>
      {!hero && <Part p={[0, 0.34, 0]} s={[0.46, 0.2, 0.3]} c={bottom} />}
      <group position={[0, 0.4, 0]} rotation={[r.lean, 0, 0]}>
        <Part p={[0, 0.25, 0]} s={[0.44, 0.5, 0.27]} c={top} />
        {hero && <Part p={[0, 0.5, -0.17]} s={[0.4, 0.2, 0.14]} c={P.hoodie} />}
        {/* head */}
        <Part p={[0, 0.66, 0]} s={[0.32, 0.32, 0.32]} c={skin} />
        <Part p={[0, 0.8, -0.01]} s={[0.35, 0.09, 0.35]} c={hair} />
        {!hero && <Part p={[0, 0.83, 0.06]} s={[0.37, 0.06, 0.26]} c={'#ffffff'} />}
        <Part p={[-0.08, 0.68, 0.165]} s={[0.05, 0.06, 0.02]} c={P.ink} />
        <Part p={[0.08, 0.68, 0.165]} s={[0.05, 0.06, 0.02]} c={P.ink} />
        {/* arms: pivot at the shoulder */}
        <group position={[-0.29, 0.45, 0]} rotation={[r.armL, 0, 0]}>
          <Part p={[0, -0.17, 0]} s={[0.12, 0.38, 0.12]} c={hero ? P.hoodie : skin} />
          <Part p={[0, -0.38, 0]} s={[0.11, 0.1, 0.11]} c={skin} />
        </group>
        <group position={[0.29, 0.45, 0]} rotation={[r.armR, 0, 0]}>
          <Part p={[0, -0.17, 0]} s={[0.12, 0.38, 0.12]} c={hero ? P.hoodie : skin} />
          <Part p={[0, -0.38, 0]} s={[0.11, 0.1, 0.11]} c={skin} />
          {pose === 'hammer' && (
            <group position={[0, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <Part p={[0, 0.12, 0]} s={[0.05, 0.3, 0.05]} c={P.wood} />
              <Part p={[0, 0.28, 0]} s={[0.17, 0.12, 0.12]} c="#6b6f78" />
            </group>
          )}
          {pose === 'pour' && (
            <group position={[0, -0.42, 0.05]} rotation={[0.9, 0, 0]}>
              <Part s={[0.2, 0.26, 0.2]} c="#c2762e" />
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
