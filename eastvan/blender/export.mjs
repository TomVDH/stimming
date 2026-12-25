// Writes the Drive view as plain JSON for eastvan/blender/build.py.
// Run: node eastvan/blender/export.mjs <out.json>. Metres: x east, y north, z up.
import { readFileSync, writeFileSync } from 'node:fs';
import { readView } from '../viewdata.js';

const file = readFileSync(new URL('../data/view.bin', import.meta.url));
const { head, solids, land } = readView(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const rad = Math.PI / 180, a = head.axis * rad;
const down = ([x, z]) => x * Math.sin(a) - z * Math.cos(a), across = ([x, z]) => x * Math.cos(a) + z * Math.sin(a);
const middle = r => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);

/** The ground from the fan of rings, at a bearing and a distance. */
function ground(b, r) {
  const u = Math.min(head.cols - 1.001, Math.max(0, (b - head.bearing + head.half) / (2 * head.half) * (head.cols - 1)));
  let j = 0; while (j < head.rings - 2 && head.radii[j + 1] < r) j++;
  const v = Math.min(1, Math.max(0, (r - head.radii[j]) / (head.radii[j + 1] - head.radii[j]))), i = Math.floor(u), f = u - i, at = (p, q) => land[q * head.cols + p];
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - v) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * v;
}

/** The smallest box round a ring that lines up with one of its walls. */
function boxOf(ring) {
  let best = null;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], t = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), c = Math.cos(t), s = Math.sin(t), us = ring.map(([x, z]) => x * c - z * s), vs = ring.map(([x, z]) => -x * s - z * c);
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), size = (u1 - u0) * (v1 - v0);
    if (!best || size < best.size) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { size, x: u * c - v * s, y: u * s + v * c, w: u1 - u0, d: v1 - v0, turn: t }; }
  });
  return best;
}

const houses = [], city = [];
for (const s of solids) {
  const m = middle(s.ring), d = Math.hypot(...m);
  // The apartment block on the right leaves the shot; build.py puts two houses there.
  if (d < 45 && s.kind === 1 && across(m) > 5) continue;
  if (d < 260 && s.kind === 0) houses.push({ ...boxOf(s.ring), base: s.base, h: s.h, near: d });
  else city.push({ ring: s.ring.map(([x, z]) => [x, -z]), base: s.base, h: s.h, kind: s.kind, d: Math.round(d) });
}

let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const centres = solids.map(s => middle(s.ring)), trees = [];
while (trees.length < 1500) {
  const r = 60 * (2600 / 60) ** Math.sqrt(rnd()), b = 255 + rnd() * 75, x = Math.sin(b * rad) * r, z = -Math.cos(b * rad) * r, y = ground(b, r);
  if (y < 1 || (Math.abs(across([x, z])) < 11 && down([x, z]) < 1100) || centres.some(c => Math.abs(c[0] - x) < 7 && Math.abs(c[1] - z) < 7)) continue;
  trees.push([+x.toFixed(1), +(-z).toFixed(1), +y.toFixed(2), +rnd().toFixed(3), +rnd().toFixed(3)]);
}
const fan = []; for (let j = 0; j < head.rings; j++) for (let i = 0; i < head.cols; i++) fan.push(+land[j * head.cols + i].toFixed(1));
writeFileSync(process.argv[2], JSON.stringify({ axis: head.axis, length: head.length, profile: head.profile, crossings: head.crossings, bearing: head.bearing, half: head.half, cols: head.cols, rings: head.rings, radii: head.radii, land: fan, houses, city, trees }));
console.log(`${houses.length} near houses, ${city.length} city solids, ${trees.length} trees`);
