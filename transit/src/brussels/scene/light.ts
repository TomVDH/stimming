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
import { BASE, BLOCK, CANOPY, DECK, SHED } from '../dims.ts';
import { LAMPS_UNDER } from '../lamps.ts';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { COVER, CUT, PARTS, PUDDLE, RAIN_TOP, ROOFS, TONE } from './grey.ts';
import { LAMPS } from './lamps.ts';
import { camera, fill, key, scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, TOP = 44, LOW: [number, number, number] = [x0 - 6, BASE - 0.4, back - 4];
/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
/** The people as the rays know them. */
export const FOLK = makeFolk({ floor: BASE });
/** The distance field, once all parts stand. */
const solids = () => makeSolids(PARTS.blocks, { lo: LOW, size: [x1 - x0 + 12, TOP - LOW[1], front - back + 8], cell: 0.8 }, LIT.uniforms);
const SOFT = makeSoft({ renderer, uniforms: LIT.uniforms, low: [x0 - 12, LOW[1], back - 10], cells: [183, 46, 178], lamps: { ...LAMPS.source, at: () => [...LAMPS.source.at(), ...LAMPS_UNDER.map(({ x, y, z, power }) => [x, y, z, power] as const)], paleOver: DECK.rail } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: TONE, horizon: [-14, 0],
  // The ceilings under the street are lit, the one of the covered street a little less, and the platforms' roofs less again. The field makes a thin roof 1.1 m thick.
  rooms: `p.y < -1.0 ? 1.0 : abs(p.y - ${DECK.ceiling.toFixed(1)}) < 0.5 ? 0.6 : abs(p.y - ${CANOPY.y.toFixed(1)}) < 1.0 || abs(p.y - ${SHED.y.toFixed(1)}) < 1.0 ? 0.35 : 0.0`,
  // The probes reach past the block, so its cut faces get light too. A row stands in each level: both metro levels, the hall, and the covered street.
  room: { lo: [x0 - 4, -15.9, back - 3], hi: [x1 + 4, 46.1, front + 3], count: [36, 11, 35] },
  values: fxValues(PROBEGI_FX, TOY),
});
/** The drops. The Dev sheet (?dev) edits RAIN.values. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(x0, 0, back), size: new Vector3(x1 - x0, 40, front - back), roofs: ROOFS, top: RAIN_TOP, cover: COVER, values: fxValues(BLOCKRAIN_FX, TOY) });
// Where the vehicles drive: under the street, on it and on the viaduct.
const AREA = { lo: [x0 - 8, back - 8], hi: [x1 + 8, front + 8], floors: [-9, 5], deep: BASE } as const;
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: PARTS, uReach: CUT.uReach, vehicles: V };
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3((x0 + x1) / 2, 0, (back + front) / 2), top: TOP, flare: LAMPS.flare, lampshade: fxValues(LAMPSHADE_FX, TOY) });
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids, cover: COVER });
