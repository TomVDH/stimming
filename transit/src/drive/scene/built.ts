// The parts of the street: round corners, paint, the highway, car parks, and the bodies of the houses with roof edges, steps and pitched roofs.
import type { Color } from 'three';
import type { Block } from '../../../../shared/diorama/field.js';
import { boxesIn } from '../../../../shared/diorama/field.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { fine, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces, strips } from '../../shapes.ts';
import { ground, inset, ROAD, stands, STREET, tiled } from '../dims.ts';
import { ART, corner, CORNER, CORNERS, CROSSINGS, DECK, FENCE, fronts, HIGHWAYS, LOTS, PAINT, PLAZAS, RUNS, STEPS, WAITS, WALL, WIDE, WIDER } from '../built.ts';
import { HOUSES } from '../map.ts';
import { band, bar, body, PARTS, post } from './grey.ts';
import { HOUSES1, onWall, plainHouse } from './houses1.ts';
import { HOUSES2 } from './houses2.ts';
import { HOUSES3 } from './houses3.ts';
import { HOUSES4 } from './houses4.ts';
import { HOUSES5 } from './houses5.ts';
import { as } from './wall.ts';

const { half, pave, kerb } = STREET, on = (by: number) => (x: number, z: number) => ground(x, z) + by;
/** A flat piece of ground on the hill, with an edge down to the land. The distance field has the land under it already. */
export function sheet(tone: Tone, line: readonly Point[], top: number, tint?: Color) {
  const v = ([x, z]: Point, by: number) => [x, ground(x, z) + by, z], turned = (l: readonly Point[]) => l.reduce((s, [x, z], i) => { const [u, w] = l[(i + 1) % l.length]; return s + x * w - u * z; }, 0) < 0 ? l : [...l].reverse(), round = fine([...turned(line), turned(line)[0]], 3);
  PARTS.into('big', () => PARTS.add(faces([...tiled(line).map(l => turned(l).map(p => v(p, top))), ...round.slice(1).map((p, i) => [v(round[i], top), v(round[i], -0.1), v(p, -0.1), v(p, top)])]), tone, undefined, tint));
}
// The paint lies this far over the road, and the edge of a kerb this far over the pavement.
const PAINTED = ROAD + 0.02, EDGE = 0.008;
const stroke = (a: Point, b: Point, wide: number, top = PAINTED) => band('paint', fine([a, b], 5), -wide / 2, wide / 2, on(top - 0.03), on(top), false);
const rim = (line: readonly Point[]) => band('pale', line, -0.09, 0.09, on(-0.1), on(kerb + EDGE), false);

// The colours of the painted crossings.
const HUES = { red: as(0x84352f, 'paint'), green: as(0x357a6a, 'paint'), white: as(0xb3b2ac, 'paint') };
/** Builds the corners, the highway, the paint and the car parks. */
export function corners() {
  for (const c of CORNERS) {
    const { x, a, b, walk } = c, w = walk / 2, far = b * 60, from = b * (half + CORNER.into);
    sheet('floor', corner(c), kerb);
    // The road fills the ground outside the round kerb.
    const r = CORNER.r, z = b * half;
    sheet('road', [[x, z], [x + a * r, z], [x + a * r, z + b * r], [x, z + b * r]], ROAD - 0.01);
    rim(corner(c, 0.09).slice(0, 9));
    // The pavement goes on beside the side street.
    band('floor', fine([[x + a * w, from], [x + a * w, far]], 4), -w, w, on(-0.3), on(kerb), false);
    rim(fine([[x + a * 0.09, from], [x + a * 0.09, far]], 4));
  }
  for (const line of WIDER) sheet('road', line, ROAD - 0.004);
  for (const line of HIGHWAYS) sheet('road', line, ROAD - 0.008);
  for (const line of PLAZAS) sheet('floor', line, kerb);
  // Low blocks stand between the cars and the bicycles.
  const wall = WALL.filter((_, i) => i % 5 === 0);
  wall.slice(1).forEach((p, i) => { const q = wall[i], m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], y = ground(...m); post('slab', ...m, Math.atan2(p[1] - q[1], p[0] - q[0]), 2.3, 0.45, y, y + 0.8); });
  for (const [a, b] of RUNS) {
    stroke([a, 0], [b, 0], PAINT.line);
    for (const z of [-PAINT.lane, PAINT.lane]) for (let x = a + 2; x + PAINT.dash < b; x += PAINT.every) stroke([x, z], [x + PAINT.dash, z], PAINT.line);
  }
  for (const [a, b] of CROSSINGS) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / long * PAINT.zebra, (b[0] - a[0]) / long * PAINT.zebra];
    for (const s of [-1, 1]) stroke([a[0] + n[0] * s, a[1] + n[1] * s], [b[0] + n[0] * s, b[1] + n[1] * s], PAINT.bar);
  }
  // The lines of East 1st: its middle, its lanes, and where its cars wait.
  for (const side of [-1, 1]) {
    const { x, half: h, from, to } = WIDE, at = (dx: number, z: number): Point => [x + dx, side * z];
    for (const dx of [-0.12, 0.12]) stroke(at(dx, from), at(dx, to), 0.1);
    for (const dx of [-h / 2, h / 2]) for (let z = from + 1.5; z + PAINT.dash < to; z += PAINT.every) stroke(at(dx, z), at(dx, z + PAINT.dash), PAINT.line);
    stroke(at(side * 0.4, from - 0.6), at(side * (h - 0.4), from - 0.6), PAINT.stop);
  }
  for (const { line, hue } of ART) sheet('paint', line, PAINTED - 0.004, HUES[hue]);
  for (const { x, from, to } of WAITS) stroke([x, from], [x, to], PAINT.stop);
  for (const { ground: line, bays, yard } of LOTS) {
    sheet(yard ? 'floor' : 'road', line, ROAD - 0.02);
    for (const [a, b] of bays) stroke(a, b, 0.1, ROAD);
  }
  for (const { line: [a, b], high, step } of FENCE) {
    const n = Math.round((b[0] - a[0]) / step), at = (i: number): Point => [a[0] + (b[0] - a[0]) * i / n, a[1]];
    for (let i = 0; i <= n; i++) { const p = at(i), y = ground(...p); post('steel', ...p, 0, 0.07, 0.07, y, y + high); }
    for (const up of [0.15, high / 2, high - 0.03]) bar('steel', a, b, ground(...a) + up, ground(...b) + up, 0.04, 0.04);
  }
}

// Gravel lies on the flat roofs, and dark shingles on the pitched ones.
const GRAVEL = as(0x6f6d68, 'road'), SHINGLES = as(0x4a4642, 'ribs');
/** A pitched roof on a house of four corners: from the eaves up to the ridge along its long side. */
function pitch(tone: Tone, line: readonly Point[], eaves: number, ridge: number, tint: Color) {
  const long = (i: number) => Math.hypot(line[(i + 1) % 4][0] - line[i][0], line[(i + 1) % 4][1] - line[i][1]), k = long(0) > long(1) ? 0 : 1, [a, b, c, d] = [0, 1, 2, 3].map(i => line[(i + k) % 4]);
  const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = mid(d, a), f = mid(b, c), m = mid(e, f), v = ([x, z]: Point, y: number) => [x, y, z];
  const quads = [[v(a, eaves), v(b, eaves), v(f, ridge), v(e, ridge)], [v(c, eaves), v(d, eaves), v(e, ridge), v(f, ridge)], [v(b, eaves), v(c, eaves), v(f, ridge)], [v(d, eaves), v(a, eaves), v(e, ridge)]];
  // Each face looks away from the middle of the house.
  quads.forEach((q, i) => PARTS.add(faces([(() => {
    const [p, r, s] = q, u = r.map((n, i) => n - p[i]), w = s.map((n, i) => n - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    return n[0] * (p[0] - m[0]) + n[1] * (p[1] - eaves + 1) + n[2] * (p[2] - m[1]) > 0 ? q : [...q].reverse();
  })()]), i < 2 ? 'ribs' : tone, undefined, i < 2 ? SHINGLES : tint));
}
/** True for an outline whose long sides all lie along one way or across it. */
function square(line: readonly Point[]) {
  const sides = line.map((p, i): Point => { const q = line[(i + 1) % line.length]; return [q[0] - p[0], q[1] - p[1]]; }), long = sides.reduce((a, b) => Math.hypot(...b) > Math.hypot(...a) ? b : a), way = Math.atan2(long[1], long[0]);
  return sides.every(([x, z]) => Math.hypot(x, z) < 1.5 || Math.abs(Math.sin(2 * (Math.atan2(z, x) - way))) < 0.12);
}
let count = 0;
/** Builds one house, in its own colours and with its own fronts (houses1.ts to houses5.ts). */
export function house(line: Point[], high: number, slope = 0) {
  const z = line.reduce((sum, p) => sum + p[1], 0) / line.length, look = [...HOUSES1, ...HOUSES2, ...HOUSES3, ...HOUSES4, ...HOUSES5].find(h => within(h.at, line)) ?? plainHouse(count++), least = stands(line)[0], foot = least - 0.2, step = STEPS.find(s => within(s.at, line));
  // Thin strips fill an outline that has corners of other angles than 90 degrees.
  const boxes = (l: readonly Point[], from: number, to: number): Omit<Block, 'tone'>[] => square(l) ? boxesIn(l, from, to).blocks.map(({ lo, hi, turn }) => ({ lo, hi, turn })) : strips(l, from, to, 1);
  const walls = (l: readonly Point[], from: number, to: number, { tone, tint } = look as { tone: Tone; tint: Color }) => { PARTS.known(tone, null, boxes(l, from, to)); body(tone, l, from, to, [], [], tint); body('road', inset(l, 0.2), to, to + 0.03, [], [], GRAVEL); };
  // A low wall runs round a flat roof.
  const rail = (l: readonly Point[], top: number, { tone, tint } = look as { tone: Tone; tint: Color }) => body(tone, l, top - 0.01, top + 0.45, [], [inset(l, 0.25)], tint);
  PARTS.into(z > 0 ? 'front' : 'back', () => {
    const top = least + (step ? step.low : high);
    let eaves = top;
    if (slope && line.length === 4) {
      const wide = Math.min(Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]), Math.hypot(line[2][0] - line[1][0], line[2][1] - line[1][1]));
      eaves = top - Math.tan(slope * Math.PI / 180) * wide / 2;
      walls(line, foot, eaves);
      pitch(look.tone, line, eaves, top, look.tint);
    } else {
      walls(line, foot, top);
      rail(line, top);
      const upper = look.upper ?? look;
      if (step) { walls(step.line, top - 0.1, least + step.high, upper); rail(step.line, least + step.high, upper); }
    }
    if (within([25, 25], line)) for (const [a, b] of DECK) band('paint', [a, b], -0.05, 0.05, top + 0.03, top + 0.05, false);
    for (const { name, left, right } of fronts(line)) {
      const m: Point = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2], long = Math.hypot(right[0] - left[0], right[1] - left[1]), beyond: Point = [m[0] - (right[1] - left[1]) / long * 1.2, m[1] + (right[0] - left[0]) / long * 1.2];
      // A side against a house that is as high stays bare.
      if (name !== 'front' && HOUSES.some(h => h.line !== line && within(beyond, h.line) && stands(h.line)[0] + h.high > top - 1)) continue;
      look[name]?.(onWall(left, right, least), eaves - least);
    }
  });
}
