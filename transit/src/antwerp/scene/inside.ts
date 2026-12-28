// The hall under the dome: its floor, the round ceilings of its arms, the wide stair up to the tracks, and the wall with the great clock between it and the train hall.
import { CylinderGeometry } from 'three';
import { faces } from '../../shapes.ts';
import { CROSS, DOME, HALL, HOUSE, LEVELS, NORTH_GLASS as FAN, STAIR, VAULT } from '../dims.ts';
import { spoke } from './building.ts';
import { PARTS } from './grey.ts';
import { block, glass, hole, NORTH, rail, ring, SOUTH, wall } from './stone.ts';
import type { Face } from './stone.ts';

const { square, north, south, west, east } = CROSS, up = LEVELS.up.platform;
/** A round ceiling from one end to the other, seen from below. along is the axis that it runs on. */
function barrel(along: 'x' | 'z', a: number, b: number, mid: number, r: number, spring: number, tone: 'white' | 'glass', n = 16) {
  const p = (t: number, s: number) => { const u = mid - Math.cos(t) * r, y = spring + Math.sin(t) * r; return along === 'x' ? [s, y, u] : [u, y, s]; };
  const quads = Array.from({ length: n }, (_, i) => { const [t, v] = [Math.PI * i / n, Math.PI * (i + 1) / n]; return [p(t, a), p(v, a), p(v, b), p(t, b)]; });
  PARTS.add(faces([...quads, ...quads.map(q => [...q].reverse())]), tone);
}
/** Builds the floor, the ceilings and the stair. */
function rooms() {
  PARTS.slab('floor', north.a, south.b, 0, 0.06, square.c, square.d, []);
  for (const [h, a, b] of [[west, square.d, 23.4], [east, -44.2, square.c]] as const) PARTS.box('floor', h.a, h.b, 0, 0.06, a, b);
  const { spring, r } = VAULT, { x, z } = DOME;
  barrel('x', north.a, square.a, z, r, spring, 'white');
  barrel('z', square.d, 22.8, x, r, spring, 'white');
  barrel('z', -43.6, square.c, x, r, spring, 'white');
  // The south arm leads up to the tracks. Its floor lies as high as they do.
  const { foot, head, half, steps } = STAIR, run = (head - foot) / steps;
  PARTS.box('floor', head, HALL.x0, up - 0.9, up, south.c, south.d);
  for (let i = 0; i < steps; i++) PARTS.box('pale', foot + i * run, head + 0.05, up * i / steps, up * (i + 1) / steps, z - half, z + half);
  for (const s of [-1, 1]) {
    const w = z + s * (half + 0.35), quad: [number, number][] = [[foot, 0], [head, up - 0.2], [head, up + 1.05], [foot, 1.2]];
    PARTS.prism('pale', quad, 'z', w - 0.3, w + 0.3);
  }
  const g: Face = { x: head, z, turn: NORTH };
  rail(g, -10.8, -half - 0.6, up, 0.1); rail(g, half + 0.6, 10.8, up, 0.1);
}
/** The wall at the heads of the tracks, seen from both sides: a door, rows of windows, the clock over it, and two side houses. */
function clock() {
  const x = HALL.x0, z = HALL.mid, f: Face = { x, z, turn: SOUTH }, w = 11.6, top = 18.4;
  const doors = [-8.6, -6.3, 6.3, 8.6], arches = [-8.9, -6.6, -4.3, 4.3, 6.6, 8.9];
  wall(f, 'wall', [[-w, up], [w, up], [w, top], [-w, top]], [hole(0, 3.6, up, up + 6.4, true), ...doors.map(u => hole(u, 1.7, up, up + 4.4, false)), ...arches.map(u => hole(u, 1.7, 12, 16.4, true))], -1.2, 0);
  PARTS.known('wall', null, [{ lo: [x - 1.2, up + 6.4, z - w], hi: [x, top, z + w] }]);
  for (const [y, t, n] of [[10.9, 0.5, 0.5], [17.6, 0.6, 0.7]]) block(f, 'pale', -w, w, y, y + t, 0, n);
  PARTS.into('pane', () => { for (const u of arches) glass(f, u, 1.7, 12, 16.4, true, -0.6, 'glass'); });
  rail(f, -w, -3.2, top, 0.2); rail(f, 3.2, w, top, 0.2);
  for (const u of [-10, -7.45, -5.1, 5.1, 7.45, 10]) for (const [a, b] of [[up, 10.9], [12, 15.6]]) PARTS.into('wire', () => PARTS.add(new CylinderGeometry(0.28, 0.3, b - a, 8).translate(u, (a + b) / 2, 0.45).rotateY(f.turn).translate(f.x, 0, f.z), 'white'));
  // The house of the clock: two pairs of columns, the arms of the city as a plain shield, the clock, and a round gable.
  for (const s of [-1, 1]) { block(f, 'pale', s * 2.55 - 0.55, s * 2.55 + 0.55, up, 24, 0, 0.8); for (const u of [2.2, 2.95]) PARTS.add(new CylinderGeometry(0.27, 0.3, 5, 8).translate(s * u, up + 2.7, 1.1).rotateY(f.turn).translate(f.x, 0, f.z), 'white'); }
  block(f, 'pale', -3.1, 3.1, 10.9, 11.6, 0, 1.4);
  block(f, 'wall', -2, 2, 11.6, 21.5, -0.6, 0.5);
  block(f, 'white', -1.5, 1.5, 14.8, 17, 0.5, 0.75);
  ring(f, 'pale', 0, 21.5, 2.2, 3.3, -0.4, 0.9, 12);
  PARTS.add(new CylinderGeometry(1.55, 1.55, 0.5, 24).rotateX(Math.PI / 2).translate(0, 21, 0.75).rotateY(f.turn).translate(f.x, 0, f.z), 'white');
  PARTS.into('wire', () => { block(f, 'black', -0.07, 0.07, 21, 22.3, 1, 1.06); block(f, 'black', -0.75, 0, 20.93, 21.07, 1, 1.06); });
  PARTS.add(new CylinderGeometry(0.1, 0.8, 1.6, 8).translate(0, 25.6, 0.2).rotateY(f.turn).translate(f.x, 0, f.z), 'pale');
  // A side house on each side, with a pediment, and plain stone up to the wings.
  for (const s of [-1, 1]) {
    const g: Face = { ...f, z: z - s * (w + 3.4) };
    wall(g, 'wall', [[-3.4, up], [3.4, up], [3.4, 23.6], [-3.4, 23.6]], [hole(0, 3, up, up + 5, false), hole(0, 2.6, 12, 16.4, true)], -1.2, 0.5);
    wall(g, 'pale', [[-3.7, 23.6], [3.7, 23.6], [0, 26]], [], -0.6, 0.8);
    glass(g, 0, 2.6, 19.4, 22.6, true, 0.55);
    for (const y of [10.9, 17.6]) block(g, 'pale', -3.6, 3.6, y, y + 0.5, 0.5, 1);
    for (const u of [-2.7, -2, 2, 2.7]) for (const [a, b] of [[up, 10.9], [11.6, 17.6]]) PARTS.into('wire', () => PARTS.add(new CylinderGeometry(0.26, 0.28, b - a, 8).translate(u, (a + b) / 2, 1).rotateY(g.turn).translate(g.x, 0, g.z), 'white'));
  }
}
/** The glass between the building and the train hall: a wide fan over the stone wall, and the glass roof of the south arm. */
function fan() {
  const { y, outer, inner } = FAN, f: Face = { x: HALL.x0 + 0.3, z: HALL.mid, turn: SOUTH }, lift = HOUSE.court + 0.3;
  const cut = (r: number) => Math.asin((lift - y) / r);
  ring(f, 'steel', 0, y, outer - 0.7, outer, -0.3, 0.3, 32);
  ring(f, 'steel', 0, y, inner - 0.5, inner + 0.2, -0.3, 0.3, 26);
  PARTS.into('pane', () => ring(f, 'glass', 0, y, inner + 0.2, outer - 0.7, -0.05, 0.05, 32));
  PARTS.into('wire', () => { for (let i = 1; i < 26; i++) spoke(f, 0, y, inner + 0.2, outer - 0.6, Math.PI * i / 26, 0.07, 0.05); ring(f, 'white', 0, y, 17.3, 17.5, -0.1, 0.12, 30); });
  // The arm's roof stands out of the court from here to the dome.
  const a = cut(inner), n = 14, p = (i: number, x: number, r = inner) => { const t = a + (Math.PI - 2 * a) * i / n; return [x, y + Math.sin(t) * r, HALL.mid - Math.cos(t) * r]; }, [x0, x1] = [DOME.x + DOME.half, HALL.x0];
  const quads = Array.from({ length: n }, (_, i) => [p(i, x0), p(i + 1, x0), p(i + 1, x1), p(i, x1)]);
  PARTS.into('pane', () => PARTS.add(faces([...quads, ...quads.map(q => [...q].reverse())]), 'glass'));
  for (let k = 0; k < 5; k++) { const x = x0 + 0.4 + (x1 - x0 - 0.8) * k / 4; for (let i = 0; i < n; i++) PARTS.prism('steel', order([p(i, x), p(i + 1, x), p(i + 1, x, inner - 0.35), p(i, x, inner - 0.35)].map(([, h, z]): [number, number] => [z, h])), 'x', x - 0.1, x + 0.1); }
  for (const i of [0, 4, 7, 10, 14]) { const [, h, z] = p(i, 0); PARTS.box('steel', x0, x1, h - 0.12, h + 0.12, z - 0.12, z + 0.12); }
}
/** Turns an outline so that its faces look out. */
export function order(l: [number, number][]): [number, number][] {
  const a = l.reduce((s, [u, y], i) => { const [w, h] = l[(i + 1) % l.length]; return s + u * h - w * y; }, 0);
  return a > 0 ? l : l.reverse();
}
/** Builds the inside of the building. */
export function inside() { rooms(); clock(); fan(); }
