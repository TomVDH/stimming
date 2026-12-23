// The live light probe: a small all-round picture of the outside.
// Nine colours per picture (spherical harmonics) light the wing softly.
import * as THREE from 'three';

type Vec3 = [number, number, number];
export interface Probe {
  // The nine colours, eased, in world axes and irradiance units.
  sh: THREE.Vector3[];
  // How much the probe replaces the still light, 0 to 1.
  k: number;
  // Counts the fresh starts, one per new hour or place.
  cuts: number;
}

const N = 16;
// Grey paint takes the light's strength and part of its hue.
const HUE = 0.6;
// Gains that hold the wing at its approved brightness.
// Sunlit land and cloud count more, as on the flat bounce before.
// Town light counts least: its lamps are bright already.
const SKY_K = 2.3, SUN_LAND = 3.4, TOWN_LAND = 1.2;
// Six world axes: forward, right and up of each face.
const FACES: { F: Vec3; R: Vec3; U: Vec3 }[] = [
  { F: [1, 0, 0], R: [0, 0, -1], U: [0, 1, 0] }, { F: [-1, 0, 0], R: [0, 0, 1], U: [0, 1, 0] },
  { F: [0, 1, 0], R: [1, 0, 0], U: [0, 0, -1] }, { F: [0, -1, 0], R: [1, 0, 0], U: [0, 0, 1] },
  { F: [0, 0, 1], R: [1, 0, 0], U: [0, 1, 0] }, { F: [0, 0, -1], R: [-1, 0, 0], U: [0, 1, 0] },
];

// The nine basis values for a unit direction, in three.js order.
export function shBasis(x: number, y: number, z: number): number[] {
  return [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
}
// The light on a surface that faces n, as in the shader.
export function shIrradiance(sh: THREE.Vector3[], n: { x: number; y: number; z: number }): Vec3 {
  const { x, y, z } = n;
  const w = [0.886227, 1.023328 * y, 1.023328 * z, 1.023328 * x, 0.858086 * x * y, 0.858086 * y * z, 0.743125 * z * z - 0.247708, 0.858086 * x * z, 0.429043 * (x * x - y * y)];
  return (['x', 'y', 'z'] as const).map(c => Math.max(0, w.reduce((a, v, i) => a + v * sh[i][c], 0))) as Vec3;
}
// One face's share of the nine colours, from its pixels.
// day is 1 in full sun and 0 at night.
export function faceSH({ F, R, U }: { F: Vec3; R: Vec3; U: Vec3 }, px: Float32Array, n: number, day = 1): Float32Array {
  const out = new Float32Array(27), land = TOWN_LAND + (SUN_LAND - TOWN_LAND) * day;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (2 * i + 1) / n - 1, v = (2 * j + 1) / n - 1, l2 = 1 + u * u + v * v, l = Math.sqrt(l2);
    // Corner pixels cover less of the sphere.
    const w = 4 / (n * n * l2 * l), o = (j * n + i) * 4;
    const c = [px[o], px[o + 1], px[o + 2]];
    if (!c.every(Number.isFinite)) continue;
    const y = 0.3 * c[0] + 0.5 * c[1] + 0.2 * c[2];
    const d = [0, 1, 2].map(a => (F[a] + R[a] * u + U[a] * v) / l) as Vec3, b = shBasis(...d);
    // The horizon dips 3.4 degrees below level.
    const g = w * (d[1] < -0.06 ? land : SKY_K);
    for (let k = 0; k < 9; k++) for (let a = 0; a < 3; a++) out[k * 3 + a] += b[k] * g * (y + (c[a] - y) * HUE);
  }
  return out;
}
// The light now against its own average of the last minute.
// So passing clouds show, and the approved mean level holds.
export function createSwing(tau = 60) {
  const mean: Vec3 = [1, 1, 1];
  let cut = -1;
  return (probe: Probe, E: Vec3, dt: number): Vec3 => {
    const e = probe.cuts === cut ? 1 - Math.exp(-dt / tau) : 1;
    cut = probe.cuts;
    return E.map((v, i) => {
      mean[i] += (v - mean[i]) * e;
      return Math.min(1.5, Math.max(0.7, (v + 1e-4) / (mean[i] + 1e-4)));
    }) as Vec3;
  };
}
// draw renders one face of the outside into the set target.
export function createProbe(renderer: THREE.WebGLRenderer, draw: (face: { F: Vec3; R: Vec3; U: Vec3 }, n: number) => void) {
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const out: Probe = { sh: Array.from({ length: 9 }, () => new THREE.Vector3()), k: 0, cuts: 0 };
  const part: (Float32Array | null)[] = FACES.map(() => null);
  let next = 0, wait = 0, key: unknown = null, gen = 0, snap = true, dead = false, busy = 0;
  function shoot(i: number, day: number) {
    const g = gen;
    renderer.setRenderTarget(rt);
    draw(FACES[i], N);
    busy++;
    // The read waits in the background, so no frame stalls.
    renderer.readRenderTargetPixelsAsync(rt, 0, 0, N, N, new Float32Array(N * N * 4))
      .then(px => { if (g === gen) part[i] = faceSH(FACES[i], px as Float32Array, N, day); })
      .catch(() => { dead = true; })
      .finally(() => { busy--; });
  }
  return {
    out,
    // gap is the seconds between two faces; 0 rests the probe.
    // A new cut (hour or place) redraws all six faces at once.
    step(dt: number, gap: number, cut: unknown, day: number) {
      if (!gap || dead) { out.k = 0; snap = true; key = null; return; }
      if (cut !== key) {
        key = cut; gen++; snap = true; part.fill(null);
        for (let i = 0; i < 6; i++) shoot(i, day);
      } else if ((wait -= dt) <= 0 && busy < 3) {
        wait = gap; shoot(next, day); next = (next + 1) % 6;
      }
      if (part.some(p => !p)) return;
      const e = snap ? 1 : 1 - Math.exp(-dt / 0.5);
      out.sh.forEach((v, k) => {
        const s = [0, 1, 2].map(a => part.reduce((q, p) => q + p![k * 3 + a], 0));
        v.x += (s[0] - v.x) * e; v.y += (s[1] - v.y) * e; v.z += (s[2] - v.z) * e;
      });
      if (snap) out.cuts++;
      snap = false; out.k = 1;
    },
  };
}
