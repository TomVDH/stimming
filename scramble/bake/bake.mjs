// Bakes one junction from OpenStreetMap into scramble/sites/<id>.json.
// Run: node scramble/bake/bake.mjs <id> [<id> ...]
// Run: node scramble/bake/bake.mjs --cache <overpass.json> <id>
// The toy never calls OSM; it reads the baked file only.
// Data: © OpenStreetMap contributors, ODbL. The baked files keep that licence.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'sites');
const URL = process.env.OVERPASS || 'https://maps.mail.ru/osm/tools/overpass/api/interpreter';
// Half the side of the baked square, in metres.
const R = 340;

// The eight junctions Tom picked on 2026-12-06: four Asian, four Belgian.
export const SITES = {
  ginza: { name: 'Ginza', city: 'Tokyo', lat: 35.672529, lon: 139.763245 },
  shibuya: { name: 'Shibuya', city: 'Tokyo', lat: 35.6595, lon: 139.7005 },
  causeway: { name: 'Causeway Bay', city: 'Hong Kong', lat: 22.280155, lon: 114.184685 },
  ximen: { name: 'Ximending', city: 'Taipei', lat: 25.042435, lon: 121.507496 },
  antwerp: { name: 'Keyserlei', city: 'Antwerp', lat: 51.217979, lon: 4.415356 },
  // De Brouckère is a pedestrian zone now; Flagey replaced it (Tom, 2026-12-06).
  brussels: { name: 'Flagey', city: 'Brussels', lat: 50.827607, lon: 4.373539 },
  // Moved onto the tram junction at Zuid; the sheet's point lay beside the Zuid building.
  ghent: { name: 'Zuid', city: 'Ghent', lat: 51.048448, lon: 3.731586 },
  liege: { name: 'Saint-Lambert', city: 'Liège', lat: 50.645645, lon: 5.572592 },
};

// Road width in metres by class, when the way has no lanes or width tag.
const WIDTH = { motorway: 22, trunk: 20, primary: 18, secondary: 15, tertiary: 12, unclassified: 8, residential: 7, living_street: 6, service: 5, pedestrian: 8 };
// Ways no car drives: a pedestrian street is a walk, not a road.
const FOOT = new Set(['footway', 'path', 'steps', 'cycleway', 'corridor', 'elevator', 'bridleway', 'track', 'pedestrian']);
const RAIL = new Set(['tram', 'rail', 'light_rail']);
const DUAL = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);

const underground = (t) => t.tunnel === 'yes' || t.indoor === 'yes' || t.location === 'underground' || /^-/.test(t.layer ?? '');
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

// Douglas-Peucker on [x, z] points; tolerance in metres.
function simplify(p, tol) {
  if (p.length < 3) return p;
  let best = 0, at = 0;
  const [ax, az] = p[0], [bx, bz] = p[p.length - 1];
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((p[i][0] - ax) * dz - (p[i][1] - az) * dx) / L;
    if (d > best) { best = d; at = i; }
  }
  if (best <= tol) return [p[0], p[p.length - 1]];
  return [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)];
}

// A closed ring: simplify each half, so the ends never meet in one line.
function simplifyRing(p, tol) {
  const ring = p.slice(0, -1);
  if (ring.length < 4) return ring;
  const m = ring.length >> 1;
  return [...simplify(ring.slice(0, m + 1), tol).slice(0, -1), ...simplify([...ring.slice(m), ring[0]], tol).slice(0, -1)];
}

async function fetchSite(s) {
  const dl = R / 111320, dn = R / (111320 * Math.cos(s.lat * Math.PI / 180));
  const bb = `${s.lat - dl},${s.lon - dn},${s.lat + dl},${s.lon + dn}`;
  const q = `[out:json][timeout:120];(way(${bb})[highway];way(${bb})[building];way(${bb})[railway];way(${bb})["area:highway"];node(${bb})[highway=crossing];);out geom tags;`;
  for (let i = 0; i < 5; i++) {
    const res = await fetch(URL, { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'osm-bake/1.0' } });
    if (res.ok) return res.json();
    console.log(`  ${res.status}, retry`);
    await new Promise(r => setTimeout(r, 5000 * 2 ** i));
  }
  throw new Error('Overpass failed');
}

export function bake(id, s, osm) {
  const k = Math.cos(s.lat * Math.PI / 180);
  // x points east, z points south, as in three.js with north up.
  const xz = (g) => g.map(p => [(p.lon - s.lon) * 111320 * k, -(p.lat - s.lat) * 111320]);
  const inside = (pts) => pts.some(([x, z]) => Math.abs(x) < R && Math.abs(z) < R);
  // Decimetres keep the file small and exact enough.
  const flat = (pts) => pts.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
  const site = { id, name: s.name, city: s.city, lat: s.lat, lon: s.lon, r: R, unit: 0.1,
    src: '© OpenStreetMap contributors, ODbL', roads: [], areas: [], cross: [], rails: [], blds: [] };
  for (const e of osm.elements) {
    if (e.type !== 'way' || !e.geometry) continue;
    const t = e.tags ?? {};
    const pts = xz(e.geometry);
    if (!inside(pts) || underground(t)) continue;
    if (t.building) {
      if (t.building === 'roof') continue;
      // Height in metres; 0 means unknown, and the toy guesses.
      const h = num(t.height) || (num(t['building:levels']) ? num(t['building:levels']) * 3.4 + 1 : 0);
      site.blds.push([Math.round(h * 10), ...flat(simplifyRing(pts, 0.4))]);
    } else if (t['area:highway']) {
      const walk = FOOT.has(t['area:highway']) || t['area:highway'] === 'pedestrian' ? 1 : 0;
      site.areas.push([walk, ...flat(simplifyRing(pts, 0.3))]);
    } else if (t.railway && RAIL.has(t.railway)) {
      if (t.railway === 'rail' && t.bridge !== 'yes' && t.layer == null) site.rails.push(flat(simplify(pts, 0.3)));
      else if (t.railway !== 'rail') site.rails.push(flat(simplify(pts, 0.3)));
    } else if (t.highway) {
      if (t.footway === 'crossing' || (t.highway === 'footway' && t.crossing)) {
        site.cross.push(flat(simplify(pts, 0.3)));
      } else if (!FOOT.has(t.highway) && t.area !== 'yes' && t.bridge !== 'yes') {
        const cls = t.highway.replace('_link', '');
        let w = num(t.width) || (num(t.lanes) ? num(t.lanes) * 3.2 + 1 : WIDTH[cls] ?? 6);
        // One half of a dual road widens to close the gap to its twin.
        if (t.oneway === 'yes' && DUAL.has(cls)) w += 2.4;
        site.roads.push([Math.round(w * 10), ...flat(simplify(pts, 0.3))]);
      }
    }
  }
  zebraNodes(site, osm.elements.filter(e => e.type === 'node' && e.tags?.highway === 'crossing').map(e => ({ t: e.tags, p: xz([e])[0] })));
  return site;
}

// Crossing ways already on the site cover a node this near, in metres.
const NODE_NEAR = 4;
// Some cities map a zebra as one node on the road; it becomes a line across the road there.
function zebraNodes(site, nodes) {
  const u = site.unit, lines = site.cross.map(c => { const p = []; for (let i = 0; i + 1 < c.length; i += 2) p.push([c[i] * u, c[i + 1] * u]); return p; });
  const segDist = (p, a, b) => {
    const ex = b[0] - a[0], ez = b[1] - a[1], L = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L));
    return { d: Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ez * t), tx: ex / Math.sqrt(L), tz: ez / Math.sqrt(L) };
  };
  for (const { t, p } of nodes) {
    // An unmarked crossing has no paint.
    if (t.crossing === 'unmarked' || t['crossing:markings'] === 'no') continue;
    if (Math.abs(p[0]) > R || Math.abs(p[1]) > R) continue;
    if (lines.some(l => l.some((a, i) => i + 1 < l.length && segDist(p, a, l[i + 1]).d < NODE_NEAR))) continue;
    // The road under the node gives the zebra's heading and length.
    let best = null;
    for (const r of site.roads) for (let i = 1; i + 3 < r.length; i += 2) {
      const q = segDist(p, [r[i] * u, r[i + 1] * u], [r[i + 2] * u, r[i + 3] * u]);
      if (!best || q.d < best.d) best = { ...q, w: r[0] * u };
    }
    if (!best || best.d > best.w / 2) continue;
    const h = best.w / 2 + 1, nx = -best.tz, nz = best.tx;
    site.cross.push([Math.round((p[0] - nx * h) * 10), Math.round((p[1] - nz * h) * 10), Math.round((p[0] + nx * h) * 10), Math.round((p[1] + nz * h) * 10)]);
  }
}

const args = process.argv.slice(2);
const ci = args.indexOf('--cache');
const cache = ci >= 0 ? args.splice(ci, 2)[1] : null;
mkdirSync(out, { recursive: true });
for (const id of args) {
  const s = SITES[id];
  if (!s) { console.error(`Unknown site ${id}`); process.exitCode = 1; continue; }
  console.log(`${id}: ${cache ? 'cache' : 'fetch'}`);
  const osm = cache ? JSON.parse(readFileSync(cache, 'utf8')) : await fetchSite(s);
  const site = bake(id, s, osm);
  const text = JSON.stringify(site);
  writeFileSync(join(out, `${id}.json`), text + '\n');
  console.log(`  ${site.roads.length} roads, ${site.areas.length} areas, ${site.cross.length} crossings, ${site.rails.length} rails, ${site.blds.length} buildings, ${(text.length / 1024).toFixed(0)} KB`);
}
