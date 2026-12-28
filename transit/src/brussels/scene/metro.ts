// Under the street: the ticket hall, and the two levels where metro and trams share a platform.
import { fine, nearest } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { BLOCK, DEEP, HALL, HALLS, holeOver, island, LOWER_STEPS, lowOf, METRO_WAYS, railOf, ROOM, STAIRS, STREET, TUNNEL } from '../dims.ts';
import type { Level } from '../dims.ts';
import { STANDS } from '../map.ts';
import { rgb } from './front.ts';
import { band, body, column, PARTS } from './grey.ts';

const { x0, x1, north, slab } = ROOM, front = BLOCK.front - 0.02, LEVELS: Level[] = ['upper', 'lower'];
/** The pale grey tiles under the street, and the beige stone on its walls. */
const TILES = rgb(1.25, 1.32, 1.42), STONE = rgb(1.05, 0.98, 0.86);
/** A flight along z, from its top to its foot, with a side wall at each edge. */
function flight({ x, w, z0, z1, y0, y1 }: { x: number; w: number; z0: number; z1: number; y0: number; y1: number }) {
  const n = Math.round((y0 - y1) / 0.17), run = (z1 - z0) / n, rise = (y0 - y1) / n;
  for (let i = 0; i < n; i++) PARTS.box('pale', x - w / 2, x + w / 2, y0 - (i + 1) * rise - 0.25, y0 - (i + 1) * rise, z0 + i * run, z0 + (i + 1) * run);
  for (const s of [-1, 1]) PARTS.prism('steel', [[z0, y0], [z0, y0 + 1], [z1, y1 + 1], [z1, y1 - 0.2], [z0, y0 - 0.4]], 'x', x + s * w / 2 - 0.05, x + s * w / 2 + 0.05);
}
/** Builds the station's shell: the hall's floor, the slab between the levels, the walls and the round columns. */
export function shell() {
  PARTS.slab('floor', x0, x1, HALL - slab, HALL, north, front, [holeOver(STAIRS.upper)]);
  // The floor of the wide room beside it, and of the shaft of the stairs.
  const [, room, shaft] = HALLS;
  for (const [a, b, c, d] of [[room.a, x0, room.c, room.d], [x1, room.b, room.c, room.d], [shaft.a, shaft.b, STAIRS.street.z1, room.c]]) PARTS.box('floor', a, b, HALL - slab, HALL, c, d);
  const upper = railOf('upper') - 0.4;
  PARTS.slab('bed', x0, x1, upper - slab, upper, north, front, [holeOver(STAIRS.lower)]);
  PARTS.box('bed', x0, x1, railOf('lower') - 0.5, railOf('lower') - 0.35, north, front);
  for (const [a, b] of [[x0, x0 + 0.5], [x1 - 0.5, x1]]) PARTS.box('wall', a, b, railOf('lower') - 0.4, HALL - slab, north, front);
  // Beige stone covers the walls up to the height of a door.
  for (const level of LEVELS) for (const [a, b] of [[x0 + 0.5, x0 + 0.56], [x1 - 0.56, x1 - 0.5]]) PARTS.box('cream', a, b, railOf(level), DEEP[level] + 2.5, north + 0.6, front);
  // The ticket hall has stone on all its walls, where the soil would show.
  const y0 = HALL, y1 = STREET.under;
  for (const [a, b, c, d] of [[x0, x0 + 0.1, -70, room.c], [x1 - 0.1, x1, -70, room.c], [room.a, room.a + 0.1, room.c, front], [room.b - 0.1, room.b, room.c, front], [room.a, x0, room.c, room.c + 0.1], [x1, shaft.a, room.c, room.c + 0.1], [shaft.b, room.b, room.c, room.c + 0.1], [shaft.a, shaft.a + 0.08, shaft.c, room.c], [shaft.b - 0.08, shaft.b, shaft.c, room.c]]) PARTS.box('cream', a, b, y0, y1, c, d);
  // The north wall has a dark mouth for each track, and a short piece of tunnel behind it.
  const mouths = LEVELS.flatMap(level => [METRO_WAYS[`${level}Metro`], METRO_WAYS[`${level}Tram`]].map(line => { const x = line[1][0], y = railOf(level); return { a: x - 2.1, b: x + 2.1, y0: y - 0.4, y1: y + 4.5 }; }));
  for (const level of LEVELS) {
    const y0 = railOf(level) - 0.4, y1 = y0 + 4.9, top = level === 'upper' ? HALL - slab : railOf('upper') - 0.4 - slab, own = mouths.filter(q => q.y0 === y0).sort((p, q) => p.a - q.a);
    let x = x0;
    for (const { a, b } of own) { PARTS.box('wall', x, a, y0, top, north, north + 0.6); PARTS.box('wall', a, b, y1, top, north, north + 0.6); x = b; }
    PARTS.box('wall', x, x1, y0, top, north, north + 0.6);
    for (const { a, b } of own) {
      for (const [p, q] of [[a, a + 0.2], [b - 0.2, b]]) PARTS.box('black', p, q, y0, y1, TUNNEL + 4, north);
      PARTS.box('black', a, b, y1 - 0.2, y1, TUNNEL + 4, north);
      PARTS.box('black', a, b, y0 - 0.2, y0, TUNNEL + 4, north);
      PARTS.box('black', a, b, y0, y1, TUNNEL + 4, TUNNEL + 4.2);
    }
  }
  // Past the front face the four tracks run on over a strip of floor, and fade.
  for (const level of LEVELS) for (const k of ['Metro', 'Tram'] as const) band('bed', METRO_WAYS[`${level}${k}`].slice(-2), -2, 2, railOf(level) - 0.8, railOf(level) - 0.38, false);
  for (let z = -56; z < 78; z += 9) for (const x of [-26.4, -8.2]) if (z > -34 || x < -10) column('pale', x, z, 0.5, HALL, STREET.under);
}
/** Builds the platforms of both levels, high for the metro and low for the trams, with their tracks. */
export function levels() {
  for (const level of LEVELS) {
    const metro = METRO_WAYS[`${level}Metro`], tram = METRO_WAYS[`${level}Tram`], foot = railOf(level) - 0.4, next = level === 'upper' ? STAIRS.lower : null;
    for (const line of [metro, tram]) for (const s of [-1, 1]) band('rail', fine(line, 12), s * 0.75 - 0.04, s * 0.75 + 0.04, railOf(level) - 0.17, railOf(level), false);
    for (const { line } of STANDS.filter(s => s.level === level)) {
      const xs = line.map(p => p[0]), wide = Math.max(...xs) - Math.min(...xs) > 8;
      const hole = next && holeOver(next), cut: Point[][] = hole && wide ? [[[hole.a, hole.c], [hole.b, hole.c], [hole.b, hole.d], [hole.a, hole.d]]] : [];
      if (!wide) { const y = nearest(metro, line[0]).d < nearest(tram, line[0]).d ? DEEP[level] : lowOf(level); body('floor', line, foot, y, strips(line, foot, y, 2), [], TILES); continue; }
      // The shared island: the metro's floor on one half and the tram's on the other, with a few steps between them.
      const { metro: high, tram: low, edge: [e, f], left } = island(level);
      for (const [part, y] of [[high, DEEP[level]], [low, lowOf(level)]] as const) body('floor', part, foot, y, strips(part, foot, y, 2), part === high ? cut : [], TILES);
      const { z: mids, w, run, count } = LOWER_STEPS, side = left ? 1 : -1, rise = DEEP[level] - lowOf(level);
      for (const z of mids) for (let i = 0; i < count - 1; i++) {
        const x = e[0] + (f[0] - e[0]) * (z - e[1]) / (f[1] - e[1]), u = x + side * run * i / (count - 1), v = x + side * run * (i + 1) / (count - 1);
        PARTS.box('pale', Math.min(u, v), Math.max(u, v), lowOf(level), DEEP[level] - rise * (i + 1) / count, z - w / 2, z + w / 2);
      }
      for (let z = -34; z < 54; z += 8) if (z < STAIRS.lower.z1 - 1.5 || z > STAIRS.lower.z0 + 1.5) column(level === 'upper' ? 'red' : 'ochre', -17, z, 0.55, foot, level === 'upper' ? HALL - slab : railOf('upper') - 0.4 - slab);
    }
  }
  // The upper island goes on to the foot of the hall's stairs.
  PARTS.box('floor', STAIRS.upper.x - 3.4, STAIRS.upper.x + 3.4, railOf('upper') - 0.4, DEEP.upper, 56.4, 66);
}
/** Builds the stairs. */
export function stairs() { for (const s of Object.values(STAIRS)) flight(s); }
