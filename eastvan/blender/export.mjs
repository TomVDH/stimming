// Writes the Drive view as plain JSON for eastvan/blender/build.py.
// First: node eastvan/bake/view.mjs drive --open <open.json>. That file holds every building.
// Run: node eastvan/blender/export.mjs <open.json> <out.json>. Metres: x east, y north, z up.
import { readFileSync, writeFileSync } from 'node:fs';
import { readView } from '../viewdata.js';

const file = readFileSync(new URL('../data/view.bin', import.meta.url));
const solids = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { head, land } = readView(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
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

// Where the map has no height, a larger building takes one from a known neighbour of its size.
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sure = s => s.how === 'height' || s.how === 'levels';
for (const s of solids) s.mid = middle(s.ring);
const known = solids.filter(sure);
let lent = 0;
for (const s of solids) {
  if (sure(s) || s.how === 'surface' || s.size < 260) continue;
  const far = k => Math.hypot(k.mid[0] - s.mid[0], k.mid[1] - s.mid[1]);
  const like = known.filter(k => k.size > s.size * 0.45 && k.size < s.size * 2.2 && far(k) < 500).sort((p, q) => far(p) - far(q)).slice(0, 5);
  if (like.length > 2) { s.h = Math.min(24, like[Math.floor(rnd() * like.length)].h); s.lent = true; lent++; }
}
const city = [];
/** The arranged blocks of build.py fill this part, so no map building stands in it. */
const arranged = m => Math.abs(across(m)) < 226 && down(m) > -60 && down(m) < 618;
for (const s of solids) {
  const m = middle(s.ring), d = Math.hypot(...m);
  if (arranged(m)) continue;
  // A small building within 2.6 km takes a gable. `known` is true when the map gives the height.
  const b = boxOf(s.ring), gable = s.kind === 0 && d < 2600 && s.size > b.size * 0.7;
  city.push({ ring: s.ring.map(([x, z]) => [+x.toFixed(1), +(-z).toFixed(1)]), base: s.base, h: s.h, kind: s.kind, known: sure(s) || !!s.lent, d: Math.round(d), ...(gable && { box: [b.x, b.y, b.w, b.d, b.turn].map(v => +v.toFixed(3)) }) });
}

const centres = solids.map(s => middle(s.ring)), trees = [];
while (trees.length < 4200) {
  const r = 230 + 2500 * rnd() ** 1.25, b = 255 + rnd() * 75, x = Math.sin(b * rad) * r, z = -Math.cos(b * rad) * r, y = ground(b, r);
  if (y < 1 || arranged([x, z]) || (Math.abs(across([x, z])) < 11 && down([x, z]) < 1100) || centres.some(c => Math.abs(c[0] - x) < 7 && Math.abs(c[1] - z) < 7)) continue;
  trees.push([+x.toFixed(1), +(-z).toFixed(1), +y.toFixed(2), +rnd().toFixed(3), +rnd().toFixed(3)]);
}
const fan = []; for (let j = 0; j < head.rings; j++) for (let i = 0; i < head.cols; i++) fan.push(+land[j * head.cols + i].toFixed(1));
writeFileSync(process.argv[3], JSON.stringify({ axis: head.axis, length: head.length, profile: head.profile, crossings: head.crossings, bearing: head.bearing, half: head.half, cols: head.cols, rings: head.rings, radii: head.radii, land: fan, city, trees }));
console.log(`${city.length} city buildings, ${city.filter(c => c.known).length} with a height, ${lent} of those lent by a neighbour, ${city.filter(c => c.box).length} gabled, ${trees.length} trees`);
