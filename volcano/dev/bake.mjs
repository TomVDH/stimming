// Shapes the active cone, wears it down with water, and writes volcano/cone.bin.
// Run: node volcano/dev/bake.mjs [--preview <folder>]
// The folder dev/ never reaches the site.
import { writeFileSync } from 'node:fs';
import { deflateRawSync, deflateSync, crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { plain, fbm, noise3, CRATER_R, EYE, GRID, profile } from '../land.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const X0 = -6144, Z0 = -5200;
// The grid in work: water cuts the big valleys on a coarse one first, then finer ones.
let N = 256, DX = 48, M = N * N;
// The same mountain on every run.
let seed = 20261224;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the young cone ---------- */
const TOP = 2050;
// The old scar: where the summit once slid away. It faces the village, a little to the right.
const SCAR = Math.atan2(EYE[2], EYE[0]) - 0.3;
function young(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), ca = Math.cos(a), sa = Math.sin(a);
  // One flank runs out longer than another.
  const lean = 1 + 0.16 * fbm(ca * 1.3 + 0.5, sa * 1.3, 0.5, 2) * smooth(300, 2500, r);
  let h = profile(r / lean);
  // The older summit: a worn shoulder behind the vent, on the left.
  const ox = x + 700, oz = z - 40, or = Math.hypot(ox * 0.9, oz * 1.1);
  const old = 1780 - 0.7 * Math.max(0, or - 40) - 50 * Math.exp(-((or / 90) ** 2)) + 90 * fbm(x / 380, z / 380, 3.3, 3);
  const k = 90, m = Math.max(k - Math.abs(h - old), 0) / k;
  h = Math.max(h, old) + m * m * k * 0.25;
  // The crater: a bowl, and a rim of uneven height.
  if (r < CRATER_R) h = Math.min(h, TOP - 0.27 * CRATER_R * (1 - (r / CRATER_R) ** 2));
  h += Math.exp(-(((r - CRATER_R) / 42) ** 2)) * (16 + 70 * fbm(ca * 2.2, sa * 2.2, 2.5, 4));
  // The scar: a trough with steep walls that opens downhill.
  const da = Math.atan2(Math.sin(a - SCAR), Math.cos(a - SCAR)) + 0.3 * fbm(r / 700, 0.3, 8.8, 3), w = (110 + 0.17 * r) * (1 + 0.7 * fbm(x / 300, z / 300, 4.1, 3)), side = Math.abs(da) * r / w;
  if (Math.abs(da) < 1.2) h -= (1 - smooth(0.35, 1.15, side)) * (105 + 60 * fbm(x / 260, z / 260, 9.4, 3)) * smooth(CRATER_R * 0.7, 600, r) * smooth(3300, 1000, r);
  // Rough ground gives the water its first courses.
  h += (26 * fbm(x / 340, z / 340, 6.1, 4) + 60 * fbm(x / 1500, z / 1500, 7.7, 3)) * smooth(500, 2200, r);
  // Two cinder cones on the lower flank.
  for (const [cx, cz, H, R] of [[-2350, 3300, 150, 330], [2650, 3500, 115, 290]]) {
    const q = Math.hypot(x - cx, z - cz);
    if (q < R * 1.6) h += Math.max(0, H * (1 - Math.max(0, q - 55) / R)) - 34 * Math.exp(-((q / 55) ** 2));
  }
  return h;
}

/* ---------- water ---------- */
let H, rec, area, order, DI, DL, hard, start, kids;
/** Makes the work grid; the wear so far comes along from the coarser one. */
function grid(n) {
  const o = H && { H, N, was: young0 };
  N = n; M = N * N; DX = 12288 / N;
  [H, area, hard] = [0, 0, 0].map(() => new Float32Array(M)); [rec, order, kids] = [0, 0, 0].map(() => new Int32Array(M)); start = new Int32Array(M + 1);
  DI = [-1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1]; DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2].map(d => d * DX);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const wx = X0 + x * DX, wz = Z0 + z * DX, i = z * N + x, r = Math.hypot(wx, wz);
    H[i] = young(wx, wz) * smooth(5700, 4500, r) + plain(wx, wz);
    // Fresh ash near the top drinks the rain; the old flanks carry it.
    hard[i] = (0.12 + 0.88 * smooth(450, 1500, r)) * (0.8 + 0.8 * fbm(wx / 700, wz / 700, 12.2, 2)) * smooth(5600, 4600, r);
  }
  young0 = H.slice();
  if (!o) return;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const u = Math.min(o.N - 1.001, x * o.N / N), v = Math.min(o.N - 1.001, z * o.N / N), i = u | 0, j = v | 0, k = j * o.N + i;
    // Smooth weights hide the coarse cells.
    const f = t => t * t * (3 - 2 * t), a = f(u - i), b = f(v - j), d = q => o.H[q] - o.was[q];
    H[z * N + x] += (d(k) * (1 - a) + d(k + 1) * a) * (1 - b) + (d(k + o.N) * (1 - a) + d(k + o.N + 1) * a) * b;
  }
}
let young0;
/** One step of rivers: each cell drains to a steep neighbour, and cuts by its catchment and its slope. */
function rivers(kdt) {
  for (let i = 0; i < M; i++) {
    rec[i] = i;
    const x = i % N, z = (i / N) | 0;
    if (x < 1 || z < 1 || x > N - 2 || z > N - 2) continue;
    // A little chance in the choice breaks the grid's eight directions.
    let best = 0;
    for (let k = 0; k < 8; k++) { const s = (H[i] - H[i + DI[k]]) / DL[k]; if (s > 0) { const q = s * (0.6 + 0.8 * rnd()); if (q > best) { best = q; rec[i] = i + DI[k]; } } }
  }
  start.fill(0);
  for (let i = 0; i < M; i++) if (rec[i] !== i) start[rec[i] + 1]++;
  for (let i = 0; i < M; i++) start[i + 1] += start[i];
  const at = start.slice(0, M);
  for (let i = 0; i < M; i++) if (rec[i] !== i) kids[at[rec[i]]++] = i;
  let n = 0;
  for (let i = 0; i < M; i++) if (rec[i] === i) order[n++] = i;
  for (let q = 0; q < n; q++) for (let k = start[order[q]]; k < start[order[q] + 1]; k++) order[n++] = kids[k];
  area.fill(DX * DX);
  for (let q = n - 1; q >= 0; q--) { const i = order[q]; if (rec[i] !== i) area[rec[i]] += area[i]; }
  for (let q = 0; q < n; q++) {
    const i = order[q], j = rec[i];
    if (i === j) continue;
    const f = kdt * hard[i] * Math.sqrt(Math.min(area[i], 4e6)) / DX;
    H[i] = (H[i] + f * H[j]) / (1 + f);
  }
}
/** Loose rock slides until no slope is steeper than tan. */
function slides(tan, rounds) {
  for (let t = 0; t < rounds; t++) for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const i = z * N + x;
    for (let k = 0; k < 8; k++) { const j = i + DI[k], over = H[i] - H[j] - tan * DL[k]; if (over > 0) { H[i] -= over * 0.2; H[j] += over * 0.2; } }
  }
}
function soften(k) {
  const o = H.slice();
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const i = z * N + x; H[i] += k * (o[i - 1] + o[i + 1] + o[i - N] + o[i + N] - 4 * o[i]); }
}
/** Rain drops: each cuts where it runs fast and drops its load where it slows, so rills and fans form. */
function drops(count, cut) {
  for (let d = 0; d < count; d++) {
    let x = 2 + rnd() * (N - 5), z = 2 + rnd() * (N - 5), vx = 0, vz = 0, load = 0, water = 1, sp = 1;
    if (H[((z | 0) * N) + (x | 0)] < 70) continue;
    for (let s = 0; s < 90; s++) {
      const xi = x | 0, zi = z | 0, fx = x - xi, fz = z - zi, i = zi * N + xi;
      const a = H[i], b = H[i + 1], c = H[i + N], e = H[i + N + 1], gx = (b - a) * (1 - fz) + (e - c) * fz, gz = (c - a) * (1 - fx) + (e - b) * fx;
      const h0 = (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + e * fx) * fz;
      vx = vx * 0.25 - gx * 0.75; vz = vz * 0.25 - gz * 0.75;
      const l = Math.hypot(vx, vz);
      if (l < 1e-4) break;
      vx /= l; vz /= l;
      const nx = x + vx, nz = z + vz;
      if (nx < 2 || nz < 2 || nx > N - 3 || nz > N - 3) break;
      const xj = nx | 0, zj = nz | 0, gx2 = nx - xj, gz2 = nz - zj, j = zj * N + xj;
      const h1 = (H[j] * (1 - gx2) + H[j + 1] * gx2) * (1 - gz2) + (H[j + N] * (1 - gx2) + H[j + N + 1] * gx2) * gz2, dh = h1 - h0;
      const cap = Math.max(-dh, 0.05) * sp * water * 1.6;
      let put;
      if (dh > 0 || load > cap) put = dh > 0 ? Math.min(dh, load) : (load - cap) * 0.12;
      else put = -Math.min((cap - load) * cut * hard[i], -dh * 0.5);
      load -= put;
      H[i] += put * (1 - fx) * (1 - fz); H[i + 1] += put * fx * (1 - fz); H[i + N] += put * (1 - fx) * fz; H[i + N + 1] += put * fx * fz;
      sp = Math.sqrt(Math.max(0.05, sp * sp - dh * 0.06)); sp = Math.min(sp, 3.2); water *= 0.985;
      x = nx; z = nz;
    }
  }
}

console.time('wear');
grid(256);
for (let t = 0; t < 60; t++) { rivers(0.010); slides(0.78, 1); }
grid(512);
for (let t = 0; t < 40; t++) { rivers(0.007); slides(0.8, 1); if (t % 4 === 0) soften(0.05); }
grid(1024);
for (let t = 0; t < 24; t++) { rivers(0.0045); if (t % 2 === 0) slides(0.82, 1); if (t % 4 === 0) soften(0.05); }
drops(220000, 0.2);
slides(0.84, 5); soften(0.06);
console.timeEnd('wear');

/* ---------- the file ---------- */
// The part that the village can see, as steps of 0.25 m, each coded against its neighbours.
const { x0, z0, w, h, dx } = GRID, out = new Int16Array(w * h);
if (dx !== DX) throw new Error('GRID.dx');
const q = (x, z) => Math.round(H[(z + (z0 - Z0) / DX) * N + x + (x0 - X0) / DX] * 4);
for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) out[z * w + x] = q(x, z) - (x && z ? q(x - 1, z) + q(x, z - 1) - q(x - 1, z - 1) : x ? q(x - 1, z) : z ? q(x, z - 1) : 0);
// Low bytes, then high bytes, pack smaller.
const bytes = new Uint8Array(out.length * 2), v = new Uint8Array(out.buffer);
for (let i = 0; i < out.length; i++) { const s = (out[i] << 1) ^ (out[i] >> 15); bytes[i] = s & 255; bytes[i + out.length] = (s >> 8) & 255; }
void v;
const file = deflateRawSync(bytes, { level: 9 });
writeFileSync(fileURLToPath(new URL('../cone.bin', import.meta.url)), file);
console.log('cone.bin', (file.length / 1024).toFixed(0), 'KB');

/* ---------- pictures ---------- */
const at = process.argv.indexOf('--preview');
if (at > 0) {
  const dir = process.argv[at + 1];
  const png = (name, W, Hh, rgb) => {
    const raw = Buffer.alloc((W * 3 + 1) * Hh);
    for (let y = 0; y < Hh; y++) Buffer.from(rgb.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
    const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
    const ih = Buffer.alloc(13); ih.writeUInt32BE(W); ih.writeUInt32BE(Hh, 4); ih[8] = 8; ih[9] = 2;
    writeFileSync(`${dir}/${name}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  };
  const ht = (x, z) => { const u = Math.min(N - 2, Math.max(0, (x - X0) / DX)), t = Math.min(N - 2, Math.max(0, (z - Z0) / DX)), i = u | 0, j = t | 0, a = u - i, b = t - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; };
  const L = [-0.62, 0.62, 0.48], shade = (x, z) => { const nx = ht(x - DX, z) - ht(x + DX, z), nz = ht(x, z - DX) - ht(x, z + DX), l = Math.hypot(nx, 2 * DX, nz); return Math.max(0, (nx * L[0] + 2 * DX * L[1] + nz * L[2]) / l); };
  const plan = new Uint8Array(N * N * 3);
  for (let i = 0; i < M; i++) plan.fill(20 + 220 * shade(X0 + (i % N) * DX, Z0 + ((i / N) | 0) * DX), i * 3, i * 3 + 3);
  png('plan', N, N, plan);
  const W = 1200, V = 520, view = new Uint8Array(W * V * 3), yaw = Math.atan2(-EYE[0], EYE[2]);
  for (let px = 0; px < W; px++) {
    const a = yaw + (px / W - 0.5) * 0.95, sx = Math.sin(a), sz = -Math.cos(a);
    let top = -0.02;
    for (let d = 2200; d < 13400; d += 5) {
      const x = EYE[0] + sx * d, z = EYE[2] + sz * d;
      if (x < X0 + 20 || x > -X0 - 20 || z < Z0 + 20) break;
      const e = Math.atan2(ht(x, z) - 54, d);
      if (e <= top) continue;
      const y1 = Math.round(V - 20 - e / 0.95 * W), y0 = Math.round(V - 20 - top / 0.95 * W), f = Math.exp(-d / 26000), c = (18 + 215 * shade(x, z)) * f + 190 * (1 - f);
      for (let y = Math.max(0, y1); y < Math.min(V, y0); y++) view.fill(c, (y * W + px) * 3, (y * W + px) * 3 + 3);
      top = e;
    }
  }
  png('view', W, V, view);
  // The mean radius at each height, for the cloud collar.
  for (const y of [500, 950, 1150, 1400, 1700, 2000]) { let s = 0; for (let k = 0; k < 72; k++) { const a = k / 72 * 6.2832; let r = 150; while (ht(Math.cos(a) * r, Math.sin(a) * r) > y && r < 6000) r += 6; s += r / 72; } console.log(y, 'm: mean radius', Math.round(s)); }
}
