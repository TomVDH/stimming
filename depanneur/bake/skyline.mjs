// Bakes Montréal's skyline as seen from the shop's corner in Mile End.
// Towers: OpenStreetMap by Overpass, ODbL. Ground: Terrain Tiles on AWS, NRCan CDEM in Canada.
// Run from the repo root: node depanneur/bake/skyline.mjs [saved Overpass answer]
// Writes depanneur/src/scene/skyline-data.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

/** Rue Villeneuve at rue Clark, and the eye above the ground in metres. */
const EYE = { lat: 45.52095, lon: -73.58982, up: 9 };
/** The bearing that the toy's side street takes, in degrees from north. */
const AHEAD = 168;
/** The bearings that the data covers. */
const FROM = -52, TO = 48, STEP = .25;
const BOX = '45.485,-73.60,45.518,-73.545', LEVEL_M = 3.25, Z = 13;

const kinds = ['way["building"]["height"]', 'way["building"]["building:levels"]', 'way["building:part"]', 'relation["building"]["height"]', 'relation["building"]["building:levels"]', 'relation["building:part"]'];
const query = `[out:json][timeout:60];(${kinds.map(k => `${k}(${BOX});`).join('')}node["man_made"~"^(cross|mast)$"]["height"](45.49,-73.62,45.515,-73.57););out geom;`;
async function overpass() {
  const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'stimming-bake/1', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query) });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  return res.json();
}
const { elements } = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : await overpass();

// The ground.
function png(buf) {
  let at = 8, w = 0, h = 0, bpp = 3;
  const parts = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), type = buf.toString('ascii', at + 4, at + 8), d = buf.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[12] || (d[9] !== 2 && d[9] !== 6)) throw new Error('PNG format'); bpp = d[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') parts.push(d);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(parts)), row = w * bpp, out = Buffer.alloc(h * row);
  for (let y = 0; y < h; y++) for (let x = 0, f = raw[y * (row + 1)]; x < row; x++) {
    const a = x >= bpp ? out[y * row + x - bpp] : 0, b = y ? out[(y - 1) * row + x] : 0, c = x >= bpp && y ? out[(y - 1) * row + x - bpp] : 0;
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    out[y * row + x] = raw[y * (row + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
  }
  return { w, bpp, out };
}
const tiles = new Map(), N = 2 ** Z;
const tile = (x, y) => {
  const key = `${x}/${y}`;
  if (!tiles.has(key)) tiles.set(key, fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${key}.png`).then(async r => { if (!r.ok) throw new Error(`Terrain ${r.status}`); return png(Buffer.from(await r.arrayBuffer())); }));
  return tiles.get(key);
};
async function cell(px, py) {
  const t = await tile(Math.floor(px / 256), Math.floor(py / 256)), i = ((py & 255) * t.w + (px & 255)) * t.bpp;
  return t.out[i] * 256 + t.out[i + 1] + t.out[i + 2] / 256 - 32768;
}
async function ground(lat, lon) {
  const r = lat * Math.PI / 180, fx = (lon + 180) / 360 * N * 256 - .5, fy = (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * N * 256 - .5;
  const x = Math.floor(fx), y = Math.floor(fy), u = fx - x, v = fy - y;
  const [a, b, c, d] = await Promise.all([cell(x, y), cell(x + 1, y), cell(x, y + 1), cell(x + 1, y + 1)]);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

const KY = 111200, KX = KY * Math.cos(EYE.lat * Math.PI / 180), DEG = 180 / Math.PI;
const place = p => [(p.lon - EYE.lon) * KX, (p.lat - EYE.lat) * KY];
const bearing = ([x, y]) => ((Math.atan2(x, y) * DEG - AHEAD + 540) % 360) - 180;
const eye = await ground(EYE.lat, EYE.lon) + EYE.up;
/** Degrees up to a height above the sea. The air bends light, so 0.87 of the Earth's drop is left. */
const rise = (metres, far) => Math.atan2(metres - eye - .87 * far * far / (2 * 6371000), far) * DEG;
const round = (v, n = 2) => +v.toFixed(n);

// Footprints, with metres from the eye.
const num = s => { const v = parseFloat(s); return Number.isFinite(v) ? v : null; };
const solids = [], points = [];
for (const e of elements) {
  const t = e.tags ?? {};
  if (e.type === 'node') { points.push({ kind: t.man_made, high: num(t.height), lat: e.lat, lon: e.lon }); continue; }
  const high = num(t.height) ?? (num(t['building:levels']) ?? 0) * LEVEL_M;
  const geo = e.geometry ?? (e.members ?? []).filter(m => m.role === 'outer' && m.geometry).flatMap(m => m.geometry);
  if (high < 24 || !geo.length) continue;
  const ring = geo.map(place), mid = [0, 1].map(k => ring.reduce((n, p) => n + p[k], 0) / ring.length);
  let area = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += (p[0] * q[1] - q[0] * p[1]) / 2; });
  const roof = ['pyramidal', 'cone', 'hipped', 'gabled'].includes(t['roof:shape']) ? num(t['roof:height']) ?? high * .06 : 0;
  solids.push({ part: 'building:part' in t, high, roof, ring, mid, area: Math.abs(area), far: Math.hypot(...mid) });
}
const inside = ([x, y], ring) => ring.reduce((odd, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
const partList = solids.filter(s => s.part);
// Parts replace the outline that they fill.
const kept = solids.filter(s => s.part || partList.filter(p => inside(p.mid, s.ring)).reduce((n, p) => n + p.area, 0) < .4 * s.area);

const towers = [];
for (const s of kept) {
  if (s.far < 700) continue;
  const across = s.ring.map(bearing), left = Math.min(...across), right = Math.max(...across);
  if (right - left > 12 || right < FROM || left > TO) continue;
  const lat = EYE.lat + s.mid[1] / KY, lon = EYE.lon + s.mid[0] / KX, base = await ground(lat, lon);
  towers.push([round(left), round(right), round(rise(base + s.high, s.far)), round(rise(base + s.high - s.roof, s.far)), Math.round(s.far)]);
}
// A tower stays when it stands over all that is nearer, in one column at least.
towers.sort((a, b) => a[4] - b[4]);
const COL = .04, roofline = new Float32Array(Math.ceil((TO - FROM) / COL)).fill(.55);
const seen = towers.filter(([l, r, top]) => {
  let shows = false;
  for (let c = Math.max(0, Math.floor((l - FROM) / COL)); c <= Math.min(roofline.length - 1, Math.floor((r - FROM) / COL)); c++) if (top > roofline[c] + .03) { shows = true; roofline[c] = top; }
  return shows;
}).reverse();

// The mountain: the highest ground on each bearing, before downtown.
const ridge = [];
for (let a = FROM; a <= TO; a += STEP) {
  const dir = (a + AHEAD) / DEG;
  let top = -1;
  for (let far = 500; far <= 4200; far += 25) top = Math.max(top, rise(await ground(EYE.lat + Math.cos(dir) * far / KY, EYE.lon + Math.sin(dir) * far / KX), far));
  ridge.push(round(top));
}
const marks = {};
for (const p of points) {
  const xy = place(p), far = Math.hypot(...xy), base = await ground(p.lat, p.lon), at = bearing(xy);
  if (far > 2000 || p.high < 20) continue;
  marks[p.kind] = { at: round(at), foot: round(rise(base, far)), top: round(rise(base + p.high, far)) };
}
writeFileSync('depanneur/src/scene/skyline-data.ts', `// Generated by depanneur/bake/skyline.mjs: do not edit.
// Towers and marks: © OpenStreetMap contributors, ODbL 1.0.
// Ground: Terrain Tiles on AWS (Mapzen); Canada: NRCan CDEM, OGL-Canada.
// Degrees from rue Villeneuve at rue Clark. 0 is the bearing ${AHEAD}.

/** Left, right, top, the foot of the roof's slope, and metres away. Far ones come first. */
export const TOWERS: readonly (readonly [left: number, right: number, top: number, eaves: number, far: number])[] = ${JSON.stringify(seen)};
/** The ground's highest line, from \`from\` on, one value each \`step\`. */
export const RIDGE = { from: ${FROM}, step: ${STEP}, up: ${JSON.stringify(ridge)} } as const;
/** The cross and the mast on Mont Royal. */
export const CROSS = ${JSON.stringify(marks.cross)}, MAST = ${JSON.stringify(marks.mast)};
`);
console.log({ eye: round(eye), solids: solids.length, kept: kept.length, towers: seen.length, marks });
console.log('highest', [...seen].sort((a, b) => b[2] - a[2]).slice(0, 14).map(t => t.join('/')).join('  '));
console.log('ridge', ridge.filter((_, i) => !(i % 16)).join(' '));
