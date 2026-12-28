// Makes volcano/broken.bin: the active cone after it broke (stimming-5i8x). It starts from cone.bin.
// Run: node volcano/dev/break.mjs [--preview <folder>]
// The file holds the change from the cone in quarter metres, then how hot the new ground is, 0 to 255, at half the grid.
// The shape: the front half has slid out along the old scar, as at real volcanoes, and left an open hollow between two horns.
import { deflateRawSync, deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONE, EYE } from '../terrain.js';
import { GRID, noise3, SCAR } from '../land.js';

const { w: NW, h: NH, dx: DX, x0: X0, z0: Z0 } = GRID, N = NW * NH;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const n = (x, z, k = 0) => noise3(x, z, 40.5 + k);
const CX = Math.cos(SCAR), CZ = Math.sin(SCAR);
// The hollow's floor: metres down the scar from the vent, and height.
const FLOOR = [[-700, 1650], [-300, 1470], [0, 1370], [500, 1250], [1100, 1040], [1700, 900], [2300, 760], [3000, 700], [3600, 900]];
export const floorAt = s => { let i = 0; while (i < FLOOR.length - 2 && s > FLOOR[i + 1][0]) i++; const [a, p] = FLOOR[i], [b, q] = FLOOR[i + 1], t = Math.min(1, Math.max(0, (s - a) / (b - a))); return p + (q - p) * t; };

const H = Float32Array.from(CONE, v => v / 4), B = new Float32Array(N), HOT = new Float32Array(N);
for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
  const k = j * NW + i, x = X0 + i * DX, z = Z0 + j * DX, r = Math.hypot(x, z);
  const s = x * CX + z * CZ, q0 = -x * CZ + z * CX, far = smooth(0, 700, Math.abs(s));
  // The hollow winds a little.
  const q = q0 - (170 * n(s / 620, 1.7) + 50 * n(s / 210, 8.3)) * far, side = Math.sign(q);
  let h = H[k];
  // The top is gone: what is left of the rim is lower and ragged.
  h -= smooth(560, 260, r) * (70 + 130 * Math.max(0, 0.5 + n(x / 130, z / 130, 3))) + smooth(700, 300, r) * 34 * Math.abs(n(x / 48, z / 48, 5));
  // A notch in the back wall.
  if (s < 0) h -= 260 * Math.exp(-((q / 130) ** 2)) * smooth(-1000, -500, s);
  // The hollow: a flat floor, then steep walls with buttresses and ledges.
  // The side toward the village gives way more, so the eye sees in.
  const w = (200 + 140 * smooth(0, 900, s) + 190 * smooth(1000, 2600, s) + (side > 0 ? 150 * smooth(-200, 500, s) + 120 * smooth(500, 1300, s) : 0)) * (1 + 0.36 * n(s / 210, side * 3) + 0.24 * n(s / 88, side * 5) + 0.14 * n(s / 37, side * 7));
  const out = Math.hypot(q, Math.min(0, s + 170)), up = Math.max(0, out - w);
  let rise = 2.8 * up * (1 + 0.32 * n(x / 95, z / 95, 7) + 0.3 * n(x / 38, z / 38, 21));
  const ledge = 96 + 26 * n(x / 400, z / 400, 23), t = rise / ledge;
  rise = ledge * (Math.floor(t) + smooth(0.3, 0.8, t - Math.floor(t))) * 0.8 + rise * 0.2;
  const floor = floorAt(s) + 26 * n(x / 120, z / 120, 9) + 12 * n(x / 40, z / 40, 11) + 60 * (out / w) ** 2 * (out < w ? 1 : 0) + (out < w ? 0 : 60);
  const cut = floor + rise;
  // The rim breaks off in teeth.
  h -= smooth(170, 20, Math.abs(cut - h)) * 46 * Math.abs(n(x / 42, z / 42, 25));
  // Soft where the hollow runs out onto the slope.
  B[k] = Math.min(h, cut);
  const deep = h - B[k];
  HOT[k] = smooth(1.02, 0.45, out / w) * smooth(-520, -260, s) * smooth(1500, 500, s) * smooth(40, 140, deep);
  // The rubble: hummocks and blocks in a fan down to the plain.
  const wide = 420 + 0.44 * Math.max(0, s - 1500), fan = smooth(1500, 2500, s) * smooth(6100, 4200, s) * smooth(wide * 1.15, wide * 0.55, Math.abs(q0 + 160 * n(s / 700, 2.2, 13)));
  if (fan > 0) {
    const hum = Math.max(0, n(x / 190, z / 190, 15) + 0.08) * 190 + Math.max(0, n(x / 74, z / 74, 17)) * 62, block = Math.max(0, n(x / 30, z / 30, 19) - 0.12) * 46;
    // The last of the slide left a shallow way open toward the village. The lava takes it.
    const lane = Math.exp(-(((q0 - 0.338 * (s - 700) - 60 * n(s / 520, 3.3, 27)) / 210) ** 2)) * smooth(5000, 4000, s);
    B[k] += fan * (12 + (hum + block) * (1 - 0.55 * smooth(2600, 5600, s)) * (1 - 0.9 * lane) - 34 * lane);
  }
  // The file ends where the old ground goes on.
  const edge = smooth(0, 240, Math.min(x - X0, X0 + (NW - 1) * DX - x, Z0 + (NH - 1) * DX - z, z - Z0 + 1e3)) * smooth(-1450, -1150, z) * smooth(6400, 5700, r);
  B[k] = H[k] + (B[k] - H[k]) * edge;
}
// Loose rock on the walls finds its rest.
for (let t = 0; t < 10; t++) for (let j = 1; j < NH - 1; j++) for (let i = 1; i < NW - 1; i++) {
  const k = j * NW + i;
  if (Math.abs(B[k] - H[k]) < 1) continue;
  for (const [d, l] of [[1, DX], [-1, DX], [NW, DX], [-NW, DX]]) { const over = B[k] - B[k + d] - 3.1 * l; if (over > 0) { B[k] -= over * 0.25; B[k + d] += over * 0.25; } }
}

const HW = NW >> 1, HH = NH >> 1, bytes = new Uint8Array(N * 2 + HW * HH);
let last = 0;
for (let k = 0; k < N; k++) { const v = Math.round((B[k] - H[k]) * 4 / 2) * 2, d = v - (k % NW ? last : 0), e = (d << 1) ^ (d >> 31); last = v; bytes[k] = e & 255; bytes[k + N] = (e >> 8) & 255; }
for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) bytes[N * 2 + j * HW + i] = Math.round(255 * HOT[j * 2 * NW + i * 2]);
const file = deflateRawSync(bytes, { level: 9 });
writeFileSync(fileURLToPath(new URL('../broken.bin', import.meta.url)), file);
console.log('broken.bin', (file.length / 1024).toFixed(0), 'KB');

/* ---------- pictures ---------- */
const at = process.argv.indexOf('--preview');
if (at > 0) {
  const dir = process.argv[at + 1];
  const png = (name, W, V, rgb) => {
    const raw = Buffer.alloc((W * 3 + 1) * V);
    for (let y = 0; y < V; y++) Buffer.from(rgb.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
    const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
    const ih = Buffer.alloc(13); ih.writeUInt32BE(W); ih.writeUInt32BE(V, 4); ih[8] = 8; ih[9] = 2;
    writeFileSync(`${dir}/${name}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  };
  const ht = (x, z) => { const u = Math.min(NW - 2, Math.max(0, (x - X0) / DX)), t = Math.min(NH - 2, Math.max(0, (z - Z0) / DX)), i = u | 0, j = t | 0, a = u - i, b = t - j, k = j * NW + i; return (B[k] * (1 - a) + B[k + 1] * a) * (1 - b) + (B[k + NW] * (1 - a) + B[k + NW + 1] * a) * b; };
  const hot = (x, z) => HOT[Math.min(NH - 1, Math.max(0, Math.round((z - Z0) / DX))) * NW + Math.min(NW - 1, Math.max(0, Math.round((x - X0) / DX)))];
  const L = [-0.62, 0.62, 0.48], shade = (x, z) => { const nx = ht(x - DX, z) - ht(x + DX, z), nz = ht(x, z - DX) - ht(x, z + DX), l = Math.hypot(nx, 2 * DX, nz); return Math.max(0, (nx * L[0] + 2 * DX * L[1] + nz * L[2]) / l); };
  const plan = new Uint8Array(N * 3);
  for (let k = 0; k < N; k++) { const x = X0 + (k % NW) * DX, z = Z0 + ((k / NW) | 0) * DX, c = 20 + 220 * shade(x, z), g = hot(x, z); plan.set([Math.min(255, c + 200 * g), c * (1 - 0.6 * g), c * (1 - 0.9 * g)], k * 3); }
  png('broken-plan', NW, NH, plan);
  const W = 1400, V = 620, view = new Uint8Array(W * V * 3), yaw = Math.atan2(-EYE[0], EYE[2]), span = 0.62;
  for (let px = 0; px < W; px++) {
    const a = yaw + (px / W - 0.5) * span, sx = Math.sin(a), sz = -Math.cos(a);
    let top = -0.02;
    for (let d = 1900; d < 10400; d += 3) {
      const x = EYE[0] + sx * d, z = EYE[2] + sz * d;
      if (z < Z0 + 20) break;
      const e = Math.atan2(ht(x, z) - EYE[1], d);
      if (e <= top) continue;
      const y1 = Math.round(V - 20 - e / span * W), y0 = Math.round(V - 20 - top / span * W), c = 18 + 225 * shade(x, z), g = hot(x, z);
      for (let y = Math.max(0, y1); y < Math.min(V, y0); y++) view.set([Math.min(255, c + 200 * g), c * (1 - 0.6 * g), c * (1 - 0.9 * g)], (y * W + px) * 3);
      top = e;
    }
  }
  png('broken-view', W, V, view);
}
