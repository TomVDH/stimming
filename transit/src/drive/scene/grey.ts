// The strip's parts, their greys and the cutaway: the shared diorama kit with this place's sizes.
import { Color } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { CUTAWAY_FX } from '../../../../shared/diorama/cut-fx.js';
import { makeCut } from '../../../../shared/diorama/cut.js';
import { makeParts, TONES } from '../../../../shared/diorama/parts.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { makePuddle } from '../../../../shared/diorama/puddle.js';
import { PUDDLEMIRROR_FX } from '../../../../shared/diorama/puddle-fx.js';
import { SKIN_FX } from '../../../../shared/diorama/skin-fx.js';
import { makeSkin, roofGlsl } from '../../../../shared/diorama/skin.js';
import { WETGROUND_FX } from '../../../../shared/wetground-fx.js';
import { makeShapes } from '../../shapes.ts';
import { BASE, BLOCK, MORE, TOP } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene, WORLD } from './world.ts';

/** The greys. */
const COLOURS: Partial<Record<Tone, number>> = { slab: 0x85837e, floor: 0x96948d, pale: 0xa09e97, wall: 0x84827b, road: 0x57585a };
export const TONE = Object.fromEntries((Object.keys(TONES) as Tone[]).map(t => [t, new Color(COLOURS[t] ?? TONES[t])])) as Record<Tone, Color>;
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, values: fxValues(WETGROUND_FX, TOY), picture: fxValues(PUDDLEMIRROR_FX, TOY) });
/** Nothing over this height keeps the rain off. */
export const ROOFS = roofGlsl([], 0), RAIN_TOP = TOP;
/** False keeps both rows of houses standing. True sinks the row on the camera's side. */
export const SINKS = false;
const made = makeCut({
  dark: WORLD.dark, x0: BLOCK.x0, x1: BLOCK.x1, back: BLOCK.back, front: BLOCK.front,
  // The Drive runs on past both ends, and fades there. The sides are clean cuts.
  ways: { left: [MORE, MORE], right: [BLOCK.x1 + MORE, BLOCK.x1 + MORE], back: [1 - BLOCK.back, 1 - BLOCK.back], front: [BLOCK.front + 1, BLOCK.front + 1] },
  high: [-24, -22], highFront: [-24, -22],
  storeys: [{ foot: 0, top: TOP }], earth: [0, BASE - 1], values: fxValues(CUTAWAY_FX, TOY),
});
/** The cutaway. The Dev sheet (?dev) edits CUT.values; they act only when SINKS is true. */
export const CUT: typeof made = { ...made, step(az, at, dt, now) {
  const moving = made.step(az, at, dt, now);
  if (SINKS) return moving;
  for (const wall of Object.values(made.open)) wall.value = 0;
  return false;
} };
/** The surfaces. The Dev sheet (?dev) edits SKIN.values. */
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: ROOFS, top: RAIN_TOP, paving: { wide: 'false', hall: 'abs(p.z) > 11.6', smooth: 'false' }, values: fxValues(SKIN_FX, TOY) });
/** The strip's parts. Each part goes to these, and weld() makes the meshes. */
export const PARTS = makeParts({ scene, front: BLOCK.front + 1, tones: TONE, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });
export const { band, bar, body, post } = makeShapes(PARTS);
