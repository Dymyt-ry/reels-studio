import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {hash} from '../theme';
import type {Prop, V3, World} from '../types';
import {clamp01, ease, val} from './camera';
import {Figure} from './Figure';
import {BOX, mat, P} from './kit';

// pyramid: base 25 blocks, 25 courses of 0.64 -> apex 16 (the real ratio is 230 m : 146.6 m)
const BH = 0.64;
const COURSES = 25;
const HALF = 12.5;
const SLOPE = 0.5 / BH; // inset per unit of height
export const hwAt = (y: number) => HALF - y * SLOPE;
const RAMP_RUN = 2.5;
const RAMP_W = 6;
const RAMP_STEPS = 30;

const backOut = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const frac = (x: number) => x - Math.floor(x);

// ---------------------------------------------------------------- instanced blocks that pop in
type Item = {x: number; y: number; z: number; a: number};
const dummy = new THREE.Object3D();

const Blocks: React.FC<{items: Item[]; progress: number; win: number; size: V3; base: string; spread?: number; seed?: number}> = ({items, progress, win, size, base, spread = 0.1, seed = 0}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = ref.current;
    const c = new THREE.Color();
    items.forEach((_, i) => {
      c.set(base).multiplyScalar(1 + (hash(i * 7.3 + seed) - 0.5) * spread * 2);
      m.setColorAt(i, c);
    });
    m.instanceColor!.needsUpdate = true;
  }, [items, base, seed, spread]);
  useLayoutEffect(() => {
    const m = ref.current;
    let count = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const u = (progress - it.a) / win;
      if (u <= 0) break;
      const k = clamp01(u);
      const s = k < 1 ? Math.max(0, backOut(k)) : 1;
      dummy.position.set(it.x, it.y + (1 - clamp01(k * 1.3)) * 1.2, it.z);
      dummy.scale.set(size[0] * s, size[1] * s, size[2] * s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      count++;
    }
    m.count = count;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[BOX, mat('#ffffff'), items.length]} castShadow receiveShadow frustumCulled={false} />
  );
};

const pyramidItems: Item[] = (() => {
  const items: Item[] = [];
  for (let k = 0; k < COURSES; k++) {
    const n = COURSES - k;
    const N = n * n;
    const order = [...Array(N).keys()].sort((a, b) => hash(k * 1000 + a) - hash(k * 1000 + b));
    order.forEach((cell, j) => items.push({x: (cell % n) - (n - 1) / 2, y: k * BH + BH / 2, z: Math.floor(cell / n) - (n - 1) / 2, a: k + j / N}));
  }
  return items;
})();

const Pyramid: React.FC<{c: number}> = ({c}) => (c > 0 ? <Blocks items={pyramidItems} progress={c} win={0.7} size={[1, BH, 1]} base={P.block} spread={0.07} seed={1} /> : null);

const Casing: React.FC<{c: number}> = ({c}) => {
  if (c <= 0) return null;
  const slices = [];
  for (let k = 0; k < COURSES; k++) {
    const k01 = clamp01((c - k) / 0.8);
    if (k01 <= 0) break;
    const s = k01 < 1 ? Math.max(0, backOut(k01)) : 1;
    const bot = 13.03 - 0.5 * k;
    const last = k === COURSES - 1;
    const top = last ? 0 : 13.03 - 0.5 * (k + 1);
    const h = last ? BH * 2 - 0.02 : BH;
    const y = last ? k * BH + h / 2 : k * BH + BH / 2;
    slices.push(
      <mesh key={k} geometry={sliceGeo(bot * Math.SQRT2, top * Math.SQRT2, h)} material={mat(P.casing)} position={[0, y, 0]} rotation={[0, Math.PI / 4, 0]} scale={[s, s, s]} receiveShadow castShadow />,
    );
  }
  return <>{slices}</>;
};
const geoCache = new Map<string, THREE.CylinderGeometry>();
const sliceGeo = (rb: number, rt: number, h: number) => {
  const key = `${rb.toFixed(3)}|${rt.toFixed(3)}|${h.toFixed(3)}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(rt, rb, h, 4, 1);
    geoCache.set(key, g);
  }
  return g;
};

const Ghost: React.FC = () => {
  const {cone, beams} = useMemo(() => {
    const cone = new THREE.ConeGeometry(HALF * Math.SQRT2, 16, 4);
    cone.rotateY(Math.PI / 4);
    cone.translate(0, 8, 0);
    const apex = new THREE.Vector3(0, 16, 0);
    const corners = [
      new THREE.Vector3(-HALF, 0, -HALF),
      new THREE.Vector3(HALF, 0, -HALF),
      new THREE.Vector3(HALF, 0, HALF),
      new THREE.Vector3(-HALF, 0, HALF),
    ];
    const edges: [THREE.Vector3, THREE.Vector3][] = [];
    corners.forEach((c, i) => {
      edges.push([c, apex], [c, corners[(i + 1) % 4]]);
    });
    // thick beams instead of 1 px GL lines, so the blueprint reads on a phone
    const beams = edges.map(([a, b]) => {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
      return {pos: mid.toArray() as V3, quat: q, len: a.distanceTo(b)};
    });
    return {cone, beams};
  }, []);
  return (
    <group>
      <mesh geometry={cone}>
        <meshBasicMaterial color="#a9dcff" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      {beams.map((b, i) => (
        <mesh key={i} geometry={BOX} position={b.pos} quaternion={b.quat} scale={[0.32, 0.32, b.len]}>
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- ground, sky, decor
const Ground: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(440, 440, 88, 88);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = clamp01((Math.hypot(x, z) - 60) / 50);
      pos.setY(i, d * (Math.sin(x * 0.06) * 3.2 + Math.sin(z * 0.045 + 1) * 2.6 + (hash(i) - 0.5) * 1.6 + 2));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color={P.sand} flatShading roughness={1} />
    </mesh>
  );
};

const Sky: React.FC<{pos: V3}> = ({pos}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(420, 24, 14);
    const top = new THREE.Color(P.sky);
    const hor = new THREE.Color(P.horizon);
    const col: number[] = [];
    const pa = g.attributes.position;
    const c = new THREE.Color();
    for (let i = 0; i < pa.count; i++) {
      const t = clamp01(pa.getY(i) / 420 / 0.55);
      c.copy(hor).lerp(top, t);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);
  const sun = new THREE.Vector3(30, 40, 25).normalize().multiplyScalar(380);
  return (
    <group position={pos}>
      <mesh geometry={geo} renderOrder={-2}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      <mesh position={sun.toArray()} scale={22} renderOrder={-1}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#fff6bf" fog={false} />
      </mesh>
    </group>
  );
};

const Palm: React.FC<{p: V3; s: number; seed: number}> = ({p, s, seed}) => (
  <group position={p} scale={s} rotation={[0, hash(seed) * 6, 0]}>
    <mesh position={[0, 2, 0]} castShadow material={mat(P.trunk)}>
      <cylinderGeometry args={[0.18, 0.3, 4, 5]} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[Math.cos((i / 5) * 6.283) * 0.9, 4.1, Math.sin((i / 5) * 6.283) * 0.9]} rotation={[0, -(i / 5) * 6.283, -0.75]} castShadow material={mat(P.palm)}>
        <boxGeometry args={[2.2, 0.08, 0.6]} />
      </mesh>
    ))}
  </group>
);

const Decor: React.FC<{t: number}> = ({t}) => {
  const palms = useMemo(() => {
    const out: {p: V3; s: number; seed: number}[] = [];
    for (let i = 0; i < 16; i++) {
      const a = hash(i * 3.1) * Math.PI * 2;
      const r = 58 + hash(i * 5.7) * 40;
      out.push({p: [Math.cos(a) * r, 0, Math.sin(a) * r], s: 0.9 + hash(i * 9.1) * 0.7, seed: i});
    }
    return out;
  }, []);
  return (
    <>
      {palms.map((q, i) => (
        <Palm key={i} {...q} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} position={[((hash(i * 2.2) - 0.5) * 300 + t * (0.8 + i * 0.1) + 150) % 300 - 150, 48 + hash(i * 4.4) * 20, -80 - hash(i * 6.1) * 120]}>
          <mesh geometry={BOX} scale={[14, 4, 6]}>
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh geometry={BOX} position={[3, 2.5, 0]} scale={[8, 4, 5]}>
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- props
const dirTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);

const Sledge: React.FC<{pos: V3; ry: number; pitch: number; workers: number; t: number; scale?: number; hero?: boolean}> = ({pos, ry, pitch, workers, t, scale = 1, hero}) => (
  <group position={pos} rotation={[0, ry, 0]} scale={scale}>
    <group rotation={[-pitch, 0, 0]}>
      <mesh geometry={BOX} material={mat(P.wood)} position={[-0.5, 0.07, 0]} scale={[0.12, 0.12, 2.2]} castShadow />
      <mesh geometry={BOX} material={mat(P.wood)} position={[0.5, 0.07, 0]} scale={[0.12, 0.12, 2.2]} castShadow />
      <mesh geometry={BOX} material={mat(P.wood)} position={[0, 0.17, 0]} scale={[1.3, 0.1, 1.9]} castShadow />
      <mesh geometry={BOX} material={mat(P.block)} position={[0, 0.58, 0]} scale={[1.1, 0.72, 1.1]} castShadow receiveShadow />
      <mesh geometry={BOX} material={mat(P.rope)} position={[0, 0.4, 1.05 + (workers * 1.1 + 1.2) / 2]} scale={[0.05, 0.05, workers * 1.1 + 1.2]} />
      {Array.from({length: workers}).map((_, i) => (
        <Figure key={i} kind={hero && i === 0 ? 'hero' : 'worker'} pose="pull" t={t} seed={i + 2} pos={[i % 2 ? 0.32 : -0.32, 0, 2.6 + i * 1.1]} ry={0} />
      ))}
    </group>
  </group>
);

const Strip: React.FC<{from: V3; to: V3}> = ({from, to}) => {
  const len = Math.hypot(to[0] - from[0], to[2] - from[2]);
  if (len < 0.05) return null;
  return <mesh geometry={BOX} material={mat(P.wet)} position={[(from[0] + to[0]) / 2, 0.025, (from[2] + to[2]) / 2]} rotation={[0, dirTo(from, to), 0]} scale={[3.4, 0.05, len]} receiveShadow />;
};

const Ramp: React.FC<{h: number}> = ({h}) => {
  if (h < 0.05) return null;
  const out = [];
  for (let i = 0; i < RAMP_STEPS; i++) {
    const yTop = (h * (i + 1)) / RAMP_STEPS;
    const zBack = hwAt(h) + (h - yTop) * RAMP_RUN - 0.3;
    const zFront = hwAt(h) + (h - (h * i) / RAMP_STEPS) * RAMP_RUN;
    out.push(<mesh key={i} geometry={BOX} material={mat(i % 2 ? '#c99a5b' : '#d3a96a')} position={[0, yTop / 2, (zBack + zFront) / 2]} scale={[RAMP_W, yTop, zFront - zBack]} castShadow receiveShadow />);
  }
  return <>{out}</>;
};

const Quarry: React.FC<{c: V3}> = ({c}) => (
  <group position={c}>
    {[
      {p: [0, 1.5, 0], s: [16, 3, 10], col: '#d8c79b'},
      {p: [2, 4.5, -1], s: [12, 3, 8], col: '#cdbb8e'},
      {p: [4, 7.5, -2], s: [8, 3, 6], col: '#c4b184'},
    ].map((b, i) => (
      <mesh key={i} geometry={BOX} material={mat(b.col)} position={b.p as V3} scale={b.s as V3} castShadow receiveShadow />
    ))}
    {[
      [-5, 0.32, 6.5],
      [-3.3, 0.32, 7.5],
      [-6.8, 0.32, 8.2],
    ].map((q, i) => (
      <mesh key={i} geometry={BOX} material={mat(P.block)} position={q as V3} scale={[1.4, 0.64, 1.4]} rotation={[0, hash(i) * 0.5, 0]} castShadow />
    ))}
  </group>
);

const Item: React.FC<{kind: 'bread' | 'beer'; p: V3; s: number; t: number}> = ({kind, p, s, t}) => (
  <group position={[p[0], p[1] + Math.sin(t * 3) * 0.12, p[2]]} rotation={[0, t * 1.8, 0]} scale={s}>
    {kind === 'bread' ? (
      <>
        <mesh geometry={BOX} material={mat('#c98a3d')} scale={[0.9, 0.42, 0.55]} castShadow />
        <mesh geometry={BOX} material={mat('#e5ad63')} position={[0, 0.22, 0]} scale={[0.8, 0.12, 0.46]} />
      </>
    ) : (
      <>
        <mesh geometry={BOX} material={mat('#f1b422')} scale={[0.5, 0.7, 0.5]} castShadow />
        <mesh geometry={BOX} material={mat('#ffffff')} position={[0, 0.4, 0]} scale={[0.56, 0.16, 0.56]} />
        <mesh geometry={BOX} material={mat('#f1b422')} position={[0.34, 0, 0]} scale={[0.14, 0.4, 0.14]} />
      </>
    )}
  </group>
);

const Props: React.FC<{props: Prop[]; p: number; t: number}> = ({props, p, t}) => {
  const rampProp = props.find((x) => x.t === 'ramp') as Extract<Prop, {t: 'ramp'}> | undefined;
  const rampH = rampProp ? val(rampProp.h, p) : 0;
  return (
    <>
      {props.map((pr, i) => {
        switch (pr.t) {
          case 'hero':
          case 'worker': {
            const at = pr.to ? lerp3(pr.p, pr.to, ease(clamp01(p))) : pr.p;
            const ry = pr.ry ?? (pr.to ? dirTo(pr.p, pr.to) : 0);
            return <Figure key={i} kind={pr.t} pose={pr.pose} t={t} pos={at} ry={ry} s={pr.s ?? 1} seed={(pr as {seed?: number}).seed ?? i} />;
          }
          case 'crowd': {
            return (
              <React.Fragment key={i}>
                {Array.from({length: pr.n}).map((_, k) => {
                  const sd = (pr.seed ?? 0) + k * 1.7;
                  const a = hash(sd) * Math.PI * 2;
                  const r = pr.r * (0.35 + 0.65 * Math.sqrt(hash(sd + 9)));
                  const bx = pr.c[0] + Math.cos(a) * r;
                  const bz = pr.c[2] + Math.sin(a) * r;
                  const w = 0.5 + hash(sd + 3) * 0.6;
                  const ph = hash(sd + 5) * 6.28;
                  const cx = bx + Math.cos(t * w + ph) * 1.4;
                  const cz = bz + Math.sin(t * w + ph) * 1.4;
                  const ry = Math.atan2(-Math.sin(t * w + ph), Math.cos(t * w + ph));
                  return <Figure key={k} kind="worker" pose="walk" t={t} seed={k + 5} pos={[cx, pr.c[1], cz]} ry={ry} s={0.95 + hash(sd + 7) * 0.2} />;
                })}
              </React.Fragment>
            );
          }
          case 'block': {
            const s = pr.size ?? [1.4, 0.9, 1.4];
            const j = pr.shake ? Math.sin(t * 40) * 0.02 : 0;
            return <mesh key={i} geometry={BOX} material={mat(P.block)} position={[pr.p[0] + j, pr.p[1] + s[1] / 2, pr.p[2]]} scale={s} castShadow receiveShadow />;
          }
          case 'field': {
            return <FieldBlocks key={i} c={pr.c} cols={pr.cols} rows={pr.rows} n={val(pr.n, p)} />;
          }
          case 'quarry':
            return <Quarry key={i} c={pr.c} />;
          case 'sledge': {
            const n = pr.n ?? 1;
            return (
              <React.Fragment key={i}>
                {Array.from({length: n}).map((_, k) => {
                  const ph = pr.loop ? frac(t * 0.12 + k / n) : 0.05 + 0.9 * ease(clamp01(p));
                  const pos = lerp3(pr.from, pr.to, ph);
                  return <Sledge key={k} pos={pos} ry={dirTo(pr.from, pr.to)} pitch={0} workers={pr.workers ?? 4} t={t} hero={pr.hero} />;
                })}
              </React.Fragment>
            );
          }
          case 'rampsledge': {
            if (rampH < 1) return null;
            return (
              <React.Fragment key={i}>
                {Array.from({length: pr.n}).map((_, k) => {
                  const ph = frac(t * 0.17 + k / pr.n);
                  const y = ph * rampH;
                  const z = hwAt(rampH) + (rampH - y) * RAMP_RUN;
                  const sc = Math.min(1, ph * 8, (1 - ph) * 8);
                  return <Sledge key={k} pos={[pr.lane, y, z]} ry={Math.PI} pitch={Math.atan(1 / RAMP_RUN)} workers={pr.workers ?? 3} t={t} scale={sc * (pr.scale ?? 1)} />;
                })}
              </React.Fragment>
            );
          }
          case 'water': {
            const q = ease(clamp01(p));
            const at = lerp3(pr.from, pr.to, q);
            const ry = dirTo(pr.from, pr.to);
            return (
              <React.Fragment key={i}>
                <Strip from={pr.from} to={at} />
                <Figure kind="worker" pose="pour" t={t} seed={11} pos={at} ry={ry} />
                {Array.from({length: 7}).map((_, k) => {
                  const f = frac(t * 2.2 + k / 7);
                  return <mesh key={k} geometry={BOX} material={mat(P.water)} position={[at[0] + Math.sin(ry) * (0.5 + f * 0.3), 0.95 - f * 0.9, at[2] + Math.cos(ry) * (0.5 + f * 0.3)]} scale={0.09} />;
                })}
              </React.Fragment>
            );
          }
          case 'wet':
            return <Strip key={i} from={pr.from} to={pr.to} />;
          case 'ramp':
            return <Ramp key={i} h={rampH} />;
          case 'item':
            return <Item key={i} kind={pr.kind} p={pr.p} s={pr.s ?? 1} t={t} />;
          case 'drop': {
            const u = clamp01((p - (pr.atP - 0.3)) / 0.3);
            if (p < pr.atP - 0.3) return null;
            const y = pr.p[1] + (1 - u * u) * pr.fromY;
            const land = p >= pr.atP ? 1 + Math.max(0, 0.25 - (p - pr.atP) * 2) : 1;
            return <mesh key={i} geometry={BOX} material={mat(P.block)} position={[pr.p[0], y + BH / 2, pr.p[2]]} scale={[1, BH / land, 1]} castShadow />;
          }
        }
      })}
    </>
  );
};

const fieldCache = new Map<string, Item[]>();
const FieldBlocks: React.FC<{c: V3; cols: number; rows: number; n: number}> = ({c, cols, rows, n}) => {
  const key = `${c.join(',')}|${cols}|${rows}`;
  let items = fieldCache.get(key);
  if (!items) {
    const cells = [...Array(cols * rows).keys()].sort((a, b) => hash(a) - hash(b));
    items = cells.map((cell, j) => ({x: c[0] + ((cell % cols) - (cols - 1) / 2) * 1.5, y: c[1] + 0.32, z: c[2] + (Math.floor(cell / cols) - (rows - 1) / 2) * 1.5, a: j}));
    fieldCache.set(key, items);
  }
  return <Blocks items={items} progress={n} win={4} size={[1, BH, 1]} base={P.block} spread={0.08} seed={5} />;
};

export const World3D: React.FC<{world: World; p: number; t: number; cam: V3}> = ({world, p, t, cam}) => (
  <>
    <fog attach="fog" args={[P.horizon, 120, 260]} />
    <ambientLight intensity={1.4} color="#fff4e0" />
    <directionalLight
      position={[30, 40, 25]}
      intensity={1.9}
      color="#fff0d0"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-48}
      shadow-camera-right={48}
      shadow-camera-top={48}
      shadow-camera-bottom={-48}
      shadow-camera-near={5}
      shadow-camera-far={140}
      shadow-bias={-0.0006}
      shadow-normalBias={0.04}
    />
    <Sky pos={cam} />
    <Ground />
    <Decor t={t} />
    <Pyramid c={val(world.courses, p)} />
    <Casing c={val(world.casing, p)} />
    {world.ghost && <Ghost />}
    <Props props={world.props ?? []} p={p} t={t} />
  </>
);
