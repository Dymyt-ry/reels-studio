export const W = 1080;
export const H = 1920;

/**
 * Meta's published Reels safe zone (14% top / 35% bottom / 6% sides) is the closest thing to an
 * official one (it is written for ads). Text sides use 120 px so the TikTok rail (x>960) stays clear too.
 */
export const SAFE = {top: 269, bottom: 1248, left: 120, right: 960};

export const C = {
  ink: '#0b0f1e',
  white: '#ffffff',
  yellow: '#ffd93b',
  red: '#ff4d5a',
  blue: '#3d6bff',
  navy: '#141c3d',
  skin: '#ffe0bd',
};

export const FONT = '"Arial Rounded MT Bold", "Arial Black", Impact, "Helvetica Neue", sans-serif';

/** deterministic 0..1 noise so renders are reproducible */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
