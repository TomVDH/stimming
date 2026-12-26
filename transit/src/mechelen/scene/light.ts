// All of the light: the shared diorama kit with this place's sizes. Nothing drives yet, so the rays know no vehicle.
import { Color, Vector3 } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makeFolk } from '../../../../shared/diorama/folk.js';
import { BLOCKLIGHT_FX } from '../../../../shared/diorama/light-fx.js';
import { makeLight } from '../../../../shared/diorama/light.js';
import { makeLit } from '../../../../shared/diorama/lit.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { makeProbes } from '../../../../shared/diorama/probes.js';
import { makeRain } from '../../../../shared/diorama/rain.js';
import { makeRays } from '../../../../shared/diorama/rays.js';
import { BLOCKSHADE_FX } from '../../../../shared/diorama/shade-fx.js';
import { makeShade } from '../../../../shared/diorama/shade.js';
import { makeSoft } from '../../../../shared/diorama/soft.js';
import { makeSolids } from '../../../../shared/diorama/solid.js';
import { PROBEGI_FX } from '../../../../shared/probegi-fx.js';
import { makeVehicles, plainRoom } from '../../../../shared/vehicles/index.js';
import { VEHICLES_FX } from '../../../../shared/vehicles/vehicles-fx.js';
import { BASE, BLOCK, DECK, STREET } from '../dims.ts';
import { standers } from '../people.ts';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { CUT, PARTS, PUDDLE, RAIN_TOP, ROOFS, TONE } from './grey.ts';
import { camera, fill, key, scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, TOP = 24, LOW: [number, number, number] = [x0 - 6, BASE - 0.4, back - 4];
/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
const FOLK = makeFolk({ floor: BASE });
/** The distance field, once all parts stand. */
const solids = () => makeSolids(PARTS.blocks, { lo: LOW, size: [x1 - x0 + 12, TOP - LOW[1], front - back + 8], cell: 0.8 }, LIT.uniforms);
const SOFT = makeSoft({ renderer, uniforms: LIT.uniforms, low: [x0 - 12, LOW[1], back - 10], cells: [183, 26, 168], lamps: { at: () => [], warm: new Color(0xffc58a), pale: new Color(0xffe3c4), paleOver: 100 } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: TONE, horizon: [-14, 0],
  // The ceilings under the ground are lit, and the hall's a little less.
  rooms: `p.y < ${(STREET.slab + 0.4).toFixed(1)} ? 1.0 : abs(p.y - ${DECK.ceiling.toFixed(1)}) < 0.5 ? 0.6 : 0.0`,
  // The probes reach past the block, so its cut faces get light too. A row stands in each level.
  room: { lo: [x0 - 4, -10.9, back - 3], hi: [x1 + 4, 25.1, front + 3], count: [36, 13, 34] },
  values: fxValues(PROBEGI_FX, TOY),
});
/** The drops. None falls yet. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(x0, 0, back), size: new Vector3(x1 - x0, 40, front - back), roofs: ROOFS, top: RAIN_TOP });
// Where vehicles will drive: under the ground, on it and on the deck.
const AREA = { lo: [x0 - 8, back - 8], hi: [x1 + 8, front + 8], floors: [-9, 4], deep: BASE } as const;
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: PARTS, uReach: CUT.uReach, vehicles: V };
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3((x0 + x1) / 2, 0, (back + front) / 2), top: TOP, flare: () => {} });
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids });
/** The people, who only stand. The Dev sheet (?dev) edits FIGURES.values. */
const all = standers(260);
export const FIGURES = makePeople({ scene, cut: CUT, folk: FOLK, crowd: { all, t: 0 }, count: all.length, values: fxValues(FOLK_FX, TOY) });
