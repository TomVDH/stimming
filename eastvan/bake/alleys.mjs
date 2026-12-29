// Turns the alley research into files for a photographer: a list and a phone map.
// Run after vista.mjs: node eastvan/bake/alleys.mjs. It writes docs/research/east-van-alleys/.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';
import { EAST } from './vista.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url)), rad = Math.PI / 180, M = 111200, L = 111320 * Math.cos(49.25 * rad);
const bearing = (a, b) => (Math.atan2((b.lon - a.lon) * L, (b.lat - a.lat) * M) / rad + 360) % 360, dist = (a, b) => Math.hypot((b.lon - a.lon) * L, (b.lat - a.lat) * M);

/** The sun's declination on a day of the year, in degrees. Good to about 0.3. */
export const declination = day => Math.asin(0.39779 * Math.cos((0.98565 * (day + 10) + 1.914 * Math.sin(0.98565 * (day - 2) * rad)) * rad)) / rad * -1;
/** The bearing of the evening sun when it stands `up` degrees over a flat horizon. */
export function sunsetBearing(day, up = 1.5, lat = 49.27) {
  const d = declination(day) * rad, c = (Math.sin(d) - Math.sin(lat * rad) * Math.sin(up * rad)) / (Math.cos(lat * rad) * Math.cos(up * rad));
  return 360 - Math.acos(Math.min(1, Math.max(-1, c))) / rad;
}
const date = day => new Date(Date.UTC(2027, 0, day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** Day ranges when the evening sun stands between two bearings, 1.5 degrees up. */
export function sunDays(from, to) {
  const out = []; let start = 0;
  for (let day = 1; day <= 366; day++) {
    const b = sunsetBearing(day), on = day <= 365 && b >= from && b <= to;
    if (on && !start) start = day;
    if (!on && start) { out.push([start, day - 1]); start = 0; }
  }
  return out;
}
const say = r => r.map(([a, b]) => `${date(a)} to ${date(b)}`).join('; ');

function run() {
  const D = readDem(here('raw/dem/w124.tif')), cell = p => [(p.lon - D.lon0) / D.dLon, (D.lat0 - p.lat) / D.dLat];
  const [cx, cy] = cell({ lat: 49.31, lon: -123.13 }).map(Math.floor), [ex, ey] = cell({ lat: 49.19, lon: -123.003 }).map(Math.ceil), w = Math.min(D.w, ex) - cx, h = ey - cy, crop = new Float32Array(w * h);
  for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
  const bare = openGround(crop, w, h, 4), ground = p => { const [x, y] = cell(p); return sample(bare, w, h, x - cx, y - cy); };

  const seen = new Set(), alleys = [], streets = [];
  for (const f of readdirSync(here('raw/east')).filter(n => n.endsWith('.json'))) for (const e of JSON.parse(readFileSync(here(`raw/east/${f}`), 'utf8')).elements) {
    if (e.type !== 'way' || seen.has(e.id) || !e.tags?.highway) continue;
    seen.add(e.id);
    if (e.tags.service === 'alley') alleys.push(e); else if (e.tags.name) streets.push({ name: e.tags.name, g: e.geometry });
  }
  const vista = JSON.parse(readFileSync(here('../data/vista.json'), 'utf8'));
  const beside = (p, axis) => {
    const best = { along: [], cross: [] };
    for (const s of streets) for (let i = 1; i < s.g.length; i++) {
      const a = s.g[i - 1], b = s.g[i], dx = (b.lon - a.lon) * L, dy = (b.lat - a.lat) * M, px = (p.lon - a.lon) * L, py = (p.lat - a.lat) * M;
      const t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(px - dx * t, py - dy * t);
      if (d < 220) best[Math.abs(Math.sin((bearing(a, b) - axis) * rad)) < 0.5 ? 'along' : 'cross'].push([d, s.name]);
    }
    const pick = (l, n) => [...new Set(l.sort((a, b) => a[0] - b[0]).map(v => v[1]))].slice(0, n).join(' / ');
    return [pick(best.along, 2), pick(best.cross, 2)];
  };
  const rows = [];
  for (const e of alleys) {
    const a = e.geometry[0], b = e.geometry.at(-1), mid = e.geometry[e.geometry.length >> 1];
    if (mid.lat > EAST.n || mid.lat < EAST.s || mid.lon < EAST.w || mid.lon > EAST.e) continue;
    let long = 0; for (let i = 1; i < e.geometry.length; i++) long += dist(e.geometry[i - 1], e.geometry[i]);
    if (long < 40) continue;
    const fall = ground(a) - ground(b), [top, foot] = fall >= 0 ? [a, b] : [b, a], down = Math.round(bearing(top, foot)), [along, cross] = beside(mid, bearing(a, b));
    const near = vista.good.filter(g => e.geometry.some((p, i) => i && Math.abs(dist(e.geometry[i - 1], { lat: g[0], lon: g[1] }) + dist({ lat: g[0], lon: g[1] }, p) - dist(e.geometry[i - 1], p)) < 1));
    rows.push({ id: e.id, along, cross, long: Math.round(long), down, fall: +Math.abs(fall).toFixed(1), grade: +(Math.abs(fall) / long * 100).toFixed(1), view: near.length ? Math.max(...near.map(g => g[2])) : 0, lat: top.lat.toFixed(5), lon: top.lon.toFixed(5) });
  }
  const out = here('../../docs/research/east-van-alleys/');
  mkdirSync(out, { recursive: true });
  const cell2 = v => (/[",]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v);
  writeFileSync(`${out}alleys.csv`, ['osm_way,between,near,length_m,downhill_bearing,fall_m,grade_percent,downtown_view_percent,top_lat,top_lon', ...rows.sort((p, q) => q.view - p.view || q.grade - p.grade).map(r => [r.id, r.along, r.cross, r.long, r.down, r.fall, r.grade, r.view, r.lat, r.lon].map(cell2).join(','))].join('\n') + '\n');

  const xml = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;'), spots = vista.best.map(b => {
    const bins = b.roofs.map((r, i) => (r > b.hide[i] && r > -40 ? vista.from + i : 0)).filter(Boolean);
    return { ...b, sun: say(sunDays(Math.min(...bins), Math.max(...bins))), from: Math.min(...bins), to: Math.max(...bins) };
  });
  writeFileSync(`${out}spots.gpx`, `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="East Van alleys" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><desc>Map data © OpenStreetMap contributors, ODbL 1.0</desc></metadata>\n${spots.map(b => `<wpt lat="${b.lat}" lon="${b.lon}"><name>${b.n} ${xml(b.name)}</name><desc>Downtown at ${b.from} to ${b.to} degrees. Sun sets behind it: ${b.sun || 'never'}.</desc></wpt>`).join('\n')}\n</gpx>\n`);

  const total = rows.reduce((s, r) => s + r.long, 0), share = f => Math.round(rows.filter(f).reduce((s, r) => s + r.long, 0) / total * 100), flat = d => Math.min(d % 180, 180 - d % 180);
  console.log(`${rows.length} alleys, ${(total / 1000).toFixed(0)} km. East-west ${share(r => flat(r.down) > 80)}%, north-south ${share(r => flat(r.down) < 10)}%, other ${share(r => flat(r.down) >= 10 && flat(r.down) <= 80)}%`);
  console.log(`grade over 8%: ${rows.filter(r => r.grade > 8 && r.long > 80).length}; with a view: ${rows.filter(r => r.view).length}`);
  console.log('Sun down an alley at 270 to 272:', say(sunDays(269.5, 272.5)));
  console.log('Steepest over 100 m'); for (const r of rows.filter(r => r.long > 100).sort((p, q) => q.grade - p.grade).slice(0, 8)) console.log(' ', r.grade, r.long, r.down, r.view, r.along, '@', r.cross);
  console.log('Longest'); for (const r of [...rows].sort((p, q) => q.long - p.long).slice(0, 5)) console.log(' ', r.long, r.down, r.along, '@', r.cross);
  console.log('Diagonal over 120 m'); for (const r of rows.filter(r => r.long > 120 && flat(r.down) > 20 && flat(r.down) < 70).sort((p, q) => q.long - p.long).slice(0, 6)) console.log(' ', r.long, r.down, r.along, '@', r.cross);
  for (const s of spots) console.log(s.n, `${s.from}-${s.to}`, s.sun, '|', s.name);
  console.log('Drive view, 264 to 289:', say(sunDays(264, 289)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) run();
