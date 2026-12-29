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
import { boxes, quads } from '../../rotterdam/layer.ts';
import type { Piece } from '../../rotterdam/layer.ts';
import { faces, makeShapes } from '../../shapes.ts';
import { BASE, BLOCK } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

export type { Tone };
/** The greys. The hall's iron has a hint of its own red, or nobody would find it in the grey. */
const COLOURS: Partial<Record<Tone, number>> = { slab: 0x85837e, floor: 0x8d8b85, pale: 0x96948d, wall: 0x7b7973, bed: 0x6f6c66, road: 0x57585a, steel: 0x54575b, zinc: 0x8b8f92, rail: 0x55504a, white: 0xb4b2ab, red: 0x85605a, brick: 0x836a61, black: 0x3a3e42, grass: 0x74786a, leaf: 0x6a7060, wood: 0x857a6c, cycle: 0x7d625c, curb: 0xa3a19b, paint: 0xb9b7b0, yellow: 0xb39c60, glass: 0x9fb0b8 };
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;
/** The puddles' mirror. It lies at the height of the street, and rests while the place is dry. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
/** The block from above. It tells the rain what lies under a roof. */
export const COVER = makeCover({ renderer, lo: [BLOCK.x0 - 2, BASE - 1, BLOCK.back - 2], hi: [BLOCK.x1 + 2, 77, BLOCK.front + 2] });
/** Without the picture from above, nothing over this height would keep the rain off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 76;
/** The cutaway. The houses and the trees at the back sink when they stand between the eye and the station. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  // Every side is a clean cut: nothing runs on past the block.
  ways: { left: [1 - BLOCK.x0, 1 - BLOCK.x0], right: [BLOCK.x1 + 1, BLOCK.x1 + 1], back: [1 - BLOCK.back, 1 - BLOCK.back], front: [BLOCK.front + 1, BLOCK.front + 1] },
  high: [BASE - 2, BASE], highFront: [BASE - 2, BASE],
  storeys: [{ foot: 0, top: 37 }], earth: [0, BASE - 1], values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, cover: COVER, paving: { wide: 'abs(p.y) < 5.0', hall: 'true', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + 1, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
/** The shapes that lie at an angle. */
export const { band, body, bar, post, column, cars } = makeShapes(PARTS);
/** Lays a flat layer with holes from low to high. */
export const lay = (tone: Tone, pieces: readonly Piece[], low: number, high: number, field = false) => PARTS.known(tone, faces(quads(pieces, low, high)), field ? boxes(pieces, low, high) : []);
/** Boxes along an outline's longest side, for the distance field. They fit a house with square corners. */
export const blocksIn = (line: readonly Point[], low: number, high: number) => boxesIn(line, low, high).blocks.map(({ lo, hi, turn }) => ({ lo, hi, turn }));
