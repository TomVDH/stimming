// The ways of the cars: two lanes each way in the road tunnel, the streets on the city square, and one round on each floor of the car park.
// Cars keep right. The streets are those of today, so the finished square may have fewer. Pure: no three.js here.
import { beside } from '../lines.ts';
import type { Point } from '../lines.ts';
import { PARK, roadY, smooth, STREET } from './dims.ts';
import { TANGENT } from './map.ts';
import type { Stop } from '../sight.ts';
import { spotsOn } from '../ways.ts';
import type { Spots } from '../ways.ts';

export type Group = 'west' | 'north' | 'east';
/** One way: its points, its top speed and how the road bends it, its height at x, where it waits for the lights, and where it gives way.
 * share is how many of a hundred cars of its place take it. round: it ends where it starts. */
export interface Lane extends Spots { id: string; place: 'tunnel' | 'square' | 'park' | 'cycle'; share: number; top: number; y: (x: number) => number; light?: { group: Group; at: number }; gives: Stop[]; round: boolean }
/** Metres from the middle of a road to the middle of its lane. */
const HALF = 1.75;
const flat = () => STREET.road;
type Make = Partial<Pick<Lane, 'y' | 'gives' | 'light' | 'round'>>;
/** Makes a lane from the line of its middle. */
export function lane(id: string, place: Lane['place'], share: number, top: number, line: readonly Point[], more: Make = {}): Lane {
  return { id, place, share, ...spotsOn(line), top, y: flat, gives: [], round: false, ...more };
}
/** The length on a line that lies nearest to a point. */
function at({ spots, long }: Lane, [x, z]: Point): number {
  let best = 0, d = Infinity;
  for (let s = 0; s <= long; s++) { const e = Math.hypot(spots[2 * s] - x, spots[2 * s + 1] - z); if (e < d) { d = e; best = s; } }
  return best;
}
const right = (line: readonly Point[], off = HALF) => smooth(beside(line, off)), back = (line: readonly Point[]) => [...line].reverse();

// The road tunnel. The first road goes to the left end, and the second one to the right end.
const TUNNEL = 13.9, under: Lane[] = TANGENT.flatMap((line, i) => [-1.65, 1.65].map((off, k) => lane(`tunnel${i}${k}`, 'tunnel', 25, TUNNEL, smooth(beside(i ? line : back(line), off)), { y: roadY })));

// The streets by the middle of the road, from the map (ROADS in map.ts), joined into lines.
const IN: Point[] = [[-170, -68.6], [-137.4, -75], [-120.8, -78.2], [-109.8, -80.6]], OUT: Point[] = [[-101.5, -86.7], [-116.5, -86.3], [-127.3, -84.2], [-137.9, -82.1], [-172, -76.9]];
const NORTH: Point[] = [[-101.5, -86.7], [-86.7, -95.5], [-81.1, -99.6], [-77, -103.6], [-73.4, -108.3], [-70.2, -113], [-68.1, -116.5], [-66.2, -120.6], [-65, -124.5], [-64.4, -129.6], [-64.5, -137.4], [-67.5, -244.6], [-67.9, -264]];
const SQUARE: Point[] = [[-101.5, -84.6], [-85.7, -82.4], [-70.2, -82], [-62.1, -80.3], [-54.2, -81.5], [-50.3, -84.1], [-46.7, -88]], AWAY: Point[] = [[-44.5, -90.8], [-42.8, -92.6], [-40.4, -95.4], [-33, -103.5], [-14.8, -122.8], [146.2, -264.7]];
const STATION: Point[] = [[186, -84.4], [178.6, -84.4], [172.7, -88.8], [167, -93.3], [134, -93], [45.1, -92.5], [2.5, -92.1], [-2.3, -90.9], [-11.6, -88.6]], SHORT: Point[] = [[-13.3, -96.7], [-13.9, -108.5], [-14.2, -114.9]];
const TOWN = 8.6, WEST: Point = [-119, -77], EAST: Point = [-79, -84], TOP: Point = [-72, -112.5];
const city = [
  lane('in to the north', 'square', 24, TOWN, smooth([...beside(IN, 0), [-99, -84.6], ...beside(NORTH.slice(2), HALF)])),
  lane('north to out', 'square', 24, TOWN, smooth([...beside(back(NORTH).slice(0, -1), HALF), ...beside(OUT.slice(1), 0)])),
  lane('in to the station street', 'square', 22, TOWN, smooth([...beside(IN, 0), ...beside(SQUARE.slice(1), HALF), ...beside(AWAY, HALF)])),
  lane('station to out', 'square', 16, TOWN, smooth([...beside(STATION, HALF), [-34, -89.7], ...beside(back(SQUARE).slice(1, -1), HALF), ...beside(OUT.slice(1), 0)])),
  lane('station to the station street', 'square', 14, TOWN, smooth([...beside(STATION.slice(0, -2), HALF), [-3, -92.9], [-7.5, -93.6], [-10.6, -96], [-12, -99.5], [-12.3, -108.5], [-12, -114.9], [-10.8, -120.5], [-6.8, -127.6], [2.4, -135.6], ...beside(AWAY.slice(4), HALF).slice(1)])),
];
const light = (l: Lane, group: Group, p: Point) => { l.light = { group, at: at(l, p) }; };
light(city[0], 'west', WEST); light(city[2], 'west', WEST); light(city[1], 'north', TOP); light(city[3], 'east', EAST);
// Who comes from the station crosses those who drive to the station street, and gives way.
city[3].gives.push({ key: 'cross', s: at(city[3], [-37, -89.7]), clear: 17 });
city[4].gives.push({ key: 'join', s: at(city[4], [-12.3, -111]), clear: 22 });
/** The traffic lights: where each stands, beside its stop line. */
export const LIGHTS: { group: Group; at: Point; turn: number }[] = [
  { group: 'west', at: [-118, -73.4], turn: Math.PI }, { group: 'north', at: [-76.6, -112.6], turn: -Math.PI * 0.3 }, { group: 'east', at: [-80, -87.8], turn: 0 },
];

/** The two aisles of a floor in the car park, and where cars turn from one to the other. */
export const AISLES = { z0: 76.8, z1: 93.3, x0: -127, x1: 67 };
const { z0, z1, x0, x1 } = AISLES, R = 4;
const corner = (x: number, z: number, a: number): Point[] => Array.from({ length: 7 }, (_, i) => { const t = a + Math.PI / 2 * i / 6; return [x + R * Math.cos(t), z + R * Math.sin(t)]; });
// Round to the right: along the back aisle to the right end, and along the front one back.
const ring: Point[] = [[0, z0], ...corner(x1 - R, z0 + R, -Math.PI / 2), ...corner(x1 - R, z1 - R, 0), ...corner(x0 + R, z1 - R, Math.PI / 2), ...corner(x0 + R, z0 + R, Math.PI), [0, z0]];
const floors = PARK.floors.map((y, i) => lane(`floor ${i + 1}`, 'park', 33, 3.6, ring, { y: () => y + 0.01, round: true }));

export const LANES: Lane[] = [...under, ...city, ...floors];
