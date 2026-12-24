// The steel that stands still: the columns, the round girders, the beams with their tracks, the lamp arms and the motors.
import { type BufferGeometry, CylinderGeometry } from 'three';
import { bare, painted, weld } from '../scene/steel.ts';
import { CUT, EDGE, HOLE, LEVELS, levelY, PIT, POST, POSTS, TURNS } from './dims.ts';
import { ARC } from './lampmap.ts';
import { TRACKS } from './rounds.ts';
import { at, band, hoop, yellow } from './shapes.ts';

const paint: BufferGeometry[] = [], rails: BufferGeometry[] = [], gold: BufferGeometry[] = [];
const ARMS = levelY(0) + ARC + 0.16, LAST = HOLE + 0.02, STEP = Math.PI / 12, INNER = 3.75, ARM = 4.2;
const isBridge = (a: number) => Math.abs(Math.cos(a)) < 0.01;
// The columns stand between the rings. Those at the bridge go up to it.
for (const a of TURNS) for (const r of POSTS) {
  const top = isBridge(a) ? -0.55 : ARMS + 0.06;
  paint.push(new CylinderGeometry(POST, POST, top - PIT, 20).translate(0, (top + PIT) / 2, r).rotateY(a));
  at(paint, a, 0.46, 0.05, 0.46, 0, PIT + 0.025, r);
}
// In front of the cut, slim columns take the place of the wall.
const front = [-2, 0, 2].map(n => n * STEP);
for (const a of front) paint.push(new CylinderGeometry(0.09, 0.09, ARMS + 0.06 - PIT, 16).translate(0, (ARMS + 0.06 + PIT) / 2, LAST).rotateY(a));
const wide = Math.acos(CUT / HOLE);

for (let l = 0; l < LEVELS; l++) {
  const y = levelY(l);
  for (const r of POSTS) paint.push(...hoop(r - 0.11, r + 0.11, y - 0.8, y - 0.46));
  // A beam lies under every third part of the outer ring, and under every second of those inside.
  for (let n = 0; n < 24; n++) {
    at(paint, n * STEP, 0.14, 0.3, LAST - POSTS[1], 0, y - 0.64, (LAST + POSTS[1]) / 2);
    if (n % 2 === 0) at(paint, n * STEP, 0.16, 0.3, POSTS[1] - INNER, 0, y - 0.64, (POSTS[1] + INNER) / 2);
  }
  paint.push(...hoop(INNER, INNER + 0.14, y - 0.8, y - 0.49));
  for (const r of TRACKS.flat()) rails.push(...hoop(r - 0.05, r + 0.05, y - 0.49, y - 0.455));
  // A round beam ties the slim columns at the front.
  paint.push(band(LAST - 0.08, LAST + 0.08, -wide, wide, y - 0.8, y - 0.46));
  // One motor for each ring, with its pinion under the ring's edge.
  for (const [i, [, edge]] of EDGE.entries()) {
    const a = [0.36, -0.36, 0.16][i];
    at(gold, a, 0.5, 0.34, 0.42, 0, y - 0.62, edge - 0.45);
    gold.push(new CylinderGeometry(0.17, 0.17, 0.62, 24).rotateZ(Math.PI / 2).translate(0.5, y - 0.62, edge - 0.45).rotateY(a));
    gold.push(new CylinderGeometry(0.15, 0.15, 0.16, 20).translate(0, y - 0.36, edge - 0.28).rotateY(a));
  }
}
// Light arms over the top level hold its lamps.
for (let n = 0; n < 12; n++) at(paint, 2 * n * STEP, 0.07, 0.12, LAST - ARM, 0, ARMS, (LAST + ARM) / 2);
for (const r of [...POSTS, LAST]) paint.push(...hoop(r - 0.05, r + 0.05, ARMS - 0.06, ARMS + 0.06));
weld(paint, painted);
weld(rails, bare);
weld(gold, yellow);
