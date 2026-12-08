// Bakes central Singapore's streets for Albedo, from OpenStreetMap by Overpass.
// Run from the repo root: node albedo/tools/singapore.mjs
// Writes albedo/data/singapore.json: x east and y north in metres from the box's centre.
import { writeFileSync, mkdirSync } from 'node:fs';

// From the south coast at Marina Bay to Ang Mo Kio; 12.2 km north to south, 8.2 km west to east.
const BOX = { s: 1.262, w: 103.806, n: 1.372, e: 103.880 };
// Road classes and their widths in metres.
const WIDTH = { motorway: 24, trunk: 20, primary: 16, secondary: 13, tertiary: 10, unclassified: 7, residential: 7,
  motorway_link: 8, trunk_link: 8, primary_link: 8, secondary_link: 8, tertiary_link: 7 };

const q = `[out:json][timeout:180];way["highway"~"^(${Object.keys(WIDTH).join('|')})$"](${BOX.s},${BOX.w},${BOX.n},${BOX.e});out geom;`;
let data = null;
for (let tryN = 1; tryN <= 4 && !data; tryN++) {
  const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'stimming-bake/1', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
  if (res.ok) data = await res.json();
  else { console.error(`Overpass ${res.status}; try ${tryN}`); await new Promise(r => setTimeout(r, 20000 * tryN)); }
}
if (!data) throw new Error('Overpass gave no data');

const R = 6371000, lat0 = (BOX.s + BOX.n) / 2, lon0 = (BOX.w + BOX.e) / 2, k = Math.cos(lat0 * Math.PI / 180);
const xy = p => [(p.lon - lon0) * Math.PI / 180 * R * k, (p.lat - lat0) * Math.PI / 180 * R];
// Douglas-Peucker: drops points within tol metres of the line.
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    let far = -1, fd = tol;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L; if (d > fd) { fd = d; far = i; } }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const roads = [];
for (const w of data.elements) {
  if (w.type !== 'way' || !w.geometry) continue;
  const width = WIDTH[w.tags.highway];
  const pts = simplify(w.geometry.map(xy), 2.5).map(([x, y]) => [Math.round(x), Math.round(y)]);
  if (pts.length > 1) roads.push([width, ...pts.flat()]);
}
mkdirSync('albedo/data', { recursive: true });
const out = { id: 'singapore', name: 'Central Singapore', box: BOX, src: '© OpenStreetMap contributors, ODbL', roads };
writeFileSync('albedo/data/singapore.json', JSON.stringify(out));
console.log(`${roads.length} roads, ${roads.reduce((n, r) => n + (r.length - 1) / 2, 0)} points`);
