// The block's parts, their greys and the cutaway: the shared diorama kit with this place's sizes.
import { Color } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { CUTAWAY_FX } from '../../../../shared/diorama/cut-fx.js';
import { makeCover } from '../../../../shared/diorama/cover.js';
import { makeCut } from '../../../../shared/diorama/cut.js';
import { boxesIn } from '../../../../shared/diorama/field.js';
import { makeParts, TONES } from '../../../../shared/diorama/parts.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { makePuddle } from '../../../../shared/diorama/puddle.js';
import { PUDDLEMIRROR_FX } from '../../../../shared/diorama/puddle-fx.js';
import { SKIN_FX } from '../../../../shared/diorama/skin-fx.js';
import { makeSkin, roofGlsl } from '../../../../shared/diorama/skin.js';
import { WETGROUND_FX } from '../../../../shared/wetground-fx.js';
import type { Point } from '../../lines.ts';
import { makeShapes } from '../../shapes.ts';
import { BASE, BED, BLOCK } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

export type { Tone };
/** The greys. The boxes that stand for trains and cars have a quiet colour. */
const COLOURS: Partial<Record<Tone, number>> = { slab: 0x85837e, floor: 0x86847e, pale: 0x96948d, wall: 0x7b7973, bed: 0x6f6c66, road: 0x57585a, steel: 0x54575b, zinc: 0x8b8f92, rail: 0x55504a, blue: 0x56687a, white: 0xb4b2ab, red: 0x8a4a42, green: 0x6f8f5c, yellow: 0xa38a4a, grass: 0x74786a, leaf: 0x6a7060, black: 0x4a4c4e, glass: 0x565f66 };
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;
/** The puddles' mirror. It lies at the height of rue Saint-Antoine, so the hill mirrors only the sky. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
/** The block from above. It tells the rain what lies under a roof. */
export const COVER = makeCover({ renderer, lo: [BLOCK.x0 - 2, BASE - 1, BLOCK.back - 2], hi: [BLOCK.x1 + 2, 46, BLOCK.front + 2] });
/** Without the picture from above, nothing over this height would keep the rain off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 40;
/** The cutaway. What faces the camera sinks, and so does the strip of soil behind the tracks. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  // Every side is a clean cut: nothing runs on past the block.
  ways: { left: [1 - BLOCK.x0, 1 - BLOCK.x0], right: [BLOCK.x1 + 1, BLOCK.x1 + 1], back: [1 - BLOCK.back, 1 - BLOCK.back], front: [BLOCK.front + 1, BLOCK.front + 1] },
  high: [-24, -22], highFront: [-24, -22],
  // A wall stands on the hill, so it sinks out of sight and leaves no stub. The strip of soil sinks to the level of the tracks.
  storeys: [{ foot: BASE - 1, top: 140 }], earth: [26, BED - 0.06], values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, cover: COVER, paving: { wide: 'p.y > 11.0', hall: 'true', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + 1, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
/** The shapes that lie at an angle. */
export const { band, body, bar, post, column, cars } = makeShapes(PARTS);
/** Boxes along an outline's longest side, for the distance field. They fit a house with square corners. */
export const blocksIn = (line: readonly Point[], low: number, high: number) => boxesIn(line, low, high).blocks.map(({ lo, hi, turn }) => ({ lo, hi, turn }));
/** An outline with its first point again at its end. */
export const shut = (l: readonly Point[]): Point[] => [...l, l[0]];
