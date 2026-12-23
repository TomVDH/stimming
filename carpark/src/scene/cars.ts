// The parked cars: shared kinds, each car with its own paint.
import { Box3, BoxGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { addTrack, bakeRide, CARS as KINDS, makeCar, makeRide, SPRINGS, stepRide, stillSway } from './carkit.js';
import type { Ride, Track } from './carkit.js';
import type { Lean } from '../run.ts';
import { reduced } from '../../../shared/stim.js';
import { TABLE } from '../lane.ts';
import { CARS } from '../park.ts';
import { fades, levels } from './cut.ts';
import { room } from './env.ts';
import { camera, scene } from './world.ts';

// Street colours; the common ones come up more often.
const PAINTS = [
  0xd9d8d2, 0xd9d8d2, 0xa9acae, 0xa9acae, 0x64696e, 0x64696e, 0x2a2d31, 0x2a2d31,
  0x274a70, 0x4d7390, 0x8f2622, 0x3c5a46, 0xb8a47e,
];
// Sedans and hatchbacks fill most bays; a van is the odd one.
const MIX = ['sedan', 'hatch', 'sedan', 'hatch', 'sedan', 'hatch', 'van'];

/** How strongly the cars mirror the room. */
export const SHINE = { value: 0.35 };

const dressed: MeshStandardMaterial[] = [];
function dress(m: MeshStandardMaterial) {
  m.envMap = room;
  m.envMapIntensity = SHINE.value;
  dressed.push(m);
}
export function setShine(v: number) {
  SHINE.value = v;
  for (const m of dressed) m.envMapIntensity = v;
}

// The headlamps share the bright metal with the hubs and spokes.
const CHROME = 0x969a9f;
const TAIL = 0x5a0d0a, corner = new Vector3();
// Finds the box round one side's lamp: the points past x, at positive z.
function boxOf(mesh: Mesh, box: Box3, x: number) {
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > 0 && Math.abs(pos.getX(i)) > x) box.expandByPoint(corner.fromBufferAttribute(pos, i));
}

// Every part of a model is one instanced mesh, one instance for each car that it draws.
// So hundreds of cars cost tens of draws.
interface Lamps { head: Box3; tail: Box3 }
interface Model { parts: InstancedMesh[]; body: InstancedMesh; places: InstancedBufferAttribute; rides: InstancedBufferAttribute; gone: InstancedBufferAttribute; n: number }
// Each kind has a fine model for near cars and a simple one for far cars.
interface Kind { near: Model; far: Model; lamps: Lamps; size: { wb: number; track: number } }
function model(kind: string, seed: number, far: boolean) {
  const { group, body, wb, track } = makeCar(o => o, { kind, seed, rig: true, far });
  // The paint comes from each instance.
  body.color.setHex(0xffffff);
  const lamps: Lamps = { head: new Box3(), tail: new Box3() };
  // Each car's way forward and its body's lean, for the shared rig.
  const rides = new InstancedBufferAttribute(new Float32Array(4 * CARS), 4);
  // All parts of a car share its place, so one buffer holds the places.
  const places = new InstancedBufferAttribute(new Float32Array(16 * CARS), 16);
  const gone = levels(CARS);
  let shell: InstancedMesh | null = null;
  const parts = (group.children as Mesh[]).map(o => {
    o.updateMatrix();
    const m = o.material as MeshStandardMaterial | MeshBasicMaterial;
    const part = new InstancedMesh(o.geometry.applyMatrix4(o.matrix), m, CARS);
    part.instanceMatrix = places;
    part.geometry.setAttribute('gone', gone);
    fades(m);
    if (m instanceof MeshStandardMaterial) {
      dress(m);
      part.geometry.setAttribute('ride', rides);
      part.customDepthMaterial = o.customDepthMaterial;
      if (m.color.getHex() === TAIL) boxOf(part, lamps.tail, 0);
      if (m.color.getHex() === CHROME) {
        // The headlamps are the only bright metal so far forward.
        boxOf(part, lamps.head, 1.95);
      }
    }
    if (m === body) { shell = part; part.instanceColor = new InstancedBufferAttribute(new Float32Array(3 * CARS), 3); }
    // main.ts gives the lit parts their shadows; the contact patch has none.
    part.renderOrder = o.renderOrder;
    // The instances move, so one fixed sphere cannot cull them.
    part.frustumCulled = false;
    scene.add(part);
    return part;
  });
  if (!shell) throw new Error('cars: no body part');
  return { model: { parts, body: shell, places, rides, gone, n: 0 } as Model, lamps, size: { wb, track } };
}
const kinds = new Map<string, Kind>(Object.keys(KINDS).map((kind, i) => {
  const { model: near, lamps, size } = model(kind, i + 3, false);
  return [kind, { near, far: model(kind, i + 3, true).model, lamps, size }];
}));
const models = [...kinds.values()].flatMap(k => [k.near, k.far]);

// way: how far the car has rolled forward, in metres.
// plays: the baked leans that run now, each with its own time.
interface Car { group: Group; kind: string; paint: Color; way: number; rolls: boolean; gone: number; ride: Ride; plays: { track: Track; t: number }[] }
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
  all.push({ group, kind: 'sedan', paint: new Color(), way: 0, rolls: false, gone: 0, ride: makeRide(), plays: [] });
  hits.push(hit);
}

/**
 * Puts car c at a place, turned by h. The shared car points along +x.
 * drives: the car stands on its own wheels, so they roll with each step.
 * gone: how far the cutaway hides it, 0 to 1.
 */
export function placeCar(c: number, x: number, y: number, z: number, h = Math.PI, drives = false, gone = 0) {
  const o = all[c], p = o.group.position;
  if (drives && o.rolls) o.way += (x - p.x) * Math.cos(h) - (z - p.z) * Math.sin(h);
  o.rolls = drives;
  o.gone = gone;
  p.set(x, y, z);
  o.group.rotation.y = h;
  o.group.visible = true;
}

// The bump of the turntable's rim under a wheel, in metres.
const RIM = 0.02, WIDE = 0.14;
const rim = (x: number, z: number) => {
  const off = (Math.hypot(x - TABLE.x, z - TABLE.z) - TABLE.r) / WIDE;
  return Math.abs(off) < 2 ? RIM * Math.exp(-off * off) : 0;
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
/** Moves each body on by dt seconds. Returns true while one still leans. */
export function stepCars(dt: number): boolean {
  let busy = false;
  for (const o of all) {
    const s = o.ride.sway;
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
/** The lamp boxes of car c, on the side of positive z. */
export const lampsOf = (c: number) => kinds.get(all[c].kind)!.lamps;
/** Takes car c out of the picture. */
export function hideCar(c: number) { all[c].group.visible = all[c].rolls = false; }

// A parked car this far from the camera shows the simple model, in metres.
const FAR = 40;
const at = new Matrix4();
/** Sends each car's place and paint to the meshes. */
export function sendCars() {
  for (const k of models) k.n = 0;
  for (const c of all) {
    // A car that is gone also leaves the shadows and the haze's depth.
    if (!c.group.visible || c.gone >= 1) continue;
    const p = c.group.position, kind = kinds.get(c.kind)!;
    // A car on the street always shows the fine model.
    const k = c.rolls || p.distanceToSquared(camera.position) < FAR * FAR ? kind.near : kind.far, i = k.n++;
    at.makeRotationY(c.group.rotation.y).setPosition(p);
    const s = c.ride.sway;
    k.rides.setXYZW(i, c.way, s.y, s.pitch, s.roll);
    k.gone.setX(i, c.gone);
    at.toArray(k.places.array, 16 * i);
    k.body.setColorAt(i, c.paint);
  }
  for (const k of models) {
    for (const p of k.parts) p.count = k.n;
    if (!k.n) continue;
    // Only the cars that this model draws go to the GPU.
    for (const a of [k.places, k.rides, k.gone, k.body.instanceColor!]) {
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
  all[c].kind = MIX[Math.floor(rnd(c, seed, 1) * MIX.length)];
  all[c].paint.setHex(PAINTS[Math.floor(rnd(c, seed, 2) * PAINTS.length)]);
}
