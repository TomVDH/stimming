// Bakes the View stop: OpenStreetMap buildings and a height map to one file.
// Run: node eastvan/bake/view.mjs. Raw inputs stand in eastvan/bake/raw/.
// Metres. x runs east, y up from the sea, z south. The eye stands at x 0, z 0.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';
import { packView } from '../viewdata.js';

/** The eye: Kingsway and Knight. Bearing: the downtown core. */
export const EYE = { lat: 49.2485, lon: -123.076, bearing: 322 };
/** The lane crest stands this far over the real ground, so the lane can fall. */
export const CREST = 10;
/** Real buildings start past the archetype lane. */
export const NEAR = 170;
const HALF = 28, COLS = 360;
/** Ring radii: few over the city, dense over the mountains. */
export const RADII = [...steps(100, 7000, 44), ...steps(7200, 30000, 130)];
const RINGS = RADII.length;
/** The lane's street runs on past its foot: no building stands in it. */
const STREET = { half: 11, to: 900 };
/** The eye heights the cull keeps right, over the crest. */
const LIFTS = [0.5, 4, 12, 25];
const M_LAT = 111200, M_LON = 111320 * Math.cos(EYE.lat * Math.PI / 180);
const FLOOR = 3.2;
const LEVELS = { house: 2, detached: 2, semidetached_house: 2, residential: 2, terrace: 2, garage: 1, roof: 1, apartments: 4, retail: 2, commercial: 3, office: 6, hotel: 10, industrial: 2, warehouse: 2, church: 3, school: 3, hospital: 5 };

/** Earth's curve with standard refraction: how far a thing sinks at d metres. */
export const sink = d => 0.87 * d * d / (2 * 6371000);
function steps(a, b, n) { return Array.from({ length: n }, (_, i) => Math.round(a * (b / a) ** (i / (n - 1)))); }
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
  const eyeGround = ground(0, 0), eyeY = eyeGround + CREST;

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
        if (d < NEAR || d > 8100 || size < (d > 2500 ? 40 : 18)) continue;
        const turn = Math.atan2(mid[0], -mid[1]) * 180 / Math.PI + 360 - EYE.bearing;
        if (Math.abs(((turn + 540) % 360) - 180) > HALF) continue;
        // Plan position along and across the lane.
        const b = EYE.bearing * Math.PI / 180, down = mid[0] * Math.sin(b) - mid[1] * Math.cos(b);
        if (down < STREET.to && full.some(p => Math.abs(p[0] * Math.cos(b) + p[1] * Math.sin(b)) < STREET.half)) continue;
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
  const kept = cull(all, eyeY);

  const heights = new Float32Array(RINGS * COLS);
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < COLS; i++) {
    const a = (EYE.bearing - HALF + 2 * HALF * i / (COLS - 1)) * Math.PI / 180, r = RADII[j];
    heights[j * COLS + i] = land(Math.sin(a) * r, -Math.cos(a) * r) - sink(r);
  }
  const head = { bearing: EYE.bearing, half: HALF, cols: COLS, rings: RINGS, radii: RADII, ground: +eyeGround.toFixed(2), crest: CREST, near: NEAR };
  const file = here('../data/view.bin'), bytes = packView(head, kept, heights);
  writeFileSync(file, bytes);
  console.log(`${all.length} solids, ${kept.length} kept, heights from ${JSON.stringify(from)}`);
  console.log(`eye ground ${eyeGround.toFixed(1)} m, tallest ${Math.max(...kept.map(b => b.h)).toFixed(0)} m, ${(bytes.length / 1024).toFixed(0)} KB`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) bake();
