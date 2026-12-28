// The Drive's lanes, its bus stops and its lights, and the ways of the cars that turn off, turn in or cross. Pure: no three.js here.
// The map gives the streets, the stops and which corners have lights. The seconds and the shares are a guess.
import { lampAt, pen, poseOn } from '../../../shared/trafficsim.js';
import type { Chain, Lamp, Pose, Seg } from '../../../shared/trafficsim.js';
import type { Point } from '../lines.ts';
import { BLOCK, LANES, MORE } from './dims.ts';
import { END, HIGHWAY } from './built.ts';
import { CROSS, HALTS } from './map.ts';

/** The lanes: their z, and 1 to the north or -1 to the south. The outer lane of each way is the second one. */
export const WAYS = [{ z: LANES.inner, dir: 1 }, { z: LANES.outer, dir: 1 }, { z: -LANES.inner, dir: -1 }, { z: -LANES.outer, dir: -1 }] as const;
/** The way round one lane. Its two ends lie past the block, where the traffic has faded out. */
export const ROUND = BLOCK.x1 - BLOCK.x0 + 2 * MORE;
/** The metres along a lane at a place on the Drive, and back. */
export const metres = (dir: 1 | -1, x: number) => (dir > 0 ? x - BLOCK.x0 : BLOCK.x1 - x) + MORE;
/** A bus stops with its front door at the sign: this far behind its bumper. */
const DOOR = 1.24;
/** Where the front of a bus halts, along the lanes to the north and to the south. */
export const HALT = { north: HALTS.filter(h => h[1] > 0).map(([x]) => metres(1, x + DOOR)).sort((a, b) => a - b), south: HALTS.filter(h => h[1] < 0).map(([x]) => metres(-1, x - DOOR)).sort((a, b) => a - b) };

export type Group = 'drive' | 'side';
/** A corner with lights. Cars to the north and to the south wait at these places. from and to are the corner itself. */
export interface Corner { name: string; north: number; south: number; from: number; to: number; green: Record<Group, number>; late: number }
export const LIT: Corner[] = [
  { name: 'highway', north: -7.5, south: 30.7, from: -4, to: 28, green: { drive: 40, side: 16 }, late: 8 },
  { name: 'sixth', north: 147.3, south: 171.2, from: 149, to: 169.6, green: { drive: 38, side: 18 }, late: 31 },
  { name: 'fourth', north: 348.4, south: 372.3, from: 350, to: 371, green: { drive: 40, side: 15 }, late: 12 },
  { name: 'third', north: 449.6, south: 472.7, from: 451.4, to: 471.4, green: { drive: 40, side: 16 }, late: 47 },
  { name: 'first', north: 648.5, south: 677.6, from: 650, to: 676.2, green: { drive: 34, side: 26 }, late: 22 },
  { name: 'grant', north: 839.4, south: 874.1, from: 841, to: 872.6, green: { drive: 40, side: 15 }, late: 36 },
  { name: 'charles', north: 1034.1, south: 1056.4, from: 1036, to: 1054.6, green: { drive: 40, side: 15 }, late: 18 },
];
const [HIGH, SIXTH, FOURTH, THIRD, ONE, GRANT, CHARLES] = LIT;
/** The masts on the far side of each corner: the corner, the foot, and the way of the drivers who look at it. */
export const MASTS: { corner: Corner; at: Point; dx: number; dz: number; arm?: number }[] = [
  { corner: HIGH, at: [31.5, 9.1], dx: 1, dz: 0 }, { corner: HIGH, at: [3.2, -9.4], dx: -1, dz: 0 },
  { corner: SIXTH, at: [170.4, 9.1], dx: 1, dz: 0 }, { corner: SIXTH, at: [149.6, -9.1], dx: -1, dz: 0 },
  { corner: SIXTH, at: [163.9, 13], dx: 0, dz: 1 }, { corner: SIXTH, at: [153.9, -13], dx: 0, dz: -1 },
  // East 4th comes from the west alone here.
  { corner: FOURTH, at: [371.2, 9.1], dx: 1, dz: 0 }, { corner: FOURTH, at: [348.7, -9.1], dx: -1, dz: 0 }, { corner: FOURTH, at: [363.6, 9.6], dx: 0, dz: 1 },
  { corner: THIRD, at: [472.8, 9.1], dx: 1, dz: 0 }, { corner: THIRD, at: [450.5, -9.1], dx: -1, dz: 0 }, { corner: THIRD, at: [465.9, 13], dx: 0, dz: 1 }, { corner: THIRD, at: [455.5, -13], dx: 0, dz: -1 },
  // East 1st is wide, so its masts have arms too: arm is the way to its middle.
  { corner: ONE, at: [678, 8.6], dx: 1, dz: 0 }, { corner: ONE, at: [649, -8.9], dx: -1, dz: 0 }, { corner: ONE, at: [671, 13.6], dx: 0, dz: 1, arm: -1 }, { corner: ONE, at: [654.4, -15.6], dx: 0, dz: -1, arm: 1 },
  // Grant meets the Drive at two places.
  { corner: GRANT, at: [873.2, 8.6], dx: 1, dz: 0 }, { corner: GRANT, at: [839.2, -8.6], dx: -1, dz: 0 }, { corner: GRANT, at: [867.4, 9.4], dx: 0, dz: 1 }, { corner: GRANT, at: [849.4, -9.4], dx: 0, dz: -1 },
  { corner: CHARLES, at: [1054, 8.6], dx: 1, dz: 0 }, { corner: CHARLES, at: [1032.1, -8.6], dx: -1, dz: 0 }, { corner: CHARLES, at: [1050.6, 13], dx: 0, dz: 1 }, { corner: CHARLES, at: [1040.4, -13], dx: 0, dz: -1 },
];
const TURNS = ['drive', 'side'] as const;
export const lamp = (c: Corner, group: Group, t: number): Lamp => lampAt({ turns: TURNS, green: c.green, yellow: 3.5, clear: 2 }, group, t + c.late);

/** A way off the Drive, onto it, or over it. lane is the Drive's lane, and at the metres there where the way leaves it or joins it.
 * line is where the front waits. A and B are the names of the roads at its two ends: who is on one follows the others there. */
export interface Side { id: string; kind: 'out' | 'in' | 'over'; chain: Chain; lane: number; at: number; line: number; corner: Corner | null; share: number; a: string; b: string }
/** The ways start and end this far from the middle of the Drive, past the block's edge. */
const FAR = 72, BEND = 5, IN = 2.2, WAIT = 13.8;
/** East 1st has two lanes each way: how far they lie from its middle. Its cars wait before the painted crossings. */
const FIRST = { inner: 1.9, outer: 5.2, wait: 15.4 };
const lit = (x: number) => LIT.find(c => x > c.from && x < c.to) ?? null;
/** The ways of one side street. side is 1 for the east. lie is how far its lane lies from its middle. */
function sides(name: string, x: number, side: 1 | -1, share: number, lie = IN, wait = WAIT): Side[] {
  // To the east the right-hand lane lies at the smaller x.
  const away = x - side * lie, back = x + side * lie, lane = side > 0 ? 1 : 3, dir = WAYS[lane].dir, z = WAYS[lane].z, from = away - dir * BEND, upTo = back + dir * BEND;
  const o = pen(from, z, dir, 0), i = pen(back, side * FAR, 0, -side), corner = lit(x);
  o.bend(1, BEND); o.square(); o.to(side * FAR);
  i.to(z + side * BEND); i.bend(1, BEND); i.square();
  const way = `${name}${side > 0 ? 'East' : 'West'}`;
  return [
    { id: `${way}OutRight`, kind: 'out', chain: o.chain(), lane, at: metres(dir, from), line: Infinity, corner, share, a: '', b: `${way}Away` },
    { id: `${way}InRight`, kind: 'in', chain: i.chain(), lane, at: metres(dir, upTo), line: FAR - wait, corner, share, a: `${way}Back`, b: '' },
  ];
}
/** The way to the right into the highway. It lies at an angle, so its bend is long. */
function highway(): Side {
  const [a, b] = HIGHWAY.slice(1), long = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / long, dz = (b[1] - a[1]) / long, r = 6.5, turn = Math.acos(-dx), z = WAYS[3].z, deep = z - r * (1 - Math.cos(turn));
  // The bend ends on the highway's own line.
  const x = a[0] + (deep - a[1]) / dz * dx + r * Math.sin(turn), p = pen(x, z, -1, 0);
  p.bend(1, r, turn);
  const { segs, at } = p, last: Seg = { s: at.s, x: at.x, z: at.z, dx, dz, long: (-FAR - at.z) / dz, r: 0, turn: 1 };
  return { id: 'highwayOutRight', kind: 'out', chain: { x, z, long: at.s + last.long, segs: [...segs, last] }, lane: 3, at: metres(-1, x), line: Infinity, corner: lit(20), share: 0.1, a: '', b: 'highwayAway' };
}
/** The way over the Drive at a corner with lights. */
function over(name: string, x: number, side: 1 | -1, lie = IN, wait = WAIT): Side {
  const p = pen(x + side * lie, side * FAR, 0, -side), from = side > 0 ? 'East' : 'West';
  p.to(-side * FAR);
  return { id: `${name}Over${from}`, kind: 'over', chain: p.chain(), lane: -1, at: 0, line: FAR - wait, corner: lit(x), share: 0.1, a: `${name}${from}Back`, b: `${name}${from === 'East' ? 'West' : 'East'}Away` };
}
const at = (name: string) => CROSS.find(c => c.name === `East ${name} Avenue`)!, middle = (name: string) => (at(name).west! + at(name).east!) / 2, six = middle('6th'), three = middle('3rd'), two = middle('2nd'), one = middle('1st'), street = (name: string) => CROSS.find(c => c.name === `${name} Street`)!, graveley = street('Graveley').west!, charles = (street('Charles').west! + street('Charles').east!) / 2;
/** All ways of the built part. */
export const SIDES: Side[] = [
  highway(), ...sides('seventh', at('7th').east!, 1, 0.05),
  ...sides('sixth', six, 1, 0.07), ...sides('sixth', six, -1, 0.07), over('sixth', six, 1), over('sixth', six, -1),
  ...sides('fifth', at('5th').east!, 1, 0.05), ...sides('fifth', at('5th').west!, -1, 0.05),
  ...sides('fourth', at('4th').west!, -1, 0.07), ...sides('fourth', at('4th').east!, 1, 0.05),
  ...sides('third', three, 1, 0.07), ...sides('third', three, -1, 0.07), over('third', three, 1), over('third', three, -1),
  ...sides('second', two, 1, 0.05), ...sides('second', two, -1, 0.05),
  ...([1, -1] as const).flatMap(side => [...sides('first', one, side, 0.09, FIRST.outer, FIRST.wait), over('first', one, side, FIRST.outer, FIRST.wait), over('firstInner', one, side, FIRST.inner, FIRST.wait)]),
  ...sides('graveley', graveley, 1, 0.05), ...sides('graveley', graveley, -1, 0.05),
  ...sides('grant', street('Grant').west!, -1, 0.07), ...sides('grant', street('Grant').east!, 1, 0.07), ...sides('kitchener', street('Kitchener').east!, 1, 0.05),
  ...sides('charles', charles, 1, 0.07), ...sides('charles', charles, -1, 0.07), over('charles', charles, 1), over('charles', charles, -1),
  ...sides('william', street('William').east!, 1, 0.05), ...sides('william', street('William').west!, -1, 0.05),
];
/** The part of the Drive with side ways ends here. */
export const BUILT = END;

/** The point and the heading at s metres along a lane of the Drive. */
export function onLane(lane: number, s: number, out: Pose): Pose {
  const { z, dir } = WAYS[lane], u = s - MORE;
  return Object.assign(out, { x: dir > 0 ? BLOCK.x0 + u : BLOCK.x1 - u, z, dx: dir, dz: 0 });
}
export { poseOn };
