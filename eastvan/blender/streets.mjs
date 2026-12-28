// Writes the city's streets between the alley and downtown as plain JSON for build.py.
// Run: node eastvan/blender/streets.mjs <out.json>. Metres: x east, y north of the eye.
// The streets are OpenStreetMap's. Trees and lamps stand along them.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const EYE = { lat: 49.27708, lon: -123.06707 }, M_LAT = 111200, M_LON = 111320 * Math.cos(49.28 * Math.PI / 180);
const KINDS = new Set(['residential', 'tertiary', 'secondary', 'primary']), seen = new Set(), out = [];
for (const dir of ['osm', 'east', 'map']) {
  const at = new URL(`../bake/raw/${dir}/`, import.meta.url);
  if (!existsSync(at)) continue;
  for (const n of readdirSync(at).filter(f => f.endsWith('.json')).sort()) for (const e of JSON.parse(readFileSync(new URL(n, at), 'utf8')).elements) {
    const t = e.tags ?? {};
    if (e.type !== 'way' || !e.geometry || !KINDS.has(t.highway) || t.tunnel || seen.has(e.id)) continue;
    seen.add(e.id);
    const line = e.geometry.map(p => [+((p.lon - EYE.lon) * M_LON).toFixed(1), +((p.lat - EYE.lat) * M_LAT).toFixed(1)]);
    const near = Math.min(...line.map(p => Math.hypot(...p))), west = line.some(([x, y]) => x < -300 && Math.abs(y) < 4000);
    if (west && near < 4200) out.push({ id: e.id, main: t.highway !== 'residential', bridge: !!t.bridge, line });
  }
}
out.sort((a, b) => a.id - b.id);
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(`${out.length} streets, ${Math.round(out.reduce((s, { line }) => s + line.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0), 0) / 1000)} km`);
