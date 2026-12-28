// The block's parts, their colours and the cutaway: the shared diorama kit with this place's sizes.
import { Color } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { CUTAWAY_FX } from '../../../../shared/diorama/cut-fx.js';
import { makeCover } from '../../../../shared/diorama/cover.js';
import { makeCut } from '../../../../shared/diorama/cut.js';
import { makeParts, TONES } from '../../../../shared/diorama/parts.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { makePuddle } from '../../../../shared/diorama/puddle.js';
import { PUDDLEMIRROR_FX } from '../../../../shared/diorama/puddle-fx.js';
import { SKIN_FX } from '../../../../shared/diorama/skin-fx.js';
import { makeSkin, roofGlsl } from '../../../../shared/diorama/skin.js';
import { WETGROUND_FX } from '../../../../shared/wetground-fx.js';
import { makeShapes } from '../../shapes.ts';
import { BASE, BEHIND, BLOCK, MORE } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

/** The colours, after the design pictures and photographs of the place. They lie a step darker than they look there, or the midday sun burns them out.
 * floor is pale stone, brick and cream are the houses' walls, cycle is the red asphalt of a cycle path, and red and blue are cars. */
const COLOURS: Partial<Record<Tone, number>> = {
  slab: 0x827e76, floor: 0x8f8a80, pale: 0x9f9b92, wall: 0x85817a, soil: 0x4d3b2d, bed: 0x57483d, road: 0x4b4b4c, steel: 0x5f6567, zinc: 0xaeb1b0, rail: 0x6d5946, white: 0xc3c2bc, wood: 0xb98650, glass: 0x9fb2ba,
  cycle: 0x7a3428, paint: 0xbdbbb3, brick: 0x74382a, cream: 0xb9b4a6, curb: 0xaaa69c, ribs: 0x5c5a56, grass: 0x5d6f38, leaf: 0x4c6030, bark: 0x54483c, blue: 0x2f4a68, red: 0x7c2a26, green: 0x3f6b4e, yellow: 0xc98f14, black: 0x202326, sign: 0x6b3f28,
};
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;
/** The puddles' mirror. It rests while the place is dry. The Dev sheet (?dev) edits PUDDLE.values and PUDDLE.picture. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
/** The block from above. It tells the rain what lies under a roof. */
export const COVER = makeCover({ renderer, lo: [BLOCK.x0 - MORE, BASE - 1, BLOCK.back - MORE], hi: [BLOCK.x1 + MORE, 40, BLOCK.front + MORE] });
/** Without the picture from above, nothing over this height would keep the rain off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 24;
/** The cutaway. The houses at the back sink when they stand between the eye and the station. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  ways: { left: [1 - BLOCK.x0, 1 - BLOCK.x0], right: [BLOCK.x1 + MORE, BLOCK.x1 + 2], back: [BEHIND - BLOCK.back, 2 - BLOCK.back], front: [BLOCK.front + MORE, BLOCK.front + 2] },
  // The left face is a clean cut through all levels: nothing runs on past it.
  high: [-1.5, 4], highFront: [-1.5, 4],
  storeys: [{ foot: 0, top: 21 }], earth: [0, BASE - 1], values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, cover: COVER, paving: { wide: 'abs(p.y) < 5.0', hall: 'true', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + MORE, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
/** The shapes that lie at an angle. */
export const { band, body, bar, post, column, cars } = makeShapes(PARTS);
