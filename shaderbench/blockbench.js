// @ts-check
// The Shader bench's diorama cards: shared/diorama/ on one small cut-open block, WebGL2, three.js 0.170.
// Ten cards share this canvas. The open card's knobs go to its own part, and all other parts keep their defaults.
// It draws on change. Play runs the rain, and turns the camera on the Cutaway card.
import { ACESFilmicToneMapping, BoxGeometry, Color, CylinderGeometry, Matrix4, PCFShadowMap, Vector3, WebGLRenderer } from 'three';
import { makeConditions } from '../shared/conditions.js';
import { makeCurbs } from '../shared/diorama/curb.js';
import { CUTAWAY_FX } from '../shared/diorama/cut-fx.js';
import { makeCut } from '../shared/diorama/cut.js';
import { makeDay } from '../shared/diorama/day.js';
import { flight, holeOf } from '../shared/diorama/flights.js';
import { makeFolk } from '../shared/diorama/folk.js';
import { BLOCKLIGHT_FX } from '../shared/diorama/light-fx.js';
import { makeLight } from '../shared/diorama/light.js';
import { makeLit } from '../shared/diorama/lit.js';
import { makeLamps } from '../shared/diorama/lamps.js';
import { makeParts, TONES } from '../shared/diorama/parts.js';
import { makeTrees } from '../shared/diorama/trees.js';
import { makePeople } from '../shared/diorama/people.js';
import { makeProbes } from '../shared/diorama/probes.js';
import { PUDDLEMIRROR_FX } from '../shared/diorama/puddle-fx.js';
import { makePuddle } from '../shared/diorama/puddle.js';
import { BLOCKRAIN_FX } from '../shared/diorama/rain-fx.js';
import { makeRain } from '../shared/diorama/rain.js';
import { BLOCKWATER_FX } from '../shared/diorama/water-fx.js';
import { makeWater } from '../shared/diorama/water.js';
import { FOUNTAIN_FX } from '../shared/diorama/fountain-fx.js';
import { makeFountain } from '../shared/diorama/fountain.js';
import { LEVEL } from '../shared/diorama/level.js';
import { makeRays } from '../shared/diorama/rays.js';
import { FARRIDGE_FX } from '../shared/diorama/ridge-fx.js';
import { makeRidge } from '../shared/diorama/ridge.js';
import { LAMPSHADE_FX } from '../shared/diorama/lampshade-fx.js';
import { BLOCKSCREEN_FX } from '../shared/diorama/screen-fx.js';
import { BLOCKSHADE_FX } from '../shared/diorama/shade-fx.js';
import { makeShade } from '../shared/diorama/shade.js';
import { SKIN_FX } from '../shared/diorama/skin-fx.js';
import { makeSkin, roofGlsl } from '../shared/diorama/skin.js';
import { makeSoft } from '../shared/diorama/soft.js';
import { makeSolids } from '../shared/diorama/solid.js';
import { makeWeather } from '../shared/diorama/weather.js';
import { makeWorld } from '../shared/diorama/world.js';
import { PROBEGI_FX } from '../shared/probegi-fx.js';
import { makeVehicles, plainRoom } from '../shared/vehicles/index.js';
import { SHIPS } from '../shared/vehicles/sizes.js';
import { makeSway } from '../shared/vehicles/springs.js';

const DEG = Math.PI / 180;
// The block in metres: x along the street, y over the road, z to the viewer.
const X = 22, BACK = -20, FRONT = 12, KERB = [-7, 3], PAVE = 0.15, HALL = -5.2, UNDER = -1.2, BASE = -7, HOUSE = -12, TOP = 8.2;
// The roof of the shelter, too thin for the distance field.
const SHELTER = [-13, -7, 4.2, 6], SHELTER_HIGH = 2.6;
/** @type {[number, number, number][]} */
const LAMPS = [[-14, 6.4, 1.6], [0, 6.4, 1.6], [14, 6.4, 1.6], [-7, 6.4, -5.6], [9, 6.4, -5.6]];
const STAIR = flight(1, PAVE, HALL, 1, 8.6, 2.6);
// The lines of the streets run past the block, out to here.
const FAR = 62;

/**
 * Builds the block's parts.
 * @param {import('../shared/diorama/parts.js').Parts} P
 */
function build(P) {
  const { box, slab, plate, into, add, escalator, prism } = P, hole = holeOf(STAIR, PAVE - UNDER);
  // The ground, with the hall under it.
  slab('road', -X, X, UNDER, 0, KERB[0], KERB[1], []);
  slab('floor', -X, X, UNDER, PAVE, KERB[1], FRONT, [hole]);
  slab('floor', -X, X, UNDER, PAVE, HOUSE, KERB[0], []);
  slab('floor', -X, X, UNDER, PAVE, BACK, HOUSE, []);
  for (const s of [-1, 1]) {
    box('road', s * X, s * FAR, UNDER, 0, KERB[0], KERB[1]);
    box('floor', s * X, s * FAR, UNDER, PAVE, KERB[1], KERB[1] + 3);
    box('floor', s * X, s * FAR, UNDER, PAVE, KERB[0] - 3, KERB[0]);
  }
  for (let x = -FAR + 2; x < FAR; x += 6) box('paint', x, x + 3, 0.004, 0.012, -2.06, -1.94);
  box('floor', -X, X, HALL - 0.6, HALL, BACK, FRONT);
  box('soil', -X, X, BASE, HALL - 0.6, BACK, FRONT);
  into('earth', () => box('soil', -X, X, BASE, UNDER, BACK - 4, BACK));
  // A lawn with two trees.
  box('grass', 12, X - 0.6, PAVE, PAVE + 0.12, 6.4, FRONT - 0.6);
  // A brick wall stands round the grass, with a wooden bench before it.
  box('brick', 11.7, 12, PAVE, PAVE + 0.55, 6.1, FRONT - 0.6);
  box('brick', 12, X - 0.6, PAVE, PAVE + 0.55, 6.1, 6.4);
  box('wood', 13.2, 16.2, PAVE + 0.4, PAVE + 0.48, 5.3, 5.8);
  for (const x of [13.5, 15.8]) box('steel', x, x + 0.08, PAVE, PAVE + 0.4, 5.35, 5.75);
  const { tree } = makeTrees(P);
  tree({ x: 15, z: 9, foot: PAVE + 0.12, high: 5.4, shape: 'round' });
  tree({ x: 19.2, z: 8.2, foot: PAVE + 0.12, high: 4.6, shape: 'column' });
  // The hall: columns, a glass box, rails and the stairs.
  for (const x of [-15, -5, 15]) for (const z of [-13, -3, 7]) box('pale', x - 0.35, x + 0.35, HALL, UNDER, z - 0.35, z + 0.35);
  box('glass', -13.5, -9.5, HALL, HALL + 2.6, -10, -6);
  box('zinc', -13.7, -9.3, HALL + 2.6, HALL + 2.8, -10.2, -5.8);
  for (const z of [-17.4, -16]) box('rail', -X, X, HALL, HALL + 0.16, z, z + 0.08);
  box('ribs', -X, X, HALL, HALL + 0.02, -14.4, -13.8);
  escalator(STAIR);
  // The house: two floors on columns, with glass to the street.
  for (const x of [-X + 0.6, -11, 0, 11, X - 0.6]) for (const z of [HOUSE + 0.4, BACK + 0.8]) box('pale', x - 0.3, x + 0.3, PAVE, TOP - 0.4, z - 0.3, z + 0.3);
  slab('slab', -X, X, 4, 4.3, BACK, HOUSE + 0.8, []);
  box('slab', -X, X, TOP - 0.4, TOP, BACK, HOUSE + 0.8);
  for (let x = -X + 1; x < X; x += 2.1) for (const [a, b] of [[PAVE, 4], [4.3, TOP - 0.4]]) box('steel', x - 0.04, x + 0.04, a, b, HOUSE - 0.04, HOUSE + 0.04);
  into('pane', () => { box('glass', -X, X, PAVE, 4, HOUSE - 0.02, HOUSE + 0.02); box('glass', -X, X, 4.3, TOP - 0.4, HOUSE - 0.02, HOUSE + 0.02); });
  for (const x of [-17, -6, 6, 16]) { box('ochre', x - 1.2, x + 1.2, PAVE, 1.05, -17, -16.2); box('cream', x - 1, x + 1, 4.3, 5.1, -17, -16.2); }
  // Lit rooms upstairs, for the window light.
  for (const [k, x] of [-X + 1.04, -X + 3.14, -X + 9.44, 1.04, 5.24, 7.34, 13.64].entries()) add(new BoxGeometry(2.02, 3, 0.04).translate(x + 1.05, 6, HOUSE + 0.06), 'glow', undefined, new Color(k % 3 ? 1 : 0.6, k % 3 ? 1 : 0.56, k % 2 ? 1 : 1.3));
  // The walls that open.
  into('left', () => { box('wall', -X, -X + 0.5, HALL, UNDER, BACK, FRONT); box('wall', -X, -X + 0.3, PAVE, 4, BACK, HOUSE); box('wall', -X, -X + 0.3, 4.3, TOP, BACK, HOUSE); });
  into('right', () => { box('wall', X - 0.5, X, HALL, UNDER, BACK, FRONT); box('wall', X - 0.3, X, PAVE, 4, BACK, HOUSE); box('wall', X - 0.3, X, 4.3, TOP, BACK, HOUSE); });
  into('back', () => { box('wall', -X, X, HALL, UNDER, BACK, BACK + 0.5); box('wall', -X, X, PAVE, 4, BACK, BACK + 0.3); box('wall', -X, X, 4.3, TOP, BACK, BACK + 0.3); });
  into('front', () => box('wall', -X, X, HALL, UNDER, FRONT - 0.5, FRONT));
  // Thin things, for the traced shadows: a shelter, railings, a bench and the lamp posts.
  const [a, b, c, d] = SHELTER;
  box('zinc', a, b, PAVE + 2.45, PAVE + 2.53, c, d);
  for (const x of [a + 0.1, (a + b) / 2, b - 0.1]) box('steel', x - 0.03, x + 0.03, PAVE, PAVE + 2.45, d - 0.13, d - 0.07);
  for (const y of [0.45, 0.6]) box('red', a + 0.6, b - 0.6, PAVE + y - 0.03, PAVE + y, d - 0.6, d - 0.2);
  const [ha, hb, hc, hd] = [hole.a, hole.b, hole.c, hole.d];
  for (const z of [hc - 0.06, hd + 0.06]) {
    box('steel', ha, hb, PAVE + 1.02, PAVE + 1.08, z - 0.03, z + 0.03);
    for (let x = ha; x <= hb + 0.01; x += (hb - ha) / 24) box('steel', x - 0.012, x + 0.012, PAVE, PAVE + 1.02, z - 0.012, z + 0.012);
  }
  for (const [x, y, z] of LAMPS) {
    const s = z > 0 ? 1 : -1, foot = z + s * 2;
    add(new CylinderGeometry(0.05, 0.08, y + 0.1 - PAVE, 8).translate(x, (y + 0.1 + PAVE) / 2, foot), 'zinc');
    box('zinc', x - 0.03, x + 0.03, y + 0.06, y + 0.12, foot, z);
    box('zinc', x - 0.16, x + 0.16, y, y + 0.06, z - 0.35, z + 0.35);
  }
  prism('yellow', [[10.2, PAVE], [10.9, PAVE], [10.9, PAVE + 1.5], [10.2, PAVE + 1.7]], 'z', 4.4, 4.9);
  plate('pale', [[-20, 8], [-15.5, 8], [-16.5, 10.6], [-19, 10.6]], PAVE, PAVE + 0.4);
  const curb = makeCurbs(P, PAVE);
  curb([[-FAR, KERB[1]], [FAR, KERB[1]]], [-FAR, KERB[1] + 1]);
  curb([[-FAR, KERB[0]], [FAR, KERB[0]]], [-FAR, KERB[0] - 1]);
}

/** Who stands on the block: x, floor, z, the way they face, and the stride. */
const STANDS = /** @type {const} */ ([[-10.6, PAVE, 5, 0, 1, 0], [-8.4, PAVE, 5.1, 1, 0, 0], [-1.6, PAVE, 6.4, 1, 0, 1], [-3.4, PAVE, 9.6, -1, 0, 1], [6.6, PAVE, 3.9, -1, 0, 1], [13, PAVE, 4.6, 1, 0, 1], [-4, PAVE, -8.6, 1, 0, 1], [3, PAVE, -9.6, -1, 0, 0], [11, PAVE, -8.2, -1, 0, 1], [-8, HALL, 2, 1, 0, 1], [-6, HALL, -12, 0, -1, 0], [0, HALL, -12.4, 0, -1, 0], [2, HALL, 0, 1, 0, 1], [8, HALL, -4, -1, 0, 1], [12, HALL, -11.8, 0, -1, 0]]);

/** The front and the values of each card's part. */
const FRONTS = { cutaway: CUTAWAY_FX, blockskin: SKIN_FX, blocklight: BLOCKLIGHT_FX, blockshade: BLOCKSHADE_FX, blockscreen: BLOCKSCREEN_FX, lampshade: LAMPSHADE_FX, puddlemirror: PUDDLEMIRROR_FX, blockrain: BLOCKRAIN_FX, fountain: FOUNTAIN_FX, blockwater: BLOCKWATER_FX, farridge: FARRIDGE_FX };
// Two rows of water jets on a dark plate in the pavement, for the Fountain card.
const PLATE = [-9.4, -0.6, 6.9, 11.6], JETS = [8, 10.6].flatMap((z, k) => Array.from({ length: 6 }, (_, i) => ({ x: -8.5 + i * 1.4, y: PAVE + 0.03, z, high: k ? 1.3 : 2, turn: i / 6 + k * 0.08 })));

// A long basin with a stone rim in the pavement, for the Block water card. A model of the harbour ferry sails round in it.
const BASIN = [-10, 0.6, 6, 11.4], POOL = PAVE + 0.32, MODEL = 0.04, ROUND = { x: -4.7, z: 8.7, a: 3.6, b: 1.5, turn: 0.28 };
/** Where the model ferry is at a time, and its way. */
const sailAt = t => { const { x, z, a, b, turn } = ROUND, w = t * turn, u = -a * Math.sin(w), v = b * Math.cos(w), d = Math.hypot(u, v); return { x: x + a * Math.cos(w), z: z + b * Math.sin(w), u: u / d, v: v / d, speed: d * turn }; };

// Made-up mountains for the Far ridge card: five outlines, the far ones higher.
const HILLS = { from: -75, step: 0.5, bands: [7, 11, 16, 23, 32].map((km, k) => ({ km, rise: Array.from({ length: 301 }, (_, i) => { const a = i / 10 + k * 7.3; return Math.round(Math.max(0, 90 + 65 * k + (60 + 14 * k) * Math.sin(a * 0.71) + 48 * Math.sin(a * 1.9 + k) + 20 * Math.sin(a * 4.7) + 8 * Math.sin(a * 11.3))); }) })) };

/**
 * Builds the block on the frame's canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx Its view() takes the dragged camera.
 */
export async function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const own = /** @type {Record<string, Record<string, number>>} */ (Object.fromEntries(Object.entries(FRONTS).map(([id, fx]) => [id, { ...fx.defaults }])));
  const world = makeWorld({ low: [-30, BASE, BACK - 4], high: [30, 10, FRONT + 2], mid: [0, 0, -4], sun: [-36, 47, 86], rear: [30, 30, -80] });
  const { scene, camera, fill, key } = world, look = new Vector3(0, -0.6, -3);

  const puddle = makePuddle({ renderer, scene, camera, fill, picture: own.puddlemirror });
  const roofs = roofGlsl([/** @type {[number, number, number, number]} */ (SHELTER)], SHELTER_HIGH);
  const cut = makeCut({
    dark: world.dark, x0: -X, x1: X, back: BACK, front: FRONT,
    ways: { left: [FAR - 4, X + 1.5], right: [FAR - 4, X + 1.5], back: [40, 4.5 - BACK], front: [30, FRONT + 0.04] },
    high: [-6, -4], highFront: [-6, -4],
    storeys: [{ below: UNDER + 0.1, foot: HALL, top: UNDER }, { below: 4.15, foot: PAVE, top: 4 }, { foot: 4.3, top: TOP }],
    earth: [UNDER, BASE - 1], values: own.cutaway,
  });
  const skin = makeSkin({ renderer, wet: puddle.uniforms, roofs, top: 9, paving: { wide: `p.y < ${(HALL + 1).toFixed(1)}`, hall: `p.z < ${HOUSE.toFixed(1)}`, smooth: `p.y < ${(HALL + 1).toFixed(1)}` }, values: own.blockskin });
  const parts = makeParts({ scene, front: FRONT, paint: k => cut.paint(k, skin.dress), depth: cut.depth });
  build(parts);
  parts.weld();
  const plate = parts.piece(() => parts.box('black', PLATE[0], PLATE[1], PAVE - 0.05, PAVE + 0.03, PLATE[2], PLATE[3]));
  plate.visible = false;
  const basin = parts.piece(() => {
    const [a, b, c, d] = BASIN;
    for (const [p, q, r, s] of [[a - 0.4, b + 0.4, c - 0.4, c], [a - 0.4, b + 0.4, d, d + 0.4], [a - 0.4, a, c, d], [b, b + 0.4, c, d]]) parts.box('pale', p, q, PAVE - 0.05, POOL + 0.13, r, s);
  });
  basin.visible = false;
  // The lamps' faces.
  const lamps = makeLamps({ scene, parts }), m = new Matrix4();
  for (const [x, y, z] of LAMPS) lamps.light(x, y - 0.01, z);
  lamps.build();

  const area = /** @type {const} */ ({ lo: [-32, -28], hi: [32, 20], floors: [] });
  const vehicles = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: cut.dress, mirror: area });
  const cars = vehicles.cars('sedan', 2), bus = vehicles.body('cityBus', 1), bike = vehicles.body('cityBike', 1), still = makeSway();
  for (const [x, z, turn, paint] of [[-1, 0.9, 0, 0x7c2a26], [13, -4.7, Math.PI, 0x24465e]]) cars.set(m.makeRotationY(turn).setPosition(x, 0, z), { way: 0, sway: still, brake: false, paint: new Color(paint) });
  cars.done();
  bus.set(m.makeRotationY(Math.PI).setPosition(-9, 0, -4.9), { near: 0, far: 0, leads: true, sway: still });
  bus.done();
  bike.set(m.makeRotationY(0.2).setPosition(8.6, PAVE, 4.6), { near: 0, far: 0, leads: true, sway: still });
  bike.done();

  const lit = makeLit({ renderer, camera, key, values: own.blocklight }), folk = makeFolk();
  const low = /** @type {[number, number, number]} */ ([-32, BASE - 0.4, -28]);
  const solids = () => makeSolids(parts.blocks, { lo: low, size: [64, 18.4, FRONT + 28], cell: 0.5 }, lit.uniforms);
  const soft = makeSoft({ renderer, uniforms: lit.uniforms, low: [-36, low[1], -30], cells: [48, 13, 32], lamps: lamps.source });
  const gi = makeProbes({
    renderer, lit, soft, key, fill, tones: TONES, horizon: [-6, 6],
    room: { lo: [-X + 1, HALL + 0.6, BACK + 1], hi: [X - 1, 10, FRONT - 0.6], count: [19, 7, 15] },
    // The ceilings of the hall and of the house are lit.
    rooms: `p.y < -1.0 ? 1.0 : p.z < ${HOUSE.toFixed(1)} && p.z > ${BACK.toFixed(1)} && p.y < ${TOP.toFixed(1)} ? 0.45 : 0.0`,
    values: { ...PROBEGI_FX.defaults },
  });
  const rain = makeRain({ renderer, scene, camera, fill, look, lo: new Vector3(-34, 0, -30), size: new Vector3(68, 20, 48), roofs, top: 9, far: 9000, near: 5000, values: own.blockrain });
  const fountain = makeFountain({ renderer, scene, key, fill, jets: JETS, values: own.fountain });
  fountain.show(false);
  const [wa, wb, wc, wd] = BASIN, water = makeWater({ renderer, scene, camera, key, fill, level: POOL, outline: [[wa, wc], [wb, wc], [wb, wd], [wa, wd]], again: () => { if (shown && !raf) draw(); }, values: own.blockwater, boat: { long: SHIPS.ferry.long * MODEL, wide: SHIPS.ferry.wide * MODEL, hull: 4.5 * MODEL, cell: 0.02 } });
  water.show(false);
  const model = vehicles.body('ferry', 1, { parked: true });
  model.done();
  const ridge = makeRidge({ scene, fill, outlines: HILLS, back: 0, cover: () => weather.conditions.air.clouds, values: own.farridge });
  ridge.show(false);
  const shade = makeShade({ renderer, camera, key, values: own.blockshade });
  const place = { scene, lit, soft, gi, rain, parts, uReach: cut.uReach, vehicles };
  const rays = makeRays({ ...place, renderer, camera, key, look, folk, shade, puddle: water.beside(puddle), area, mid: new Vector3(0, 2, -4), top: 11, flare: lamps.flare, screen: own.blockscreen, lampshade: own.lampshade });
  const lights = makeLight({ ...place, shade, rays, solids, effects: [fountain, water] });
  const all = STANDS.map(([x, y, z, dx, dz, gait], i) => ({ x, y, z, dx, dz, gait, ph: i * 1.7, build: i % 3, pose: gait ? 0 : [0, 2, 1][i % 3], seed: (i * 0.37) % 1, size: 0.94 + 0.02 * (i % 6), state: 'wait', seen: 1 }));
  const people = makePeople({ scene, cut, folk, crowd: { all: /** @type {any} */ (all), t: 0 }, count: all.length });

  const weather = makeWeather({ conditions: makeConditions({ direction: { x: 0.82, z: -0.57 } }), uWet: puddle.uniforms.uWet });
  const day = makeDay({
    renderer, world, lit, gi, lights, rays, cut, weather, hour: 16, runs: false, front: { hour: 16.13, way: [-36, 47, 86] }, pace: () => 0, streets: () => {},
    tell(now) { lamps.shine(now.lamps); people.dim(0.3 + 0.7 * now.day); },
  });

  let vals = /** @type {Record<string, any>} */ ({ yaw: 28, pitch: 20, zoom: 1, height: -0.6, depth: -3, hour: 16, storm: 0, full: 1 }), id = 'cutaway', off = false;
  let shown = false, playing = false, ready = false, raf = 0, last = 0, light = '';
  // Two copies that run side by side share one time.
  ctx.clock.t ??= 0;
  let seen = 0;

  /** Puts the camera where the knobs say. Its distance keeps the block in a narrow frame. */
  function aim() {
    look.set(0, vals.height, vals.depth);
    const tan = Math.tan(camera.fov * DEG / 2), dist = 19.5 / tan / Math.min(1, camera.aspect / 1.6) / vals.zoom, a = vals.yaw * DEG, e = vals.pitch * DEG;
    camera.position.set(Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist).add(look);
    camera.lookAt(look);
    camera.far = dist + 200;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  /** Draws one frame. True while a wall moves. */
  function draw(dt = 0) {
    if (!ready) return false;
    aim();
    // With the effect off, no wall opens.
    const wide = own.cutaway.angle;
    if (off && id === 'cutaway') own.cutaway.angle = 91;
    const moves = cut.step(vals.yaw, look.y, dt, !dt);
    own.cutaway.angle = wide;
    people.draw(vals.yaw);
    renderer.shadowMap.needsUpdate = true;
    const { swell, chop, sets, rings } = weather.conditions.air;
    rain.step(playing ? dt : 0, weather.conditions.air.air, weather.wind());
    if (basin.visible) {
      const { x, z, u, v } = sailAt(ctx.clock.t), k = MODEL;
      model.set(m.set(k * u, 0, -k * v, x, 0, k, 0, POOL, k * v, 0, k * u, z, 0, 0, 0, 1), { leads: true });
      water.sail(off ? [] : Array.from({ length: 60 }, (_, i) => ({ ...sailAt(ctx.clock.t - i * 0.15), age: i * 0.15 })));
    }
    model.done();
    water.take({ seaTime: ctx.clock.t, lakeSwell: swell, lakeChop: chop, lakeSets: sets, rings });
    rays.draw(!dt);
    renderer.info.reset();
    renderer.render(scene, camera);
    const { calls, triangles } = renderer.info.render;
    // A still view mirrors itself, not the frame before it.
    if (rays.screen.keep() && !dt) { rays.draw(true); renderer.render(scene, camera); rays.screen.keep(); }
    ctx.read({ calls, triangles });
    return moves;
  }
  /** Sets the hour, the weather and the lit rooms again when one of them changed. */
  function relight() {
    const now = [vals.hour, vals.storm, own.blocklight.room, own.blocklight.sun].join();
    if (now === light) return;
    light = now;
    weather.set(vals.storm);
    day.set(vals.hour);
    if (vals.storm > 0) puddle.ready(() => { if (shown && !raf) draw(); });
  }
  function frame(/** @type {number} */ now) {
    raf = 0;
    if (!shown || document.hidden) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (playing) {
      if (ctx.lead) ctx.clock.t += dt;
      weather.run(ctx.clock.t - seen);
      fountain.step(ctx.clock.t - seen, weather.wind());
      seen = ctx.clock.t;
      // The camera goes round, so each wall opens in turn.
      if (id === 'cutaway' && ctx.lead) { vals.yaw = ((vals.yaw + dt * 14 + 540) % 360) - 180; ctx.view({ yaw: vals.yaw }); }
    }
    if (draw(dt) || playing) raf = requestAnimationFrame(frame);
  }
  function wake() { if (shown && ready && !raf) { last = 0; raf = requestAnimationFrame(frame); } }

  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((vals.yaw - e.movementX * 0.35 + 540) % 360) - 180, pitch = Math.max(4, Math.min(80, vals.pitch + e.movementY * 0.25));
    Object.assign(vals, { yaw, pitch });
    ctx.view({ yaw, pitch });
    wake();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });

  aim();
  await lights.lightUp();
  weather.set(0);
  day.set(16);
  await Promise.all([renderer.compileAsync(scene, camera), rays.ready()]);
  ready = true;

  return {
    size(/** @type {number} */ w, /** @type {number} */ h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (shown) draw();
    },
    set(/** @type {Record<string, any>} */ v, /** @type {any} */ left, /** @type {number} */ _split, /** @type {string} */ card) {
      const turned = card === id && v.yaw !== vals.yaw;
      vals = { ...vals, ...v };
      id = card;
      off = left === 'off';
      // The other cards' parts go back to their defaults.
      for (const [k, fx] of Object.entries(FRONTS)) for (const key of Object.keys(fx.defaults)) own[k][key] = k === id && key in v ? v[key] : /** @type {Record<string, number>} */ (fx.defaults)[key];
      skin.tune();
      shade.tune();
      plate.visible = id === 'fountain';
      fountain.show(plate.visible);
      basin.visible = id === 'blockwater';
      water.show(basin.visible);
      ridge.show(id === 'farridge');
      // Nobody stands in the water.
      for (const f of all) f.seen = basin.visible && f.x > BASIN[0] - 0.4 && f.x < BASIN[1] + 0.4 && f.z > BASIN[2] - 0.4 && f.z < BASIN[3] + 0.4 ? 0 : 1;
      lights.setFull(!!vals.full);
      // Only these two cards show the pass, so the other cards' pictures stay the same.
      LEVEL.set(id !== 'blockscreen' && id !== 'lampshade' ? null : vals.full ? 'high' : 'medium');
      relight();
      // A turn of the camera lets the walls move at their own pace.
      if (turned) wake(); else if (shown) draw();
    },
    show(/** @type {boolean} */ on) {
      shown = on;
      if (on) { draw(); if (playing) wake(); } else { cancelAnimationFrame(raf); raf = 0; }
    },
    play(/** @type {boolean} */ on) { playing = on; seen = ctx.clock.t; if (on) wake(); },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
