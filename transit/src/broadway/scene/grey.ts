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
import { BASE, BLOCK, MORE } from '../dims.ts';
import { PLANE } from '../map.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

export type { Tone };
/** The colours, read from photographs of the place. cream, ochre and lilac are painted walls, and cycle is the red of a bus lane. */
const COLOURS: Partial<Record<Tone, number>> = {
  slab: 0x79756c, floor: 0x787570, wall: 0x716e66, soil: 0x4d3b2d, steel: 0x5f6567, pale: 0x8a867c, road: 0x565554, bed: 0x5a4538, glass: 0x35434a, leaf: 0x3d4a24, zinc: 0x989d9f,
  sign: 0x573529, white: 0xc9cac7, blue: 0x24508c, black: 0x202326, rail: 0x6d5946, paint: 0xbdbbb3, yellow: 0xc98f14, cycle: 0x742b20, cream: 0xb3a88f, ochre: 0x94794f, lilac: 0x83989b, green: 0x3f6b4e, brick: 0x74382a, wood: 0x7d5431, spray: 0x445127,
};
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;

/** The puddles' mirror. It lies in the plane of the streets. The Dev sheet (?dev) edits PUDDLE.values and PUDDLE.picture. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, street: PLANE, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
/** The block from above. It tells the rain what lies under a roof. */
export const COVER = makeCover({ renderer, lo: [BLOCK.x0 - MORE, BASE - 1, BLOCK.back - MORE], hi: [BLOCK.x1 + MORE, 40, BLOCK.front + MORE] });
/** Without the picture from above, nothing over this height would keep the rain off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 24;
/** The top of the strip behind the trench, and the height that it sinks to. */
const EARTH = [40, BASE - 1] as const;
/** The height that the strip is cut at now. */
export const sunkTo = () => EARTH[0] + (EARTH[1] - EARTH[0]) * CUT.open.back.value;
/** The cutaway. The strip behind the trench sinks when it faces the camera. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  ways: { left: [MORE - BLOCK.x0, 2 - BLOCK.x0], right: [BLOCK.x1 + MORE, BLOCK.x1 + 2], back: [MORE - BLOCK.back, 2 - BLOCK.back], front: [BLOCK.front + MORE, BLOCK.front + 2] },
  high: [-24, -22], highFront: [-24, -22],
  storeys: [{ foot: BASE, top: 40 }], earth: EARTH, values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces. The pavements have slabs of 1.2 m, and the platforms tiles of 0.8 m. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, cover: COVER, paving: { wide: 'abs(p.y) < 5.0', hall: 'true', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + MORE, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
