import * as THREE from 'three';
import { SHORE_Z } from '../util.ts';
import { game } from '../state.ts';
import { noise } from '../main.ts';
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// The harbour city, after Vancouver: the West End and downtown on a low peninsula,
// Stanley Park's forest to the west, the inlet, then the North Shore and its range.
export const INLET = [1550, 2650];
export const peak = (x: number, b: number, px: number, pb: number, r: number, h: number) => h * Math.exp(-((x - px) ** 2 + (b - pb) ** 2) / (r * r));
// The winter island: one snowy hill out on open water, a white range far off.
export const ISLE = { x: 150, z: -1250 };

export const shoreZ = (x: number) => SHORE_Z + 120 * noise(x * 0.0004, 7.7);
// Height at x, b metres inland from the waterline: the festival bay.
export function bayH(x: number, b: number) {
  if (b < 0) return -2 + b * 0.05;
  const beach = 1.2 + 1.5 * smooth(0, 90, b);
  // Three ridged octaves cut spurs and gullies into the range.
  const r1 = 1 - Math.abs(noise(x * 0.00035, b * 0.0006 + 3.3));
  const r2 = 1 - Math.abs(noise(x * 0.0013, b * 0.0019 + 7.1));
  const r3 = 1 - Math.abs(noise(x * 0.0042, b * 0.0052 + 1.9));
  const m = 45 + 170 * r1 * r1 * (0.6 + 0.4 * noise(x * 0.0001, 1.7)) + 60 * r2 * r2 * r1 + 18 * r3 * r2 + 5 * noise(x * 0.012, b * 0.014);
  return beach + smooth(70, 650, b) * Math.max(0, m);
}
export function cityH(x: number, b: number) {
  if (b < 0) return -2 + b * 0.05;
  // The peninsula: a seawall, then ground that climbs to a low spine.
  const park = smooth(-650, -950, x);
  const pen = 3 + 22 * smooth(80, 1300, b) * (1 - park) + park * smooth(0, 140, b) * (28 + 10 * noise(x * 0.004, b * 0.004));
  if (b < INLET[0]) return pen;
  // The inlet: the banks drop into deep water.
  if (b < INLET[1]) return Math.min(pen * smooth(INLET[0] + 60, INLET[0], b), -6 + 8 * smooth(INLET[1] - 60, INLET[1], b));
  // The North Shore: a lit hillside, then the range.
  const u = b - INLET[1];
  // The range takes the bay's three ridged octaves, scaled to its distance.
  const hill = 2 + 400 * Math.pow(smooth(0, 1600, u), 1.2) + 4 * noise(x * 0.01, b * 0.01);
  const r1 = 1 - Math.abs(noise(x * 0.0001, u * 0.00017 + 3.3));
  const r2 = 1 - Math.abs(noise(x * 0.00037, u * 0.00054 + 7.1));
  const r3 = 1 - Math.abs(noise(x * 0.0012, u * 0.0015 + 1.9));
  const crest = 260 + 700 * r1 * r1 * (0.6 + 0.4 * noise(x * 0.00003, 1.7)) + 250 * r2 * r2 * r1 + 75 * r3 * r2 + 20 * noise(x * 0.0035, b * 0.004);
  // A valley after the near range keeps the two skylines apart.
  const near = Math.max(0, crest) * smooth(600, 3600, u) * (1 - 0.6 * smooth(3900, 5600, u));
  // The far massif stands higher and broader, pale in the haze.
  const f1 = 1 - Math.abs(noise(x * 0.00016, u * 0.00016 + 11.2));
  const f2 = 1 - Math.abs(noise(x * 0.0005, u * 0.0005 + 4.4));
  const f3 = 1 - Math.abs(noise(x * 0.0015, u * 0.0016 + 8.6));
  const far = (1600 + 900 * f1 * f1 + 340 * f2 * f2 * f1 + 90 * f3 * f2) * smooth(4900, 7600, u) * (1 - 0.35 * smooth(7900, 8850, u));
  const m = Math.max(near, far);
  return hill + m;
}
// Land height for the current place; the island has its own path in sceneH.
export function landH(x: number, b: number) { return game.place === 'city' ? cityH(x, b) : bayH(x, b); }
export const isleR = (a: number) => 320 + 70 * noise(Math.cos(a) * 0.9, Math.sin(a) * 0.9 + 4.2);
export function islandH(x: number, z: number) {
  const dx = x - ISLE.x, dz = (z - ISLE.z) * 1.15, r = Math.hypot(dx, dz), R = isleR(Math.atan2(dz, dx)), u = 1 - r / R;
  let h = -6;
  // A low dome with two humps and rough ground.
  if (u > 0) {
    const k1 = Math.exp(-((dx + 70) ** 2 + dz * dz) / 16200), k2 = Math.exp(-((dx - 130) ** 2 + (dz + 40) ** 2) / 9800);
    h = 2 + 26 * Math.pow(u, 0.9) + (62 * k1 + 34 * k2) * Math.min(1, u * 3) + 5 * noise(x * 0.02, z * 0.02) + 2 * noise(x * 0.08, z * 0.08);
  }
  else if (u > -0.1) h = 2 + 80 * u;
  // The far range stands about 7 km off.
  const far = smooth(-6200, -7600, z);
  if (far > 0) { const r1 = 1 - Math.abs(noise(x * 0.00025, 3.1)); h = Math.max(h, far * (120 + 520 * r1 * r1 + 60 * noise(x * 0.002, 1.3))); }
  return h;
}
// A point on the island: angle round it (pi/2 faces the shore), share of its radius, lift.
export const isleAt = (a: number, f: number, y = 0) => {
  const r = isleR(a) * f, x = ISLE.x + Math.cos(a) * r, z = ISLE.z + (Math.sin(a) * r) / 1.15;
  return new THREE.Vector3(x, islandH(x, z) + y, z);
};
// Height at any point, for every scene.
export const sceneH = (x: number, z: number) => (game.place === 'island' ? islandH(x, z) : landH(x, shoreZ(x) - z));
// A point on the land: x across, b inland, lifted by y.
export const landAt = (x: number, b: number, y = 0) => new THREE.Vector3(x, landH(x, b) + y, shoreZ(x) - b);
// The island scene's land: one grid, finest round the island.
export function gridGeometry() {
  const NX = 480, NZ = 220, pos = [], bb = [], idx = [];
  for (let j = 0; j <= NZ; j++) {
    const z = -200 - 9300 * Math.pow(j / NZ, 1.8);
    for (let i = 0; i <= NX; i++) {
      const u = (i / NX) * 2 - 1, x = Math.sign(u) * 9000 * Math.pow(Math.abs(u), 2.2) + ISLE.x * (1 - Math.abs(u));
      const h = islandH(x, z);
      pos.push(x, h, z);
      bb.push(h);
    }
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, c = a + NX + 1;
    idx.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(bb, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function landGeometry() {
  const city = game.place === 'city', NX = 760, NB = city ? 200 : 96, pos = [], bb = [], idx = [];
  for (let j = 0; j <= NB; j++) {
    // Rows bunch up near the shore, where the beach sits.
    const b = -30 + (city ? 11530 : 1630) * Math.pow(j / NB, city ? 1.9 : 1.6);
    for (let i = 0; i <= NX; i++) {
      const x = -9000 + 18000 * (i / NX);
      pos.push(x, landH(x, b), shoreZ(x) - b);
      bb.push(b);
    }
  }
  for (let j = 0; j < NB; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, c = a + NX + 1;
    idx.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(bb, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
