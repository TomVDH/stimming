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
import { BEHIND } from '../city.ts';
import { BASE, BLOCK, CANOPY, MORE } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

/** The colours, after photographs. They lie a step darker than they look there, or the midday sun burns them out.
 * brick is the buff brick of the station, floor the paving, bed the ballast, and red and ochre are the columns of the two metro levels. */
const COLOURS: Partial<Record<Tone, number>> = {
  slab: 0x79756c, floor: 0x857d70, pale: 0x8f8b81, wall: 0x7d796f, soil: 0x463a31, bed: 0x50473f, road: 0x4f5052, steel: 0x50565a, zinc: 0x90959a, glass: 0x35434a, rail: 0x6d5946,
  brick: 0x9e8a68, cream: 0xaea896, curb: 0x85837b, paint: 0xbdbbb3, yellow: 0xc79a1c, red: 0x94281e, ochre: 0xb8591c, black: 0x202326, white: 0xc3c2bc, blue: 0x1e468c,
};
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;
/** The puddles' mirror. It rests while the place is dry. The Dev sheet (?dev) edits PUDDLE.values and PUDDLE.picture. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
/** The block from above, up to the top of the tower. It tells the rain what lies under a roof. */
export const COVER = makeCover({ renderer, lo: [BLOCK.x0 - MORE, BASE - 1, BLOCK.back - BEHIND], hi: [BLOCK.x1 + MORE, 153, BLOCK.front + MORE] });
/** Without the picture from above, nothing over this height would keep the rain off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 24;
/** The cutaway. The tower and the hotel are back walls: they sink when they stand between the eye and the station. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  ways: { left: [MORE - BLOCK.x0, 2 - BLOCK.x0], right: [BLOCK.x1 + MORE, BLOCK.x1 + 2], back: [BEHIND - BLOCK.back, 2 - BLOCK.back], front: [BLOCK.front + MORE, BLOCK.front + 2] },
  // A low view cuts the lines short on its side, so that it sees into the station and under the street.
  high: [-1.5, 4], highFront: [-1.5, 4],
  storeys: [{ foot: 0, top: 152 }], earth: [0, BASE - 1], values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces. Under the street the slabs are 1.2 m, on the train platforms 0.8 m, and the streets have small tiles. The platform roofs drain. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, cover: COVER, paving: { wide: 'p.y < -5.0', hall: 'p.y > 5.0', smooth: 'p.y < -5.0' }, drains: `abs(p.y - ${(CANOPY.y + CANOPY.thick).toFixed(2)}) < 0.1`, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + MORE, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
/** The shapes that lie at an angle. */
export const { band, body, bar, post, column, vault, cars } = makeShapes(PARTS);
