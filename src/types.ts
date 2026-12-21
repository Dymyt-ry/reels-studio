export type Expr = 'neutral' | 'worried' | 'shocked' | 'smile' | 'asleep';

export type CharSpec = {
  x: number;
  y?: number;
  scale?: number;
  color: string;
  expr?: Expr;
  hat?: 'beanie';
  flip?: boolean;
};

export type ChatMsg = {
  from: string;
  text: string;
  /** ms after beat start; <0 = already on screen */
  atMs: number;
  me?: boolean;
  old?: boolean;
  flag?: string;
};

// ------------------------------------------------------------------ 3D explainer scenes
export type V3 = [number, number, number];
/** a number, or [from, to] animated linearly over the beat */
export type Anim = number | [number, number];

export type Pose = 'idle' | 'walk' | 'hammer' | 'cheer' | 'pull' | 'strain' | 'pour' | 'point';

export type Prop =
  | {t: 'hero'; p: V3; to?: V3; ry?: number; pose: Pose; s?: number}
  | {t: 'worker'; p: V3; to?: V3; ry?: number; pose: Pose; s?: number; seed?: number}
  | {t: 'crowd'; c: V3; n: number; r: number; seed?: number}
  | {t: 'block'; p: V3; size?: V3; shake?: boolean}
  | {t: 'field'; c: V3; cols: number; rows: number; n: Anim}
  | {t: 'quarry'; c: V3}
  | {t: 'sledge'; from: V3; to: V3; workers?: number; n?: number; loop?: boolean; hero?: boolean}
  | {t: 'rampsledge'; lane: number; n: number; workers?: number; scale?: number}
  | {t: 'water'; from: V3; to: V3}
  | {t: 'wet'; from: V3; to: V3}
  | {t: 'ramp'; h: Anim}
  | {t: 'item'; kind: 'bread' | 'beer'; p: V3; s?: number}
  | {t: 'drop'; p: V3; fromY: number; atP: number};

export type World = {
  courses?: Anim; // 0..25 pyramid courses of blocks
  casing?: Anim; // 0..25 smooth casing slices
  ghost?: boolean; // transparent outline of the finished pyramid
  props?: Prop[];
};

export type CamSpec = {
  p: V3;
  l: V3;
  p2?: V3;
  l2?: V3;
  fov?: number;
  fov2?: number;
  /** orbit around `orbit.c` instead of p/p2 (degrees, 0 = +z side) */
  orbit?: {c: V3; r: number; h: number; a0: number; a1: number; r2?: number; h2?: number};
};

type OverBase = {atMs?: number; atWord?: string; offsetMs?: number; sfx?: string; sfxGain?: number};
export type Over =
  | (OverBase & {t: 'callout'; text: string; at: V3; at2?: V3; dx: number; dy: number})
  | (OverBase & {t: 'pop'; text: string; x: number; y: number; rot?: number; size?: number; color?: string; durMs?: number})
  | (OverBase & {t: 'counter'; label?: string; from: number; to: number; prefix?: string; suffix?: string; durMs?: number; y?: number})
  | (OverBase & {t: 'ruler'; a: V3; b: V3; text: string});

export type Scene =
  | {kind: 'room'; room: 'hatch' | 'table'; chars?: CharSpec[]}
  | {kind: 'chat'; chat: {title: string; sub: string; messages: ChatMsg[]}}
  | {kind: 'cctv'; thermal?: boolean}
  | {kind: 'vote'; options: [string, string]; comment: string; part: string}
  | {kind: 'three'; cam: CamSpec; world: World; over?: Over[]};

export type Word = {text: string; startF: number; endF: number; kw: boolean};

export type Beat = {
  id: string;
  text: string;
  scene: Scene;
  hud?: {day?: number; people?: number; temp?: number};
  hudAtMs?: number;
  sfxMs?: {clip: string; gain: number; ms: number}[];
  startF: number;
  durF: number;
  words: Word[];
};

export type Timeline = {
  id: string;
  title: string;
  lang: string;
  fps: number;
  width: number;
  height: number;
  /** 2D storytime episodes only */
  hud?: {day: number; people: number; temp: number};
  labels?: {day: string; people: string; temp: string};
  /** caption baseline (px from top); default = bottom of the safe zone */
  capBottom?: number;
  /** caption width estimate per letter (default 58); raise it for wide fonts/languages so chunks do not wrap */
  capLetterPx?: number;
  audio: string;
  totalF: number;
  beats: Beat[];
};
