// All of the light: the shared diorama kit with this place's sizes, and the shared vehicles, which the rays know.
import { Vector3 } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import { makeFolk } from '../../../../shared/diorama/folk.js';
import { BLOCKLIGHT_FX } from '../../../../shared/diorama/light-fx.js';
import { LAMPSHADE_FX } from '../../../../shared/diorama/lampshade-fx.js';
import { makeLight } from '../../../../shared/diorama/light.js';
import { makeLit } from '../../../../shared/diorama/lit.js';
import { makeProbes } from '../../../../shared/diorama/probes.js';
import { BLOCKRAIN_FX } from '../../../../shared/diorama/rain-fx.js';
import { makeRain } from '../../../../shared/diorama/rain.js';
import { makeRays } from '../../../../shared/diorama/rays.js';
import { BLOCKSHADE_FX } from '../../../../shared/diorama/shade-fx.js';
import { makeShade } from '../../../../shared/diorama/shade.js';
import { makeSoft } from '../../../../shared/diorama/soft.js';
import { makeSolids } from '../../../../shared/diorama/solid.js';
import { PROBEGI_FX } from '../../../../shared/probegi-fx.js';
import { makeVehicles, plainRoom } from '../../../../shared/vehicles/index.js';
import { VEHICLES_FX } from '../../../../shared/vehicles/vehicles-fx.js';
import { BASE, BLOCK } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { COVER, CUT, PARTS, PUDDLE, RAIN_TOP, ROOFS, TONE } from './grey.ts';
import { LAMPS } from './lamps.ts';
import { camera, fill, key, scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, TOP = 24, LOW: [number, number, number] = [x0 - 6, BASE - 0.4, back - 4];
/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
/** The people as rays meet them. scene/people.ts fills it. */
export const FOLK = makeFolk({ floor: BASE });
/** The distance field, once all parts stand. */
const solids = () => makeSolids(PARTS.blocks, { lo: LOW, size: [x1 - x0 + 12, TOP - LOW[1], front - back + 8], cell: 0.7 }, LIT.uniforms);
const SOFT = makeSoft({ renderer, uniforms: LIT.uniforms, low: [x0 - 12, LOW[1], back - 10], cells: [174, 32, 168], lamps: { ...LAMPS.source, paleOver: 7 } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: TONE, horizon: [-30, -16], rooms: '0.0',
  // The probes reach past the block, so its cut faces get light too.
  room: { lo: [x0 - 4, -16, back - 3], hi: [x1 + 4, 18, front + 3], count: [34, 6, 33] },
  values: fxValues(PROBEGI_FX, TOY),
});
/** The drops. They fall into the trench too. The Dev sheet (?dev) edits RAIN.values. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(x0, -20, back), size: new Vector3(x1 - x0, 50, front - back), roofs: ROOFS, top: RAIN_TOP, cover: COVER, values: fxValues(BLOCKRAIN_FX, TOY) });
// Where the vehicles drive: the trench, the street and the guideway.
const AREA = { lo: [x0 - 8, back - 8], hi: [x1 + 8, front + 8], floors: [-6, 5], deep: BASE } as const;
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: PARTS, uReach: CUT.uReach, vehicles: V };
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3((x0 + x1) / 2, 0, (back + front) / 2), top: TOP, flare: LAMPS.flare, lampshade: fxValues(LAMPSHADE_FX, TOY) });
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids, cover: COVER });
