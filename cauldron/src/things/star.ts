// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Star: a five-point star of warm gold glass, ridged like a cut gem, that glows.
// It follows sdStar and the k == 7 look in index.html.
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, mix, mx_noise_float, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

// The 2D distance to a five-point star, as sdStar5; a tip points along +z.
function sdStar5(px: number, py: number, r: number, rf: number) {
  const k1x = 0.809016994375, k1y = -0.587785252292, k2x = -k1x, k2y = k1y;
  px = Math.abs(px);
  let d = 2 * Math.max(k1x * px + k1y * py, 0); px -= d * k1x; py -= d * k1y;
  d = 2 * Math.max(k2x * px + k2y * py, 0); px -= d * k2x; py -= d * k2y;
  px = Math.abs(px);
  py -= r;
  const bax = rf * -k1y, bay = rf * k1x - 1;
  const h = Math.min(Math.max((px * bax + py * bay) / (bax * bax + bay * bay), 0), r);
  return Math.hypot(px - bax * h, py - bay * h) * Math.sign(py * bax - px * bay);
}
// The half-thickness: thin at the edge, rising to a flat top, plus the swell s.
const half = (d2: number, s: number) => Math.min(0.01 + 0.62 * Math.max(-d2, 0), 0.058) + s;

// The angles: every tip and every notch, with even steps between.
const STEPS = 8, RINGS = 24;
const ANG: number[] = [];
for (let k = 0; k < 10 * STEPS; k++) ANG.push(Math.PI / 2 + k / STEPS * Math.PI / 5);
// The edge's distance from the centre along each angle, found by halving.
const EDGE = ANG.map((a) => {
  let lo = 0, hi = 0.25;
  for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (sdStar5(m * Math.cos(a), m * Math.sin(a), 0.2, 0.48) < 0) lo = m; else hi = m; }
  return lo;
});

// The star at swell s, with flat facets so its ridges stay sharp.
function star(s: number) {
  const pos: number[] = [];
  const pt = (k: number, i: number, sy: number) => {
    const a = ANG[k % ANG.length], r = EDGE[k % ANG.length] * i / RINGS;
    const x = r * Math.cos(a), z = r * Math.sin(a);
    const erosion = spikes.cook ? Math.max(0, r - 0.104) * s * 52 : 0;
    return [x - erosion * Math.cos(a), sy * half(sdStar5(x, z, 0.2, 0.48), s), z - erosion * Math.sin(a)];
  };
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  const n = ANG.length;
  for (const sy of [1, -1]) for (let k = 0; k < n; k++) for (let i = 0; i < RINGS; i++) {
    const a = pt(k, i, sy), b = pt(k + 1, i, sy), c = pt(k, i + 1, sy), d = pt(k + 1, i + 1, sy);
    // The top faces up and the bottom down.
    if (sy > 0) { if (i > 0) tri(a, b, c); tri(b, d, c); } else { if (i > 0) tri(a, c, b); tri(b, c, d); }
  }
  // The rim: a thin wall round the edge.
  for (let k = 0; k < n; k++) {
    const a = pt(k, RINGS, 1), b = pt(k + 1, RINGS, 1), c = pt(k, RINGS, -1), d = pt(k + 1, RINGS, -1);
    tri(a, b, c); tri(b, d, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// Moves a geometry between its raw and cooked shapes.
function cooker(g: BufferGeometry, done: BufferGeometry) {
  const pa = g.attributes.position, na = g.attributes.normal;
  const p0 = Float32Array.from(pa.array), p1 = done.attributes.position.array;
  const n0 = Float32Array.from(na.array), n1 = done.attributes.normal.array;
  done.computeBoundingSphere();
  g.boundingSphere = done.boundingSphere;
  return (t: number) => {
    for (let i = 0; i < p0.length; i++) { pa.array[i] = p0[i] + (p1[i] - p0[i]) * t; na.array[i] = n0[i] + (n1[i] - n0[i]) * t; }
    pa.needsUpdate = true; na.needsUpdate = true;
  };
}

// TSL helpers: an OKLCH colour, a 0 to 1 noise.
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const n01 = (p) => mx_noise_float(p).mul(0.75).add(0.5).clamp(0, 1);
// Cooking deepens every thing a little toward brown, as shadeThing does.
const deepen = (c, t) => c.mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), smoothstep(0, 1, t).mul(0.45)));

export const thing: ThingModule = {
  id: 'star',
  build() {
    const t = uniform(0);
    const p = positionLocal;
    // Warm gold glass, brighter on the faces, with sparks caught inside.
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = deepen(mix(C(0.84, 0.15, 80), C(0.95, 0.1, 95), 0.3), t);
    mat.roughnessNode = mix(float(0.1), float(0.07), t);
    const spark = smoothstep(0.9, 0.97, n01(p.mul(90)));
    // It glows, and glows more as it cooks.
    mat.emissiveNode = C(0.85, 0.16, 85).mul(t.mul(0.6).add(0.3)).add(C(0.97, 0.08, 95).mul(spark.mul(0.8)));

    const g = star(0), done = star(0.012);
    const grow = cooker(g, done);
    done.dispose();
    let last = -1;
    return {
      root: new Mesh(g, mat),
      cook(v: number) {
        t.value = v;
        if (Math.abs(v - last) > 0.002) { last = v; grow(v); }
      },
      dispose() { g.dispose(); mat.dispose(); },
    };
  },
};
