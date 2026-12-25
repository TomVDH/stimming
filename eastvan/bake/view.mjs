// Bakes the View stop: OpenStreetMap buildings and a height map to one file.
// Run: node eastvan/bake/view.mjs [spot ...] [--open file.json]. --open also writes every solid, hidden ones too.
// With no name it bakes every spot. Raw inputs stand in eastvan/bake/raw/.
// Metres. x runs east, y up from the sea, z south. The eye stands at x 0, z 0.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';
import { packView } from '../viewdata.js';

/**
 * The spots. The eye stands in a real alley; axis is the alley's compass bearing.
 * `drop` lists OSM ways that the shot leaves out on purpose.
 */
export const SPOTS = {
  drive: { file: 'view.bin', name: 'Venables and Adanac, by the Drive', lat: 49.27708, lon: -123.06707, axis: 271, drop: [292247504] },
  1: { file: 'view-1.bin', name: 'Oxford and Cambridge, at Kootenay', lat: 49.28616, lon: -123.02538, axis: 270 },
  2: { file: 'view-2.bin', name: 'McGill and Trinity, at Kootenay', lat: 49.28919, lon: -123.02538, axis: 269 },
  3: { file: 'view-3.bin', name: 'Pandora and Triumph, at Kootenay', lat: 49.28341, lon: -123.02557, axis: 270 },
  4: { file: 'view-4.bin', name: 'Edinburgh and Yale, at Kootenay', lat: 49.29119, lon: -123.02465, axis: 271 },
  5: { file: 'view-5.bin', name: 'Eton and Cambridge, at Fellowes', lat: 49.28722, lon: -123.02753, axis: 271 },
};
/** The spot in work. */
export let EYE = SPOTS.drive;
/** The baked sector: its middle bearing and half its width. */
const MIDDLE = 304, HALF = 58, COLS = 480;
/** Ring radii: few over the city, dense over the mountains. */
export const RADII = [...steps(4, 100, 14), ...steps(112, 7000, 40), ...steps(7200, 30000, 120)];
const RINGS = RADII.length;
/** No building stands in the alley: half its width with the garages. */
const CLEAR = 3.4;
/** The eye heights that the cull keeps right, over the alley. */
const LIFTS = [1.2, 2.5, 5, 10];
const M_LAT = 111200, M_LON = 111320 * Math.cos(49.28 * Math.PI / 180);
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

/** The part of a line that lies along the alley, as [down, across] in metres. */
const along = (e, a) => e.geometry.map(xz).map(([x, z]) => [x * Math.sin(a) - z * Math.cos(a), x * Math.cos(a) + z * Math.sin(a)]);

/** How far the alley runs straight on from the eye. A street may cut it. */
function reach(ways) {
  const a = EYE.axis * Math.PI / 180, runs = [];
  for (const e of ways) if (e.tags.service === 'alley') {
    const l = along(e, a);
    for (let i = 1; i < l.length; i++) if (Math.abs(l[i][1]) < 7 && Math.abs(l[i - 1][1]) < 7) runs.push([l[i - 1][0], l[i][0]].sort((p, q) => p - q));
  }
  let end = 0;
  for (const [from, to] of runs.sort((p, q) => p[0] - q[0])) if (from < end + 32 && to > end) end = to;
  return Math.min(730, Math.max(40, Math.floor(end / 5) * 5));
}

/** Where named streets cross the alley, in metres past the eye. */
function crossings(ways, length) {
  const a = EYE.axis * Math.PI / 180, out = [];
  for (const e of ways) {
    if (!e.tags.name || !e.tags.highway || e.tags.highway === 'service') continue;
    const line = along(e, a);
    for (let i = 1; i < line.length; i++) {
      const [d0, s0] = line[i - 1], [d1, s1] = line[i];
      if ((s0 > 0) === (s1 > 0)) continue;
      const d = Math.round(d0 + (d1 - d0) * s0 / (s0 - s1));
      if (d > 0 && d < length && !out.some(o => Math.abs(o - d) < 12)) out.push(d);
    }
  }
  return out.sort((x, y) => x - y);
}

const here = p => fileURLToPath(new URL(p, import.meta.url));

/** All raw map elements, once each. */
function readMap() {
  const seen = new Set(), out = [];
  for (const dir of ['raw/osm', 'raw/east', 'raw/map']) if (existsSync(here(dir))) for (const n of readdirSync(here(dir)).filter(f => f.endsWith('.json')).sort()) for (const e of JSON.parse(readFileSync(here(`${dir}/${n}`), 'utf8')).elements) {
    const id = e.type + e.id;
    if (seen.has(id) || !e.tags || (e.type === 'relation' ? !e.members : !e.geometry)) continue;
    seen.add(id); out.push(e);
  }
  return out;
}

function bake(spot, D, map, open) {
  EYE = SPOTS[spot];
  const length = reach(map);
  const cell = (x, z) => [(EYE.lon + x / M_LON - D.lon0) / D.dLon, (D.lat0 - EYE.lat + z / M_LAT) / D.dLat];
  // The city's bare ground, opened on a crop round the eye and downtown.
  const [cx, cy] = cell(-11000, -9000).map(Math.floor), [ex, ey] = cell(1500, 1500).map(Math.ceil);
  const w = Math.min(D.w, ex) - cx, h = ey - cy, crop = new Float32Array(w * h);
  for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
  const bare = openGround(crop, w, h, 4);
  const surface = (x, z) => sample(D.data, D.w, D.h, ...cell(x, z));
  const ground = (x, z) => { const [i, j] = cell(x, z); return sample(bare, w, h, i - cx, j - cy); };
  // The city is bare ground; Stanley Park and the North Shore keep their trees.
  const land = (x, z) => {
    const la = EYE.lat - z / M_LAT, lo = EYE.lon + x / M_LON;
    return la > 49.3135 || (la > 49.2965 && lo < -123.127) || x < -10500 ? surface(x, z) : ground(x, z);
  };
  const eyeGround = ground(0, 0), axis = EYE.axis * Math.PI / 180;

  const solids = [], parts = [], from = { height: 0, levels: 0, surface: 0, type: 0 };
  for (const e of map) {
    const t = e.tags;
    if ((!t.building && !t['building:part']) || t.location === 'underground' || EYE.drop?.includes(e.id)) continue;
    for (const geo of e.type === 'relation' ? outerRings(e.members ?? []) : [e.geometry]) {
      if (!geo || geo.length < 4) continue;
      const full = geo.slice(0, -1).map(xz), mid = middle(full), d = Math.hypot(...mid), size = Math.abs(area(full));
      if (d < 8 || d > 10500 || size < (d > 2500 ? 40 : 18)) continue;
      const turn = Math.atan2(mid[0], -mid[1]) * 180 / Math.PI + 360 - MIDDLE;
      if (Math.abs(((turn + 540) % 360) - 180) > HALF) continue;
      // Plan position along and across the alley.
      const down = mid[0] * Math.sin(axis) - mid[1] * Math.cos(axis);
      if (down < length && full.some(p => Math.abs(p[0] * Math.cos(axis) + p[1] * Math.sin(axis)) < CLEAR)) continue;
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
      (t['building:part'] ? parts : solids).push({ ring, mid, size, how, use: kind, lift: metres(t.min_height), up: Math.max(surface(...mid), ...full.map(p => surface(...p))) - g, base: g - sink(d), h: Math.min(260, top), kind: size < 260 && top < 11 ? 0 : 1 });
    }
  }
  // Where parts fill an outline, the parts stand and the outline goes.
  const whole = solids.filter(s => s.h < 12 || parts.reduce((sum, p) => sum + (inside(p.mid, s.ring) ? p.size : 0), 0) < s.size * 0.6);
  const all = [...whole, ...parts].sort((a, b) => Math.hypot(...a.mid) - Math.hypot(...b.mid));
  if (open) writeFileSync(open, JSON.stringify(all.map(s => ({ ring: s.ring, base: +s.base.toFixed(2), h: +s.h.toFixed(1), up: +s.up.toFixed(1), how: s.how, size: Math.round(s.size), kind: s.kind, use: s.use, ...(s.lift && { lift: s.lift }) }))));
  const kept = cull(all, eyeGround);

  // The alley's ground each 5 m, from 25 m behind the eye.
  const profile = Array.from({ length: 5 + length / 5 + 1 }, (_, i) => { const d = i * 5 - 25; return +ground(Math.sin(axis) * d, -Math.cos(axis) * d).toFixed(2); });
  const heights = new Float32Array(RINGS * COLS);
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < COLS; i++) {
    const a = (MIDDLE - HALF + 2 * HALF * i / (COLS - 1)) * Math.PI / 180, r = RADII[j];
    heights[j * COLS + i] = land(Math.sin(a) * r, -Math.cos(a) * r) - sink(r);
    // The alley is graded flat across, so the slope meets it at its fences.
    const x = Math.sin(a) * r, z = -Math.cos(a) * r, down = x * Math.sin(axis) - z * Math.cos(axis), side = Math.abs(x * Math.cos(axis) + z * Math.sin(axis));
    if (down < length + 5 && side < 10) {
      const at = Math.min(profile.length - 1.001, Math.max(0, (down + 25) / 5)), n = Math.floor(at), t = Math.min(1, Math.max(0, (side - 4.5) / 5.5)), k = j * COLS + i;
      heights[k] = (profile[n] + (profile[n + 1] - profile[n]) * (at - n) - 0.25) * (1 - t) + heights[k] * t;
    }
  }
  // The towers' left edge sets the frame: downtown left, mountains right.
  const turns = kept.filter(s => s.h > 70 && Math.hypot(...s.mid) > 2500).map(s => (Math.atan2(s.mid[0], -s.mid[1]) * 180 / Math.PI + 360) % 360).sort((p, q) => p - q);
  const towers = [turns[Math.floor(turns.length * 0.04)], turns[Math.floor(turns.length * 0.96)]].map(Math.round);
  const head = { name: EYE.name, towers, bearing: MIDDLE, half: HALF, cols: COLS, rings: RINGS, radii: RADII, axis: EYE.axis, length, profile, crossings: crossings(map, length) };
  const file = here(`../data/${EYE.file}`), bytes = packView(head, kept, heights);
  writeFileSync(file, bytes);
  console.log(`\n${spot}: ${EYE.name}. Alley ${length} m, ground ${profile[5]} to ${profile.at(-1)} m, towers ${towers.join(' to ')}°`);
  console.log(`${all.length} solids, ${kept.length} kept, heights from ${JSON.stringify(from)}`);
  console.log(`streets cross at ${head.crossings.join(', ')} m`);
  console.log(`eye ground ${eyeGround.toFixed(1)} m, tallest ${Math.max(...kept.map(b => b.h)).toFixed(0)} m, ${(bytes.length / 1024).toFixed(0)} KB`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const D = readDem(here('raw/dem/w124.tif')), map = readMap(), at = process.argv.indexOf('--open'), open = at > 0 ? process.argv[at + 1] : null, names = process.argv.slice(2, at > 0 ? at : undefined);
  for (const n of names.length ? names : Object.keys(SPOTS)) bake(n, D, map, open);
}
