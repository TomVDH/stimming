// All of the light: the shared diorama kit with this place's sizes. Nothing drives yet, so the rays know no vehicle.
import { Color, Vector3 } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
import type { Person } from '../../../../shared/diorama/crowd.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makeFolk } from '../../../../shared/diorama/folk.js';
import { BLOCKLIGHT_FX } from '../../../../shared/diorama/light-fx.js';
import { makeLight } from '../../../../shared/diorama/light.js';
import { makeLit } from '../../../../shared/diorama/lit.js';
import { makePeople } from '../../../../shared/diorama/people.js';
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
import { BASE, BLOCK, LEVELS } from '../dims.ts';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { COVER, CUT, PARTS, PUDDLE, RAIN_TOP, ROOFS, TONE } from './grey.ts';
import { camera, fill, key, scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, TOP = 72, LOW: [number, number, number] = [x0 - 6, BASE - 0.4, back - 4];
/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
const FOLK = makeFolk({ floor: BASE });
/** The distance field, once all parts stand. */
const solids = () => makeSolids(PARTS.blocks, { lo: LOW, size: [x1 - x0 + 12, TOP - LOW[1], front - back + 8], cell: 0.8 }, LIT.uniforms);
const SOFT = makeSoft({ renderer, uniforms: LIT.uniforms, low: [x0 - 12, LOW[1], back - 10], cells: [310, 64, 87], lamps: { at: () => [], warm: new Color(0xffc58a), pale: new Color(0xffe3c4), paleOver: 100 } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: TONE, horizon: [-14, 0],
  // Strips light every ceiling under the street, and the one under the train hall's deck, by day and by night.
  rooms: 'p.y < -0.8 ? 1.0 : p.x > 33.0 && abs(p.y - 3.6) < 0.5 ? 1.3 : 0.0',
  // The probes reach past the block, so its cut faces get light too. One texture holds 16,384 probes at most.
  room: { lo: [x0 - 4, BASE + 1.5, back - 3], hi: [x1 + 4, 77, front + 3], count: [42, 26, 14] },
  values: fxValues(PROBEGI_FX, TOY),
});
/** The drops. The Dev sheet (?dev) edits RAIN.values. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(x0, 0, back), size: new Vector3(x1 - x0, 84, front - back), roofs: ROOFS, top: RAIN_TOP, cover: COVER, values: fxValues(BLOCKRAIN_FX, TOY) });
// Where vehicles will drive: on every level.
const AREA = { lo: [x0 - 8, back - 8], hi: [x1 + 8, front + 8], floors: [LEVELS.deep.rail, 0], deep: BASE } as const;
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: PARTS, uReach: CUT.uReach, vehicles: V };
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3((x0 + x1) / 2, 0, (back + front) / 2), top: TOP, flare: () => {} });
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids, cover: COVER });
// Nobody is here yet. The kit's cards need one figure, and it stands under the soil.
const nobody = [{ x: 0, y: BASE - 40, z: 0, dx: 1, dz: 0, size: 1, build: 0, pose: 0, seed: 0, ph: 0, gait: 0, state: 'wait', seen: 0 } as unknown as Person];
/** The people's cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({ scene, cut: CUT, folk: FOLK, crowd: { all: nobody, t: 0 }, count: 1, values: fxValues(FOLK_FX, TOY) });
