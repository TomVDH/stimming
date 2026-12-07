import { initPage, whenVisible, fitCanvas, onQuality, oklchLinear, reduced, onReducedChange, audioKit, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { FLASHGUARD } from '../../shared/flashguard.js';
mark('libs');

const stage = document.getElementById('stage') as HTMLElement;
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- bar ---------- */
// The handlers bind once the GL exists.
type Laser = 'green' | 'red' | 'blue';
type Smoke = 'light' | 'dense';
type Look = 'volume' | 'particles';
type Vec3 = number[];
type Ring = {
  on: boolean; p: Float64Array; q: Float64Array; v: Float64Array;
  G: number; G0: number; a: number; a0: number; age: number; R0: number; m: number; ph: number; amp: number; born: number;
  ph2: number; dying: boolean; c: Vec3; n: Vec3; side: number | null;
};
type Slot = { fade: number; dead: number; born: number; burst: boolean };
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type VolTarget = { fb: WebGLFramebuffer; w: number; h: number; a: Target; b: Target };
type Program = { p: WebGLProgram; v: WebGLShader; f: WebGLShader; u: Record<string, WebGLUniformLocation | null> };
type Programs = Record<'haze' | 'advect' | 'seed' | 'part' | 'splat' | 'blur' | 'vol' | 'ghost' | 'bright' | 'down' | 'up' | 'grade', Program>;
type State = { r: Target; w: Target; swap(): void };
type ParallelShaderCompile = { COMPLETION_STATUS_KHR: number };
type Pointer = { id: number; x0: number; y0: number; drag: boolean; held: boolean; th: number };
type Queued = { t: number; fn: () => void };

const act: { sheet(v: 'across' | 'scan'): void; pair(): void; collide(): void; clear(): void; laser(v: Laser): void; reset(): void } = { sheet() {}, pair() {}, collide() {}, clear() {}, laser() {}, reset() {} };
const LASER: Record<Laser, [number, number, number]> = { green: [0.87, 0.29, 142], red: [0.63, 0.25, 29], blue: [0.55, 0.24, 264] };
const ui = initPage({ id: 'vortex', bar: {
  choice: { label: 'Sheet', value: 'across', options: [
    { value: 'across', label: 'Across' }, { value: 'scan', label: 'Scan' },
  ], onPick: v => act.sheet(v as 'across' | 'scan') },
  slider: { label: 'Haze', min: 0, max: 1, step: 0.01, value: 0.5, onInput: v => { haze = v; still(); } },
  actions: [
    { verb: 'pair', label: 'Pair', key: 'P', onPress: () => act.pair() },
    { verb: 'collide', label: 'Collide', key: 'C', onPress: () => act.collide() },
    { verb: 'clear', key: 'X', onPress: () => act.clear() },
  ],
  settings: [
    { type: 'choice', id: 'laser', label: 'Laser', value: 'green', persist: true,
      options: [{ value: 'green', label: 'Green' }, { value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }], onPick: v => act.laser(v as Laser) },
    { type: 'choice', id: 'render', label: 'Smoke', value: 'volume', persist: true,
      options: [{ value: 'volume', label: 'Volume' }, { value: 'particles', label: 'Particles' }], onPick: v => { look = v as Look; still(); } },
    { type: 'choice', id: 'smoke', label: 'Density', value: 'light', persist: true,
      options: [{ value: 'light', label: 'Light' }, { value: 'dense', label: 'Dense' }], onPick: v => { smoke = v as Smoke; still(); } },
    { type: 'slider', id: 'breakup', label: 'Breakup', min: 0, max: 1, step: 0.01, value: 0.5, persist: true, onInput: v => { breakup = v; } },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['click', 'fire a ring'], ['drag', 'aim the cannon'], ['hold', 'charge a ring'], ['space', 'fire a pair of rings']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Fire a ring'], ['drag', 'Aim the cannon'], ['hold', 'Charge a ring'], ['release', 'Fire the ring'],
    ['space', 'Fire a pair of rings'], ['P', 'Fire a pair of rings'], ['C', 'Collide two rings'], ['X', 'Clear the rings']],
} });
let sheetMode: 'across' | 'scan' = 'across', haze = ui.slider?.value ?? 0.5;
let laser: Laser = ui.setting('laser')?.value as Laser ?? 'green', smoke: Smoke = ui.setting('smoke')?.value as Smoke ?? 'light';
let breakup = ui.setting('breakup')?.value ?? 0.5;
// Two smoke looks: a raymarched volume, or the particles themselves.
let look: Look = ui.setting('render')?.value as Look ?? 'volume';

const introDone = playIntro({ ready: pageReady() });

/* ---------- K7: vortex filaments ---------- */
// Each ring is a closed filament of N nodes with circulation G and core radius a.
// Every node moves with the regularized Biot-Savart velocity of all filaments.
// Sixteen rings and their smoke can live at once.
const N = 32, SLOTS = 16, INV4PI = 1 / (4 * Math.PI);
// Core spread rate, circulation life and entrainment growth, per second.
const NU = 1.2e-4, TAU_G = 11, GROW = 0.035;
// Lobes grow at this rate per second; Breakup sets it.
const lobeRate = () => 0.25 + 0.7 * breakup;
const rings = Array.from({ length: SLOTS }, () => ({
  on: false, p: new Float64Array(N * 3), q: new Float64Array(N * 3), v: new Float64Array(N * 3),
  G: 0, G0: 0, a: 0.04, a0: 0.04, age: 0, R0: 0.18, m: 6, ph: 0, amp: 0, born: 0,
}) as Ring);
// Induced velocity at (x, y, z); src picks the node array, 'p' or 'q'.
function induced(x: number, y: number, z: number, src: 'p' | 'q', out: Vec3, only: Ring | null = null) {
  let ux = 0, uy = 0, uz = 0;
  for (const r of only ? [only] : rings) {
    if (!r.on) continue;
    const P = r[src], k = r.G * INV4PI, a2 = r.a * r.a;
    let x0 = P[(N - 1) * 3], y0 = P[(N - 1) * 3 + 1], z0 = P[(N - 1) * 3 + 2];
    for (let i = 0; i < N; i++) {
      const x1 = P[i * 3], y1 = P[i * 3 + 1], z1 = P[i * 3 + 2];
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const rx = x - (x0 + x1) * 0.5, ry = y - (y0 + y1) * 0.5, rz = z - (z0 + z1) * 0.5;
      const d2 = rx * rx + ry * ry + rz * rz + a2, f = k / (d2 * Math.sqrt(d2));
      ux += (dy * rz - dz * ry) * f;
      uy += (dz * rx - dx * rz) * f;
      uz += (dx * ry - dy * rx) * f;
      x0 = x1; y0 = y1; z0 = z1;
    }
  }
  out[0] = ux; out[1] = uy; out[2] = uz;
}
const tmp = [0, 0, 0];
function velocities(src: 'p' | 'q') {
  for (const r of rings) {
    if (!r.on) continue;
    const P = r[src];
    for (let i = 0; i < N; i++) {
      induced(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], src, tmp);
      r.v[i * 3] = tmp[0]; r.v[i * 3 + 1] = tmp[1]; r.v[i * 3 + 2] = tmp[2];
    }
  }
}
// The centroid and the travel normal of a ring.
function frameOf(r: Ring) {
  const P = r.p, c = [0, 0, 0], n = [0, 0, 0];
  for (let i = 0; i < N; i++) { c[0] += P[i * 3]; c[1] += P[i * 3 + 1]; c[2] += P[i * 3 + 2]; }
  c[0] /= N; c[1] /= N; c[2] /= N;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const ax = P[i * 3] - c[0], ay = P[i * 3 + 1] - c[1], az = P[i * 3 + 2] - c[2];
    const bx = P[j * 3] - c[0], by = P[j * 3 + 1] - c[1], bz = P[j * 3 + 2] - c[2];
    n[0] += ay * bz - az * by; n[1] += az * bx - ax * bz; n[2] += ax * by - ay * bx;
  }
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return { c, n: [n[0] / l, n[1] / l, n[2] / l] };
}
// One midpoint step for every live ring.
function filamentStep(dt: number) {
  velocities('p');
  for (const r of rings) if (r.on) for (let i = 0; i < N * 3; i++) r.q[i] = r.p[i] + r.v[i] * dt * 0.5;
  velocities('q');
  for (const r of rings) {
    if (!r.on) continue;
    for (let i = 0; i < N * 3; i++) r.p[i] += r.v[i] * dt;
    r.age += dt;
    r.a = Math.sqrt(r.a0 * r.a0 + 4 * NU * r.age);
    // Lobes grow from the seeded wave; big lobes kill the ring fast.
    const sigma = lobeRate();
    const amp = Math.min(r.R0 * 0.4, r.amp * Math.exp(sigma * r.age));
    const life = r.dying ? 0.45 : amp > r.R0 * 0.22 ? 1.1 : TAU_G;
    r.G *= Math.exp(-dt / life);
    const { c, n } = frameOf(r);
    const g = 1 + GROW * dt, da = amp * sigma * dt;
    for (let i = 0; i < N; i++) {
      const o = i * 3;
      let rx = r.p[o] - c[0], ry = r.p[o + 1] - c[1], rz = r.p[o + 2] - c[2];
      const ax = (rx * n[0] + ry * n[1] + rz * n[2]);
      // The in-plane radial direction of this node.
      let px = rx - ax * n[0], py = ry - ax * n[1], pz = rz - ax * n[2];
      const pl = Math.hypot(px, py, pz) || 1;
      px /= pl; py /= pl; pz /= pl;
      // Two modes with their own phases keep the wave irregular.
      const w = r.m * TAU * i / N + r.ph, w2 = (r.m + 3) * TAU * i / N + r.ph2;
      const s = (Math.sin(w) * 0.7 + Math.sin(w2) * 0.3) * da, k = (Math.cos(w) * 0.7 - Math.cos(w2 * 1.1) * 0.3) * da * 0.6;
      r.p[o] = c[0] + rx * g + px * s + n[0] * k;
      r.p[o + 1] = c[1] + ry * g + py * s + n[1] * k;
      r.p[o + 2] = c[2] + rz * g + pz * s + n[2] * k;
    }
    // Fog is a touch heavier than air, so old rings sink a little.
    const sink = 0.025 * clamp((r.age - 0.5) / 2.5) * dt;
    for (let i = 0; i < N; i++) r.p[i * 3 + 1] -= sink;
    r.c = c;
    r.n = n;
    if (r.G < r.G0 * 0.12 || Math.hypot(c[0], c[1], c[2]) > 4.5 || r.age > 22) kill(r);
  }
  meet();
}
// Head-on cores that come within 2a end both rings in tendrils.
// Filaments cannot reconnect, so this stands in for the split.
function meet() {
  for (let i = 0; i < SLOTS; i++) for (let j = i + 1; j < SLOTS; j++) {
    const A = rings[i], B = rings[j];
    if (!A.on || !B.on || (A.dying && B.dying)) continue;
    if (A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] > -0.3) continue;
    const lim = 4 * Math.max(A.a, B.a) ** 2;
    let hit = false;
    for (let a = 0; a < N && !hit; a++) for (let b = 0; b < N; b++) {
      const dx = A.p[a * 3] - B.p[b * 3], dy = A.p[a * 3 + 1] - B.p[b * 3 + 1], dz = A.p[a * 3 + 2] - B.p[b * 3 + 2];
      if (dx * dx + dy * dy + dz * dz < lim) { hit = true; break; }
    }
    if (hit) A.dying = B.dying = true;
  }
}
/* ---------- end K7 ---------- */

/* ---------- slots ---------- */
// A slot holds one ring and its smoke; the smoke fades after the ring dies.
const slot = Array.from({ length: SLOTS }, () => ({ fade: 0, dead: -1, born: -1 }) as Slot);
let simTime = 0;
function kill(r: Ring) {
  r.on = false;
  r.G = 0;
  const s = slot[rings.indexOf(r)];
  s.dead = simTime;
  s.burst = !!r.dying;
}
function freeSlot() {
  let best = -1, faint = Infinity, oldest = Infinity, old = 0;
  for (let k = 0; k < SLOTS; k++) {
    if (!rings[k].on && slot[k].fade <= 0) return k;
    // The faintest dead smoke goes first, then the oldest ring.
    if (!rings[k].on && slot[k].fade < faint) { faint = slot[k].fade; best = k; }
    if (slot[k].born < oldest) { oldest = slot[k].born; old = k; }
  }
  if (best < 0) best = old;
  rings[best].on = false;
  rings[best].G = 0;
  Object.assign(slot[best], { fade: 0, dead: -1 });
  return best;
}
const basis: (d: Vec3) => { e1: Vec3; e2: Vec3 } = d => {
  const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let e1 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
  const l = Math.hypot(...e1);
  e1 = e1.map(v => v / l);
  const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
  return { e1, e2 };
};
// Seeded random keeps the pre-roll the same on every load.
let seedN = 9173;
const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
// Fire one ring from `from` along `dir`; U is its start speed.
function fire({ from, dir, R = 0.18, U = 0.9 }: { from: Vec3; dir: Vec3; R?: number; U?: number }) {
  const k = freeSlot(), r = rings[k];
  const l = Math.hypot(...dir), d = dir.map(v => v / l), { e1, e2 } = basis(d);
  const C = from.map((v, i) => v + d[i] * 0.04);
  r.m = 6 + Math.floor(rnd() * 4);
  r.ph2 = rnd() * TAU;
  r.ph = rnd() * TAU;
  r.amp = R * 0.006;
  for (let i = 0; i < N; i++) {
    const t = TAU * i / N, rr = R * (1 + 0.012 * Math.sin(r.m * t + r.ph));
    for (let j = 0; j < 3; j++) r.p[i * 3 + j] = C[j] + rr * (Math.cos(t) * e1[j] + Math.sin(t) * e2[j]);
  }
  r.a0 = r.a = R * 0.24;
  r.R0 = R;
  r.age = 0;
  r.dying = false;
  r.side = null;
  // Calibrate circulation: unit G gives speed U1 along d.
  r.on = true;
  r.G = 1;
  induced(r.p[0], r.p[1], r.p[2], 'p', tmp, r);
  const U1 = tmp[0] * d[0] + tmp[1] * d[1] + tmp[2] * d[2];
  r.G = r.G0 = U / Math.max(1e-4, U1);
  r.c = C;
  r.n = d;
  slot[k].fade = 1;
  slot[k].dead = -1;
  slot[k].born = simTime;
  seedSmoke(k, C, d, e1, e2, R, r.a);
  return k;
}

/* ---------- scene ---------- */
// The launch axis is +x; the muzzle sits just inside the frame's left edge.
// The sheet stands 0.9 units from the muzzle, so rings cross it young and play out beyond it.
const MUZZLE = [-1.22, -0.06, 0], SHEET_X = -0.32;
// Each slot holds ROWS rows of 64 particles.
const ROWS = 96;
// Smoke density lives in a box, splatted into an atlas of z slices.
const BOX_MIN = [-1.45, -1.15, -1.1], BOX_SIZE = [3.8, 2.3, 2.2];
const VRES = [224, 128, 112], TILES = [8, 14], ATLAS = [VRES[0] * TILES[0], VRES[1] * TILES[1]];
const SHEETS = {
  // Across stands square to the launch axis; the camera sees it at about 50 degrees.
  across: { n: [1, 0, 0], h: SHEET_X, lens: [SHEET_X, 1.75, 0], fan: [0, -1, 0], half: 0.6 },
};
const cam = { eye: [0, 0, 0], R: [1, 0, 0], U: [0, 1, 0], F: [0, 0, -1], tan: 0.4, aspect: 1, portrait: false };
const norm: (v: Vec3) => Vec3 = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cross = (a: Vec3, b: Vec3) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Wide frames look from the front left; tall frames look down the range.
function aimCamera(W: number, H: number) {
  const portrait = W / H < 0.85;
  // A wide lens close in: near rings loom, far rings shrink into the room.
  const T = portrait ? [0.1, -0.1, 0] : [0.25, -0.05, 0];
  const yaw = (portrait ? 70 : 38) * Math.PI / 180, pitch = (portrait ? 16 : 13) * Math.PI / 180, dist = portrait ? 2.6 : 2.4;
  const eye = [T[0] - Math.sin(yaw) * Math.cos(pitch) * dist, T[1] + Math.sin(pitch) * dist, T[2] + Math.cos(yaw) * Math.cos(pitch) * dist];
  const F = norm(T.map((v, i) => v - eye[i]));
  let R = norm(cross(F, [0, 1, 0])), U = cross(R, F);
  Object.assign(cam, { eye, R, U, F, aspect: W / H, portrait, tan: Math.tan((portrait ? 70 : 60) * Math.PI / 360) });
}
// A screen point to a world ray direction.
function rayAt(cx: number, cy: number) {
  const r = canvas.getBoundingClientRect();
  const nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - ((cy - r.top) / r.height) * 2;
  return norm([0, 1, 2].map(i => cam.F[i] + nx * cam.tan * cam.aspect * cam.R[i] + ny * cam.tan * cam.U[i]));
}

/* ---------- shaders ---------- */
const TRI = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
`;
// Henyey-Greenstein phase, normalized to 1 at g = 0.
const PHASE = `
float hg(float c, float g) {
  float d = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (d * sqrt(d));
}`;
const NOISE = `
float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 3.7) + 0.15 * vnoise(p * 4.3 + 9.1); }
// Laser speckle: exponential intensity on a fine lattice, interpolated.
float sx(vec3 i) { return -log(max(h31(i), 1e-3)); }
float speckle(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sx(i), sx(i + vec3(1, 0, 0)), f.x), mix(sx(i + vec3(0, 1, 0)), sx(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(sx(i + vec3(0, 0, 1)), sx(i + vec3(1, 0, 1)), f.x), mix(sx(i + vec3(0, 1, 1)), sx(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
// The density atlas: z slices in tiles, blended by hand between slices.
const VOLUME = `
uniform sampler2D uVol;
uniform vec3 uBoxMin, uBoxSize, uVRes;
uniform vec2 uTiles, uAtlas;
float atlasAt(vec2 xy, float z) {
  vec2 tile = vec2(mod(z, uTiles.x), floor(z / uTiles.x));
  return texture(uVol, (tile * uVRes.xy + xy) / uAtlas).r;
}
float vol(vec3 p) {
  vec3 g = (p - uBoxMin) / uBoxSize;
  if (any(lessThan(g, vec3(0.0))) || any(greaterThan(g, vec3(1.0)))) return 0.0;
  vec3 c = g * uVRes;
  vec2 xy = clamp(c.xy, vec2(1.0), uVRes.xy - 1.0);
  float z = clamp(c.z - 0.5, 0.0, uVRes.z - 1.0), z0 = floor(z);
  float a = atlasAt(xy, z0), b = atlasAt(xy, min(z0 + 1.0, uVRes.z - 1.0));
  // Soft walls stop a hard cut at the box edge.
  vec3 e = min(g, 1.0 - g);
  return mix(a, b, z - z0) * smoothstep(0.0, 0.05, min(e.x, min(e.y, e.z)));
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
// Cigarette-smoke detail: warped ridged noise pulls the density into thin curling strands.
const STRANDS = `
uniform sampler3D uNoise;
uniform float uSmokeT;
float strands(vec3 p) {
  vec3 q = p * 3.2 + uSmokeT * vec3(0.02, 0.05, 0.01);
  vec3 w = vec3(texture(uNoise, q).r, texture(uNoise, q + 17.3).r, texture(uNoise, q + 41.7).r) - 0.5;
  float n1 = texture(uNoise, p * 4.0 + w * 0.6).r;
  float n2 = texture(uNoise, p * 8.5 + w * 1.2 - uSmokeT * 0.03).r;
  float r1 = 1.0 - abs(2.0 * n1 - 1.0), r2 = 1.0 - abs(2.0 * n2 - 1.0);
  r1 *= r1; r2 *= r2;
  return r1 * r1 * 0.6 + r2 * r2 * r2 * 0.7;
}
`;
// Sheet uniforms are shared by the haze and the smoke.
const SHEET = `
uniform vec3 uN, uLens, uFan, uLaser;
uniform float uH, uFanCos;
float fanMask(vec3 vl) { return smoothstep(uFanCos - 0.025, uFanCos + 0.025, dot(vl, uFan)); }
`;

// The room: a dark gradient, a backlight shaft in fbm haze, and the laser sheet.
const HAZE_FS = HEAD + PHASE + NOISE + SHEET + VOLUME + STRANDS + `
in vec2 vUv;
out vec4 o;
uniform vec3 uEye, uR, uU, uF, uBackDir, uBack, uRoom;
uniform vec2 uTan;
uniform float uHaze, uTime, uW, uSmokeOn, uSigma, uSheetSmoke, uFloor;
uniform vec4 uPuff;
uniform sampler2D uVolA, uVolB;
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 d = normalize(uF + ndc.x * uTan.x * uR + ndc.y * uTan.y * uU);
  vec3 col = uRoom * (0.75 + 0.35 * d.y);
  vec3 drift = vec3(uTime * 0.03, uTime * 0.012, -uTime * 0.02);
  // The backlight shaft: the ray's closest point to the shaft axis.
  vec3 S0 = vec3(-1.4, 2.3, -2.9), w0 = uEye - S0;
  float b = dot(d, uBackDir), dq = dot(d, w0), e = dot(uBackDir, w0), den = max(1.0 - b * b, 1e-4);
  float t = max((b * e - dq) / den, 0.0), s = e + t * b;
  float dist = length(w0 + t * d - s * uBackDir);
  float shaft = exp(-dist * dist / 0.6) * smoothstep(0.3, 2.0, s);
  float n = fbm((uEye + t * d) * 0.9 + drift);
  col += uBack * shaft * hg(dot(uBackDir, -d), 0.55) * (0.2 + 1.1 * n * n) * uHaze * 0.06;
  // Faint haze everywhere, so the dark is never flat.
  col += uBack * (0.004 + 0.006 * fbm(d * 3.0 + drift)) * uHaze;
  // A charge swells the haze at the muzzle.
  if (uPuff.w > 0.0) {
    vec3 m = uPuff.xyz - uEye;
    float pd = length(m - dot(m, d) * d), pr = 0.07 + 0.12 * uPuff.w;
    col += uBack * uPuff.w * exp(-pd * pd / (pr * pr)) * (0.6 + 0.6 * fbm(uPuff.xyz * 6.0 + drift * 4.0)) * 0.22;
  }
  // The floor: dark, lit only by the backlight pool and the laser line.
  float tf = d.y < -1e-4 ? (uFloor - uEye.y) / d.y : 1e9;
  if (tf < 1e9) {
    vec3 f = uEye + tf * d;
    float pool = exp(-dot(f.xz - vec2(0.4, -0.4), f.xz - vec2(0.4, -0.4)) / 2.5);
    vec3 fl = uRoom * 0.55 + uBack * pool * 0.022 * (0.7 + 0.6 * fbm(f * 2.5));
    vec3 lv = f - uLens;
    float lr = length(lv), ld = dot(f, uN) - uH;
    float line = exp(-ld * ld / (uW * uW * 1.5)) * fanMask(lv / lr) / (lr * lr + 0.15);
    fl += uLaser * line * (0.5 + 0.5 * speckle(f * 260.0)) * 0.6;
    // Haze swallows the far floor.
    col = mix(col, fl, exp(-tf * 0.12));
  }
  // The smoke volume, raymarched at half size, sits in front of the room.
  float Ts = 1.0;
  if (uSmokeOn > 0.5) {
    vec4 V = texture(uVolA, vUv);
    col = col * V.a + V.rgb;
    Ts = texture(uVolB, vUv).r;
  }
  // The laser sheet: the ray meets its plane once.
  float dn = dot(d, uN);
  float th = (uH - dot(uEye, uN)) / dn;
  if (abs(dn) > 1e-4 && th > 0.0 && th < tf) {
    vec3 q = uEye + th * d, v = q - uLens;
    float r = length(v);
    vec3 vl = v / r;
    float thick = min(uW * 1.77 / abs(dn), 0.2);
    float dens = 0.45 + 0.8 * fbm(q * 1.6 + drift * 2.0);
    float sp = speckle(q * 260.0 + vec3(0.0, uTime * 0.6, 0.0));
    float lit = fanMask(vl) * thick * hg(dot(vl, -d), 0.5) / (r * r + 0.15);
    float glow = dens * (0.45 + 0.55 * sp) * uHaze * 0.55;
    if (uSmokeOn > 0.5 && lit > 0.0) {
      // Smoke in the plane flares; smoke nearer the lens shades the fan below it.
      glow += vol(q) * (0.25 + 1.4 * strands(q)) * uSheetSmoke * (0.7 + 0.3 * sp);
      float reach = min(r, 1.8), st = reach / 14.0, sum = 0.0, j = ign(gl_FragCoord.xy);
      // The march starts a core width out, so a ring does not shade its own slice.
      for (int i = 0; i < 14; i++) sum += vol(q - vl * (0.08 + (float(i) + j) * st));
      glow *= exp(-sum * st * uSigma * 1.6);
    }
    col += uLaser * lit * glow * Ts;
  }
  o = vec4(col, 1.0);
}`;

/* smoke particles */
// The state texture is 64 wide; each slot owns ROWS rows.
const ADVECT_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uState, uNodes;
uniform float uOn[${SLOTS}], uCore[${SLOTS}], uTurb[${SLOTS}], uFade[${SLOTS}];
uniform float uDt, uTime, uFrame;
uniform float uAge[${SLOTS}];
uniform int uRows;
uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
vec3 induced(vec3 x) {
  vec3 u = vec3(0.0);
  for (int k = 0; k < ${SLOTS}; k++) {
    if (uOn[k] < 0.5) continue;
    float a2 = uCore[k] * uCore[k];
    vec4 p0 = texelFetch(uNodes, ivec2(${N - 1}, k), 0);
    for (int i = 0; i < ${N}; i++) {
      vec4 p1 = texelFetch(uNodes, ivec2(i, k), 0);
      vec3 r = x - 0.5 * (p0.xyz + p1.xyz);
      float d2 = dot(r, r) + a2;
      u += p1.w * cross(p1.xyz - p0.xyz, r) / (d2 * sqrt(d2));
      p0 = p1;
    }
  }
  return u * 0.0795775;
}
// Two octaves of ABC flow: divergence free, so smoke does not clump.
vec3 abc(vec3 p, float t) {
  vec3 a = p * 9.0 + vec3(t * 0.7, -t * 0.5, t * 0.6);
  vec3 u = vec3(sin(a.z) + cos(a.y), sin(a.x) + cos(a.z), sin(a.y) + cos(a.x));
  a = p * 23.0 + vec3(1.7, -t * 1.1, 2.9 + t * 0.9);
  return u + 0.6 * vec3(sin(a.z) + cos(a.y), sin(a.x) + cos(a.z), sin(a.y) + cos(a.x));
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 s = texelFetch(uState, c, 0);
  int k = c.y / ${ROWS};
  if (uFade[k] <= 0.0 || c.y - k * ${ROWS} >= uRows) { o = s; return; }
  float tb = uTurb[k], age = uAge[k];
  // Old smoke sinks a little.
  vec3 sink = vec3(0.0, -0.025 * smoothstep(0.5, 3.0, age), 0.0);
  vec3 u1 = induced(s.xyz) + tb * abc(s.xyz, uTime) + sink;
  vec3 m = s.xyz + u1 * uDt * 0.5;
  vec3 u2 = induced(m) + tb * abc(m, uTime) + sink;
  // A random walk spreads the smoke; it grows with age.
  uint h = pcg(uint(c.x + c.y * 64) ^ (uint(uFrame) * 2654435761u));
  vec3 g = vec3(float(h & 1023u), float((h >> 10) & 1023u), float((h >> 20) & 1023u)) / 511.5 - 1.0;
  float D = 1e-5 + 7e-5 * smoothstep(0.5, 5.0, age);
  o = vec4(s.xyz + u2 * uDt + g * sqrt(6.0 * D * uDt), s.w);
}`;
// A new ring's smoke: core, bubble and a short slug behind it.
const SEED_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform vec3 uC, uA, uE1, uE2;
uniform float uR, uCoreR;
uniform int uRow;
uniform uint uSeed;
uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float rf(inout uint h) { h = pcg(h); return float(h) / 4294967295.0; }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  uint h = uint(c.x + (c.y - uRow) * 64) ^ (uSeed * 2654435761u);
  float r1 = rf(h), r2 = rf(h), r3 = rf(h), r4 = rf(h), r5 = rf(h);
  float phi = 6.2831853 * r1;
  vec3 rad = cos(phi) * uE1 + sin(phi) * uE2;
  vec3 p;
  if (r2 < 0.7) {
    // The core is a thin sheet rolled two turns, as the shear layer rolls up.
    float psi = 6.2831853 * 2.0 * r3;
    float rho = uCoreR * 1.8 * r3 + (r4 - 0.5) * uCoreR * 0.15;
    p = uC + rad * (uR + rho * cos(psi)) + uA * (rho * sin(psi));
    r5 = 0.6 + 0.4 * r5;
  } else if (r2 < 0.82) {
    // Uniform in an oblate bubble round the ring.
    float z = r4 * 2.0 - 1.0, rr = pow(r3, 0.333);
    float rh = sqrt(max(0.0, 1.0 - z * z)) * rr;
    p = uC + rad * rh * uR * 1.1 + uA * (z * rr * 0.65 - 0.1) * uR;
    r5 = 0.04 + 0.06 * r5;
  } else {
    p = uC - uA * r3 * uR * 1.2 + rad * sqrt(r4) * uR * 0.75;
    r5 = 0.15 + 0.2 * r5;
  }
  o = vec4(p, r5);
}`;
// Particle look: each mote is a small crisp point, lit by the backlight and the sheet.
const PART_VS = HEAD + PHASE + SHEET + `
uniform sampler2D uState;
uniform float uFade[${SLOTS}];
uniform vec3 uEye, uR, uU, uF, uBackDir, uBack;
uniform vec2 uFoc;
uniform float uPx, uW, uSmoke, uSize;
uniform int uRows;
out vec3 vC;
void main() {
  int per = 64 * uRows, id = gl_VertexID, k = id / per, l = id - k * per;
  vec4 s = texelFetch(uState, ivec2(l % 64, k * ${ROWS} + l / 64), 0);
  float fade = uFade[k];
  vec3 q = s.xyz - uEye;
  float z = dot(q, uF);
  if (fade <= 0.001 || z < 0.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vC = vec3(0.0); return; }
  gl_Position = vec4(dot(q, uR) * uFoc.x, dot(q, uU) * uFoc.y, 0.0, z);
  float ps = uPx * uSize / z, size = max(ps, 1.5);
  gl_PointSize = size;
  // Points smaller than 1.5 px keep their energy, not their size.
  float k2 = (ps * ps) / (size * size);
  vec3 toCam = -q / length(q);
  float back = hg(dot(uBackDir, toCam), 0.6);
  vec3 v = s.xyz - uLens;
  float r = length(v), dd = dot(s.xyz, uN) - uH;
  vec3 vl = v / r;
  float sheet = exp(-dd * dd / (uW * uW)) * fanMask(vl) * hg(dot(vl, toCam), 0.55) / (r + 0.45);
  vC = (uBack * back * 0.06 + uLaser * sheet * 3.0) * uSmoke * fade * max(s.w, 0.25) * k2;
}`;
// A tight disc with a short falloff keeps the motes crisp.
const PART_FS = HEAD + `
in vec3 vC;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  o = vec4(vC * exp(-4.5 * r2) * max(0.0, 1.0 - r2) * 2.0, 1.0);
}`;
// Each particle splats into the two z slices around it.
const SPLAT_VS = HEAD + `
uniform sampler2D uState;
uniform float uFade[${SLOTS}];
uniform vec3 uBoxMin, uBoxSize, uVRes;
uniform vec2 uTiles, uAtlas;
uniform float uMass, uSplat;
uniform int uRows;
out float vM;
void main() {
  int per = 64 * uRows, id = gl_VertexID, k = id / per, l = id - k * per;
  vec4 s = texelFetch(uState, ivec2(l % 64, k * ${ROWS} + l / 64), 0);
  vec3 c = (s.xyz - uBoxMin) / uBoxSize * uVRes;
  float zc = c.z - 0.5, z0 = floor(zc), f = zc - z0, z = z0 + float(gl_InstanceID);
  bool out_ = uFade[k] <= 0.001 || z < 0.0 || z > uVRes.z - 1.0
    || any(lessThan(c.xy, vec2(0.0))) || any(greaterThan(c.xy, uVRes.xy));
  if (out_) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vM = 0.0; return; }
  vec2 tile = vec2(mod(z, uTiles.x), floor(z / uTiles.x));
  gl_Position = vec4((tile * uVRes.xy + c.xy) / uAtlas * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = uSplat;
  vM = (gl_InstanceID == 0 ? 1.0 - f : f) * uFade[k] * s.w * uMass;
}`;
const SPLAT_FS = HEAD + `
in float vM;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  o = vec4(vM * exp(-2.5 * dot(c, c)), 0.0, 0.0, 1.0);
}`;
// Blurs the atlas along x or y inside each tile, so particle grain smooths into smoke.
const BLUR_FS = HEAD + `
out vec4 o;
uniform sampler2D uSrc;
uniform ivec2 uDir, uTile;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), t = c / uTile, base = t * uTile, l = c - base;
  const float W[5] = float[5](0.0, 0.2, 0.6, 0.2, 0.0);
  float v = 0.0;
  for (int i = 0; i < 5; i++) {
    ivec2 q = clamp(l + uDir * (i - 2), ivec2(0), uTile - 1);
    v += W[i] * texelFetch(uSrc, base + q, 0).r;
  }
  o = vec4(v, 0.0, 0.0, 1.0);
}`;
// The smoke volume, as in Fire: detail noise, a short self-shadow march,
// Beer-Lambert with a multi-scatter lift, and forward scatter.
const VOL_FS = HEAD + PHASE + SHEET + VOLUME + STRANDS + `
in vec2 vUv;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o2;
uniform vec3 uEye, uR, uU, uF, uBackDir, uBack;
uniform vec2 uTan;
uniform float uTime, uSigma, uFrame, uGain;
float dens(vec3 p) {
  float d = vol(p);
  if (d < 1e-3) return 0.0;
  // Thin and translucent: most of the smoke sits in fine strands.
  return d * (0.25 + 1.4 * strands(p));
}
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 d = normalize(uF + ndc.x * uTan.x * uR + ndc.y * uTan.y * uU);
  vec3 inv = 1.0 / d, a = (uBoxMin - uEye) * inv, b = (uBoxMin + uBoxSize - uEye) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(hi.x, min(hi.y, hi.z));
  if (t1 <= t0) { o = vec4(0.0, 0.0, 0.0, 1.0); o2 = vec4(1.0); return; }
  float dn = dot(d, uN), th = abs(dn) > 1e-4 ? (uH - dot(uEye, uN)) / dn : -1.0;
  const int STEPS = 72;
  float dt = (t1 - t0) / float(STEPS), j = ign(gl_FragCoord.xy + uFrame * 5.588);
  float T = 1.0, Ts = th < t0 ? 1.0 : -1.0;
  vec3 L = vec3(0.0);
  // Two phase lobes: a strong forward glow and a weak back scatter.
  float c = dot(uBackDir, -d), ph = mix(hg(c, 0.65), hg(c, -0.25), 0.3);
  for (int i = 0; i < STEPS; i++) {
    float t = t0 + (float(i) + j) * dt;
    if (Ts < 0.0 && t >= th) Ts = T;
    vec3 p = uEye + t * d;
    if (vol(p) < 1e-3) continue;
    // Inside smoke, four substeps resolve strands finer than one step.
    float tau = (vol(p - uBackDir * 0.06) + vol(p - uBackDir * 0.18) + vol(p - uBackDir * 0.36)) * 0.12 * uSigma;
    float beer = exp(-tau);
    float lit = beer + 0.5 * exp(-0.25 * tau) * 0.6;
    for (int k = 0; k < 4; k++) {
      vec3 pk = uEye + (t + (float(k) - 1.5) * dt * 0.25) * d;
      float dd = dens(pk);
      if (dd <= 0.0) continue;
      float powder = 1.0 - exp(-2.0 * dd * uSigma * 0.08);
      // Multiple scatter in the room fills the shadow side a little.
      // Fine smoke scatters blue a little more than red.
      vec3 S = uBack * vec3(0.86, 0.93, 1.08) * uGain * (lit * ph * mix(1.0, powder, 0.35) + 0.08 * exp(-0.3 * tau));
      // Laser light that spills off the sheet tints smoke close to it.
      vec3 lv = p - uLens;
      float lr = length(lv), pd = dot(p, uN) - uH;
      S += uLaser * exp(-pd * pd / 0.02) * fanMask(lv / lr) / (lr * lr + 0.15) * 0.5 * beer;
      float Tstep = exp(-dd * uSigma * dt * 0.25);
      L += T * S * (1.0 - Tstep);
      T *= Tstep;
    }
    if (T < 0.01) break;
  }
  if (Ts < 0.0) Ts = T;
  o = vec4(L, T);
  o2 = vec4(Ts, 0.0, 0.0, 1.0);
}`;
// The aim ring: a dotted circle at the muzzle, turned to the pointer.
const GHOST_VS = HEAD + `
uniform vec3 uEye, uR, uU, uF, uC, uE1, uE2, uBack;
uniform vec2 uFoc;
uniform float uRad, uA, uPx;
out vec3 vC;
void main() {
  float t = 6.2831853 * float(gl_VertexID) / 72.0;
  vec3 q = uC + uRad * (cos(t) * uE1 + sin(t) * uE2) - uEye;
  float z = dot(q, uF);
  gl_Position = vec4(dot(q, uR) * uFoc.x, dot(q, uU) * uFoc.y, 0.0, z);
  gl_PointSize = max(2.0, uPx * 0.014 / z);
  vC = uBack * uA;
}`;
const DOT_FS = HEAD + `
in vec3 vC;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  // A soft Gaussian disc, so dense smoke reads as one body.
  o = vec4(vC * exp(-3.0 * r2) * max(0.0, 1.0 - r2) * 2.0, 1.0);
}`;

/* post */
const BRIGHT_FS = HEAD + `
in vec2 vUv;
out vec4 o;
${FLASHGUARD}
uniform sampler2D uSrc;
uniform vec2 uTexel;
void main() {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 off = vec2((i & 1) == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * uTexel;
    // The guard keeps broken light out of the bloom.
    c += fgSafe(texture(uSrc, vUv + off).rgb);
  }
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  // A soft knee above the threshold keeps dim smoke out of the bloom.
  float k = clamp(l - 0.6, 0.0, 0.3);
  float w = max(l - 0.9, k * k / 1.2) / max(l, 1e-4);
  o = vec4(c * w, 1.0);
}`;
const DOWN_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
void main() {
  vec3 c = texture(uSrc, vUv).rgb * 4.0;
  c += texture(uSrc, vUv + vec2(-1, -1) * uTexel).rgb + texture(uSrc, vUv + vec2(1, -1) * uTexel).rgb;
  c += texture(uSrc, vUv + vec2(-1, 1) * uTexel).rgb + texture(uSrc, vUv + vec2(1, 1) * uTexel).rgb;
  o = vec4(c / 8.0, 1.0);
}`;
const UP_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
void main() {
  vec2 t = uTexel;
  vec3 c = texture(uSrc, vUv + vec2(-2, 0) * t).rgb + texture(uSrc, vUv + vec2(2, 0) * t).rgb;
  c += texture(uSrc, vUv + vec2(0, -2) * t).rgb + texture(uSrc, vUv + vec2(0, 2) * t).rgb;
  c += 2.0 * (texture(uSrc, vUv + vec2(-1, -1) * t).rgb + texture(uSrc, vUv + vec2(1, -1) * t).rgb);
  c += 2.0 * (texture(uSrc, vUv + vec2(-1, 1) * t).rgb + texture(uSrc, vUv + vec2(1, 1) * t).rgb);
  o = vec4(c / 12.0, 1.0);
}`;
const GRADE_FS = HEAD + `
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene, uBloom;
uniform float uBloomK, uTime;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  c = aces(max(c, 0.0) * 1.15);
  vec2 v = vUv - 0.5;
  c *= 1.0 - 0.55 * dot(v, v);
  c = pow(c, vec3(1.0 / 2.2));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.022;
  o = vec4(c, 1.0);
}`;

/* ---------- WebGL ---------- */
const canvas = document.createElement('canvas');
stage.prepend(canvas);
let gl: WebGL2RenderingContext = null!, P: Programs = null!, vao: WebGLVertexArrayObject = null!;
let state: State = null!, nodesTex: WebGLTexture = null!, scene: Target = null!, blooms: Target[] = [], atlas: Target = null!, atlasB: Target = null!, noiseTex: WebGLTexture = null!, volT: VolTarget = null!;
const nodeData = new Float32Array(N * SLOTS * 4);
function compile(vs: string, fs: string) {
  const sh = (type: number, src: string) => { const s = gl.createShader(type) as WebGLShader; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram() as WebGLProgram, v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return { p, v, f, u: {} };
}
// Every active uniform gets its location, arrays by their first element.
function locate(prog: Program) {
  const n = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const name = (gl.getActiveUniform(prog.p, i) as WebGLActiveInfo).name;
    prog.u[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog.p, name);
  }
}
function renderable(fmt: number) {
  const t = gl.createTexture() as WebGLTexture, fb = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, 4, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.deleteTexture(t);
  return ok;
}
function target(w: number, h: number, fmt: number, filter: number) {
  const tex = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h };
}
// A tiling 32-cube of value noise, two octaves, for smoke detail.
function makeNoise() {
  const n = 32, data = new Uint8Array(n * n * n);
  const lat: (p: number) => Float32Array = p => { const a = new Float32Array(p * p * p); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
  const A = lat(8), B = lat(16);
  const smooth: (x: number) => number = x => x * x * (3 - 2 * x);
  const at = (L: Float32Array, p: number, x: number, y: number, z: number) => L[((z % p) * p + (y % p)) * p + (x % p)];
  const sample = (L: Float32Array, p: number, x: number, y: number, z: number) => {
    const fx = x * p / n, fy = y * p / n, fz = z * p / n;
    const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    const u = smooth(fx - ix), v = smooth(fy - iy), w = smooth(fz - iz);
    const l = (a: number, b: number, t: number) => a + (b - a) * t;
    const c = (dx: number, dy: number, dz: number) => at(L, p, ix + dx, iy + dy, iz + dz);
    return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
  };
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    data[(z * n + y) * n + x] = Math.round(255 * (0.65 * sample(A, 8, x, y, z) + 0.35 * sample(B, 16, x, y, z)));
  }
  const t = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_3D, t);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}
// The volume pass writes colour and transmittance, and the transmittance at the sheet.
function volTarget(w: number, h: number) {
  const a = target(w, h, gl.RGBA16F, gl.LINEAR), b = target(w, h, gl.RGBA16F, gl.LINEAR);
  const fb = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a.tex, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b.tex, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  return { fb, w, h, a, b };
}
function freeVol(v: VolTarget | null) { if (v) { free(v.a); free(v.b); gl.deleteFramebuffer(v.fb); } }
function free(t: Target | null) { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } }
function bind(prog: Program, name: string, unit: number, t: Target | WebGLTexture) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, (t as Target).tex ?? t);
  gl.uniform1i(prog.u[name], unit);
}
function draw(dst: Target | null) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// A timer, not a frame, so a hidden page still finishes linking.
const nextFrame = () => new Promise<void>(r => setTimeout(r, 16));
async function initGL() {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext;
  if (!gl) throw new Error('WebGL 2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('float targets unavailable');
  if (!renderable(gl.RGBA32F) || !renderable(gl.RGBA16F)) throw new Error('float targets unavailable');
  const par = gl.getExtension('KHR_parallel_shader_compile') as ParallelShaderCompile | null;
  const progs = {
    haze: compile(TRI, HAZE_FS), advect: compile(TRI, ADVECT_FS), seed: compile(TRI, SEED_FS),
    part: compile(PART_VS, PART_FS), splat: compile(SPLAT_VS, SPLAT_FS), blur: compile(TRI, BLUR_FS), vol: compile(TRI, VOL_FS), ghost: compile(GHOST_VS, DOT_FS), bright: compile(TRI, BRIGHT_FS), down: compile(TRI, DOWN_FS),
    up: compile(TRI, UP_FS), grade: compile(TRI, GRADE_FS),
  };
  // Polling lets the driver link off the main thread.
  const all = Object.values(progs);
  if (par) while (!gl.isContextLost() && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await nextFrame();
  for (const q of all) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(q.f) || gl.getShaderInfoLog(q.v) || gl.getProgramInfoLog(q.p) || 'link failed');
    locate(q);
  }
  P = progs;
  vao = gl.createVertexArray() as WebGLVertexArrayObject;
  gl.bindVertexArray(vao);
  state = { r: target(64, ROWS * SLOTS, gl.RGBA32F, gl.NEAREST), w: target(64, ROWS * SLOTS, gl.RGBA32F, gl.NEAREST),
    swap() { [this.r, this.w] = [this.w, this.r]; } };
  const af = renderable(gl.R16F) ? gl.R16F : gl.RGBA16F;
  atlas = target(ATLAS[0], ATLAS[1], af, gl.LINEAR);
  atlasB = target(ATLAS[0], ATLAS[1], af, gl.LINEAR);
  noiseTex = makeNoise();
  nodesTex = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, nodesTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, N, SLOTS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
}

/* ---------- layout ---------- */
// The performance ladder's rung; slow frames raise it, a quality choice clears it.
let rung = 0, time = 0, bloomShift = 0, volShift = 0;
const rows = () => (rung >= 3 ? ROWS / 2 : ROWS);
function layout() {
  const { W, H, dpr } = fitCanvas(canvas, { low: rung >= 1 });
  aimCamera(W, H);
  const shift = rung >= 2 ? 2 : 1;
  // The march runs at about one sample per CSS pixel; rung 2 halves it.
  const vs = (dpr >= 1.5 ? 1 : 0) + (rung >= 2 ? 1 : 0);
  if (scene && scene.w === W && scene.h === H && shift === bloomShift && vs === volShift) return;
  bloomShift = shift;
  volShift = vs;
  free(scene);
  blooms.forEach(free);
  freeVol(volT);
  scene = target(W, H, gl.RGBA16F, gl.LINEAR);
  volT = volTarget(Math.max(1, W >> volShift), Math.max(1, H >> volShift));
  blooms = [];
  let w = Math.max(1, W >> shift), h = Math.max(1, H >> shift);
  for (let i = 0; i < 5; i++) { blooms.push(target(w, h, gl.RGBA16F, gl.LINEAR)); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
}

/* ---------- passes ---------- */
// The backlight sits high behind the rings, so smoke glows at its rim.
const BACK_DIR = norm([0.3, -0.45, 0.84]);
let BACK = oklchLinear(0.82, 0.025, 250), ROOM = oklchLinear(0.105, 0.012, 265);
// Scan sweeps the Across sheet back and forth on the drift clock.
let driftT = 0;
function sheetNow() {
  const s = SHEETS.across;
  if (sheetMode !== 'scan') return s;
  // Scan sweeps from near the muzzle to the far side.
  const x = 0.25 + 0.85 * Math.sin(driftT * 0.35);
  return { ...s, h: x * s.n[0], lens: [x, 1.75, 0] };
}
function sheetUniforms(q: Program, w: number) {
  const s = sheetNow();
  gl.uniform3fv(q.u.uN, s.n);
  gl.uniform1f(q.u.uH, s.h);
  gl.uniform3fv(q.u.uLens, s.lens);
  gl.uniform3fv(q.u.uFan, s.fan);
  gl.uniform1f(q.u.uFanCos, Math.cos(s.half));
  gl.uniform3fv(q.u.uLaser, oklchLinear(...LASER[laser]).map(v => Math.max(0, v)));
  gl.uniform1f(q.u.uW, w);
}
function camUniforms(q: Program) {
  gl.uniform3fv(q.u.uEye, cam.eye);
  gl.uniform3fv(q.u.uR, cam.R);
  gl.uniform3fv(q.u.uU, cam.U);
  gl.uniform3fv(q.u.uF, cam.F);
  gl.uniform3fv(q.u.uBackDir, BACK_DIR);
  gl.uniform3fv(q.u.uBack, BACK);
}
let advN = 0;
const ages = new Float32Array(SLOTS);
const fades = new Float32Array(SLOTS), ons = new Float32Array(SLOTS), cores = new Float32Array(SLOTS), turbs = new Float32Array(SLOTS);
function slotUniforms() {
  for (let k = 0; k < SLOTS; k++) {
    const r = rings[k], s = slot[k];
    // Smoke rolls up over 0.1 s, then fades once the ring dies.
    const up = clamp((simTime - s.born) / 0.1);
    // A wider ring spreads the same smoke, so it gets more light.
    fades[k] = s.fade * up * Math.min(1.6, r.R0 / 0.18);
    ages[k] = s.born >= 0 ? simTime - s.born : 0;
    ons[k] = r.on ? 1 : 0;
    cores[k] = r.a;
    const lobes = r.on ? clamp(r.amp * Math.exp(lobeRate() * r.age) / (r.R0 * 0.22)) : 1;
    turbs[k] = r.dying || s.burst ? 0.05 + 0.12 * breakup : (0.012 + 0.06 * breakup * lobes * lobes) * (r.on ? 1 : 0.6);
  }
}
function uploadNodes() {
  nodeData.fill(0);
  for (let k = 0; k < SLOTS; k++) {
    const r = rings[k];
    if (!r.on) continue;
    for (let i = 0; i < N; i++) {
      const o = (k * N + i) * 4;
      nodeData[o] = r.p[i * 3]; nodeData[o + 1] = r.p[i * 3 + 1]; nodeData[o + 2] = r.p[i * 3 + 2]; nodeData[o + 3] = r.G;
    }
  }
  gl.bindTexture(gl.TEXTURE_2D, nodesTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, SLOTS, gl.RGBA, gl.FLOAT, nodeData);
}
let seedCount = 1;
function seedSmoke(k: number, C: Vec3, d: Vec3, e1: Vec3, e2: Vec3, R: number, a: number) {
  if (!P) return;
  const q = P.seed;
  gl.useProgram(q.p);
  gl.uniform3fv(q.u.uC, C);
  gl.uniform3fv(q.u.uA, d);
  gl.uniform3fv(q.u.uE1, e1);
  gl.uniform3fv(q.u.uE2, e2);
  gl.uniform1f(q.u.uR, R);
  gl.uniform1f(q.u.uCoreR, a);
  gl.uniform1i(q.u.uRow, k * ROWS);
  gl.uniform1ui(q.u.uSeed, seedCount++);
  // Both halves of the pair get the seed, so the next advect reads it.
  for (const t of [state.r, state.w]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, k * ROWS, 64, ROWS);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
function advect(dt: number) {
  const q = P.advect;
  gl.useProgram(q.p);
  bind(q, 'uState', 0, state.r);
  bind(q, 'uNodes', 1, nodesTex);
  gl.uniform1fv(q.u.uOn, ons);
  gl.uniform1fv(q.u.uCore, cores);
  gl.uniform1fv(q.u.uTurb, turbs);
  gl.uniform1fv(q.u.uFade, fades);
  gl.uniform1f(q.u.uDt, dt);
  gl.uniform1f(q.u.uTime, simTime);
  gl.uniform1f(q.u.uFrame, ++advN);
  gl.uniform1fv(q.u.uAge, ages);
  gl.uniform1i(q.u.uRows, rows());
  draw(state.w);
  state.swap();
}
// A ring that crosses the sheet ticks once, panned to the ring.
function crossings() {
  const s = sheetNow();
  for (const r of rings) {
    if (!r.on) continue;
    const side = Math.sign(r.c[0] * s.n[0] + r.c[1] * s.n[1] + r.c[2] * s.n[2] - s.h);
    if (r.side !== null && side !== r.side) sfx.tick(r.c);
    r.side = side;
  }
}
// One sim step: filaments on the CPU, then smoke on the GPU.
function step(dt: number) {
  simTime += dt;
  while (queue.length && queue[0].t <= simTime) queue.shift()!.fn();
  filamentStep(dt);
  crossings();
  for (let k = 0; k < SLOTS; k++) {
    const s = slot[k];
    if (!rings[k].on && s.dead >= 0) {
      // Tendrils fade out over about 4 s; burst smoke lingers longer.
      // Smoke hangs on after its ring dies, so the room fills when you spam.
      s.fade = Math.exp(-(simTime - s.dead) / (s.burst ? 4.0 : 3.2));
      if (s.fade < 0.03) { s.fade = 0; s.dead = -1; }
    }
  }
  uploadNodes();
  slotUniforms();
  advect(dt);
}
function volUniforms(q: Program) {
  gl.uniform3fv(q.u.uBoxMin, BOX_MIN);
  gl.uniform3fv(q.u.uBoxSize, BOX_SIZE);
  gl.uniform3fv(q.u.uVRes, VRES);
  gl.uniform2fv(q.u.uTiles, TILES);
  gl.uniform2fv(q.u.uAtlas, ATLAS);
}
// Smoke extinction per unit density; the sheet's gain on smoke.
// The laser sheet is 5 cm thick in scene units.
const SIGMA = 2.4, SHEET_SMOKE = 45, SHEET_W = 0.05;
let frameN = 0;
function render() {
  const W = canvas.width, H = canvas.height;
  frameN++;
  slotUniforms();
  const anySmoke = fades.some(f => f > 0), smokeOn = anySmoke && look === 'volume';
  gl.disable(gl.BLEND);
  if (smokeOn) {
    // Splat every live particle into the density atlas.
    let q = P.splat;
    gl.useProgram(q.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.fb);
    gl.viewport(0, 0, atlas.w, atlas.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    bind(q, 'uState', 0, state.r);
    gl.uniform1fv(q.u.uFade, fades);
    volUniforms(q);
    gl.uniform1i(q.u.uRows, rows());
    gl.uniform1f(q.u.uMass, 0.075 * (smoke === 'dense' ? 1.6 : 1) * 128 / rows());
    gl.uniform1f(q.u.uSplat, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.POINTS, 0, SLOTS * 64 * rows(), 2);
    gl.disable(gl.BLEND);
    // Two blur passes, x then y, smooth the grain out of the density.
    q = P.blur;
    gl.useProgram(q.p);
    gl.uniform2i(q.u.uTile, VRES[0], VRES[1]);
    bind(q, 'uSrc', 0, atlas);
    gl.uniform2i(q.u.uDir, 1, 0);
    draw(atlasB);
    bind(q, 'uSrc', 0, atlasB);
    gl.uniform2i(q.u.uDir, 0, 1);
    draw(atlas);
    // March the volume at reduced size.
    q = P.vol;
    gl.useProgram(q.p);
    camUniforms(q);
    volUniforms(q);
    bind(q, 'uVol', 0, atlas);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, noiseTex);
    gl.uniform1i(q.u.uNoise, 1);
    gl.uniform1f(q.u.uSmokeT, simTime);
    sheetUniforms(q, SHEET_W);
    gl.uniform2f(q.u.uTan, cam.tan * cam.aspect, cam.tan);
    gl.uniform1f(q.u.uTime, simTime);
    gl.uniform1f(q.u.uSigma, SIGMA);
    gl.uniform1f(q.u.uGain, 2.6);
    gl.uniform1f(q.u.uFrame, reduced() ? 0 : frameN % 64);
    gl.bindFramebuffer(gl.FRAMEBUFFER, volT.fb);
    gl.viewport(0, 0, volT.w, volT.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // The room, the smoke and the sheet.
  let q = P.haze;
  gl.useProgram(q.p);
  camUniforms(q);
  sheetUniforms(q, SHEET_W);
  volUniforms(q);
  bind(q, 'uVol', 0, atlas);
  bind(q, 'uVolA', 1, volT.a);
  bind(q, 'uVolB', 2, volT.b);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_3D, noiseTex);
  gl.uniform1i(q.u.uNoise, 3);
  gl.uniform1f(q.u.uSmokeT, simTime);
  gl.uniform1f(q.u.uSmokeOn, smokeOn ? 1 : 0);
  gl.uniform1f(q.u.uSigma, SIGMA);
  gl.uniform1f(q.u.uSheetSmoke, SHEET_SMOKE);
  gl.uniform1f(q.u.uFloor, BOX_MIN[1]);
  gl.uniform3fv(q.u.uRoom, ROOM);
  gl.uniform2f(q.u.uTan, cam.tan * cam.aspect, cam.tan);
  gl.uniform1f(q.u.uHaze, 0.25 + 1.5 * haze);
  gl.uniform1f(q.u.uTime, driftT);
  gl.uniform4f(q.u.uPuff, MUZZLE[0], MUZZLE[1], MUZZLE[2], ptr ? 0.25 + 0.75 * chargeNow() : 0);
  draw(scene);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
  gl.viewport(0, 0, W, H);
  if (anySmoke && look === 'particles') {
    q = P.part;
    gl.useProgram(q.p);
    camUniforms(q);
    sheetUniforms(q, SHEET_W);
    bind(q, 'uState', 0, state.r);
    gl.uniform1fv(q.u.uFade, fades);
    const f = 1 / cam.tan;
    gl.uniform2f(q.u.uFoc, f / cam.aspect, f);
    gl.uniform1f(q.u.uPx, 0.5 * H * f);
    gl.uniform1f(q.u.uSize, 0.014);
    // Half the particles carry twice the light, so the smoke keeps its brightness.
    gl.uniform1f(q.u.uSmoke, (smoke === 'dense' ? 1.5 : 1) * 128 / rows());
    gl.uniform1i(q.u.uRows, rows());
    gl.drawArrays(gl.POINTS, 0, SLOTS * 64 * rows());
  }
  if (ptr) ghost(1 / cam.tan, H);
  gl.disable(gl.BLEND);
  // Bloom: bright pass, four levels down, then back up.
  q = P.bright;
  gl.useProgram(q.p);
  bind(q, 'uSrc', 0, scene);
  gl.uniform2f(q.u.uTexel, 0.5 / W, 0.5 / H);
  draw(blooms[0]);
  q = P.down;
  gl.useProgram(q.p);
  for (let i = 1; i < blooms.length; i++) {
    bind(q, 'uSrc', 0, blooms[i - 1]);
    gl.uniform2f(q.u.uTexel, 1 / blooms[i - 1].w, 1 / blooms[i - 1].h);
    draw(blooms[i]);
  }
  q = P.up;
  gl.useProgram(q.p);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = blooms.length - 2; i >= 0; i--) {
    bind(q, 'uSrc', 0, blooms[i + 1]);
    gl.uniform2f(q.u.uTexel, 0.5 / blooms[i + 1].w, 0.5 / blooms[i + 1].h);
    draw(blooms[i]);
  }
  gl.disable(gl.BLEND);
  q = P.grade;
  gl.useProgram(q.p);
  bind(q, 'uScene', 0, scene);
  bind(q, 'uBloom', 1, blooms[0]);
  gl.uniform1f(q.u.uBloomK, 0.5);
  gl.uniform1f(q.u.uTime, time);
  draw(null);
}
// The aim ring grows with charge and pulses while held.
function ghost(f: number, H: number) {
  const q = P.ghost, c = chargeNow(), { e1, e2 } = basis(aimDir);
  gl.useProgram(q.p);
  camUniforms(q);
  gl.uniform2f(q.u.uFoc, f / cam.aspect, f);
  gl.uniform1f(q.u.uPx, 0.5 * H * f);
  gl.uniform3fv(q.u.uC, MUZZLE.map((v, i) => v + aimDir[i] * 0.05));
  gl.uniform3fv(q.u.uE1, e1);
  gl.uniform3fv(q.u.uE2, e2);
  gl.uniform1f(q.u.uRad, ringR(c));
  gl.uniform1f(q.u.uA, 0.05 + 0.08 * c * (0.75 + 0.25 * Math.sin(time * 14)));
  gl.drawArrays(gl.POINTS, 0, 72);
}

/* ---------- frame loop ---------- */
let raf = 0, last = 0, visible = true, lastInput = performance.now();
const queue: Queued[] = [];
// Rings, smoke or a queued fire keep the sim stepping at full rate.
const simBusy = () => queue.length > 0 || rings.some(r => r.on) || slot.some(s => s.fade > 0);
// Haze drifts for 60 s after the last input, then eases still over 2 s.
const driftSpeed = (now = performance.now()) => (reduced() ? 0 : clamp((62000 - (now - lastInput)) / 2000));
const busy = () => visible && (!!ptr || simBusy() || driftSpeed() > 0);
// Drift frames wait on a timer; any wake cuts the wait short.
let driftTo = 0;
function wake() {
  if (raf || !visible || !P) return;
  if (driftTo) { clearTimeout(driftTo); driftTo = 0; } else last = performance.now();
  raf = requestAnimationFrame(frame);
}
function touch() { lastInput = performance.now(); wake(); }
function frame(now: number) {
  raf = 0;
  const lively = !!ptr || simBusy();
  const raw = (now - last) / 1000, dt = Math.min(1 / 30, raw);
  last = now;
  if (lively) watch(raw);
  try {
    time += dt;
    driftT += dt * driftSpeed(now);
    if (simBusy()) step(reduced() ? dt * 0.6 : dt);
    render();
    sfx.room(rings.some(r => r.on));
  } finally {
    // A fire inside the step may have woken the loop already.
    if (!busy()) { sfx.room(false); sfx.rest(); }
    else if (raf || driftTo) { /* The next frame is already booked. */ }
    else if (ptr || simBusy()) raf = requestAnimationFrame(frame);
    // Drift alone runs at 30 fps.
    else driftTo = setTimeout(() => { driftTo = 0; raf = requestAnimationFrame(frame); }, Math.max(0, 31 - (performance.now() - now)));
  }
}
function still() { if (P) render(); }

/* ---------- watchdog ---------- */
// After 4 s of lively frames, 2 s of slow frames step down one rung.
// Rungs: pixel ratio, then bloom size, then particle count. It never steps up.
let runT = 0, slowT = 0, avgT = 1 / 60;
function watch(raw: number) {
  if (raw > 0.25 || rung >= 3) return;
  runT += raw;
  avgT += (raw - avgT) * 0.1;
  if (runT < 4) return;
  slowT = avgT > 1 / 38 ? slowT + raw : 0;
  if (slowT < 2) return;
  rung++;
  slowT = 0;
  avgT = 1 / 60;
  layout();
}
const later = (dt: number, fn: () => void) => { queue.push({ t: simTime + dt, fn }); queue.sort((a, b) => a.t - b.t); };

/* ---------- firing ---------- */
// The aim is the pointer's ray, met with a plane that faces the camera at the sheet.
function aimAt(cx: number, cy: number) {
  const d = rayAt(cx, cy), e = cam.eye, F = cam.F;
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const t = dot([SHEET_X - e[0], -e[1], -e[2]], F) / Math.max(1e-4, dot(d, F));
  let dir = norm([0, 1, 2].map(i => e[i] + d[i] * t - MUZZLE[i]));
  // The cannon turns 50 degrees at most from its axis.
  const lim = Math.cos(50 * Math.PI / 180);
  if (dir[0] < lim) {
    const side = Math.hypot(dir[1], dir[2]) || 1, s = Math.sin(50 * Math.PI / 180);
    dir = [lim, dir[1] / side * s, dir[2] / side * s];
  }
  return dir;
}
const jitter = (v: number, k: number) => v * (1 + (Math.random() * 2 - 1) * k);
// Charge makes a wider, faster ring.
const ringR: (c: number) => number = c => 0.16 + 0.12 * c, ringU: (c: number) => number = c => 0.85 + 0.55 * c;
function shoot(dir: Vec3, c = 0, from = MUZZLE) {
  fire({ from, dir, R: jitter(ringR(c), 0.06), U: jitter(ringU(c), 0.06) });
  sfx.thup(c, from.map((v, i) => v + dir[i] * 0.1));
  touch();
}
// Two rings on one axis: the rear one catches up and passes through.
act.pair = () => {
  const dir = norm([1, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.06]);
  shoot(dir, 0.1);
  later(0.42, () => shoot(dir, 0.1));
};
// Two rings meet head on, inside the sheet.
act.collide = () => {
  const far = [2 * SHEET_X - MUZZLE[0], MUZZLE[1], 0];
  shoot([1, 0, 0], 0.15);
  shoot([-1, 0, 0], 0.15, far);
};
act.clear = () => {
  queue.length = 0;
  rings.forEach(r => { if (r.on) kill(r); });
  touch();
};
act.sheet = v => { sheetMode = v; touch(); still(); };
act.laser = v => { laser = LASER[v] ? v : 'green'; still(); };
act.reset = () => {
  act.clear();
  ui.choice?.set('across');
  sheetMode = 'across';
  ui.slider?.set(0.5);
  haze = 0.5;
};

/* ---------- pointer ---------- */
// A press becomes a drag after 8 px, or a hold after 260 ms.
// A drag aims; a hold charges; release fires along the aim.
let ptr: Pointer | null = null, holdTo = 0, aimDir = [1, 0, 0];
const chargeNow = () => (ptr?.held ? clamp((performance.now() - ptr.th) / 1200) : 0);
function down(e: PointerEvent) {
  if (ptr || e.button > 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, drag: false, held: false, th: 0 };
  aimDir = aimAt(e.clientX, e.clientY);
  holdTo = setTimeout(() => { if (ptr && !ptr.drag) { ptr.held = true; ptr.th = performance.now(); } }, 260);
  touch();
}
function move(e: PointerEvent) {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (!ptr.drag && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) > 8) ptr.drag = true;
  aimDir = aimAt(e.clientX, e.clientY);
}
// A cancel or a lost capture ends the gesture without a fire.
function up(e: PointerEvent | null) {
  if (!ptr || (e && e.pointerId !== ptr.id)) return;
  clearTimeout(holdTo);
  const c = chargeNow();
  ptr = null;
  if (e?.type === 'pointerup') shoot(aimDir, c);
  else touch();
}

/* ---------- sound ---------- */
// Web Audio voices on the shared kit: muted by default, gesture start, sleep.
const kit = audioKit({ keys: new Set([' ']) });
// Screen x of a world point, from -1 to 1, for panning.
function panOf(p: Vec3) {
  const q = p.map((v, i) => v - cam.eye[i]);
  const z = q[0] * cam.F[0] + q[1] * cam.F[1] + q[2] * cam.F[2];
  const x = (q[0] * cam.R[0] + q[1] * cam.R[1] + q[2] * cam.R[2]) / (Math.max(0.1, z) * cam.tan * cam.aspect);
  return clamp(x, -1, 1) * 0.8;
}
const sfx = (() => {
  let bed: (GainNode & { on?: boolean }) | null = null;
  const vary: (k: number) => number = k => 1 + (Math.random() * 2 - 1) * k;
  const db: (d: number) => number = d => 10 ** (d / 20);
  function panner(ac: AudioContext, p: Vec3) {
    const n = ac.createStereoPanner();
    n.pan.value = panOf(p);
    n.connect(kit.out!);
    return n;
  }
  return {
    rest() { kit.rest(() => !busy()); },
    // A soft thup: a falling sine body and a puff of band-passed air.
    thup(c: number, p: Vec3) {
      const ac = kit.live();
      if (!ac) return;
      const t = ac.currentTime + 0.004, f = (104 - 38 * c) * vary(0.08), lv = db((Math.random() * 2 - 1) * 2);
      const out = panner(ac, p);
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(f * 1.9, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.85 * lv * (0.75 + 0.4 * c), t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24 + 0.12 * c);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.42);
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
      n.buffer = kit.noise;
      bp.type = 'bandpass';
      bp.frequency.value = (440 - 140 * c) * vary(0.12);
      bp.Q.value = 0.8;
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.5 * lv, t + 0.006);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      n.connect(bp).connect(ng).connect(out);
      n.start(t, Math.random() * 0.6);
      n.stop(t + 0.2);
    },
    // A faint glassy tick as a ring crosses the sheet.
    tick(p: Vec3) {
      const ac = kit.live();
      if (!ac) return;
      const t = ac.currentTime + 0.004, f = 2900 * vary(0.12), lv = 0.05 * db((Math.random() * 2 - 1) * 2);
      const out = panner(ac, p);
      [[1, 1], [2.76, 0.35]].forEach(([m, a]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(lv * a, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2 / m);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + 0.25);
      });
    },
    // Low room noise under the rings, at about -40 dB.
    room(on: boolean) {
      const ac = kit.live();
      if (!ac) return;
      if (!bed && on) {
        const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
        n.buffer = kit.noise;
        n.loop = true;
        lp.type = 'lowpass';
        lp.frequency.value = 300;
        g.gain.value = 0;
        n.connect(lp).connect(g).connect(kit.out!);
        n.start();
        bed = g;
      }
      if (bed && bed.on !== on) {
        bed.gain.setTargetAtTime(on ? 0.035 : 0, ac.currentTime, on ? 0.4 : 0.6);
        bed.on = on;
      }
    },
  };
})();

/* ---------- first frame ---------- */
// Two rings, pre-rolled: one flares in the sheet, one beyond it breaks up.
function preroll() {
  seedN = 9173;
  fire({ from: MUZZLE, dir: [1, 0.16, -0.05], R: 0.2, U: 0.95 });
  for (let i = 0; i < 66; i++) step(1 / 60);
  const b = rings[fire({ from: MUZZLE, dir: [1, -0.05, 0.02], R: 0.17, U: 0.95 })], s = SHEETS.across;
  // Step until the second ring's centre reaches the sheet.
  for (let i = 0; i < 240 && b.on && b.c[0] * s.n[0] + b.c[2] * s.n[2] < s.h; i++) step(1 / 60);
}

/* ---------- boot ---------- */
mark('build');
try {
  await initGL();
  layout();
  preroll();
  render();
  gl.finish();
  canvas.classList.add('on');
  mark('first-frame');
} catch (err) {
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  ui.hideControls?.();
  throw err;
}
// The pre-rolled rings wait under the intro, so the first frame shows them.
Promise.race([introDone, new Promise(r => setTimeout(r, 9000))]).then(() => touch());

canvas.addEventListener('pointerdown', down);
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);
stage.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  e.preventDefault();
  act.pair();
});

new ResizeObserver(() => { layout(); still(); }).observe(stage);
onReducedChange(() => { touch(); still(); });
onQuality(() => { rung = 0; runT = slowT = 0; layout(); still(); });
// A hidden tab stops the loop and the sim clock with it.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); clearTimeout(driftTo); raf = driftTo = 0; return; }
  if (busy()) wake(); else still();
});
