// The block's parts, their greys and the cutaway: the shared diorama kit with this place's sizes.
import { Color } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { CUTAWAY_FX } from '../../../../shared/diorama/cut-fx.js';
import { makeCut } from '../../../../shared/diorama/cut.js';
import { makeParts, TONES } from '../../../../shared/diorama/parts.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { makePuddle } from '../../../../shared/diorama/puddle.js';
import { SKIN_FX } from '../../../../shared/diorama/skin-fx.js';
import { makeSkin, roofGlsl } from '../../../../shared/diorama/skin.js';
import { makeShapes } from '../../shapes.ts';
import { BASE, BLOCK, MORE } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

/** The greys. The big pale surfaces lie a step darker than the kit's, or the midday sun burns them out. The boxes that stand for trains and trams have a quiet colour. */
const COLOURS: Partial<Record<Tone, number>> = { slab: 0x85837e, floor: 0x8d8b85, pale: 0x96948d, wall: 0x7b7973, bed: 0x6f6c66, road: 0x57585a, steel: 0x54575b, zinc: 0x8b8f92, rail: 0x55504a, blue: 0x456080, ochre: 0x9c8450, white: 0xb4b2ab, red: 0x8a4a42 };
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;
/** The puddles' mirror. It rests while the place is dry. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill });
/** No roof is too thin for the rain yet. Nothing over this height keeps it off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 24;
/** The cutaway. The tower and the hotel are back walls: they sink when they stand between the eye and the station. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  ways: { left: [MORE - BLOCK.x0, 2 - BLOCK.x0], right: [BLOCK.x1 + MORE, BLOCK.x1 + 2], back: [MORE - BLOCK.back, 2 - BLOCK.back], front: [BLOCK.front + MORE, BLOCK.front + 2] },
  // A low view cuts the lines short on its side, so that it sees into the station and under the street.
  high: [-1.5, 4], highFront: [-1.5, 4],
  storeys: [{ foot: 0, top: 152 }], earth: [0, BASE - 1], values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, paving: { wide: 'abs(p.y) < 5.0', hall: 'true', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + MORE, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
/** The shapes that lie at an angle. */
export const { band, body, bar, post, column, vault, cars } = makeShapes(PARTS);
