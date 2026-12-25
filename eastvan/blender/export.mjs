// Writes the Drive view as plain JSON for eastvan/blender/build.py.
// First: node eastvan/bake/view.mjs drive --open <open.json>. That file holds every building.
// Run: node eastvan/blender/export.mjs <open.json> <out.json>. Metres: x east, y north, z up.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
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

/** Even-odd test: is a point in a ring? */
const holds = (r, [x, z]) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
const spread = r => { const s = r.reduce((q, p, i) => { const n = r[(i + 1) % r.length]; return q + p[0] * n[1] - n[0] * p[1]; }, 0); return Math.abs(s / 2); };

// The City of Vancouver measured these roofs in 2009: one ring and one height for each piece.
const EYE = { lat: 49.27708, lon: -123.06707 }, M_LAT = 111200, M_LON = 111320 * Math.cos(49.28 * rad), roofs = [];
const folder = new URL('../bake/raw/roofs/', import.meta.url), once = new Set();
if (existsSync(folder)) for (const n of readdirSync(folder).filter(f => f.endsWith('.geojson'))) for (const f of JSON.parse(readFileSync(new URL(n, folder), 'utf8')).features) {
  if (once.has(f.properties.id)) continue;
  once.add(f.properties.id);
  const p = f.properties, ring = f.geometry.coordinates[0].slice(0, -1).map(([lo, la]) => [(lo - EYE.lon) * M_LON, (EYE.lat - la) * M_LAT]);
  if (p.hgt_agl > 2.2 && ring.length > 2 && spread(ring) > 12) roofs.push({ ring, h: p.hgt_agl, pitched: p.rooftype !== 'Flat', id: p.bldgid, size: spread(ring), mid: middle(ring) });
}
const cells = new Map(), cell = (x, z) => `${Math.floor(x / 60)},${Math.floor(z / 60)}`;
for (const r of roofs) { const xs = r.ring.map(p => p[0]), zs = r.ring.map(p => p[1]); for (let x = Math.min(...xs) - 60; x < Math.max(...xs) + 60; x += 60) for (let z = Math.min(...zs) - 60; z < Math.max(...zs) + 60; z += 60) { const k = cell(x, z); (cells.get(k) ?? cells.set(k, []).get(k)).push(r); } }
const roofAt = p => (cells.get(cell(...p)) ?? []).filter(r => holds(r.ring, p));

// A map building gives way to the measured pieces under it. A newer, taller one stays.
// Where one city outline runs over a row of houses, each house keeps its own outline and takes the height.
// Many towers stand on the map in parts. The map wins where it has more parts than the city.
const partsOf = new Map(), piecesOf = new Map();
for (const r of roofs) piecesOf.set(r.id, (piecesOf.get(r.id) ?? 0) + 1);
for (const s of solids) if (s.how === 'height' || s.how === 'levels') { const r = roofAt(middle(s.ring))[0]; if (r) partsOf.set(r.id, (partsOf.get(r.id) ?? 0) + 1); }
const mapWins = id => (partsOf.get(id) ?? 0) > piecesOf.get(id);
const stands = new Set(), gone = new Set(), blocked = new Set(), error = { guess: [], map: [] };
let newer = 0, kept = 0, richer = 0;
for (const s of solids) {
  // A part that starts in the air, such as a tower's crown, stays as mapped.
  if (s.lift) continue;
  const m = middle(s.ring), tests = [m, ...s.ring.map(([x, z]) => [m[0] + (x - m[0]) * 0.6, m[1] + (z - m[1]) * 0.6])], hits = tests.map(roofAt), share = hits.filter(h => h.length).length / tests.length;
  if (share < 0.5) continue;
  const under = [...new Set(hits.flat())], top = Math.max(...under.map(r => r.h)), told = s.how === 'height' || s.how === 'levels';
  if (told && s.h > top + 9) { newer++; under.forEach(r => blocked.add(r)); continue; }
  if (told && mapWins(under[0].id)) { richer++; under.forEach(r => blocked.add(r)); continue; }
  error[told ? 'map' : 'guess'].push(Math.abs(s.h - top));
  if (under.reduce((q, r) => q + r.size, 0) > s.size * 1.5) {
    const over = roofAt(m), low = (over.length ? over : under).sort((a, b) => b.h - a.h)[0];
    Object.assign(s, { h: Math.max(3, low.h), how: 'height', measured: true }); kept++;
    continue;
  }
  gone.add(s); under.forEach(r => stands.add(r)); s.under = under;
}
// A piece can lose its place to a neighbour on the map. Then the map building comes back.
for (const s of gone) if (s.under.every(r => blocked.has(r))) gone.delete(s);
// All parts of one tower share an id, so they share a colour.
for (const s of solids) s.tower = roofAt(middle(s.ring))[0]?.id;
const half = l => l.sort((a, b) => a - b)[l.length >> 1]?.toFixed(1);
for (let i = solids.length; i--;) if (gone.has(solids[i])) solids.splice(i, 1);
const used = [...stands].filter(r => !blocked.has(r));
for (const r of used) {
  const d = Math.hypot(...r.mid);
  solids.push({ ring: r.ring, base: ground((Math.atan2(r.mid[0], -r.mid[1]) / rad + 360) % 360, d), h: r.h, how: 'height', size: r.size, tower: r.id, kind: r.pitched && r.h < 16 ? 0 : 1, measured: true });
}
console.log(`${used.length} measured pieces on ${new Set(used.map(r => r.id)).size} buildings take the place of ${gone.size}; ${kept} more keep their outline and take a measured height; ${newer} newer ones and ${richer} with more detail stay as mapped`);
console.log(`typical difference from the measured height: my guess ${half(error.guess)} m (${error.guess.length}), the map ${half(error.map)} m (${error.map.length})`);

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
  const b = boxOf(s.ring), gable = s.kind === 0 && d < (s.measured ? 3600 : 2600) && s.size > b.size * 0.7;
  // A measured height runs to the ridge, so the walls stop lower.
  const up = s.measured && gable ? Math.min(Math.min(b.w, b.d) * 0.3, s.h * 0.35) : null;
  city.push({ ring: s.ring.map(([x, z]) => [+x.toFixed(1), +(-z).toFixed(1)]), base: +s.base.toFixed(2), h: +(s.h - (up ?? 0)).toFixed(1), kind: s.kind, ...(up && { up: +up.toFixed(1) }), use: s.use, ...(s.lift && { lift: s.lift }), known: sure(s) || !!s.lent, ...(s.measured && { measured: true }), ...(s.tower && { tower: s.tower }), d: Math.round(d), ...(gable && { box: [b.x, b.y, b.w, b.d, b.turn].map(v => +v.toFixed(3)) }) });
}

const centres = solids.map(s => middle(s.ring)), trees = [];
while (trees.length < 4200) {
  const r = 230 + 2500 * rnd() ** 1.25, b = 255 + rnd() * 75, x = Math.sin(b * rad) * r, z = -Math.cos(b * rad) * r, y = ground(b, r);
  // No tree grows on the docks, north of the tracks.
  if (-z > 700 || y < 1 || arranged([x, z]) || (Math.abs(across([x, z])) < 11 && down([x, z]) < 1100) || centres.some(c => Math.abs(c[0] - x) < 7 && Math.abs(c[1] - z) < 7)) continue;
  trees.push([+x.toFixed(1), +(-z).toFixed(1), +y.toFixed(2), +rnd().toFixed(3), +rnd().toFixed(3)]);
}
const fan = []; for (let j = 0; j < head.rings; j++) for (let i = 0; i < head.cols; i++) fan.push(+land[j * head.cols + i].toFixed(1));
// The port: crane rails, the yard's edge and the grain silos, from OpenStreetMap.
const port = { rails: [], silos: [], yard: null }, harbour = new URL('../bake/raw/port/port.json', import.meta.url);
if (existsSync(harbour)) for (const e of JSON.parse(readFileSync(harbour, 'utf8')).elements) {
  const t = e.tags ?? {}, q = e.geometry?.slice(0, -1).map(p => [+((p.lon - EYE.lon) * M_LON).toFixed(1), +((p.lat - EYE.lat) * M_LAT).toFixed(1)]);
  if (!q?.length) continue;
  const m = middle(q);
  if (t.man_made === 'crane' && q.length === 4) port.rails.push({ id: e.id, ring: q });
  else if (t.man_made === 'silo' && m[0] > -1200 && m[0] < -700) port.silos.push([+m[0].toFixed(1), +m[1].toFixed(1), Math.max(...q.map(p => Math.hypot(p[0] - m[0], p[1] - m[1])))]);
  else if (t.name === 'Centerm') port.yard = q;
}
writeFileSync(process.argv[3], JSON.stringify({ port, axis: head.axis, length: head.length, profile: head.profile, crossings: head.crossings, bearing: head.bearing, half: head.half, cols: head.cols, rings: head.rings, radii: head.radii, land: fan, city, trees }));
console.log(`${city.length} city buildings, ${city.filter(c => c.known).length} with a height, ${lent} of those lent by a neighbour, ${city.filter(c => c.box).length} gabled, ${trees.length} trees`);
