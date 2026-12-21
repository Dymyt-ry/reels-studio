import * as THREE from 'three';
import {H, W} from '../theme';
import type {Anim, CamSpec, V3} from '../types';

export type CamState = {pos: V3; look: V3; fov: number};

export const ease = (p: number) => p * p * (3 - 2 * p);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const val = (a: Anim | undefined, p: number, d = 0) => (a === undefined ? d : typeof a === 'number' ? a : lerp(a[0], a[1], clamp01(p)));

/** camera for beat progress p (0..1): hard cut between beats, eased move inside a beat */
export const camAt = (c: CamSpec, p: number): CamState => {
  const t = ease(clamp01(p));
  const fov = lerp(c.fov ?? 50, c.fov2 ?? c.fov ?? 50, t);
  const look = lerp3(c.l, c.l2 ?? c.l, t);
  if (c.orbit) {
    const o = c.orbit;
    const a = (lerp(o.a0, o.a1, t) * Math.PI) / 180;
    const r = lerp(o.r, o.r2 ?? o.r, t);
    const h = lerp(o.h, o.h2 ?? o.h, t);
    return {pos: [o.c[0] + Math.sin(a) * r, h, o.c[2] + Math.cos(a) * r], look, fov};
  }
  return {pos: lerp3(c.p, c.p2 ?? c.p, t), look, fov};
};

export const makeCam = (s: CamState) => {
  const cam = new THREE.PerspectiveCamera(s.fov, W / H, 0.1, 700);
  cam.position.set(...s.pos);
  cam.lookAt(...s.look);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return cam;
};

/** world point -> pixel in the 1080x1920 frame (z<0 means behind the camera) */
export const toPx = (cam: THREE.PerspectiveCamera, v: V3): {x: number; y: number; vis: boolean} => {
  const p = new THREE.Vector3(...v).project(cam);
  return {x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H, vis: p.z > -1 && p.z < 1};
};
