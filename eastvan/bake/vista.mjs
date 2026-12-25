// Searches every East Van alley for a view of downtown and the mountains.
// Run: node eastvan/bake/vista.mjs. Raw inputs stand in eastvan/bake/raw/.
// Trees are not in the data. Many low buildings use a default height.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';
import { sink } from './view.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url));
/** East Van: Main Street to Boundary Road, the inlet to the river. */
export const EAST = { n: 49.2925, s: 49.203, w: -123.1005, e: -123.0235 };
const LAT = 49.25, LON = -123.06, M = 111200, L = 111320 * Math.cos(LAT * Math.PI / 180), rad = Math.PI / 180;
/** Bins of one degree, from B0. The step between spots and the eye, in metres. */
const B0 = 240, BINS = 135, STEP = 15, EYE = 1.7, REACH = 1200, APART = 140, KEEP = 24;
const FLOORS = { house: 2, detached: 2, residential: 2, garage: 1, shed: 1, roof: 1, apartments: 3, retail: 2, commercial: 3, industrial: 2, warehouse: 2, school: 3, church: 3 };

const wrap = a => ((a % 360) + 540) % 360 - 180;
const bearing = (x, z) => (Math.atan2(x, -z) / rad + 360) % 360;
/** The bin of a bearing; north and past it count on from 360. */
const binOf = b => (b < 100 ? b + 360 : b) - B0;

/** The bins that a building covers, and its slope from the eye. Null when out of sight. */
export function cover(ring, top, x, z, eye) {
  const mid = bearing(ring[0][0] - x, ring[0][1] - z);
  let lo = 0, hi = 0, near = Infinity;
  ring.forEach(([px, pz], i) => {
    const turn = wrap(bearing(px - x, pz - z) - mid), [qx, qz] = ring[(i + 1) % ring.length], dx = qx - px, dz = qz - pz;
    lo = Math.min(lo, turn); hi = Math.max(hi, turn);
    const t = Math.min(1, Math.max(0, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz || 1)));
    near = Math.min(near, Math.hypot(px + dx * t - x, pz + dz * t - z));
  });
  return { from: binOf(mid) + lo, to: binOf(mid) + hi, slope: (top - eye) / Math.max(1, near) };
}

function search() {
  const D = readDem(here('raw/dem/w124.tif')), cell = (x, z) => [(LON + x / L - D.lon0) / D.dLon, (D.lat0 - LAT + z / M) / D.dLat];
  const [cx, cy] = cell(-9500, -6500).map(Math.floor), [ex, ey] = cell(3500, 6500).map(Math.ceil), w = Math.min(D.w, ex) - cx, h = ey - cy, crop = new Float32Array(w * h);
  for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
  const bare = openGround(crop, w, h, 4), ground = (x, z) => { const [i, j] = cell(x, z); return sample(bare, w, h, i - cx, j - cy); };
  const surface = (x, z) => sample(D.data, D.w, D.h, ...cell(x, z)), xz = p => [(p.lon - LON) * L, (LAT - p.lat) * M];

  // Local buildings hide the view; tall ones downtown make it.
  const seen = new Set(), solids = [], towers = [], alleys = [], streets = [];
  const files = ['raw/osm', 'raw/east'].flatMap(d => (existsSync(here(d)) ? readdirSync(here(d)).filter(n => n.endsWith('.json')).map(n => `${d}/${n}`) : []));
  for (const f of files) for (const e of JSON.parse(readFileSync(here(f), 'utf8')).elements) {
    if (e.type !== 'way' || seen.has(e.id) || !e.geometry) continue;
    seen.add(e.id);
    const t = e.tags, line = e.geometry.map(xz);
    if (t.service === 'alley') { alleys.push(line); continue; }
    if (t.highway) { streets.push({ name: t.name, line, major: /primary|secondary/.test(t.highway) }); continue; }
    const ring = line.slice(0, -1);
    if (ring.length < 3) continue;
    const tall = parseFloat(t.height) || (parseFloat(t['building:levels']) * 3.2 + 1.5) || (FLOORS[t.building] ?? 2) * 3.2 + 1.5, s = { ring, top: ground(...ring[0]) + tall, x: ring[0][0], z: ring[0][1] };
    solids.push(s);
    const lat = LAT - s.z / M, lon = LON + s.x / L;
    if (tall >= 45 && lat > 49.2715 && lon < -123.1 && lon > -123.146) towers.push(s);
  }
  const grid = new Map(), G = 200, key = (i, j) => i * 10000 + j;
  for (const s of solids) { const k = key(Math.floor(s.x / G), Math.floor(s.z / G)); (grid.get(k) ?? grid.set(k, []).get(k)).push(s); }

  // The far skyline changes slowly, so spots share it by 500 m squares.
  const lands = new Map(), landAt = (x, z, eye) => {
    const k = key(Math.round(x / 500), Math.round(z / 500));
    if (!lands.has(k)) lands.set(k, Array.from({ length: BINS }, (_, i) => {
      const a = (B0 + i) * rad; let top = -1;
      for (let d = 7000; d < 32000; d += 150) { const px = x + Math.sin(a) * d; if (LON + px / L > -123.002) break; top = Math.max(top, (surface(px, z - Math.cos(a) * d) - sink(d) - eye) / d); }
      return top;
    }));
    return lands.get(k);
  };

  const inEast = (x, z) => { const la = LAT - z / M, lo = LON + x / L; return la < EAST.n && la > EAST.s && lo > EAST.w && lo < EAST.e; };
  const spots = [], tried = new Set();
  for (const line of alleys) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], n = Math.hypot(bx - ax, bz - az), axis = bearing(bx - ax, bz - az);
    for (let d = 0; d <= n; d += STEP) {
      const x = ax + (bx - ax) * d / (n || 1), z = az + (bz - az) * d / (n || 1), k = key(Math.round(x / STEP), Math.round(z / STEP));
      if (tried.has(k) || !inEast(x, z)) continue;
      tried.add(k);
      const eye = ground(x, z) + EYE, hide = new Float32Array(BINS).fill(-1);
      for (let b = 0; b < BINS; b++) { const a = (B0 + b) * rad; for (let r = 40; r < 5500; r += r < 1500 ? 40 : 150) hide[b] = Math.max(hide[b], (ground(x + Math.sin(a) * r, z - Math.cos(a) * r) - sink(r) - eye) / r); }
      const gi = Math.floor(x / G), gj = Math.floor(z / G), span = Math.ceil(REACH / G);
      for (let p = -span; p <= span; p++) for (let q = -span; q <= span; q++) for (const s of grid.get(key(gi + p, gj + q)) ?? []) {
        const c = cover(s.ring, s.top, x, z, eye);
        for (let b = Math.max(0, Math.ceil(c.from)); b <= Math.min(BINS - 1, Math.floor(c.to)); b++) if (c.slope > hide[b]) hide[b] = c.slope;
      }
      // Downtown counts by tower: the share whose top third stands clear.
      const roofs = new Float32Array(BINS).fill(-1); let clear = 0; const seenBins = new Set();
      for (const t of towers) {
        const dist = Math.hypot(t.x - x, t.z - z), b = Math.round(binOf(bearing(t.x - x, t.z - z)));
        if (b < 0 || b >= BINS) continue;
        roofs[b] = Math.max(roofs[b], (t.top - sink(dist) - eye) / dist);
        if ((t.top - 15 - sink(dist) - eye) / dist > hide[b]) { clear++; seenBins.add(b); }
      }
      const land = landAt(x, z, eye), hills = [];
      for (let b = 0; b < BINS; b++) if (land[b] > 0.035 && hide[b] < land[b] - 0.02) hills.push(b);
      const middle = seenBins.size ? [...seenBins].sort((p, q) => p - q)[seenBins.size >> 1] : 0;
      const off = Math.min(Math.abs(wrap(axis - B0 - middle)), Math.abs(wrap(axis + 180 - B0 - middle)));
      spots.push({ x, z, eye, axis, city: clear / towers.length, wide: seenBins.size, hills: hills.length, off, hide, land, roofs });
    }
  }
  // City first, then mountains, then an alley that points at the towers.
  for (const s of spots) s.score = s.city * 60 + Math.min(1, s.wide / 25) * 10 + Math.min(1, s.hills / 35) * 18 + Math.max(0, 1 - s.off / 35) * 12;
  const good = spots.filter(s => s.city > 0.35).sort((a, b) => b.score - a.score), best = [];
  for (const s of good) if (best.length < KEEP && best.every(o => Math.hypot(o.x - s.x, o.z - s.z) > APART)) best.push(s);

  const names = s => {
    const near = { ns: [], ew: [] };
    for (const st of streets) for (let i = 1; i < st.line.length; i++) {
      const [px, pz] = st.line[i - 1], [qx, qz] = st.line[i], dx = qx - px, dz = qz - pz, t = Math.min(1, Math.max(0, ((s.x - px) * dx + (s.z - pz) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(px + dx * t - s.x, pz + dz * t - s.z);
      if (d < 260) near[Math.abs(dz) > Math.abs(dx) ? 'ns' : 'ew'].push([d, st.name]);
    }
    const pick = (l, n) => [...new Set(l.sort((a, b) => a[0] - b[0]).map(v => v[1]))].slice(0, n), flat = Math.abs(Math.sin(s.axis * rad)) > 0.7;
    return flat ? `${pick(near.ew, 2).join(' and ')}, at ${pick(near.ns, 1)}` : `${pick(near.ns, 2).join(' and ')}, at ${pick(near.ew, 1)}`;
  };
  const degrees = a => Array.from(a, v => +(Math.atan(v) / rad).toFixed(1));
  const list = best.map((s, i) => ({
    n: i + 1, lat: +(LAT - s.z / M).toFixed(5), lon: +(LON + s.x / L).toFixed(5), name: names(s), eye: Math.round(s.eye), axis: Math.round(s.axis),
    city: Math.round(s.city * 100), hills: s.hills, off: Math.round(s.off), score: Math.round(s.score), hide: degrees(s.hide), land: degrees(s.land), roofs: degrees(s.roofs),
  }));
  const back = ([x, z]) => [+(LAT - z / M).toFixed(4), +(LON + x / L).toFixed(4)], roads = streets.filter(s => s.major).map(s => [s.name, s.line.map(back)]), lanes = alleys.filter(a => inEast(...a[0])).map(a => [back(a[0]), back(a.at(-1))]);
  writeFileSync(here('../data/vista.json'), JSON.stringify({ box: EAST, from: B0, roads, lanes, tried: spots.length, good: good.map(s => [+(LAT - s.z / M).toFixed(5), +(LON + s.x / L).toFixed(5), Math.round(s.city * 100)]), best: list }));
  console.log(`${spots.length} spots on ${alleys.length} alleys, ${solids.length} buildings, ${towers.length} downtown towers, ${good.length} good spots`);
  for (const b of list) console.log(b.n, b.score, `city ${b.city}%`, `hills ${b.hills}°`, `off ${b.off}°`, `eye ${b.eye} m`, b.lat, b.lon, b.name);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) search();
