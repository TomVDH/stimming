// Bakes the View stop: OpenStreetMap buildings and a height map to one file.
// Run: node eastvan/bake/view.mjs. Raw inputs stand in eastvan/bake/raw/.
// Metres. x runs east, y up from the sea, z south. The eye stands at x 0, z 0.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';
import { packView } from '../viewdata.js';

/** The eye: on the hill in the alley between Venables and Adanac, 190 m east of the Drive. */
export const EYE = { lat: 49.27708, lon: -123.06707 };
/** The alley's compass axis and its length past the eye. It crosses the Drive. */
export const ALLEY = { axis: 271, length: 730 };
/** The baked sector: its middle bearing and half its width. */
const MIDDLE = 310, HALF = 54, COLS = 480;
/** Ring radii: few over the city, dense over the mountains. */
export const RADII = [...steps(4, 100, 14), ...steps(112, 7000, 40), ...steps(7200, 30000, 120)];
const RINGS = RADII.length;
/** No building stands in the alley: half its width with the garages. */
const CLEAR = 3.4;
/** The eye heights that the cull keeps right, over the alley. */
const LIFTS = [1.2, 2.5, 5, 10];
const M_LAT = 111200, M_LON = 111320 * Math.cos(EYE.lat * Math.PI / 180);
const FLOOR = 3.2;
const LEVELS = { house: 2, detached: 2, semidetached_house: 2, residential: 2, terrace: 2, garage: 1, roof: 1, apartments: 3, retail: 2, commercial: 3, office: 6, hotel: 10, industrial: 2, warehouse: 2, church: 3, school: 3, hospital: 5 };

/** Earth's curve with standard refraction: how far a thing sinks at d metres. */
export const sink = d => 0.87 * d * d / (2 * 6371000);
function steps(a, b, n) { return Array.from({ length: n }, (_, i) => +(a * (b / a) ** (i / (n - 1))).toFixed(1)); }
const xz = p => [(p.lon - EYE.lon) * M_LON, (EYE.lat - p.lat) * M_LAT];

export function area(r) {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
}
const middle = r => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
function inside([x, y], r) {
  let on = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on;
  return on;
}

/** Douglas-Peucker on a closed ring; it keeps the point farthest from the first. */
export function simplify(ring, tol) {
  const line = (a, b) => {
    const [ax, ay] = ring[a], [bx, by] = ring[b % ring.length], len = Math.hypot(bx - ax, by - ay) || 1;
    let best = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - ring[i][1]) - (ax - ring[i][0]) * (by - ay)) / len;
      if (d > best) { best = d; at = i; }
    }
    return best > tol ? [...line(a, at), ...line(at, b)] : [a];
  };
  let far = 1;
  ring.forEach((p, i) => { if (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i; });
  return [...line(0, far), ...line(far, ring.length)].map(i => ring[i]);
}

/** Joins a relation's outer ways end to end into closed rings. */
export function outerRings(members) {
  const key = p => `${p.lat},${p.lon}`, open = members.filter(m => m.role !== 'inner' && m.geometry?.length > 1).map(m => [...m.geometry]), out = [];
  while (open.length) {
    let run = open.pop();
    for (let hit = true; hit && key(run[0]) !== key(run.at(-1));) {
      hit = false;
      for (let i = 0; i < open.length; i++) {
        const w = open[i], end = key(run.at(-1));
        if (key(w[0]) !== end && key(w.at(-1)) !== end) continue;
        run = run.concat((key(w[0]) === end ? w : [...w].reverse()).slice(1));
        open.splice(i, 1); hit = true; break;
      }
    }
    if (run.length > 3 && key(run[0]) === key(run.at(-1))) out.push(run);
  }
  return out;
}

const metres = v => { const n = parseFloat(v); return Number.isFinite(n) ? (/'|ft/.test(v) ? n * 0.3048 : n) : 0; };

/** Drops each building that the ones in front hide from every eye height. */
export function cull(list, eyeY) {
  const BIN = 0.0004, keep = new Set();
  for (const lift of LIFTS) {
    const sky = new Map();
    for (const b of list) {
      const d = Math.hypot(...b.mid), top = (b.base + b.h - eyeY - lift) / d;
      const turn = b.ring.map(p => Math.atan2(p[0], -p[1])), lo = Math.floor(Math.min(...turn) / BIN), hi = Math.ceil(Math.max(...turn) / BIN);
      for (let k = lo; k <= hi; k++) if (top > (sky.get(k) ?? -Infinity)) { keep.add(b); sky.set(k, top); }
    }
  }
  return list.filter(b => keep.has(b));
}

/** Where named streets cross the alley, in metres past the eye. */
function crossings(file) {
  const a = ALLEY.axis * Math.PI / 180, out = [];
  for (const e of JSON.parse(readFileSync(file, 'utf8')).elements) {
    if (!e.tags.name || e.tags.highway === 'service') continue;
    const line = e.geometry.map(xz).map(([x, z]) => [x * Math.sin(a) - z * Math.cos(a), x * Math.cos(a) + z * Math.sin(a)]);
    for (let i = 1; i < line.length; i++) {
      const [d0, s0] = line[i - 1], [d1, s1] = line[i];
      if ((s0 > 0) === (s1 > 0)) continue;
      const d = Math.round(d0 + (d1 - d0) * s0 / (s0 - s1));
      if (d > 0 && d < ALLEY.length && !out.some(o => Math.abs(o - d) < 12)) out.push(d);
    }
  }
  return out.sort((x, y) => x - y);
}

function bake() {
  const here = p => fileURLToPath(new URL(p, import.meta.url));
  const D = readDem(here('raw/dem/w124.tif'));
  const cell = (x, z) => [(EYE.lon + x / M_LON - D.lon0) / D.dLon, (D.lat0 - EYE.lat + z / M_LAT) / D.dLat];
  // The city's bare ground, opened on a crop: 9 km round the eye.
  const [cx, cy] = cell(-9000, -9000).map(Math.floor), [ex, ey] = cell(1500, 1500).map(Math.ceil);
  const w = Math.min(D.w, ex) - cx, h = ey - cy, crop = new Float32Array(w * h);
  for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
  const bare = openGround(crop, w, h, 4);
  const surface = (x, z) => sample(D.data, D.w, D.h, ...cell(x, z));
  const ground = (x, z) => { const [i, j] = cell(x, z); return sample(bare, w, h, i - cx, j - cy); };
  // The city is bare ground; the far shore keeps its trees and houses.
  const land = (x, z) => { const d = Math.hypot(x, z), t = Math.min(1, Math.max(0, (d - 7500) / 1000)); return t >= 1 ? surface(x, z) : ground(x, z) * (1 - t) + surface(x, z) * t; };
  const eyeGround = ground(0, 0), axis = ALLEY.axis * Math.PI / 180;

  const seen = new Set(), solids = [], parts = [], from = { height: 0, levels: 0, surface: 0, type: 0 };
  // The extract is one file per map sector; an element can stand in two.
  for (const name of readdirSync(here('raw/osm')).filter(n => n.endsWith('.json')).sort()) {
    for (const e of JSON.parse(readFileSync(here(`raw/osm/${name}`), 'utf8')).elements) {
      const id = e.type + e.id, t = e.tags ?? {};
      if (seen.has(id) || t.location === 'underground' || (e.type === 'relation' && !e.members)) continue;
      seen.add(id);
      for (const geo of e.type === 'relation' ? outerRings(e.members ?? []) : [e.geometry]) {
        if (!geo || geo.length < 4) continue;
        const full = geo.slice(0, -1).map(xz), mid = middle(full), d = Math.hypot(...mid), size = Math.abs(area(full));
        if (d < 8 || d > 8100 || size < (d > 2500 ? 40 : 18)) continue;
        const turn = Math.atan2(mid[0], -mid[1]) * 180 / Math.PI + 360 - MIDDLE;
        if (Math.abs(((turn + 540) % 360) - 180) > HALF) continue;
        // Plan position along and across the alley.
        const down = mid[0] * Math.sin(axis) - mid[1] * Math.cos(axis);
        if (down < ALLEY.length && full.some(p => Math.abs(p[0] * Math.cos(axis) + p[1] * Math.sin(axis)) < CLEAR)) continue;
        const g = ground(...mid), kind = t['building:part'] || t.building;
        let top = metres(t.height), how = 'height';
        if (!top && t['building:levels']) { top = metres(t['building:levels']) * FLOOR + 1.5; how = 'levels'; }
        // The surface model gives a height where the map has none.
        if (!top && size > 300) { const up = Math.max(surface(...mid), ...full.map(p => surface(...p))) - g; if (up > 9) { top = up; how = 'surface'; } }
        if (!top) { top = (LEVELS[kind] ?? (size > 400 ? 3 : 2)) * FLOOR; how = 'type'; }
        from[how]++;
        const ring = simplify(full, d > 2500 ? 1.5 : 0.7);
        if (ring.length < 3) continue;
        if (area(ring) < 0) ring.reverse();
        (t['building:part'] ? parts : solids).push({ ring, mid, size, base: g - sink(d), h: Math.min(260, top), kind: size < 260 && top < 11 ? 0 : 1 });
      }
    }
  }
  // Where parts fill an outline, the parts stand and the outline goes.
  const whole = solids.filter(s => s.h < 12 || parts.reduce((sum, p) => sum + (inside(p.mid, s.ring) ? p.size : 0), 0) < s.size * 0.6);
  const all = [...whole, ...parts].sort((a, b) => Math.hypot(...a.mid) - Math.hypot(...b.mid));
  const kept = cull(all, eyeGround);

  const heights = new Float32Array(RINGS * COLS);
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < COLS; i++) {
    const a = (MIDDLE - HALF + 2 * HALF * i / (COLS - 1)) * Math.PI / 180, r = RADII[j];
    heights[j * COLS + i] = land(Math.sin(a) * r, -Math.cos(a) * r) - sink(r);
  }
  // The alley's ground each 5 m, from 25 m behind the eye.
  const profile = Array.from({ length: 5 + ALLEY.length / 5 + 1 }, (_, i) => { const d = i * 5 - 25; return +ground(Math.sin(axis) * d, -Math.cos(axis) * d).toFixed(2); });
  const head = { bearing: MIDDLE, half: HALF, cols: COLS, rings: RINGS, radii: RADII, axis: ALLEY.axis, length: ALLEY.length, profile, crossings: crossings(here('raw/map/roads.json')) };
  const file = here('../data/view.bin'), bytes = packView(head, kept, heights);
  writeFileSync(file, bytes);
  console.log(`${all.length} solids, ${kept.length} kept, heights from ${JSON.stringify(from)}`);
  console.log(`streets cross at ${head.crossings.join(', ')} m`);
  console.log(`eye ground ${eyeGround.toFixed(1)} m, tallest ${Math.max(...kept.map(b => b.h)).toFixed(0)} m, ${(bytes.length / 1024).toFixed(0)} KB`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) bake();
