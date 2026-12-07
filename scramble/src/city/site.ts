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

// Hand-placed junctions, where OSM maps too few zebras: the centre and each zebra's two ends, in metres.
// Each end lies on the road; the cut runs on to the kerbs.
// roads: width and points, in metres, that fill a junction box OSM leaves open.
type HandP = [number, number];
export const HAND: Record<string, { centre: HandP; zebras: [HandP, HandP][]; roads?: [number, ...HandP[]][] }> = {
  // Keyserlei crosses the Leien: three carriageways and a tram, OSM with no zebras here.
  antwerp: {
    centre: [-8, -8],
    zebras: [
      // Keyserlei, west and east of the Leien.
      [[-41.8, -21.8], [-44.2, -12.0]],
      [[8.2, -7.7], [6.8, -1.9]],
      // The Leien north, all carriageways; and south, the west carriageway and the tram lane.
      [[-23.6, -25.6], [5.6, -18.4]],
      [[-25.4, -3.3], [-6.6, 3.3]],
    ],
  },
  // Flagey: OSM's zebras on three arms; the north-west one moves out of the junction box.
  brussels: {
    centre: [0.1, -0.3],
    zebras: [
      [[-11.6, -21.6], [-19.2, -15.2]],
      [[13.1, -12.6], [18.0, 1.1]],
      [[16.2, 9.5], [12.0, 14.8]],
      [[-14.2, 25.2], [-23.8, 9.3]],
    ],
  },
  // Zuid: five arms; OSM's four zebras, one more across the south-south-west pair.
  ghent: {
    centre: [-8.6, 3.1],
    zebras: [
      [[-22.8, -10.8], [-9.4, -15.5]],
      [[5.4, -13.0], [12.8, -2.4]],
      [[5.2, 19.8], [16.7, 15.1]],
      [[-28.5, 10.7], [-24.6, 17.2]],
      [[-25.8, 30.4], [-12.6, 25.6]],
    ],
  },
  // Place Notger at Saint-Lambert: OSM's zebras are nodes; its arms stop short of an unmapped box.
  liege: {
    centre: [0, -1],
    zebras: [
      [[-14.7, -8.9], [4.7, -18.6]],
      [[20.9, -8.0], [19.6, 7.7]],
      [[-7.9, 19.4], [-13.7, 17.4]],
    ],
    roads: [
      [10, [-6.6, -1.7], [0, -1], [11.3, -0.9]],
      [10, [4.4, -8.9], [0, -1], [-5.8, 4.3]],
    ],
  },
};

export async function loadSite(id: string): Promise<Site> {
  const res = await fetch(`./sites/${id}.json`);
  if (!res.ok) throw new Error(`Site ${id}: ${res.status}`);
  return await res.json() as Site;
}
