// The parked cars: shared kinds, each car with its own paint.
import { BoxGeometry, type BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Mesh, MeshBasicMaterial, Vector2 } from 'three';
import type { MeshStandardNodeMaterial } from 'three/webgpu';
import { addTrack, bakeRide, blink, CAR_PAINTS, capped, carPaint, CARS as KINDS, makeCabin, makeCar, makeRide, rareCar, rigCar, SPRINGS, stepRide, stillSway } from './carkit.js';
import type { Ride, Track } from './carkit.js';
import type { Lean } from '../street.ts';
import { reduced } from '../../../shared/stim.js';
import { TABLE, TABLES } from '../lane.ts';
import { tonnes } from '../lot.ts';
import { G, T } from '../gpu.ts';
import { look, site } from '../site.ts';
import { RED, WARM } from './glow.ts';
import { fades } from './fade.ts';
import { shines } from './env.ts';
import { camera, scene } from './world.ts';

const CARS = site.cars;
// Hatchbacks, sedans and SUVs fill most bays; a van is the odd one.
// A pickup is longer than a pallet, so none comes in.
const MIX = [
  'hatch', 'hatch', 'hatch', 'sedan', 'sedan', 'sedan', 'suv', 'suv', 'suv',
  'small', 'small', 'estate', 'estate', 'evhatch', 'evsedan', 'van', 'van',
];
// The rare car of the shared vehicles: some pages have one. It keeps its own paint.
const RARE = rareCar(), RARE_PAINT = 0x0a4638;
const TONNES: Record<string, number> = { small: 0.9, compact: 1.1, hatch: 1.2, sedan: 1.5, estate: 1.6, suv: 1.8, evhatch: 1.7, evsedan: 1.9, van: 2.3 };

/** How strongly the cars mirror the room. */
export const SHINE = { value: 0.35 };

const dressed: MeshStandardNodeMaterial[] = [];
export function setShine(v: number) {
  SHINE.value = v;
  for (const m of dressed) m.envMapIntensity = v;
}

// The headlamps share the bright metal with the hubs and spokes.
const CHROME = 0x969a9f;
const TAIL = 0x5a0d0a;
// The light of a lit lamp.
// The tail lamps burn low, so the stop lamps show at night.
const GLOW = new Map([[CHROME, new Color(WARM).multiplyScalar(5)], [TAIL, new Color(RED).multiplyScalar(0.36)]]);
// The stop lamps' light.
// A stronger red turns orange in the tone map.
const STOP = new Color(RED).multiplyScalar(0.9);
// The middle of the headlamps: their front, and their height.
function noseOf(g: BufferGeometry): Nose {
  const { position: p, hub } = g.attributes, nose = { x: 0, y: 0 };
  let low = Infinity, high = -Infinity;
  // The hub of a body part is 0.
  for (let i = 0; i < p.count; i++) if (!hub.getY(i)) { nose.x = Math.max(nose.x, p.getX(i)); low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); }
  nose.y = (low + high) / 2;
  return nose;
}

// Every part of a model is one mesh with an instance for each car that it draws.
// So hundreds of cars cost tens of draws.
interface Nose { x: number; y: number }
type PerCar = Record<'place' | 'ride' | 'tint' | 'lamp', InstancedBufferAttribute>;
interface Model { parts: InstancedBufferGeometry[]; per: PerCar; n: number }
// Each kind has a fine model for near cars and a simple one for far cars.
interface Kind { near: Model; far: Model; nose: Nose; size: { wb: number; track: number } }
// A car's place is its x, y and z, and its turn.
const spot = T.attribute('place', 'vec4'), cos = T.cos(spot.w), sin = T.sin(spot.w), tint = T.attribute('tint', 'vec4'), lamp = T.attribute('lamp', 'vec4');
const level = T.mat4(T.vec4(cos, 0, sin.negate(), 0), T.vec4(0, 1, 0, 0), T.vec4(sin, 0, cos, 0), T.vec4(spot.xyz, 1));
// On a floor that tilts, the car also turns about z.
const tip = look.lean ? look.lean(spot.x) : null, tc = tip && T.cos(tip), ts = tip && T.sin(tip);
const place = tip ? T.mat4(T.vec4(cos.mul(tc), cos.mul(ts), sin.negate(), 0), T.vec4(ts.negate(), tc, 0, 0), T.vec4(sin.mul(tc), sin.mul(ts), cos, 0), T.vec4(spot.xyz, 1)) : level;
// All the models share one material for each finish, so its shader builds once.
const finishes = new Map<string, MeshStandardNodeMaterial>();
const rounds = (kind: string) => kind !== 'van' && kind !== RARE;
// The mirror of the close-up car's headlamps, by its roughness.
const BEAM = 0.09, BEAM_GLOW = new Color(WARM).multiplyScalar(2);
function model(kind: string, seed: number, far: boolean) {
  // The rare car's near model is the close-up one, with a material for each of its parts.
  const close = kind === RARE && !far;
  const car = capped(() => makeCar(o => o, { kind, seed, rig: true, far, round: rounds(kind), finish: kind === RARE ? 'metal' : 'gloss' })), { wb, track } = car;
  // The shared module lights the lamps: their level, the stop lamps, then the two indicators.
  // The close-up car's lamps have their own light.
  const body = rigCar(T, G, car, { place, lamps: { level: lamp.x, stop: lamp.y, turn: lamp.zw, head: GLOW.get(CHROME), tail: GLOW.get(TAIL), brake: STOP } });
  // Each car has its own paint.
  body.colorNode = tint.rgb;
  let nose: Nose = { x: 0, y: 0 };
  const zeros = (n: number) => new InstancedBufferAttribute(new Float32Array(n * CARS), n);
  // ride: the way forward and the body's lean. tint: the paint, then how far the car is gone.
  // lamp: how far the lamps are on, the stop lamps, the left indicator, the right one.
  const per: PerCar = { place: zeros(4), ride: zeros(4), tint: zeros(4), lamp: zeros(4) };
  const parts = (car.group.children as Mesh[]).map(o => {
    o.updateMatrix();
    const mine = o.material as MeshStandardNodeMaterial, hex = mine.color.getHex(), own = o.geometry.applyMatrix4(o.matrix);
    const id = mine.map ? 'pad' : close ? mine.uuid : mine === body ? 'paint' : String(hex), glow = close ? (mine.roughness === BEAM ? BEAM_GLOW : undefined) : GLOW.get(hex);
    let m = finishes.get(id);
    if (!m) {
      finishes.set(id, m = mine);
      fades(m, tint.a);
      if (!m.map) {
        shines(m, SHINE.value);
        dressed.push(m);
      }
      // The close-up car's headlamp mirror keeps the toy's own light.
      if (glow && close) m.emissiveNode = T.vec3(glow.r, glow.g, glow.b).mul(lamp.x).mul(T.step(T.attribute('hub', 'vec3').y, 1e-5));
    } else if (m !== mine) {
      mine.map?.dispose();
      mine.dispose();
    }
    // WebGPU takes eight vertex buffers, so a part brings only what its material reads.
    const g = new InstancedBufferGeometry();
    g.index = own.index;
    for (const k of m.map ? ['position', 'uv'] : ['position', 'normal', 'hub', 'axle', ...(m.vertexColors ? ['color'] : [])]) g.setAttribute(k, own.attributes[k]);
    const lit = !!glow || !!mine.userData.lamp;
    // A lit part with its own colours needs nine buffers, so hub and axle share one.
    if (lit && m.vertexColors && !m.map) {
      const { hub, axle } = own.attributes, both = new InterleavedBuffer(new Float32Array(6 * hub.count), 6);
      for (let i = 0; i < hub.count; i++) both.array.set([hub.getX(i), hub.getY(i), hub.getZ(i), axle.getX(i), axle.getY(i), axle.getZ(i)], 6 * i);
      g.setAttribute('hub', new InterleavedBufferAttribute(both, 3, 0));
      g.setAttribute('axle', new InterleavedBufferAttribute(both, 3, 3));
    }
    for (const [k, a] of Object.entries(per)) if (k !== 'lamp' || lit) g.setAttribute(k, a);
    g.instanceCount = 0;
    const part = new Mesh(g, m);
    // The headlamps are the only bright metal on the body.
    if (hex === CHROME) nose = noseOf(own);
    // main.ts gives the lit parts their shadows; the contact patch has none.
    part.renderOrder = o.renderOrder;
    // The instances move, so one fixed sphere cannot cull them.
    part.frustumCulled = false;
    scene.add(part);
    return g;
  });
  return { model: { parts, per, n: 0 } as Model, nose, size: { wb, track } };
}
const kinds = new Map<string, Kind>([...new Set(MIX), ...(RARE ? [RARE] : [])].map((kind, i) => {
  const { model: near, nose, size } = model(kind, i + 3, false), far = model(kind, i + 3, true);
  return [kind, { near, far: far.model, nose: nose.x ? nose : far.nose, size }];
}));
const models = [...kinds.values()].flatMap(k => [k.near, k.far]);

// way: how far the car has rolled forward, in metres.
// plays: the baked leans that run now, each with its own time.
// turn: the indicator, 1 for left, -1 for right. stop: how far the stop lamps are on.
// was, speed: the way and the speed at the last step.
interface Car { group: Group; kind: string; paint: Color; way: number; rolls: boolean; gone: number; lamp: number; turn: number; stop: number; was: number; speed: number; still: number; ride: Ride; plays: { track: Track; t: number }[] }
const all: Car[] = [];
// A plain box per car takes the taps, so no ray meets the fine mesh.
export const hits: Mesh[] = [];
const hitGeo = new BoxGeometry(4.8, 1.7, 1.9).translate(0, 0.85, 0);
const hitMat = new MeshBasicMaterial();
for (let c = 0; c < CARS; c++) {
  const group = new Group(), hit = new Mesh(hitGeo, hitMat);
  hit.visible = false;
  hit.userData.car = c;
  group.add(hit);
  scene.add(group);
  all.push({ group, kind: 'sedan', paint: new Color(), way: 0, rolls: false, gone: 0, lamp: 0, turn: 0, stop: 0, was: 0, speed: 0, still: 1e3, ride: makeRide(), plays: [] });
  hits.push(hit);
}

// The car that is the rare one, or -1. The first is one that shows when the page opens.
// When it is out of sight, the next car that drives in takes its place, so it never changes in view.
let rareAt = -1;
function makeRare(c: number) {
  if (rareAt >= 0 && all[rareAt].kind === RARE) { all[rareAt].kind = 'sedan'; tonnes[rareAt] = TONNES.sedan; }
  rareAt = c;
  all[c].kind = RARE!;
  all[c].paint.setHex(RARE_PAINT);
  tonnes[c] = TONNES[RARE!];
}
/**
 * Puts car c at a place, turned by h. The shared car points along +x.
 * drives: the car stands on its own wheels, so they roll with each step.
 * gone: how far the cutaway hides it, 0 to 1.
 */
export function placeCar(c: number, x: number, y: number, z: number, h = Math.PI, drives = false, gone = 0) {
  const o = all[c], p = o.group.position;
  if (drives && !o.group.visible && rareAt >= 0 && !(all[rareAt].group.visible && all[rareAt].kind === RARE)) makeRare(c);
  if (drives && o.rolls) o.way += (x - p.x) * Math.cos(h) - (z - p.z) * Math.sin(h);
  // A car that comes from out of sight does not count as one that moves.
  if (p.x !== x || p.y !== y || p.z !== z) o.still = o.group.visible ? 0 : 1e3;
  o.rolls = drives;
  o.gone = gone;
  o.lamp = o.turn = 0;
  p.set(x, y, z);
  o.group.rotation.y = h;
  o.group.visible = true;
}

// The bump of the turntable's rim under a wheel, in metres.
const RIM = 0.02, WIDE = 0.14;
const rim = (x: number, z: number) => {
  let up = 0;
  for (const d of TABLES) {
    const off = (Math.hypot(x - d.x, z - d.z) - TABLE) / WIDE;
    if (Math.abs(off) < 2) up += RIM * Math.exp(-off * off);
  }
  return up;
};

/** How the bodies lean: baked plays one kept track a move, live runs the springs. */
export const LEAN = { live: false };
export function setLive(on: boolean) {
  LEAN.live = on;
  for (const o of all) rest(o);
}
function rest(o: Car) {
  o.plays.length = 0;
  o.ride.fresh = true;
  stillSway(o.ride.sway);
}

// One baked track for each move and kind of car. New times or springs bake again.
const tracks = new Map<string, Track>();
/** Starts the baked lean of a move for car c. The move began age seconds ago. */
export function playLean(c: number, m: Lean, age: number) {
  if (LEAN.live || reduced()) return;
  const o = all[c], id = [o.kind, m.key, m.time, SPRINGS.rate, SPRINGS.damp, SPRINGS.high].join();
  let track = tracks.get(id);
  if (!track) {
    if (tracks.size > 200) tracks.clear();
    tracks.set(id, track = bakeRide(kinds.get(o.kind)!.size, m.time, m.pose, m.street ? rim : null));
  }
  o.plays.push({ track, t: age });
}

const pose = { x: 0, y: 0, z: 0, h: 0 };
// The seconds that the cars have run: the indicators blink by it.
let clock = 0;
// A car that slows by this much brakes, in metres a second each second.
const SLOWS = 0.5;
/** Moves each body on by dt seconds. Returns true while one still leans, or while its stop lamps change. */
export function stepCars(dt: number): boolean {
  let busy = false;
  clock += dt;
  for (const o of all) {
    const s = o.ride.sway;
    o.still += dt;
    // A driver holds the brake while the car slows or stands on its wheels.
    const speed = o.rolls && dt > 0 ? Math.abs(o.way - o.was) / dt : 0, brakes = o.group.visible && o.rolls && (speed < 0.05 || speed < o.speed - SLOWS * dt);
    const stop = brakes ? 1 : 0;
    // The stop lamps' change needs some frames.
    if (dt > 0 && Math.abs(stop - o.stop) > 0.01) busy = true;
    o.stop += (stop - o.stop) * Math.min(1, dt / 0.08);
    o.was = o.way;
    o.speed = speed;
    if (!o.group.visible || reduced()) { rest(o); continue; }
    if (LEAN.live) {
      Object.assign(pose, { x: o.group.position.x, y: o.group.position.y, z: o.group.position.z, h: o.group.rotation.y });
      if (stepRide(o.ride, kinds.get(o.kind)!.size, dt, pose, o.rolls ? rim : null)) busy = true;
      continue;
    }
    if (!o.plays.length) continue;
    stillSway(s);
    o.plays = o.plays.filter(p => (p.t += dt) < p.track.time);
    for (const p of o.plays) addTrack(s, p.track, p.t);
    busy = true;
  }
  return busy;
}
/** How car c's body stands on its springs. */
export const swayOf = (c: number) => all[c].ride.sway;
/** True while the cutaway hides car c, so a tap goes past it. */
export const hidden = (c: number) => all[c].gone > 0.5;
/** The metres between car c's axles. */
export const wheelsOf = (c: number) => kinds.get(all[c].kind)!.size.wb;
/** The middle of car c's headlamps, from its own middle. */
export const noseOfCar = (c: number) => kinds.get(all[c].kind)!.nose;
/** Lights the lamps of car c, 0 to 1, and sets its indicator: 1 for left, -1 for right. The next placeCar() puts them out. */
export function lightCar(c: number, level: number, turn = 0) { all[c].lamp = level; all[c].turn = turn; }
/** Where car c stands, and whether it shows. */
export const poseOf = (c: number) => { const { group } = all[c]; return { shows: group.visible, at: group.position, h: group.rotation.y }; };
/** The seconds since car c moved. */
export const stillFor = (c: number) => all[c].still;
/** A car that a machine carries now, or -1. */
export const moverOf = () => { const on = [...all.keys()].filter(c => all[c].group.visible && !all[c].rolls && all[c].still < 0.2); return on.length ? on[Math.floor(Math.random() * on.length)] : -1; };
const cabins = new Map<string, ReturnType<typeof makeCabin>>();
/** The inside of car c, and its driver's eye. */
export function cabinOf(c: number) {
  const { kind } = all[c];
  let own = cabins.get(kind);
  if (!own) cabins.set(kind, own = makeCabin({ kind, round: rounds(kind) }));
  return own;
}
/** Takes car c out of the picture. */
export function hideCar(c: number) { all[c].group.visible = all[c].rolls = false; }

// A parked car this far from the camera shows the simple model, in metres.
const FAR = 40;
const side = new Vector2();
/** Sends each car's place and paint to the meshes. */
export function sendCars() {
  if (RARE && rareAt < 0) { const shown = [...all.keys()].filter(c => all[c].group.visible); if (shown.length) makeRare(shown[Math.floor(Math.random() * shown.length)]); }
  for (const k of models) k.n = 0;
  for (const [at, c] of all.entries()) {
    // A car that is gone also leaves the shadows and the haze's depth.
    if (!c.group.visible || c.gone >= 1) continue;
    const p = c.group.position, kind = kinds.get(c.kind)!;
    // A car on the street always shows the fine model.
    const k = c.rolls || p.distanceToSquared(camera.position) < FAR * FAR ? kind.near : kind.far, i = k.n++;
    const s = c.ride.sway;
    k.per.place.setXYZW(i, p.x, p.y, p.z, c.group.rotation.y);
    k.per.ride.setXYZW(i, c.way, s.y, s.pitch, s.roll);
    k.per.tint.setXYZW(i, c.paint.r, c.paint.g, c.paint.b, c.gone);
    // No two cars blink in step.
    // A car that stands does not blink: the frame loop sleeps then.
    blink(side, c.speed < 0.05 ? 'off' : c.turn > 0 ? 'left' : c.turn < 0 ? 'right' : 'off', clock + 0.37 * at, reduced());
    k.per.lamp.setXYZW(i, c.lamp, c.stop, side.x, side.y);
  }
  for (const k of models) {
    for (const g of k.parts) g.instanceCount = k.n;
    if (!k.n) continue;
    // Only the cars that this model draws go to the GPU.
    for (const a of Object.values(k.per)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, k.n * a.itemSize);
      a.needsUpdate = true;
    }
  }
}

// An integer hash, 0 to 1.
const rnd = (c: number, seed: number, k: number) => {
  let h = Math.imul(Math.floor(seed) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(c + 1, 0xc2b2ae35) ^ Math.imul(k, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** Makes car c a new car: a kind and a paint, from a seed. */
export function renew(c: number, seed: number) {
  rest(all[c]);
  const kind = all[c].kind = MIX[Math.floor(rnd(c, seed, 1) * MIX.length)];
  tonnes[c] = TONNES[kind];
  // The shared list of street paints: a common paint comes up more often.
  all[c].paint.setHex(CAR_PAINTS[carPaint(rnd(c, seed, 2))].hex);
}
