// Makes the shooting calendar: which alleys line up with the sun, each Saturday.
// Run after vista.mjs and alleys.mjs: node eastvan/bake/calendar.mjs [year].
// It writes calendar.html and calendar.ics to docs/research/east-van-alleys/.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url)), rad = Math.PI / 180, LAT = 49.25, LON = -123.06, M = 111200, L = 111320 * Math.cos(LAT * rad);
// British Columbia keeps UTC-7 all year since March 2026. Old zone data does not know it.
const ZONE = 'Etc/GMT+7', SIDE = 2, LOW = 14, NOON = 30;
const clock = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const turn = a => ((a % 360) + 540) % 360 - 180;

/** The sun's bearing and height in degrees at a moment, after NOAA. Refraction is in. */
export function sunAt(ms, lat = LAT, lon = LON) {
  const T = (ms / 86400000 + 2440587.5 - 2451545) / 36525, l0 = 280.46646 + T * (36000.76983 + T * 0.0003032), m = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * rad, e = 0.016708634 - T * 0.000042037;
  const centre = Math.sin(m) * (1.914602 - T * 0.004817) + Math.sin(2 * m) * 0.019993 + Math.sin(3 * m) * 0.000289, node = (125.04 - 1934.136 * T) * rad;
  const long = (l0 + centre - 0.00569 - 0.00478 * Math.sin(node)) * rad, tilt = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos(node)) * rad, dec = Math.asin(Math.sin(tilt) * Math.sin(long));
  const y = Math.tan(tilt / 2) ** 2, l = l0 * rad, eot = 4 / rad * (y * Math.sin(2 * l) - 2 * e * Math.sin(m) + 4 * e * y * Math.sin(m) * Math.cos(2 * l) - 0.5 * y * y * Math.sin(4 * l) - 1.25 * e * e * Math.sin(2 * m));
  const hour = (((ms / 60000) % 1440 + eot + 4 * lon) / 4 - 180) * rad, p = lat * rad;
  const up = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(hour)), az = Math.atan2(Math.sin(hour), Math.cos(hour) * Math.sin(p) - Math.tan(dec) * Math.cos(p)) / rad + 180;
  const h = up / rad, bend = h > -1.5 ? 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * rad) / 60 : 0;
  return { az: (az + 360) % 360, up: h + bend };
}

/** How high a wall on the ray from (x, z) stands, as a slope. 0 when the ray misses it. */
export function wallOn(ring, x, z, dx, dz) {
  let near = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], ex = bx - ax, ez = bz - az, det = ex * dz - ez * dx;
    if (Math.abs(det) < 1e-9) continue;
    const t = (ex * (az - z) - ez * (ax - x)) / det, s = (dx * (az - z) - dz * (ax - x)) / det;
    if (t > 2 && s >= 0 && s <= 1) near = Math.min(near, t);
  }
  return near;
}

function load() {
  const D = readDem(here('raw/dem/w124.tif')), cell = (x, z) => [(LON + x / L - D.lon0) / D.dLon, (D.lat0 - LAT + z / M) / D.dLat];
  const [cx, cy] = cell(-9000, -6500).map(Math.floor), [ex, ey] = cell(4000, 6500).map(Math.ceil), w = Math.min(D.w, ex) - cx, h = ey - cy, crop = new Float32Array(w * h);
  for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
  const bare = openGround(crop, w, h, 4), ground = (x, z) => { const [i, j] = cell(x, z); return sample(bare, w, h, i - cx, j - cy); }, surface = (x, z) => sample(D.data, D.w, D.h, ...cell(x, z));
  const seen = new Set(), ways = new Map(), grid = new Map(), G = 100, key = (x, z) => Math.floor(x / G) * 10000 + Math.floor(z / G), xz = p => [(p.lon - LON) * L, (LAT - p.lat) * M];
  for (const f of readdirSync(here('raw/east')).filter(n => n.endsWith('.json'))) for (const e of JSON.parse(readFileSync(here(`raw/east/${f}`), 'utf8')).elements) {
    if (e.type !== 'way' || seen.has(e.id) || !e.geometry) continue;
    seen.add(e.id);
    if (e.tags.service === 'alley') ways.set(String(e.id), e.geometry.map(xz));
    if (!e.tags.building) continue;
    const ring = e.geometry.slice(0, -1).map(xz), tall = parseFloat(e.tags.height) || parseFloat(e.tags['building:levels']) * 3.2 + 1.5 || 7.5, b = { ring, top: ground(...ring[0]) + tall };
    for (const k of new Set(ring.map(p => key(...p)))) (grid.get(k) ?? grid.set(k, []).get(k)).push(b);
  }
  /** The height in degrees that hides the sun, from a point along a bearing. */
  const horizon = (x, z, bearing) => {
    const dx = Math.sin(bearing * rad), dz = -Math.cos(bearing * rad), eye = ground(x, z) + 1.7, tried = new Set(); let top = -0.05;
    for (let d = 40; d < 28000; d += d < 3000 ? 40 : 200) {
      const px = x + dx * d, pz = z + dz * d;
      if (LON + px / L > -123.002) break;
      top = Math.max(top, ((d > 7000 ? surface(px, pz) : ground(px, pz)) - d * d * 6.83e-8 - eye) / d);
    }
    for (let d = 0; d < 900; d += 45) for (const off of [-40, 0, 40]) for (const b of grid.get(key(x + dx * d - dz * off, z + dz * d + dx * off)) ?? []) {
      if (tried.has(b)) continue;
      tried.add(b);
      const t = wallOn(b.ring, x, z, dx, dz);
      if (t < 1200) top = Math.max(top, (b.top - eye) / t);
    }
    return Math.atan(top) / rad;
  };
  const rows = readFileSync(here('../../docs/research/east-van-alleys/alleys.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(v => v.replace(/,$/, '').replace(/^"|"$/g, '')));
  const alleys = [];
  for (const [id, between, near, long, down, , grade, view] of rows) {
    const g = ways.get(id);
    if (!g || +long < 90 || !between.includes(' / ')) continue;
    const a = g[0], b = g.at(-1), chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (chord < long * 0.985) continue;
    const axis = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) / rad + 360) % 360;
    // You stand at the end away from the sun and look along the whole alley.
    for (const [from, dir] of [[a, axis], [b, (axis + 180) % 360]]) alleys.push({
      id, name: `${short(between.split(' / ')[0])} and ${short(between.split(' / ')[1])}`, near: short(near.split(' / ')[0]), long: +long, grade: +grade, falls: Math.abs(turn(+down - dir)) < 90, view: dir > 245 && dir < 315 ? +view : 0,
      x: from[0], z: from[1], dir, hide: horizon(...from, dir), lat: +(LAT - from[1] / M).toFixed(5), lon: +(LON + from[0] / L).toFixed(5),
    });
  }
  return alleys;
}
const short = s => s.replace(/^East /, 'E ').replace(/^North /, 'N ').replace(/ (Avenue|Street|Drive)$/, '');

/** The minutes of a day when a test holds: the first and last of the longest run. */
export function span(track, test) {
  let best = null, run = null;
  for (const t of track) { if (test(t)) { run = run ? [run[0], t] : [t, t]; if (!best || run[1].ms - run[0].ms > best[1].ms - best[0].ms) best = run; } else run = null; }
  return best;
}
export const dayTrack = (year, day) => Array.from({ length: 1080 }, (_, i) => { const ms = Date.UTC(year, 0, day, 11) + i * 60000; return { ms, ...sunAt(ms) }; });

const PARTS = [
  { key: 'morning', title: 'Morning', test: d => d > 40 && d < 150, cap: LOW, floor: 3 },
  { key: 'midday', title: 'Midday', test: d => d >= 165 && d <= 195, cap: NOON, floor: 3 },
  { key: 'evening', title: 'Evening', test: d => d > 200 && d < 325, cap: LOW, floor: 1 },
];

function plan(year) {
  const alleys = load(), vista = JSON.parse(readFileSync(here('../data/vista.json'), 'utf8')), used = new Map(), recent = { morning: [], midday: [], evening: [] }, weeks = [];
  let first = 1; while (new Date(Date.UTC(year, 0, first)).getUTCDay() !== 6) first++;
  for (let day = first; day <= 365; day += 7) {
    const track = dayTrack(year, day), week = { day, date: new Date(Date.UTC(year, 0, day)).toISOString().slice(0, 10), parts: {} };
    for (const p of PARTS) {
      const fits = [];
      for (const a of alleys) {
        if (!p.test(a.dir)) continue;
        const run = span(track, t => t.up > Math.max(p.floor, a.hide + 0.3) && t.up < p.cap && Math.abs(turn(t.az - a.dir)) < SIDE);
        if (!run || run[1].ms - run[0].ms < 6 * 60000) continue;
        const mins = (run[1].ms - run[0].ms) / 60000;
        const far = recent[p.key].slice(-3).every(r => Math.hypot(r.x - a.x, r.z - a.z) > 1200);
        fits.push({ a, run, score: Math.min(a.long, 350) / 120 + (a.falls ? 1 : -0.4) * Math.min(a.grade, 10) / 5 + (p.key === 'evening' ? a.view / 60 : 0) + mins / 15 - (used.get(a.id) ?? 0) * 3 + (far ? 1.5 : 0) });
      }
      fits.sort((m, n) => n.score - m.score);
      if (!fits.length) continue;
      const main = fits[0], walk = [main];
      for (const f of fits) if (walk.length < 4 && f !== main && walk.every(o => o.a.id !== f.a.id && Math.hypot(o.a.x - f.a.x, o.a.z - f.a.z) > 60) && Math.hypot(f.a.x - main.a.x, f.a.z - main.a.z) < 700) walk.push(f);
      recent[p.key].push(main.a);
      for (const f of walk) used.set(f.a.id, (used.get(f.a.id) ?? 0) + (f === main ? 1 : 0.4));
      week.parts[p.key] = { count: new Set(fits.map(f => f.a.id)).size, walk: walk.map(({ a, run }) => ({ name: a.name, near: a.near, long: a.long, grade: a.grade, falls: a.falls, view: a.view, lat: a.lat, lon: a.lon, dir: Math.round(a.dir), from: run[0].ms, to: run[1].ms, up: Math.round((run[0].up + run[1].up) / 2) })) };
    }
    // Downtown: the sun comes down onto the towers that a spot sees.
    const city = [];
    for (const b of vista.best) {
      const run = span(track, t => { const i = Math.round(t.az) - vista.from, r = b.roofs[i]; return r > b.hide[i] && r > -40 && t.up > b.hide[i] && t.up > r - 0.4 && t.up < r + 1.6; });
      if (run) city.push({ n: b.n, name: b.name.replaceAll(/East /g, 'E ').replaceAll(/ (Avenue|Street|Drive)/g, ''), lat: b.lat, lon: b.lon, dir: Math.round((run[0].az + run[1].az) / 2), from: run[0].ms, to: run[1].ms, turn: used.get(`v${b.n}`) ?? 0 });
    }
    city.sort((m, n) => m.turn - n.turn || m.n - n.n);
    if (city.length) { week.city = { count: city.length, spots: city.slice(0, 2) }; for (const c of week.city.spots) used.set(`v${c.n}`, c.turn + 1); }
    const up = track.filter(t => t.up > -0.3);
    week.rise = up[0].ms; week.set = up.at(-1).ms;
    weeks.push(week);
  }
  return weeks;
}

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;'), time = ms => clock.format(ms), link = p => `https://www.openstreetmap.org/?mlat=${p.lat}&amp;mlon=${p.lon}#map=18/${p.lat}/${p.lon}`;
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], face = d => `${COMPASS[Math.round(d / 45) % 8]}, ${d}°`;
const hill = p => (p.grade < 2 ? 'flat' : `${p.falls ? 'falls' : 'climbs'} ${Math.round(p.grade)}%`);

function page(year, weeks) {
  const month = d => new Date(`${d}T12:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }), dayOf = d => new Date(`${d}T12:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const months = [...new Set(weeks.map(w => month(w.date)))];
  const block = (w, p) => {
    const part = w.parts[p.key]; if (!part) return `<td class="none">No alley lines up</td>`;
    const [m, ...rest] = part.walk;
    return `<td><b>${time(m.from)} to ${time(m.to)}</b><a href="${link(m)}">${esc(m.name)}, at ${esc(m.near)}</a><span>Face ${face(m.dir)}. ${m.long} m, ${hill(m)}. Sun ${m.up}° up.${m.view ? ' Downtown in view.' : ''}</span>${rest.length ? `<span class="near">Near it: ${rest.map(r => `<a href="${link(r)}">${esc(r.name)}, at ${esc(r.near)}</a>`).join('; ')}</span>` : ''}</td>`;
  };
  const city = w => (w.city ? `<td>${w.city.spots.map(c => `<b>${time(c.from)} to ${time(c.to)}</b><a href="${link(c)}">${esc(c.name)}</a><span>Face ${face(c.dir)}.</span>`).join('')}</td>` : `<td class="none">Sun sets clear of the towers</td>`);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>East Van alleys: ${year} sun calendar</title>
<link rel="stylesheet" href="../../../shared/fonts/fonts.css">
<style>
body { margin: 0 auto; padding: 24px 18px 60px; max-width: 1240px; background: #14181b; color: #e8ebec; font: 500 14px/1.45 "B612", system-ui, sans-serif; }
h1 { font-size: 26px; margin: 0 0 6px; } p { max-width: 72ch; margin: 0 0 8px; } nav { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0; position: sticky; top: 0; background: #14181b; padding: 6px 0; }
nav a { background: #262d31; color: inherit; text-decoration: none; padding: 11px 12px; } nav a:hover, nav a:focus-visible { background: #ffb02e; color: #14181b; }
h2 { font-size: 18px; margin: 28px 0 8px; scroll-margin-top: 70px; } table { width: 100%; border-collapse: collapse; table-layout: fixed; } th { text-align: left; font-size: 12px; color: #aab4b9; padding: 4px 10px; } th:first-child { width: 92px; }
td { vertical-align: top; padding: 10px; background: #1e2428; border-bottom: 4px solid #14181b; } td b { display: block; color: #ffb02e; font-variant-numeric: tabular-nums; } td a { color: #fff; } td > a { display: block; } td span { display: block; font-size: 12px; color: #b9c2c6; } .near { margin-top: 5px; } .near a { color: #b9c2c6; }
.day { font-weight: 700; } .none { color: #7f8a90; font-size: 12px; }
@media (max-width: 800px) { thead { display: none; } tr { display: block; margin-bottom: 14px; } td { display: block; border-bottom: 1px solid #14181b; } td:not(.day)::before { content: attr(data-part); display: block; font-size: 11px; color: #aab4b9; } }
@media print { body { background: #fff; color: #000; } td { background: none; border-bottom: 1px solid #999; } td b, td a, td span, .near a, .none { color: #000; } nav { display: none; } tr { break-inside: avoid; } }
</style></head><body>
<h1>East Van alleys: ${year} sun calendar</h1>
<p>One row for each Saturday. The times are when the low sun shines straight down the alley. Stand at the linked end and look along it.</p>
<p>A clear day up to three days earlier or later also works; the time moves by a few minutes. "Near it" lists alleys that line up in the same minutes, so pick one for the light and shoot the others before or after.</p>
<p>Trees, parked cars and fences are not in the data. Morning times start when the sun is 3° up, because hills in Burnaby are not in the data. Times are Vancouver time: British Columbia stopped its clock changes in 2026, so winter times are an hour later than they used to be. Check the day with a sun app.</p>
<nav>${months.map(m => `<a href="#${m}">${m}</a>`).join('')}</nav>
${months.map(m => `<h2 id="${m}">${m}</h2><table><thead><tr><th>Saturday</th>${PARTS.map(p => `<th>${p.title}</th>`).join('')}<th>Sun onto downtown</th></tr></thead><tbody>${weeks.filter(w => month(w.date) === m).map(w => `<tr><td class="day">${dayOf(w.date)}<span>Rises ${time(w.rise)}</span><span>Sets ${time(w.set)}</span></td>${[...PARTS.map(p => [p.title, block(w, p)]), ['Sun onto downtown', city(w)]].map(([t, c]) => c.replace('<td', `<td data-part="${t}"`)).join('')}</tr>`).join('')}</tbody></table>`).join('\n')}
<p style="margin-top:28px;font-size:12px">Alleys, streets and buildings © <a style="color:inherit" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, ODbL 1.0. Heights: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p>
</body></html>
`;
}

/** Folds a line to 75 bytes, as the calendar format asks. */
const fold = l => { const out = []; let cur = ''; for (const c of l) { if (Buffer.byteLength(cur + c) > 73) { out.push(cur); cur = ''; } cur += c; } return [...out, cur].join('\r\n '); };
function ics(weeks) {
  const z = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), clean = s => s.replaceAll('\\', '\\\\').replaceAll(',', '\\,').replaceAll(';', '\\;'), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//East Van alleys//EN', 'X-WR-CALNAME:East Van alleys: sun'];
  const add = (uid, p, title, text) => out.push('BEGIN:VEVENT', `UID:${uid}@east-van-alleys`, `DTSTAMP:${z(weeks[0].rise)}`, `DTSTART:${z(p.from)}`, `DTEND:${z(p.to)}`, `SUMMARY:${clean(title)}`, `LOCATION:${clean(`${p.name}${p.near ? `, at ${p.near}` : ''}, Vancouver`)}`, `GEO:${p.lat};${p.lon}`, `DESCRIPTION:${clean(text)}`, 'END:VEVENT');
  for (const w of weeks) {
    for (const p of PARTS) { const part = w.parts[p.key]; if (part) { const [m, ...rest] = part.walk; add(`${w.date}-${p.key}`, m, `Sun down the alley: ${m.name}`, `Face ${face(m.dir)}. ${m.long} m, ${hill(m)}.${rest.length ? ` Near it: ${rest.map(r => `${r.name} at ${r.near}`).join('; ')}.` : ''}`); } }
    if (w.city) w.city.spots.forEach((c, i) => add(`${w.date}-city${i}`, c, `Sun onto downtown: ${c.name}`, `Face ${face(c.dir)}.`));
  }
  return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const year = +(process.argv[2] ?? 2027), weeks = plan(year), out = here('../../docs/research/east-van-alleys/');
  writeFileSync(`${out}calendar.html`, page(year, weeks));
  writeFileSync(`${out}calendar.ics`, ics(weeks));
  for (const w of weeks) console.log(w.date, `rise ${time(w.rise)} set ${time(w.set)}`, ...PARTS.map(p => { const q = w.parts[p.key]; return q ? `| ${p.key} ${time(q.walk[0].from)} ${q.walk[0].name}@${q.walk[0].near} ${q.walk[0].dir}° (${q.count})` : `| ${p.key} -`; }), w.city ? `| city ${w.city.spots.map(c => c.n)} (${w.city.count})` : '');
}
