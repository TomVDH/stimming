// The tracks on their dam: the passage and the cyclists' tunnel under them, the platforms with their stairs, and the walkway over them.
import { Color } from 'three';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BLOCK, CYCLE, DAM, DAM_LINE, FLIGHTS, NORTH, PASSAGE, PLATFORMS, STAIRS_Z, WALK, WELLS, zOf } from '../dims.ts';
import { layer } from '../layer.ts';
import { TRACKS } from '../map.ts';
import { band, bar, body, lay, PARTS } from './grey.ts';

const { x0, x1 } = BLOCK, box = (a: number, b: number, c: number, d: number): Point[] => [[a, c], [b, c], [b, d], [a, d]];
const SOUTH = 26.1, { way: [W0, W1] } = PASSAGE;
/** Builds the dam, the deck over the passage, and the floors under it. */
export function dam() {
  const under = box(PASSAGE.x0, PASSAGE.x1, PASSAGE.north - 5, SOUTH + 1), cycle = box(CYCLE.x0, CYCLE.x1, -140, SOUTH + 1);
  lay('wall', layer([DAM_LINE], [under, cycle]), DAM.floor - 0.4, DAM.under);
  lay('bed', layer([DAM_LINE], WELLS), DAM.under, DAM.top);
  lay('floor', layer([box(PASSAGE.x0, PASSAGE.x1, -119.5, SOUTH)]), DAM.floor - 0.1, DAM.floor + 0.02, false);
  body('cycle', box(CYCLE.x0, CYCLE.x1, -119.5, SOUTH), NORTH - 0.2, (_x, z) => 0.02 + (z - SOUTH) * 0.004);
  // A low wall runs along both sides of the dam.
  band('pale', [[x0, SOUTH - 0.2], [113, SOUTH - 0.2]], -0.15, 0.15, DAM.top, DAM.platform + 1, false);
}
/** Lays two rails on each track, and a buffer where a track ends. */
export function tracks() {
  for (const l of TRACKS) for (const s of [-1, 1]) band('rail', l, s * 0.75 - 0.04, s * 0.75 + 0.04, DAM.rail - 0.17, DAM.rail, false);
  for (const l of TRACKS) { const [x, z] = l[l.length - 1]; if (x < x1 - 1) { PARTS.box('steel', x - 0.5, x, DAM.top, DAM.rail + 1.2, z - 1.2, z + 1.2); } }
}
/** A sleeper: half its length, half its width, and the space from one to the next. TIE is pale concrete, darkened by the brakes' dust. */
const SLEEPER = { half: 1.25, wide: 0.13, step: 0.62 }, TIE = new Color(0.66, 0.62, 0.57);
/** Lays the sleepers under every track, in a bed of stones that reaches almost to their top. */
export function sleepers() {
  const quads: number[][][] = [], low = DAM.top, high = DAM.rail - 0.17, { half, wide, step } = SLEEPER;
  for (const l of TRACKS) for (let x = l[0][0] + 0.3; x < l[l.length - 1][0]; x += step) {
    const z = zOf(l, x), a = x - wide, b = x + wide, c = z - half, d = z + half;
    quads.push([[a, high, c], [a, high, d], [b, high, d], [b, high, c]], [[a, low, c], [a, low, d], [a, high, d], [a, high, c]], [[b, low, c], [b, high, c], [b, high, d], [b, low, d]]);
  }
  for (const l of TRACKS) band('bed', l, -1.75, 1.75, DAM.top - 0.02, high - 0.06, false);
  PARTS.into('wire', () => PARTS.add(faces(quads), 'pale', undefined, TIE));
}
/** Builds the platforms, each with a line along its edges, and the escalators and stairs down to the passage. */
export function platforms() {
  for (const { back, front, x0: a, x1: b } of PLATFORMS) {
    lay('floor', layer([box(a, b, back, front)], WELLS), DAM.top, DAM.platform);
    for (const z of front === 26 ? [back + 0.9] : [back + 0.9, front - 0.9]) band('white', [[a, z], [b, z]], -0.08, 0.08, DAM.platform - 0.02, DAM.platform + 0.012, false);
  }
  for (const f of FLIGHTS) PARTS.escalator(f);
  // A low wall of glass stands round each well, but for the side where the stairs begin.
  PARTS.into('pane', () => { for (const [[a, c], [b], , [, d]] of WELLS) { const far = a < 150 ? b : a; for (const z of [c, d]) PARTS.box('glass', a, b, DAM.platform, DAM.platform + 1.1, z - 0.04, z + 0.04); PARTS.box('glass', far - 0.04, far + 0.04, DAM.platform, DAM.platform + 1.1, c, d); } });
}
/** Builds the shops on both sides of the passage, between the stairs, and two rows of columns. */
export function passage() {
  const bays = [...STAIRS_Z].reverse();
  for (const [i, z] of bays.entries()) {
    const from = z + 3.4, to = (bays[i + 1] ?? SOUTH + 4) - 3.4;
    if (to - from > 3) for (const [a, b] of [[PASSAGE.x0, W0], [W1, PASSAGE.x1]]) PARTS.box('pale', a, b, DAM.floor, DAM.under, from, to);
  }
  for (let z = -114; z < 24; z += 9.2) for (const x of [150.5, 163.5]) PARTS.box('pale', x - 0.35, x + 0.35, DAM.floor, DAM.under, z - 0.35, z + 0.35);
}
/** Builds the walkway over the tracks, with stairs to each platform. */
export function walkway() {
  const { x0: a, x1: b, back, front, floor, foot } = WALK;
  PARTS.box('floor', a, b, floor - 0.5, floor, back, front);
  PARTS.into('pane', () => { for (const x of [a, b]) PARTS.box('glass', x - 0.04, x + 0.04, floor, floor + 1.2, back, front); });
  for (const [i, z] of STAIRS_Z.entries()) {
    bar('steel', [b, z], [foot, z], floor, DAM.platform, i === 6 ? 2 : 2.6, 0.5);
    for (const s of [-1.3, 1.3]) bar('pale', [b, z + s], [foot, z + s], floor + 1, DAM.platform + 1, 0.1, 1);
    // Two columns carry it on each platform.
    for (const x of [a + 1.2, b - 1.2]) PARTS.box('pale', x - 0.35, x + 0.35, DAM.platform, floor - 0.5, z - 0.35, z + 0.35);
  }
}
