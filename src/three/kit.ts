import * as THREE from 'three';

/** low-poly palette, flat colours only */
export const P = {
  sky: '#5fb4ff',
  horizon: '#dff0ff',
  sand: '#e9bf6e',
  sandDark: '#e0bb73',
  wet: '#b98a4e',
  block: '#f5e8c4',
  casing: '#fffaf0',
  stone: '#d9c89c',
  hoodie: '#f26a1b',
  skin: '#ffd2a8',
  skinWorker: ['#b9774a', '#a86a40', '#c58656'] as string[],
  kilt: '#f6f0e1',
  pants: '#2c3a6b',
  rope: '#7a5230',
  wood: '#8b5a2b',
  water: '#4fb6ff',
  palm: '#4f9d4a',
  trunk: '#8a5a32',
  ink: '#241a14',
};

export const BOX = new THREE.BoxGeometry(1, 1, 1);

const mats = new Map<string, THREE.MeshStandardMaterial>();
/** one shared flat-shaded material per colour */
export const mat = (color: string) => {
  let m = mats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({color, flatShading: true, roughness: 1, metalness: 0});
    mats.set(color, m);
  }
  return m;
};
