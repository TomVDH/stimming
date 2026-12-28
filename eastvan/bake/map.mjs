// Bakes the top-down map for eastvan/spike-map.html: true land, alleys, sight lines.
// Run: node eastvan/bake/map.mjs. Raw inputs stand in eastvan/bake/raw/.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDem, openGround, sample } from './dem.mjs';
import { SPOTS, area, simplify, sink } from './view.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const REGION = { n: 49.475, s: 49.225, w: -123.3, e: -123.001 }, DRIVE = { n: 49.2805, s: 49.2595, w: -123.0815, e: -123.0635 };
const COLS = 363, ROWS = 463, M = 111200, L = 111320 * Math.cos(49.27 * Math.PI / 180), deg = 180 / Math.PI;
/** Real alleys: OSM way ids. `eye` puts the start on the alley, not at its end. */
const ALLEYS = [
  { key: 'A', ids: [368210442, 476932299, 43933081], eye: [SPOTS.drive.lat, SPOTS.drive.lon], name: 'Venables and Adanac, from the hill' },
  { key: 'B', ids: [44980276], name: 'Kitchener and Charles' },
  { key: 'C', ids: [44980263], name: 'East 1st and Graveley' },
  { key: 'D', ids: [37120793], name: 'Behind the Drive, near Grant' },
];

const D = readDem(here('raw/dem/w124.tif')), cell = (la, lo) => [(lo - D.lon0) / D.dLon, (D.lat0 - la) / D.dLat];
const surface = (la, lo) => sample(D.data, D.w, D.h, ...cell(la, lo));
const [cx, cy] = cell(49.31, -123.2).map(Math.floor), [ex, ey] = cell(49.235, -123.02).map(Math.ceil), w = ex - cx, h = ey - cy, crop = new Float32Array(w * h);
for (let y = 0; y < h; y++) crop.set(D.data.subarray((cy + y) * D.w + cx, (cy + y) * D.w + cx + w), y * w);
const bare = openGround(crop, w, h, 4), ground = (la, lo) => { const [x, y] = cell(la, lo); return sample(bare, w, h, x - cx, y - cy); };

const seen = new Set(), builds = [];
for (const f of readdirSync(here('raw/osm')).filter(n => n.endsWith('.json'))) for (const e of JSON.parse(readFileSync(here(`raw/osm/${f}`), 'utf8')).elements) {
  if (e.type !== 'way' || seen.has(e.id) || !e.geometry || e.geometry.length < 4) continue;
  seen.add(e.id);
  const t = e.tags, tall = parseFloat(t.height) || parseFloat(t['building:levels']) * 3.2 || 6;
  builds.push({ g: e.geometry.slice(0, -1).map(p => [p.lat, p.lon]), tall });
}
const ways = JSON.parse(readFileSync(here('raw/map/roads.json'), 'utf8')).elements;
const within = ([la, lo], b, pad = 0) => la < b.n + pad && la > b.s - pad && lo > b.w - pad && lo < b.e + pad;
const round = g => g.map(([la, lo]) => [+la.toFixed(5), +lo.toFixed(5)]);

const alleys = ALLEYS.map(a => {
  let g = a.ids.flatMap(id => {
    const way = ways.find(e => e.id === id);
    if (!way) throw new Error(`No alley ${id}`);
    return way.geometry.map(p => [p.lat, p.lon]);
  });
  if (a.eye) g = [a.eye, ...g.filter(p => p[1] < a.eye[1]).sort((p, q) => q[1] - p[1])];
  const alongLat = Math.abs(g[0][0] - g.at(-1)[0]) * M > Math.abs(g[0][1] - g.at(-1)[1]) * L;
  // The eye stands at the Drive's end, or at the south end, and looks away.
  if (alongLat ? g.at(-1)[0] < g[0][0] : g.at(-1)[1] > g[0][1]) g = g.reverse();
  const [p, q] = [g[0], g.at(-1)], eye = ground(...p) + 1.6, to = (la, lo) => [(lo - p[1]) * L, (la - p[0]) * M];
  const bearing = ([x, y]) => (Math.atan2(x, y) * deg + 360) % 360, sky = [], towers = [];
  // The far skyline: land past 6 km, half a degree at a step.
  for (let b = 240; b <= 375; b += 0.5) {
    let top = -5;
    for (let d = 6000; d < 32000; d += 60) {
      const la = p[0] + d * Math.cos(b / deg) / M, lo = p[1] + d * Math.sin(b / deg) / L;
      if (la > 49.99 || lo < -123.99 || lo > -123.002) break;
      top = Math.max(top, Math.atan2(surface(la, lo) - sink(d) - eye, d) * deg);
    }
    sky.push(+top.toFixed(2));
  }
  for (const s of builds) {
    if (s.tall < 40) continue;
    const at = s.g.map(v => to(...v)), d = Math.hypot(...at[0]);
    if (d < 1200 || d > 8000) continue;
    const bs = at.map(bearing), base = ground(...s.g[0]) - sink(d);
    if (Math.max(...bs) - Math.min(...bs) < 20) towers.push([+Math.min(...bs).toFixed(2), +Math.max(...bs).toFixed(2), +(Math.atan2(base + s.tall - eye, d) * deg).toFixed(2)]);
  }
  const profile = Array.from({ length: 6 }, (_, i) => Math.round(ground(p[0] + (q[0] - p[0]) * i / 5, p[1] + (q[1] - p[1]) * i / 5)));
  return { ...a, line: round(g), axis: Math.round(bearing(to(...q))), length: Math.round(Math.hypot(...to(...q))), profile, sky, towers };
});

const heights = new Int16Array(COLS * ROWS);
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) heights[j * COLS + i] = Math.round(surface(REGION.n + (REGION.s - REGION.n) * j / (ROWS - 1), REGION.w + (REGION.e - REGION.w) * i / (COLS - 1)));
const shapes = builds.filter(b => within(b.g[0], DRIVE)).map(b => {
  const m = b.g.map(([la, lo]) => [lo * L, la * M]);
  return Math.abs(area(m)) < 25 ? null : round(simplify(m, 0.8).map(([x, y]) => [y / M, x / L]));
}).filter(Boolean);
const lines = kind => ways.filter(e => kind(e.tags) && e.geometry.some(p => within([p.lat, p.lon], DRIVE))).map(e => ({ n: e.tags.name, h: e.tags.highway, g: round(e.geometry.map(p => [p.lat, p.lon])) }));
const towers = builds.filter(b => b.tall >= 40).map(b => round([b.g[0]])[0]);
writeFileSync(here('../data/map.json'), JSON.stringify({
  region: REGION, drive: DRIVE, cols: COLS, rows: ROWS, heights: Buffer.from(heights.buffer).toString('base64'),
  alleys, towers, shapes, streets: lines(t => t.highway !== 'service'), lanes: lines(t => t.service === 'alley'),
}));
for (const a of alleys) console.log(a.key, a.name, `axis ${a.axis}`, `${a.length} m`, a.profile.join('>'), `${a.towers.length} towers`, `peak ${Math.max(...a.sky)}`);
