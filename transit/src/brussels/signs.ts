// Where the signs hang and stand, and what each one shows. Pure: no three.js here.
// Their kinds follow photographs. No sign has a name, a line number or a logo. The numbers are those of the tracks.
import { nearest, spans } from '../lines.ts';
import type { Point } from '../lines.ts';
import { poseAt } from '../ways.ts';
import { ROUTES } from './buses.ts';
import { CANOPY, canopies, CLIMB, DECK, DEEP, HALL, STAIRS, STREET, UPS } from './dims.ts';
import { clear, POSTS } from './lamps.ts';
import { HALTS, PLATFORMS, ROADS } from './map.ts';
import { HOLDERS } from './tramwires.ts';
import { SPANS } from './wires.ts';
import { ZEBRAS } from './zebras.ts';

/** What a board shows, from left to right as its reader sees it. A number is written out. */
export type Mark = 'left' | 'right' | 'up' | 'down' | 'train' | 'tram' | 'bus' | 'stairs' | number;
/** A board: its middle, the way that it looks, its size, and its marks. both shows the other marks on its back. hang is the ceiling that its rods reach. */
export interface Board { x: number; y: number; z: number; dx: number; dz: number; wide: number; high: number; marks: Mark[]; back?: Mark[]; hang: number }
/** The two tracks of a platform. The first one lies on the side of lower z. */
const pair = (i: number) => PLATFORMS[i].tracks.split(', ').map(Number) as [number, number];
const roofs = canopies(), owner = (l: readonly Point[]) => PLATFORMS.findIndex(p => nearest(p.line, l[0]).d < 0.6 && p.line.some(q => l.some(r => r[0] === q[0] && r[1] === q[1])));
const mid = (l: readonly Point[], x: number) => { const s = spans(l, x)[0]; return s && s[1] - s[0] > 2.4 ? (s[0] + s[1]) / 2 : null; };
// A reader of a board that looks to the right of the block has the higher track on the left.
const east = ([a, b]: [number, number]): Mark[] => ['left', b, a, 'right'], west = ([a, b]: [number, number]): Mark[] => ['left', a, b, 'right'];
/** The boards over the platforms: one on the end of each roof, and two under it. */
const platforms: Board[] = roofs.flatMap(l => {
  const i = owner(l);
  if (i < 0) return [];
  const n = pair(i), z = mid(l, CANOPY.end - 0.2), edge = spans(l, CANOPY.end - 0.2)[0], ends: Board[] = z === null ? [] : [{ x: CANOPY.end + 0.06, y: CANOPY.y + 0.05, z, dx: 1, dz: 0, wide: Math.min(3.4, (edge[1] - edge[0]) * 0.75), high: 0.7, marks: east(n), hang: 0 }];
  return [...ends, ...[-52, -37.5].flatMap((x): Board[] => { const w = mid(l, x); return w === null ? [] : [{ x, y: DECK.platform + 3.05, z: w, dx: 1, dz: 0, wide: 2.5, high: 0.52, marks: east(n), back: west(n), hang: CANOPY.y }]; })];
});
/** Over each stair of the hall: the numbers of the tracks up there. On the platform the other way: what lies below. */
const stairs: Board[] = UPS.flatMap(({ i, z }): Board[] => {
  const n = pair(i);
  return [
    { x: CLIMB.foot - 0.5, y: STREET.walk + 3.1, z, dx: -1, dz: 0, wide: 2.6, high: 0.6, marks: ['up', 'train', n[0], n[1]], hang: DECK.ceiling },
    { x: CLIMB.top + 1.1, y: DECK.platform + 2.75, z, dx: 1, dz: 0, wide: 2.3, high: 0.5, marks: ['down', 'stairs', 'tram', 'bus'], hang: CANOPY.y },
  ];
});
const { street, upper } = STAIRS;
/** In the hall under the street, over the metro's platforms, and beside the covered street. */
const below: Board[] = [
  { x: upper.x, y: HALL + 3, z: upper.z0 + 0.8, dx: 0, dz: 1, wide: 3, high: 0.6, marks: ['down', 'train', 'tram'], hang: STREET.under },
  { x: street.x, y: HALL + 3, z: street.z1 + 0.9, dx: 0, dz: 1, wide: 2.6, high: 0.6, marks: ['up', 'stairs', 'bus'], hang: STREET.under },
  { x: -17, y: HALL + 3, z: 34, dx: 0, dz: -1, wide: 3, high: 0.6, marks: ['up', 'train', 'tram'], back: ['down', 'tram', 'train'], hang: STREET.under },
  ...(['upper', 'lower'] as const).flatMap(level => [-30, -6, 30, 46].map((z): Board => ({ x: -17, y: DEEP[level] + 2.75, z, dx: 0, dz: 1, wide: 2.8, high: 0.46, marks: ['left', 'train', 'tram', 'right'], back: ['left', 'tram', 'train', 'right'], hang: level === 'upper' ? HALL - 0.9 : DEEP.upper - 2.3 }))),
  ...[-52, 4].map((z): Board => ({ x: -34.6, y: STREET.walk + 3, z, dx: 0, dz: 1, wide: 2.4, high: 0.55, marks: ['left', 'train', 'bus', 'right'], back: ['left', 'bus', 'train', 'right'], hang: DECK.ceiling })),
];
export const BOARDS: Board[] = [...platforms, ...stairs, ...below];

/** A dark screen with lines of light: its middle, the way that it looks, and its size. rows is the count of its lines. */
export interface Screen { x: number; y: number; z: number; dx: number; dz: number; wide: number; high: number; rows: number; hang: number }
export const SCREENS: Screen[] = [
  // The big board of the hall, to be read from both sides.
  ...[1, -1].map((dx): Screen => ({ x: -46 + dx * 0.12, y: STREET.walk + 3.1, z: -44, dx, dz: 0, wide: 5.6, high: 1.5, rows: 9, hang: DECK.ceiling })),
  ...roofs.flatMap(l => { const z = mid(l, -44.6); return z === null ? [] : [1, -1].map((dx): Screen => ({ x: -44.6 + dx * 0.09, y: DECK.platform + 2.95, z, dx, dz: 0, wide: 1.5, high: 0.75, rows: 4, hang: CANOPY.y })); }),
  ...[-20, 12].map((x): Screen => ({ x, y: HALL + 3.1, z: 47, dx: 0, dz: 1, wide: 1.8, high: 0.9, rows: 5, hang: STREET.under })),
];

/** A sign on a post beside a road: what it shows, its foot, and the way that it looks. */
export interface RoadSign { kind: 'crossing' | 'closed' | 'stop'; x: number; z: number; dx: number; dz: number }
const free = (p: Point) => clear(p, 0.3) && [...POSTS.map((q): Point => [q.x, q.z]), ...SPANS.flatMap(s => [s.front, s.back]), ...HOLDERS.flatMap(h => h.poles)].every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.8);
/** The first free place near a point: a little on along u, or a little out along v. */
function near([x, z]: Point, u: Point, v: Point): Point | null {
  for (const s of [0, 0.5, 1, 1.5, 2, 3]) for (const d of [0.6, 0.9, 1.3, 1.8]) { const p: Point = [x + u[0] * s + v[0] * d, z + u[1] * s + v[1] * d]; if (free(p)) return p; }
  return null;
}
/** True where cars pass a point that way. */
const driven = (p: Point, h: Point) => ROADS.some(({ line, both }) => line.some((b, i) => { if (!i) return false; const a = line[i - 1], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dot = ((b[0] - a[0]) * h[0] + (b[1] - a[1]) * h[1]) / long; return nearest([a, b], p).d < 9 && (dot > 0.7 || both && dot < -0.7); }));
/** The blue sign before each crossing, on the right of those who drive there. */
const crossings = ZEBRAS.slice(8).flatMap(({ a, b, half }) => ([[a, b], [b, a]] as const).flatMap(([p, q]): RoadSign[] => {
  const long = Math.hypot(p[0] - q[0], p[1] - q[1]), r: Point = [(p[0] - q[0]) / long, (p[1] - q[1]) / long], h: Point = [r[1], -r[0]];
  if (!driven([p[0] - r[0] * 4, p[1] - r[1] * 4], h)) return [];
  const at = near([p[0] - h[0] * (half + 1.1), p[1] - h[1] * (half + 1.1)], [-h[0], -h[1]], r);
  return at ? [{ kind: 'crossing', x: at[0], z: at[1], dx: -h[0], dz: -h[1] }] : [];
}));
/** Where cars may not go on: the covered street, seen from the avenue. */
const closed = ([[-26.4, 40], [-5.6, 41]] as Point[]).flatMap((p): RoadSign[] => { const at = near(p, [0, -1], [0, 0]); return at ? [{ kind: 'closed', x: at[0], z: at[1], dx: 0, dz: 1 }] : []; });
/** The poles of the stops of the buses and the trams. */
const stops = [
  ...ROUTES.filter(r => ['covered south', 'covered middle', 'covered to town', 'town to west', 'town to hotel', 'hotel to town'].includes(r.id)).flatMap((r): RoadSign[] => {
    const p = { x: 0, z: 0, dx: 1, dz: 0 };
    poseAt(r, r.halt - 0.4, p);
    const at = near([p.x - p.dz * 1.6, p.z + p.dx * 1.6], [-p.dx, -p.dz], [-p.dz, p.dx]);
    return at ? [{ kind: 'stop', x: at[0], z: at[1], dx: -p.dx, dz: -p.dz }] : [];
  }),
  ...HALTS.flatMap(l => [10, -30].flatMap((z): RoadSign[] => { const s = spans(l.map(([x, w]): Point => [w, x]), z)[0]; return s ? [{ kind: 'stop', x: (s[0] + s[1]) / 2, z, dx: 0, dz: 1 }] : []; })),
];
export const ROAD_SIGNS: RoadSign[] = [...crossings, ...closed, ...stops];
/** The height of the foot of a road sign. */
export const footOf = ({ x, z }: RoadSign) => HALTS.some(l => spans(l.map(([u, w]): Point => [w, u]), z).some(([a, b]) => x > a && x < b)) ? STREET.halt : STREET.walk;
