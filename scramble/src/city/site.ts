// One baked junction: scramble/sites/<id>.json, made by scramble/bake/bake.mjs.
// Data: © OpenStreetMap contributors, ODbL.

// Each list holds flat coordinates in units of `unit` metres: x east, z south.
export interface Site {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  // Half the side of the baked square, in metres.
  r: number;
  unit: number;
  src: string;
  // [width, x0, z0, x1, z1, ...]
  roads: number[][];
  // [walk (1) or road (0), x0, z0, ...], a closed ring.
  areas: number[][];
  // [x0, z0, x1, z1, ...]: the centre line of one zebra crossing.
  cross: number[][];
  rails: number[][];
  // [height or 0, x0, z0, ...], a closed ring.
  blds: number[][];
}

// The sites where traffic keeps right; the others keep left.
const RIGHT = new Set(['ximen', 'antwerp', 'brussels', 'ghent', 'liege']);
// The side drivers keep to: 1 for the left, -1 for the right.
export const keepSide = (site: Site) => RIGHT.has(site.id) ? -1 : 1;

export async function loadSite(id: string): Promise<Site> {
  const res = await fetch(`./sites/${id}.json`);
  if (!res.ok) throw new Error(`Site ${id}: ${res.status}`);
  return await res.json() as Site;
}
