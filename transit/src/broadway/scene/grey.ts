// The block's parts and its cutaway: the shared diorama kit with this place's sizes, all in greys.
import { Color } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { CUTAWAY_FX } from '../../../../shared/diorama/cut-fx.js';
import { makeCut } from '../../../../shared/diorama/cut.js';
import { makeParts, TONES } from '../../../../shared/diorama/parts.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { makePuddle } from '../../../../shared/diorama/puddle.js';
import { SKIN_FX } from '../../../../shared/diorama/skin-fx.js';
import { makeSkin, roofGlsl } from '../../../../shared/diorama/skin.js';
import { BASE, BLOCK, MORE } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

export type { Tone };
/** The grey of each tone: 0 is black, 255 is white. The real colours come with the materials. */
const GREYS: Partial<Record<Tone, number>> = { slab: 140, floor: 124, wall: 116, soil: 66, steel: 84, pale: 164, road: 82, bed: 92, glass: 190, leaf: 98, zinc: 150, sign: 84, white: 205, blue: 176, black: 60, rail: 70, paint: 206, yellow: 176 };
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(`rgb(${Array(3).fill(GREYS[t] ?? 140).join(', ')})`)])) as Record<Tone, Color>;

/** The puddles' mirror. It rests while the place is dry. */
export const PUDDLE = makePuddle({ renderer, scene, camera, fill });
/** No roof is too thin for the rain yet. Nothing over this height keeps it off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = 24;
/** The cutaway. The strip behind the trench sinks when it faces the camera. The Dev sheet (?dev) edits CUT.values. */
export const CUT = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  ways: { left: [MORE - BLOCK.x0, 2 - BLOCK.x0], right: [BLOCK.x1 + MORE, BLOCK.x1 + 2], back: [MORE - BLOCK.back, 2 - BLOCK.back], front: [BLOCK.front + MORE, BLOCK.front + 2] },
  high: [-24, -22], highFront: [-24, -22],
  storeys: [{ foot: BASE, top: 40 }], earth: [40, BASE - 1], values: fxValues(CUTAWAY_FX, TOY),
});
/** The surfaces: one plain tone each for now. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, paving: { wide: 'false', hall: 'false', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The block's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + MORE, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
