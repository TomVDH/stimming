// Load order: route/load runs first.
import '../route/load.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';

let seed = 4242;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const range = (a: number, b: number) => a + (b - a) * rnd();

/* ---------- outside: the valley ---------- */
export const out = new THREE.Scene();
export const outCam = new THREE.PerspectiveCamera(50, 1, 1, 40000);
// No pass reads the depth, so the resolve copies colour only.
export const outRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false });
// Catenary masts stand every 50 m between the tracks.
export const NG = 16, NL = 6, LAMP_GAP = 50;
export const { L: TILE, NT, b: TB } = ROUTE.meta;
export const S0 = (name: string) => ROUTE.meta.stations.find(st => st[0] === name)![1];
// Three stretches from ride.json: the big lake, the plain, the mountain lake.
// Each weight is 0 to 1; the three always sum to 1.
export const sstep = (a: number, b: number, t: number) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SEG = ROUTE.ride.stretches.map(([n, d]) => S0(n) + d);
export const seg = (x: number) => {
  const s = ((x % TILE) + TILE) % TILE;
  const z = 1 - sstep(SEG[0], SEG[1], s) + sstep(TILE - 3000, TILE, s);
  const w = sstep(SEG[2], SEG[3], s) * (1 - sstep(TILE - 3000, TILE, s));
  return { z, l: Math.max(0, 1 - z - w), w };
};
// Route map rows: t runs left of the line, denser near it.
export const jOf = (t: number) => (-8 + Math.sqrt(64 + 4 * TB * (Math.min(Math.max(t, -400), 18400) + 400))) / (2 * TB);
export const townAt = (x: number, t: number) => {
  const i = Math.floor((((x % TILE) + TILE) % TILE) / TILE * ROUTE.w) % ROUTE.w, j = Math.round(jOf(t));
  return ROUTE.f[(j * ROUTE.w + i) * 2 + 1] / 250;
};
// The livery from ride.json at route metre x: 'ns', 'sncb'; '' without liveries.
export const liveryAt = (x: number) => { let v = ''; for (const [at, n] of ROUTE.ride.liveries ?? []) if (x >= at) v = n; return v; };
export const f8 = (v: number) => v.toFixed(8);
export const TAU = Math.PI * 2;

export const NOISE = /* glsl */`
float hash1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { return vec2(hash1(p), hash1(p + 17.17)); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash1(i), hash1(i + vec2(1, 0)), u.x), mix(hash1(i + vec2(0, 1)), hash1(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// Gradient noise, about -0.6 to 0.6, with no grid lines.
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 ga = hash2(i) * 2.0 - 1.0, gb = hash2(i + vec2(1.0, 0.0)) * 2.0 - 1.0;
  vec2 gc = hash2(i + vec2(0.0, 1.0)) * 2.0 - 1.0, gd = hash2(i + vec2(1.0, 1.0)) * 2.0 - 1.0;
  return mix(mix(dot(ga, f), dot(gb, f - vec2(1.0, 0.0)), u.x), mix(dot(gc, f - vec2(0.0, 1.0)), dot(gd, f - vec2(1.0, 1.0)), u.x), u.y);
}
// Ridged noise: sharp crests and eroded flanks.
float ridged(vec2 p, int oct) {
  float s = 0.0, a = 0.5, w = 1.0;
  for (int i = 0; i < 7; i++) {
    if (i >= oct) break;
    float n = max(1.0 - abs(gnoise(p) * 1.8), 0.0);
    n *= n;
    s += a * n * w;
    w = clamp(n * 1.6, 0.0, 1.0);
    p = mat2(1.6, -1.2, 1.2, 1.6) * p + 7.3;
    a *= 0.5;
  }
  return s;
}`;
