// The station: the viaduct, the room of the tracks under the hill, the rails and the platforms.
import { Color } from 'three';
import { fine, path, spans } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces, strips } from '../../shapes.ts';
import { BED, DECK, hill, LAID, PLATFORM, RAIL, ROOM, UNDERPASS, VIADUCT, WELLS } from '../dims.ts';
import { PLATFORMS } from '../map.ts';
import { band, body, column, PARTS, shut } from './grey.ts';

/** Builds the viaduct: its slab, the walls under its edges, and rows of piers where it stands in the open pit. */
export function viaduct() {
  const under = BED - DECK.thick, n = VIADUCT.length / 2, foot = (x: number, z: number) => Math.min(hill(x, z) - 0.3, under - 0.1), [a, b] = UNDERPASS;
  body('bed', VIADUCT, under, BED + 0.02, strips(VIADUCT, under, BED, 4));
  for (const edge of [VIADUCT.slice(0, n), VIADUCT.slice(n).reverse()]) {
    band('pale', edge, -0.2, 0.2, BED, BED + 0.9);
    band('wall', fine(edge, 3).filter(p => p[0] < a), -0.3, 0.3, foot, under);
  }
  const across = (x: number, wide: number) => { for (const [c, d] of spans(VIADUCT, x)) PARTS.box('wall', x - wide / 2, x + wide / 2, hill(x, (c + d) / 2) - 1, under, c, d); };
  across(a - 0.5, 1);
  across(b + 0.5, 1);
  for (let x = b + 12; x < DECK.x; x += 12) for (const [c, d] of spans(VIADUCT, x)) { const k = Math.ceil((d - c) / 9); for (let i = 0; i <= k; i++) { const z = c + 1 + (d - c - 2) * i / k; if (hill(x, z) < under - 0.5) column('pale', x, z, 0.6, hill(x, z) - 0.3, under); } }
}
/** Builds the back wall of the room and the columns on its platforms. The wall sinks when the view comes over rue Mansfield. */
export function room() {
  PARTS.into('back', () => PARTS.box('wall', ROOM.x, 205, BED, ROOM.ceiling, ROOM.back - 0.3, ROOM.back));
  for (const { line } of PLATFORMS) for (let x = ROOM.x + 6; x < 203; x += 9) if (x < WELLS.x0 - 1 || x > WELLS.x1 + 1) for (const [c, d] of spans(line, x)) column('pale', x, (c + d) / 2, 0.35, RAIL + PLATFORM, ROOM.ceiling);
}
/** A sleeper: half its length, half its width, and the space from one to the next. TIE is concrete, darkened by the brakes' dust. */
const SLEEPER = { half: 1.25, wide: 0.13, step: 0.62 }, TIE = new Color(0.66, 0.62, 0.57);
/** Lays the sleepers under every track. Only their tops show. */
export function sleepers() {
  const quads: number[][][] = [], y = BED + 0.07, { half, wide, step } = SLEEPER;
  for (const l of LAID) {
    const way = path(l);
    for (let s = step / 2; s < way.long; s += step) {
      const { x, z, turn } = way.at(s), c = Math.cos(turn), n = Math.sin(turn), at = (u: number, v: number) => [x + u * c - v * n, y, z + u * n + v * c];
      quads.push([at(-wide, -half), at(-wide, half), at(wide, half), at(wide, -half)]);
    }
  }
  PARTS.into('wire', () => PARTS.add(faces(quads), 'pale', undefined, TIE));
}
/** Lays two rails on each track. */
export function tracks() { for (const line of LAID) for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, BED - 0.05, RAIL, false); }
/** Builds the platforms, with a pale edge. */
export function platforms() {
  const y = RAIL + PLATFORM;
  for (const { line } of PLATFORMS) {
    body('floor', line, BED, y, strips(line, BED, y, 6));
    // One platform comes in two pieces: no edge lies where they touch.
    const joins = ([x, z]: Point, [u, w]: Point) => Math.abs(x - u) < 0.3 && PLATFORMS.some(p => p.line !== line && p.line.some(q => Math.abs(q[0] - x) < 0.3 && Math.min(z, w) - 0.5 < q[1] && q[1] < Math.max(z, w) + 0.5));
    const round = shut(line);
    round.slice(1).forEach((b, i) => { if (!joins(round[i], b)) band('white', [round[i], b], -0.25, 0.25, y - 0.1, y + 0.012, false); });
  }
}
