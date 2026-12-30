// Makes the full index of East Van's alleys, one entry for each block, with a map.
// Run after vista.mjs: node eastvan/bake/index.mjs. It writes to docs/research/east-van-alleys/.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync, crc32 } from 'node:zlib';
import { readDem, openGround, sample } from './dem.mjs';
import { EAST } from './vista.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url)), rad = Math.PI / 180, LAT = 49.25, LON = -123.06, M = 111200, L = 111320 * Math.cos(LAT * rad);
/** Map squares: letters run west to east, numbers north to south, 800 m a side. */
const SQUARE = 800, X0 = (EAST.w - LON) * L, Z0 = (LAT - EAST.n) * M;
const back = ([x, z]) => [+(LAT - z / M).toFixed(5), +(LON + x / L).toFixed(5)], xz = p => [(p.lon - LON) * L, (LAT - p.lat) * M];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), axisOf = (a, b) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) / rad + 360) % 360;
const lengthOf = l => l.reduce((s, p, i) => (i ? s + dist(l[i - 1], p) : 0), 0);
/** The angle between two lines, 0 to 90. */
export const between = (a, b) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };

/** Where two segments cross, as a share of the first; -1 when they miss. */
export function meet(a, b, c, d) {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], det = rx * sz - rz * sx;
  if (Math.abs(det) < 1e-9) return -1;
  const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / det, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / det;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}

/** True when a point lies on a segment, within half a metre. */
const touches = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]) < 0.5; };

/** Cuts a line at each street that crosses it. The map often shares a corner there. */
export function cut(line, streets) {
  const out = []; let run = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], at = [];
    for (const s of streets) for (let k = 1; k < s.length; k++) { const t = meet(a, b, s[k - 1], s[k]); if (t > 0.0001 && t < 0.9999) at.push(t); }
    for (const t of at.sort((p, q) => p - q)) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; run.push(p); out.push(run); run = [p]; }
    run.push(b);
    if (i < line.length - 1 && streets.some(s => s.some((p, k) => k && touches(b, s[k - 1], p)))) { out.push(run); run = [b]; }
  }
  return [...out, run].filter(l => lengthOf(l) > 1);
}

/** Joins pieces that meet end to end, in line, away from any street. */
export function join(pieces, atStreet) {
  const key = p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`, list = pieces.map(l => [...l]);
  for (let hit = true; hit;) {
    hit = false;
    const ends = new Map();
    list.forEach((l, i) => { if (l) for (const p of [l[0], l.at(-1)]) (ends.get(key(p)) ?? ends.set(key(p), []).get(key(p))).push(i); });
    for (const [, ids] of ends) {
      if (ids.length !== 2 || ids[0] === ids[1] || !list[ids[0]] || !list[ids[1]]) continue;
      let a = list[ids[0]], b = list[ids[1]];
      const same = (p, q) => key(p) === key(q);
      if (same(a[0], b[0])) a = [...a].reverse(); else if (same(a.at(-1), b.at(-1))) b = [...b].reverse(); else if (same(a[0], b.at(-1))) [a, b] = [b, a];
      if (!same(a.at(-1), b[0]) || atStreet(b[0]) || between(axisOf(a.at(-2), a.at(-1)), axisOf(b[0], b[1])) > 25) continue;
      list[ids[0]] = [...a, ...b.slice(1)]; list[ids[1]] = null; hit = true;
    }
  }
  return list.filter(Boolean);
}

/** An RGB picture as a PNG. */
function png(w, h, rgb) {
  const rows = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) rgb.copy(rows, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function run() {
  const D = readDem(here('raw/dem/w124.tif')), cell = (x, z) => [(LON + x / L - D.lon0) / D.dLon, (D.lat0 - LAT + z / M) / D.dLat];
  const [cx, cy] = cell(-4500, -6800).map(Math.floor), [ex, ey] = cell(4200, 6500).map(Math.ceil), w = Math.min(D.w, ex) - cx, h = ey - cy, crop = new Float32Array(w * h);
  for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
  const bare = openGround(crop, w, h, 4), ground = p => { const [i, j] = cell(...p); return sample(bare, w, h, i - cx, j - cy); };

  const seen = new Set(), raw = [], streets = [], grid = new Map(), G = 150, cellKey = (x, z) => Math.floor(x / G) * 10000 + Math.floor(z / G);
  for (const f of readdirSync(here('raw/east')).filter(n => n.endsWith('.json'))) for (const e of JSON.parse(readFileSync(here(`raw/east/${f}`), 'utf8')).elements) {
    if (e.type !== 'way' || seen.has(e.id) || !e.tags?.highway) continue;
    seen.add(e.id);
    const line = e.geometry.map(xz);
    if (e.tags.service === 'alley') raw.push(line); else if (e.tags.name) for (let i = 1; i < line.length; i++) streets.push({ name: e.tags.name, a: line[i - 1], b: line[i], major: /primary|secondary/.test(e.tags.highway) });
  }
  for (const s of streets) { const n = Math.ceil(dist(s.a, s.b) / 50) || 1, keys = new Set(); for (let i = 0; i <= n; i++) keys.add(cellKey(s.a[0] + (s.b[0] - s.a[0]) * i / n, s.a[1] + (s.b[1] - s.a[1]) * i / n)); for (const k of keys) (grid.get(k) ?? grid.set(k, []).get(k)).push(s); }
  const near = p => { const out = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid.get(cellKey(p[0] + i * G, p[1] + j * G)) ?? []) out.add(s); return [...out]; };
  const gap = (p, s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.min(1, Math.max(0, ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(s.a[0] + dx * t - p[0], s.a[1] + dz * t - p[1]), s.a[0] + dx * t - p[0], s.a[1] + dz * t - p[1]]; };
  const local = l => { const set = new Set(); for (const p of l) for (const s of near(p)) set.add(s); return [...set].map(s => [s.a, s.b]); };
  const blocks = join(raw.flatMap(l => cut(l, local(l))), p => near(p).some(s => gap(p, s)[0] < 4));

  const vista = JSON.parse(readFileSync(here('../data/vista.json'), 'utf8')).good.map(([la, lo, v]) => ({ p: xz({ lat: la, lon: lo }), v }));
  const list = [];
  for (const l of blocks) {
    const mid = l[l.length >> 1], [la, lo] = back(mid), long = lengthOf(l);
    if (long < 25 || la > EAST.n || la < EAST.s || lo < EAST.w || lo > EAST.e) continue;
    const a = l[0], b = l.at(-1), axis = axisOf(a, b), centre = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], side = [null, null];
    // The nearest street in line with the alley, on each side of it.
    for (const s of near(centre)) if (between(axisOf(s.a, s.b), axis) < 25) { const [d, x, z] = gap(centre, s), k = x * Math.cos(axis * rad) + z * Math.sin(axis * rad) > 0 ? 1 : 0; if (d > 8 && d < 170 && (!side[k] || d < side[k][0])) side[k] = [d, s.name]; }
    const endAt = p => near(p).filter(s => between(axisOf(s.a, s.b), axis) >= 25).map(s => [gap(p, s)[0], s.name]).sort((m, n) => m[0] - n[0]).find(v => v[0] < 45)?.[1] ?? '';
    const fall = ground(a) - ground(b), [top, foot] = fall >= 0 ? [a, b] : [b, a], up = Math.abs(fall), way = between(axis, 90) < 10 ? 'east-west' : between(axis, 0) < 10 ? 'north-south' : 'diagonal';
    const seenBy = vista.filter(s => l.some((p, i) => i && gap(s.p, { a: l[i - 1], b: p })[0] < 3)).map(s => s.v);
    const col = Math.floor((centre[0] - X0) / SQUARE), row = Math.floor((centre[1] - Z0) / SQUARE);
    list.push({ square: `${String.fromCharCode(65 + Math.max(0, col))}${Math.max(0, row) + 1}`, x: centre[0], z: centre[1], sides: [...new Set(side.filter(Boolean).map(s => s[1]))], ends: [...new Set([endAt(a), endAt(b)].filter(Boolean))], long: Math.round(long), way, axis: Math.round(axisOf(top, foot)), grade: +(up / long * 100).toFixed(1), fall: +up.toFixed(1), city: seenBy.length ? Math.max(...seenBy) : 0, line: l.map(back) });
  }
  // Numbers run along each square from north to south, then west to east.
  list.sort((p, q) => p.square[0].localeCompare(q.square[0]) || p.square.slice(1) - q.square.slice(1) || Math.round(p.z / 60) - Math.round(q.z / 60) || p.x - q.x);
  const count = new Map();
  for (const a of list) { const n = (count.get(a.square) ?? 0) + 1; count.set(a.square, n); a.id = `${a.square}-${String(n).padStart(2, '0')}`; a.name = a.sides.length === 2 ? `${a.sides[0]} and ${a.sides[1]}` : a.sides.length ? `Beside ${a.sides[0]}` : 'No street beside it'; a.at = a.ends.length === 2 ? `${a.ends[0]} to ${a.ends[1]}` : a.ends[0] ? `at ${a.ends[0]}` : ''; }

  const out = here('../../docs/research/east-van-alleys/'), q = v => (/[",]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v), pin = a => a.line[a.line.length >> 1];
  writeFileSync(`${out}index.csv`, '\ufeff' + ['id,map_square,between,from_to,length_m,direction,downhill_bearing,fall_m,grade_percent,downtown_view_percent,lat,lon,map_link,visited,best_light,photos,notes', ...list.map(a => [a.id, a.square, a.name, a.at, a.long, a.way, a.axis, a.fall, a.grade, a.city, ...pin(a), `https://www.openstreetmap.org/?mlat=${pin(a)[0]}&mlon=${pin(a)[1]}#map=18/${pin(a)[0]}/${pin(a)[1]}`, '', '', '', ''].map(q).join(','))].join('\r\n') + '\r\n');

  const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;'), folder = new Map();
  for (const a of list) (folder.get(a.square) ?? folder.set(a.square, []).get(a.square)).push(a);
  writeFileSync(`${out}index.kml`, `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>East Van alleys</name><description>Map data © OpenStreetMap contributors, ODbL 1.0</description><Style id="a"><LineStyle><color>ff2eb0ff</color><width>3</width></LineStyle></Style>\n${[...folder].map(([s, l]) => `<Folder><name>${s}</name>${l.map(a => `<Placemark><name>${a.id}</name><description>${xml(`${a.name}. ${a.at}. ${a.long} m, ${a.way}, grade ${a.grade}%.`)}</description><styleUrl>#a</styleUrl><LineString><tessellate>1</tessellate><coordinates>${a.line.map(p => `${p[1]},${p[0]}`).join(' ')}</coordinates></LineString></Placemark>`).join('\n')}</Folder>`).join('\n')}\n</Document></kml>\n`);

  // The ground picture: hillshade, with the sea where the height is 0.
  const box = { n: 49.2985, s: 49.1975, w: -123.107, e: -123.017 }, W = 620, H = Math.round(W * (box.n - box.s) * M / ((box.e - box.w) * L)), rgb = Buffer.alloc(W * H * 3);
  const step = (box.e - box.w) * L / W, at = (i, j) => { const x = (box.w - LON) * L + i * step, z = (LAT - box.n) * M + j * step; return sample(D.data, D.w, D.h, ...cell(x, z)); };
  const soft = (i, j) => { const x = (box.w - LON) * L + i * step, z = (LAT - box.n) * M + j * step; const [c, r] = cell(x, z); return sample(bare, w, h, c - cx, r - cy); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = (soft(i + 2, j) - soft(i - 2, j)) / (4 * step), dz = (soft(i, j + 2) - soft(i, j - 2)) / (4 * step), lit = 1 + (dx + dz) * 2.4, sea = at(i, j) <= 0.05;
    (sea ? [34, 56, 70] : [40, 48, 52].map(v => Math.min(110, Math.max(14, v * lit)))).forEach((v, k) => { rgb[(j * W + i) * 3 + k] = v; });
  }
  const names = new Map(); for (const s of streets) { const k = s.name; (names.get(k) ?? names.set(k, { major: false, segs: [] }).get(k)).segs.push([...back(s.a), ...back(s.b)]); if (s.major) names.get(k).major = true; }
  const inBox = s => s[0] < box.n && s[0] > box.s && s[1] > box.w && s[1] < box.e, roads = [...names].map(([n, v]) => [n, v.major ? 1 : 0, v.segs.filter(inBox)]).filter(v => v[2].length);
  const data = { box, square: SQUARE, x0: EAST.w, z0: EAST.n, m: M, l: L, roads, alleys: list.map(a => [a.id, a.name, a.at, a.long, a.way, a.axis, a.grade, a.city, a.line]) };
  const shell = readFileSync(here('index-page.html'), 'utf8').replace('/*DATA*/null', () => JSON.stringify(data).replaceAll('<', '\\u003c')).replace('/*GROUND*/', () => `data:image/png;base64,${png(W, H, rgb).toString('base64')}`);
  writeFileSync(`${out}index.html`, shell);
  const total = list.reduce((s, a) => s + a.long, 0), share = k => Math.round(list.filter(a => a.way === k).reduce((s, a) => s + a.long, 0) / total * 100);
  console.log(`${raw.length} map lines, ${list.length} alley blocks, ${(total / 1000).toFixed(0)} km, ${folder.size} squares; east-west ${share('east-west')}%, north-south ${share('north-south')}%, diagonal ${share('diagonal')}%`);
  console.log(`two side streets ${list.filter(a => a.sides.length === 2).length}, none ${list.filter(a => !a.sides.length).length}; two ends ${list.filter(a => a.ends.length === 2).length}, none ${list.filter(a => !a.ends.length).length}; over 8% ${list.filter(a => a.grade > 8 && a.long > 60).length}; see downtown ${list.filter(a => a.city).length}`);
  for (const a of list.filter((_, i) => i % 260 === 0)) console.log(a.id, a.name, '|', a.at, a.long, a.way, a.grade);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) run();
