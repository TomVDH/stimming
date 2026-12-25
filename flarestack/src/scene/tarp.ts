// A scaffold tarp in the wind: a Verlet sheet tied to the tubes.
// Ported from tarpwrap/sim.js. Units are metres, kilograms and seconds.
// x runs along the face, y is up, z points out to sea.
import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { reduced } from '../../../shared/stim.js';

export const BAY = 2.4, LIFT = 2;
// Points per bay, per lift, and in the loose hem.
const PB = 6, PL = 5, HEM = 5;
const H = 1 / 120;
const ITER = 6;
// The sheet is cut a little wide, so it can fill.
const SLACK = 1.03;
// Reinforced poly sheet: light, stiff in bend, and it sheds motion fast.
const SHEET = { bend: 0.45, damp: 0.988, kgm2: 0.3 };
const RHO_C = 1.2 * 0.9;
const G = 9.8;
// A gust front crosses the face at a real wind speed.
const GUST_SPEED = 9, GUST_LIFE = 4.5, GUST_MAX = 4;

interface Gust { x: number; y: number; dx: number; dy: number; t0: number; power: number }
export interface TarpSim {
  n: number; cols: number; rows: number; dx: number; dy: number; t: number; acc: number;
  wide: number; top: number;
  // The mean wind speed in m/s, and its level from 0 to 1.
  wind: number; level: number;
  x: Float32Array; y: Float32Array; z: Float32Array;
  px: Float32Array; py: Float32Array; pz: Float32Array;
  ax: Float32Array; ay: Float32Array; az: Float32Array;
  inv: Float32Array;
  // 1 marks a point that lies on a tube.
  tube: Uint8Array;
  a: Int32Array; b: Int32Array; rest: Float32Array; k: Float32Array; tris: Uint16Array;
  gusts: Gust[];
}

// The sheet hangs from y = lifts * LIFT down to y = 0; the hem hangs lower.
export function makeTarp(bays: number, lifts: number): TarpSim {
  const cols = bays * PB + 1, rows = lifts * PL + 1 + HEM, n = cols * rows;
  const wide = bays * BAY, top = lifts * LIFT, dx = wide / (cols - 1), dy = LIFT / PL;
  const x = new Float32Array(n), y = new Float32Array(n), inv = new Float32Array(n).fill(1), tube = new Uint8Array(n);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const p = i * cols + j;
    x[p] = j * dx - wide / 2;
    y[p] = top - i * dy;
    const onStd = j % PB === 0, onLedger = i % PL === 0 && i <= lifts * PL;
    if (onStd || onLedger) tube[p] = 1;
    // Ties hold the sheet at each tube crossing.
    if (onStd && onLedger) inv[p] = 0;
  }
  const A: number[] = [], B: number[] = [], R: number[] = [], K: number[] = [];
  const link = (a: number, b: number, k: number) => { A.push(a); B.push(b); R.push(Math.hypot(x[a] - x[b], y[a] - y[b]) * SLACK); K.push(k); };
  const T: number[] = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const p = i * cols + j;
    if (j < cols - 1) link(p, p + 1, 1);
    if (i < rows - 1) link(p, p + cols, 1);
    if (i < rows - 1 && j < cols - 1) { link(p, p + cols + 1, 0.9); link(p + 1, p + cols, 0.9); T.push(p, p + cols, p + 1, p + 1, p + cols, p + cols + 1); }
    // A negative k marks a bend link.
    if (j < cols - 2) link(p, p + 2, -1);
    if (i < rows - 2) link(p, p + 2 * cols, -1);
  }
  return {
    n, cols, rows, dx, dy, t: 0, acc: 0, wide, top, wind: 13, level: 0.6,
    x, y, z: new Float32Array(n), px: x.slice(), py: y.slice(), pz: new Float32Array(n),
    ax: new Float32Array(n), ay: new Float32Array(n), az: new Float32Array(n), inv, tube,
    a: Int32Array.from(A), b: Int32Array.from(B), rest: Float32Array.from(R), k: Float32Array.from(K), tris: Uint16Array.from(T),
    gusts: [],
  };
}

// One front from (x, y) along (dx, dy); power runs 0 to 1.
export function gust(s: TarpSim, x: number, y: number, dx: number, dy: number, power = 1) {
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  if (s.gusts.length >= GUST_MAX) s.gusts.shift();
  s.gusts.push({ x, y, dx: dx / d, dy: dy / d, t0: s.t, power: Math.min(2, Math.max(0.1, power)) });
}

// The wind at a place on the face: along x, up, and out of the face.
const wOut = [0, 0, 0];
function faceWind(s: TarpSim, x: number, y: number) {
  const t = s.t, U = s.wind * s.level;
  // A slow swell lifts and drops the whole wind.
  const swell = 0.72 + 0.28 * Math.sin(t * 0.41 + 0.6) * Math.sin(t * 0.17 + 2.1) + 0.12 * Math.sin(t * 0.9 + x * 0.05);
  // Long waves travel downwind, slower than the wind itself.
  const a = Math.sin(x * 0.42 - t * 2.3 + y * 0.11);
  const b = Math.sin(x * 0.95 - t * 4.6 - y * 0.37 + 1.7);
  const c = Math.sin(x * 0.21 - t * 1.05 + y * 0.6 + 4.0);
  // The face wind swings between push and suction.
  let wz = U * swell * (0.16 + 0.3 * c + 0.22 * a + 0.1 * b);
  let wx = U * swell * (1 + 0.25 * a), wy = U * swell * 0.12 * b;
  for (const g of s.gusts) {
    const age = t - g.t0, rx = x - g.x, ry = y - g.y;
    const along = rx * g.dx + ry * g.dy - age * GUST_SPEED, side = rx * -g.dy + ry * g.dx;
    const fade = Math.min(1, age * 5) * Math.max(0, 1 - age / GUST_LIFE);
    const k = g.power * fade * Math.exp(-(side * side) / 20);
    // Pressure leads the front; suction follows it.
    const front = Math.exp(-(along * along) / 3.2) - 0.55 * Math.exp(-((along + 3.2) * (along + 3.2)) / 5);
    wz += 15 * k * front;
    wx += 7 * k * g.dx * Math.exp(-(along * along) / 8);
    wy += 7 * k * g.dy * Math.exp(-(along * along) / 8);
  }
  wOut[0] = wx; wOut[1] = wy; wOut[2] = wz;
  return wOut;
}

// Drag on each triangle pushes its three corners.
function forces(s: TarpSim) {
  const { x, y, z, px, py, pz, ax, ay, az, tris } = s;
  ax.fill(0); ay.fill(0); az.fill(0);
  const im = 1 / (SHEET.kgm2 * s.dx * s.dy), ih = 1 / H;
  let wx = 0, wy = 0, wz = 0;
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    const e1x = x[b] - x[a], e1y = y[b] - y[a], e1z = z[b] - z[a];
    const e2x = x[c] - x[a], e2y = y[c] - y[a], e2z = z[c] - z[a];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1e-9, area = l * 0.5;
    nx /= l; ny /= l; nz /= l;
    // Both triangles of one grid cell share one wind sample.
    if (i % 6 === 0) { const w = faceWind(s, x[b], y[b]); wx = w[0]; wy = w[1]; wz = w[2]; }
    const vx = wx - (x[a] - px[a] + x[b] - px[b] + x[c] - px[c]) * ih / 3;
    const vy = wy - (y[a] - py[a] + y[b] - py[b] + y[c] - py[c]) * ih / 3;
    const vz = wz - (z[a] - pz[a] + z[b] - pz[b] + z[c] - pz[c]) * ih / 3;
    const vn = vx * nx + vy * ny + vz * nz;
    const f = 0.5 * RHO_C * vn * Math.abs(vn) * area * im / 3;
    ax[a] += nx * f; ay[a] += ny * f; az[a] += nz * f;
    ax[b] += nx * f; ay[b] += ny * f; az[b] += nz * f;
    ax[c] += nx * f; ay[c] += ny * f; az[c] += nz * f;
  }
}

function integrate(s: TarpSim) {
  const h2 = H * H, MAX = 0.05, d = SHEET.damp;
  for (let p = 0; p < s.n; p++) {
    if (!s.inv[p]) continue;
    let sx = (s.x[p] - s.px[p]) * d + s.ax[p] * h2;
    let sy = (s.y[p] - s.py[p]) * d + (s.ay[p] - G) * h2;
    let sz = (s.z[p] - s.pz[p]) * d + s.az[p] * h2;
    // A capped step keeps a hard gust from a blow-up.
    const m = Math.hypot(sx, sy, sz);
    if (m > MAX) { const f = MAX / m; sx *= f; sy *= f; sz *= f; }
    s.px[p] = s.x[p]; s.py[p] = s.y[p]; s.pz[p] = s.z[p];
    s.x[p] += sx; s.y[p] += sy; s.z[p] += sz;
  }
}

function solve(s: TarpSim) {
  const { x, y, z, inv, a: A, b: B, rest: R, k: K, tube } = s;
  for (let it = 0; it < ITER; it++) {
    for (let i = 0, m = A.length; i < m; i++) {
      const a = A[i], b = B[i], wa = inv[a], wb = inv[b], ws = wa + wb;
      if (!ws) continue;
      const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      // A sheet pulls but does not push: a short link stays slack.
      if (K[i] > 0 && d < R[i]) continue;
      const k = ((d - R[i]) / (d * ws)) * (K[i] < 0 ? SHEET.bend * 0.25 : K[i]);
      x[a] += dx * k * wa; y[a] += dy * k * wa; z[a] += dz * k * wa;
      x[b] -= dx * k * wb; y[b] -= dy * k * wb; z[b] -= dz * k * wb;
    }
    // The tubes stop the sheet; the boards stop it between them.
    for (let p = 0; p < s.n; p++) {
      const lo = tube[p] ? 0 : -0.3;
      if (z[p] < lo) z[p] = lo;
    }
  }
}

function tick(s: TarpSim) {
  s.t += H;
  while (s.gusts.length && s.t - s.gusts[0].t0 > GUST_LIFE) s.gusts.shift();
  forces(s);
  integrate(s);
  solve(s);
}

// Advances by dt in fixed steps; a long frame drops the rest.
export function stepTarp(s: TarpSim, dt: number, maxSteps = 4) {
  s.acc += dt;
  let n = 0;
  while (s.acc >= H && n < maxSteps) { tick(s); s.acc -= H; n++; }
  if (s.acc > H) s.acc = 0;
  return n;
}

/* ---------- the mesh ---------- */
// Grey-white poly sheet, matt, lit on both sides.
const sheet = new MeshStandardMaterial({ color: 0xc4c8c6, roughness: 0.62, metalness: 0, side: DoubleSide });
// Work lamps stand behind the sheet; their light comes through it.
// Each lamp: its place in the sheet's own metres, z behind the sheet.
const GLOW = { uGlow: { value: 1 }, uLamps: { value: [new Vector3(-5.2, 3.2, -0.8), new Vector3(1.8, 9.4, -0.8), new Vector3(6.3, 5.1, -0.8), new Vector3(-2.6, 12.2, -0.8)] } };
export function tarpGlow(k: number) { GLOW.uGlow.value = k; }
sheet.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, GLOW);
  sh.vertexShader = 'varying vec3 vSheet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSheet = position;');
  sh.fragmentShader = 'varying vec3 vSheet;\nuniform float uGlow;\nuniform vec3 uLamps[4];\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  for (int i = 0; i < 4; i++) {
    vec3 d = vSheet - uLamps[i];
    // A soft pool with a brighter heart, in sodium orange.
    float q = 1.0 / (1.0 + dot(d, d) / 2.6);
    totalEmissiveRadiance += vec3(1.0, 0.5, 0.18) * uGlow * (q * q * 0.9 + q * 0.06);
  }`);
};
let shared: { sim: TarpSim; geo: BufferGeometry; pos: BufferAttribute } | null = null;
export function disposeTarp() { sheet.dispose(); shared?.geo.dispose(); shared = null; }

function write() {
  if (!shared) return;
  const { sim, geo, pos } = shared, a = pos.array as Float32Array;
  for (let p = 0, k = 0; p < sim.n; p++) { a[k++] = sim.x[p]; a[k++] = sim.y[p]; a[k++] = sim.z[p] + 0.06; }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

// live: this mesh steps the sheet when it draws.
// Both rigs show one sheet, so the far rig costs no second sim.
export function tarpMesh(bays: number, lifts: number, live: boolean): Mesh {
  if (!shared) {
    const sim = makeTarp(bays, lifts), geo = new BufferGeometry();
    const pos = new BufferAttribute(new Float32Array(sim.n * 3), 3).setUsage(DynamicDrawUsage);
    geo.setAttribute('position', pos);
    geo.setIndex(new BufferAttribute(sim.tris, 1));
    shared = { sim, geo, pos };
    // The sheet fills with wind before the first frame.
    for (let i = 0; i < 240; i++) tick(sim);
    write();
  }
  const mesh = new Mesh(shared.geo, sheet);
  mesh.name = 'tarp';
  mesh.userData.sim = shared.sim;
  // The sheet moves past its first bounds.
  mesh.frustumCulled = false;
  if (live) {
    let last = 0;
    // The sheet moves only in a frame that draws it, so an idle page rests.
    mesh.onBeforeRender = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!shared || reduced() || dt <= 0) return;
      if (stepTarp(shared.sim, dt)) write();
    };
  }
  return mesh;
}
