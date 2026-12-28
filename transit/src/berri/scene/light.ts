// All of the light: the shared diorama kit with this place's sizes. No vehicle drives yet.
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
import { daySky } from '../../../../shared/diorama/skin.js';
import { makeSoft } from '../../../../shared/diorama/soft.js';
import { makeSolids } from '../../../../shared/diorama/solid.js';
import { PROBEGI_FX } from '../../../../shared/probegi-fx.js';
import { makeVehicles, plainRoom } from '../../../../shared/vehicles/index.js';
import { VEHICLES_FX } from '../../../../shared/vehicles/vehicles-fx.js';
import { BASE, BERRI, BLOCK, HALL, LEVELS, MAISON, ROOMS } from '../dims.ts';
import { standers } from '../people.ts';
import { renderer, TOY } from '../setup.ts';
import { look } from '../view.ts';
import { COVER, CUT, PARTS, PUDDLE, RAIN_TOP, ROOFS, SKIN, TONE } from './grey.ts';
import { camera, fill, key, scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, TOP = 40, f = (v: number) => v.toFixed(1), LOW: [number, number, number] = [x0 - 6, BASE - 0.4, back - 4];
/** The light's shared state. The Dev sheet (?dev) edits LIT.values. */
export const LIT = makeLit({ renderer, camera, key, values: fxValues(BLOCKLIGHT_FX, TOY) });
const FOLK = makeFolk({ floor: BASE });
/** The distance field, once all parts stand. */
const solids = () => makeSolids(PARTS.blocks, { lo: LOW, size: [x1 - x0 + 12, TOP - LOW[1], front - back + 8], cell: 0.8 }, LIT.uniforms);
const SOFT = makeSoft({ renderer, uniforms: LIT.uniforms, low: [x0 - 12, LOW[1], back - 6], cells: [188, 48, 172], lamps: { at: () => [], warm: new Color(0xffc58a), pale: new Color(0xffe3c4), paleOver: 100 } });
/** The bounced light. The Dev sheet (?dev) edits GI.values. */
export const GI = makeProbes({
  renderer, lit: LIT, soft: SOFT, key, fill, tones: TONE, horizon: [BASE + 1, -3],
  // The ceilings of the hall, of the orange room and of the middle of the green room have an even light, for the lamps to come.
  rooms: `(p.x > ${ROOMS.orange.x0}.0 && p.x < ${ROOMS.orange.x1}.0 && p.z > ${BERRI.z0}.0 && p.z < ${BERRI.z1}.0 || p.x > ${MAISON.x0}.0 && p.x < ${MAISON.x1.toFixed(1)} && p.z > ${ROOMS.green.z0}.0 && p.z < ${ROOMS.green.z1}.0) && min(min(abs(p.y - ${f(HALL.ceiling)}), abs(p.y - ${f(LEVELS.orange.ceiling)})), abs(p.y - ${f(LEVELS.green.ceiling)})) < 0.35 ? 1.0 : 0.0`,
  // The probes reach past the block, so its cut faces get light too. One texture holds 16,384 probes at most.
  room: { lo: [x0 - 4, LEVELS.yellow.bed + 0.8, back - 3], hi: [x1 + 4, 34, front + 3], count: [29, 20, 28] },
  values: fxValues(PROBEGI_FX, TOY),
});
/** The drops. The Dev sheet (?dev) edits RAIN.values. */
export const RAIN = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(x0, -24, back), size: new Vector3(x1 - x0, 76, front - back), roofs: ROOFS, top: RAIN_TOP, cover: COVER, values: fxValues(BLOCKRAIN_FX, TOY) });
// Where vehicles will move: on the rails, in the streets and in the tunnels.
const AREA = { lo: [x0 - 8, back - 8], hi: [x1 + 8, front + 8], floors: [0, LEVELS.orange.rail], deep: BASE } as const;
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), open: daySky(renderer), surfaces: SKIN.surfaces, dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
/** The traced edges of the shadows. The Dev sheet (?dev) edits SHADE.values. */
export const SHADE = makeShade({ renderer, camera, key, values: fxValues(BLOCKSHADE_FX, TOY) });
const place = { scene, lit: LIT, soft: SOFT, gi: GI, rain: RAIN, parts: PARTS, uReach: CUT.uReach, vehicles: V };
export const RAYS = makeRays({ ...place, renderer, camera, key, look, folk: FOLK, shade: SHADE, puddle: PUDDLE, area: AREA, mid: new Vector3((x0 + x1) / 2, 0, (back + front) / 2), top: TOP, flare: () => {} });
export const LIGHTS = makeLight({ ...place, shade: SHADE, rays: RAYS, solids, cover: COVER });
/** The people, who only stand. The Dev sheet (?dev) edits FIGURES.values. */
const all = standers(320);
export const FIGURES = makePeople({ scene, cut: CUT, folk: FOLK, crowd: { all, t: 0 }, count: all.length, values: fxValues(FOLK_FX, TOY) });
