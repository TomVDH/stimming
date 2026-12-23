// The parked cars: shared kinds, each car with its own paint.
import { Box3, BoxGeometry, Color, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { CARS as KINDS, makeCar } from './carkit.js';
import { CARS } from '../park.ts';
import { room } from './env.ts';
import { scene } from './world.ts';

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

// The hubs and spokes share one mesh with the headlamps.
// Every other wheel part is round, so only this mesh has to turn.
const CHROME = 0x969a9f;
function roll(mesh: Mesh, m: MeshStandardMaterial) {
  const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal;
  // Per wheel: the sum of its points, their count, and its axle in plan.
  const wheels = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0, 1]);
  // The wheels sit low and clear of both bumpers.
  const at = (i: number) => (pos.getY(i) < 0.56 && Math.abs(pos.getX(i)) < 1.9 ? (pos.getX(i) > 0 ? 2 : 0) + (pos.getZ(i) > 0 ? 1 : 0) : -1);
  for (let i = 0; i < pos.count; i++) {
    const w = wheels[at(i)];
    if (!w) continue;
    w[0] += pos.getX(i); w[1] += pos.getY(i); w[2] += pos.getZ(i); w[3]++;
    if (nor.getZ(i) > 0.9) { w[4] = nor.getX(i); w[5] = nor.getZ(i); }
  }
  if (wheels.some(w => !w[3])) throw new Error('cars: a wheel has no spokes');
  // The mean point of a wheel lies on its axle.
  const hub = new Float32Array(pos.count * 3), axle = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const w = wheels[at(i)];
    if (!w) continue;
    hub.set([w[0] / w[3], w[1] / w[3], w[2] / w[3]], 3 * i);
    axle.set([w[4], 0, w[5]], 3 * i);
  }
  mesh.geometry.setAttribute('hub', new Float32BufferAttribute(hub, 3));
  mesh.geometry.setAttribute('axle', new Float32BufferAttribute(axle, 3));
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 hub, axle;
attribute float way;
vec3 rolled( vec3 v ) {
  if ( hub.y == 0.0 ) return v;
  // The car's way forward gives the angle.
  // The hub stands one wheel radius over the road.
  float a = -way / hub.y;
  return v * cos( a ) + cross( axle, v ) * sin( a ) + axle * dot( axle, v ) * ( 1.0 - cos( a ) );
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = rolled( objectNormal );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = hub + rolled( transformed - hub );');
  };
  m.customProgramCacheKey = () => 'roll';
}

const TAIL = 0x5a0d0a, corner = new Vector3();
// Finds the box round one side's lamp: the points past x, at positive z.
function boxOf(mesh: Mesh, box: Box3, x: number) {
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > 0 && Math.abs(pos.getX(i)) > x) box.expandByPoint(corner.fromBufferAttribute(pos, i));
}

// Every part of a kind is one instanced mesh, one instance for each car of that kind.
// So 52 cars cost about 24 draws, not 400.
interface Lamps { head: Box3; tail: Box3 }
interface Kind { parts: InstancedMesh[]; body: InstancedMesh; ways: InstancedBufferAttribute; lamps: Lamps; n: number }
const kinds = new Map<string, Kind>(Object.keys(KINDS).map((kind, i) => {
  const { group, body } = makeCar(o => o, { kind, seed: i + 3 });
  // The paint comes from each instance.
  body.color.setHex(0xffffff);
  const lamps: Lamps = { head: new Box3(), tail: new Box3() };
  let shell: InstancedMesh | null = null, ways: InstancedBufferAttribute | null = null;
  const parts = (group.children as Mesh[]).map(o => {
    o.updateMatrix();
    const m = o.material as MeshStandardMaterial | MeshBasicMaterial;
    const part = new InstancedMesh(o.geometry.applyMatrix4(o.matrix), m, CARS);
    if (m instanceof MeshStandardMaterial) {
      dress(m);
      if (m.color.getHex() === TAIL) boxOf(part, lamps.tail, 0);
      if (m.color.getHex() === CHROME) {
        roll(part, m);
        // The headlamps are the only bright metal so far forward.
        boxOf(part, lamps.head, 1.95);
        part.geometry.setAttribute('way', ways = new InstancedBufferAttribute(new Float32Array(CARS), 1));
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
  if (!shell || !ways) throw new Error('cars: no body part or no wheels');
  return [kind, { parts, body: shell, ways, lamps, n: 0 }];
}));

// way: how far the car has rolled forward, in metres.
interface Car { group: Group; kind: string; paint: Color; way: number; rolls: boolean }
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
  all.push({ group, kind: 'sedan', paint: new Color(), way: 0, rolls: false });
  hits.push(hit);
}

/**
 * Puts car c at a place, turned by h. The shared car points along +x.
 * drives: the car stands on its own wheels, so they roll with each step.
 */
export function placeCar(c: number, x: number, y: number, z: number, h = Math.PI, drives = false) {
  const o = all[c], p = o.group.position;
  if (drives && o.rolls) o.way += (x - p.x) * Math.cos(h) - (z - p.z) * Math.sin(h);
  o.rolls = drives;
  p.set(x, y, z);
  o.group.rotation.y = h;
  o.group.visible = true;
}
/** The lamp boxes of car c, on the side of positive z. */
export const lampsOf = (c: number) => kinds.get(all[c].kind)!.lamps;
/** Takes car c out of the picture. */
export function hideCar(c: number) { all[c].group.visible = all[c].rolls = false; }

const at = new Matrix4();
/** Sends each car's place and paint to the meshes. */
export function sendCars() {
  for (const k of kinds.values()) k.n = 0;
  for (const c of all) {
    if (!c.group.visible) continue;
    const k = kinds.get(c.kind)!, i = k.n++;
    at.makeRotationY(c.group.rotation.y).setPosition(c.group.position);
    k.ways.setX(i, c.way);
    for (const p of k.parts) p.setMatrixAt(i, at);
    k.body.setColorAt(i, c.paint);
  }
  for (const k of kinds.values()) {
    for (const p of k.parts) { p.count = k.n; p.instanceMatrix.needsUpdate = true; }
    k.ways.needsUpdate = true;
    k.body.instanceColor!.needsUpdate = true;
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
  all[c].kind = MIX[Math.floor(rnd(c, seed, 1) * MIX.length)];
  all[c].paint.setHex(PAINTS[Math.floor(rnd(c, seed, 2) * PAINTS.length)]);
}
