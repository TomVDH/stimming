// All of the light: the shared diorama kit, with grids over the whole street.
import { Color, Vector3 } from 'three';
import { fxValues } from '../../../../shared/fxrows.js';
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
import { BASE, BLOCK, TOP } from '../dims.ts';
import { makeWalkers } from '../people.ts';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { CUT, PARTS, PUDDLE, RAIN_TOP, ROOFS, TONE } from './grey.ts';
import { camera, fill, key, scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, LOW: [number, number, number] = [x0 - 6, BASE - 0.4, back - 4];
/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
// The field casts the houses' shadows at every level: the shadow map covers only the part in view.
LIT.uniforms.uFar.value = 1;
const FOLK = makeFolk({ floor: BASE });
/** The distance field over the whole street, once all parts stand. */
const solids = () => makeSolids(PARTS.blocks, { lo: LOW, size: [x1 - x0 + 12, TOP - LOW[1], front - back + 8], cell: 0.8 }, LIT.uniforms);
const SOFT = makeSoft({ renderer, uniforms: LIT.uniforms, low: [x0 - 12, LOW[1], back - 10], cells: [Math.ceil((x1 - x0 + 24) / 1.5), 28, 94], lamps: { at: () => [], warm: new Color(0xffc58a), pale: new Color(0xffe3c4), paleOver: 100 } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: TONE, horizon: [-6, 0], rooms: '0.0',
  // One probe stands every 10 m along the street, and every 8 m across. One picture holds no more columns of probes than this.
  room: { lo: [x0 - 4, 0.6, back - 3], hi: [x1 + 4, 36.6, front + 3], count: [116, 10, 14] },
  values: fxValues(PROBEGI_FX, TOY),
});
/** The drops. The Dev sheet (?dev) edits RAIN.values. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(x0, 0, back), size: new Vector3(x1 - x0, 50, front - back), roofs: ROOFS, top: RAIN_TOP, values: fxValues(BLOCKRAIN_FX, TOY) });
// Where the vehicles drive: on the Drive and past both ends, and on the first part of the side streets.
const AREA = { lo: [x0 - 52, -36], hi: [x1 + 52, 36], floors: [], deep: BASE } as const;
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: PARTS, uReach: CUT.uReach, vehicles: V };
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3((x0 + x1) / 2, 2, 0), top: TOP, flare: () => {} });
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids });
/** Who walks on the whole street. Only those near the point in view are drawn. */
export const WALKERS = makeWalkers(4);
/** The people's cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({ scene, cut: CUT, folk: FOLK, crowd: WALKERS.crowd, count: WALKERS.crowd.all.length, values: fxValues(FOLK_FX, TOY) });
