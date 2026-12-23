// The parked cars: shared kinds, each car with its own paint.
import { BoxGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import type { MeshPhysicalMaterial } from 'three';
import { CARS as KINDS, makeCar } from './carkit.js';
import { B, CARS, EXIT } from '../park.ts';
import { bayX } from './dims.ts';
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
vec3 rolled( vec3 v ) {
  if ( hub.y == 0.0 ) return v;
  // The way out of the exit bay gives the angle; a parked car has none.
  // The hub stands one wheel radius over the road.
  float a = -max( ${bayX(EXIT % B).toFixed(4)} - modelMatrix[ 3 ].x, 0.0 ) / hub.y;
  return v * cos( a ) + cross( axle, v ) * sin( a ) + axle * dot( axle, v ) * ( 1.0 - cos( a ) );
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = rolled( objectNormal );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = hub + rolled( transformed - hub );');
  };
  m.customProgramCacheKey = () => 'roll';
}

// One donor per kind. Its copies share every geometry and all but the paint.
export const donors = new Map(Object.keys(KINDS).map((kind, i) => {
  const { group, body } = makeCar(o => o, { kind, seed: i + 3 });
  group.traverse(o => {
    if (!(o instanceof Mesh)) return;
    // The contact patch is flat paint on the deck, so it casts nothing.
    o.castShadow = !(o.material instanceof MeshBasicMaterial);
    o.receiveShadow = o.castShadow;
    if (o.material instanceof MeshStandardMaterial) dress(o.material);
    if (o.material instanceof MeshStandardMaterial && o.material.color.getHex() === CHROME) roll(o, o.material);
  });
  return [kind, { group, body }];
}));

export const cars: Group[] = [];
// A plain box per car takes the taps, so no ray meets the fine mesh.
export const hits: Mesh[] = [];
const paints: MeshPhysicalMaterial[] = [];
const hitGeo = new BoxGeometry(4.8, 1.7, 1.9).translate(0, 0.85, 0);
const hitMat = new MeshBasicMaterial();
for (let c = 0; c < CARS; c++) {
  const g = new Group(), hit = new Mesh(hitGeo, hitMat);
  hit.visible = false;
  hit.userData.car = c;
  g.add(hit);
  // The shared car points along +x; the exit is at the left.
  g.rotation.y = Math.PI;
  scene.add(g);
  cars.push(g);
  hits.push(hit);
  const paint = donors.get('sedan')!.body.clone();
  dress(paint);
  paints.push(paint);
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
  const kind = MIX[Math.floor(rnd(c, seed, 1) * MIX.length)];
  const donor = donors.get(kind)!, g = cars[c];
  paints[c].color.setHex(PAINTS[Math.floor(rnd(c, seed, 2) * PAINTS.length)]);
  if (g.userData.kind === kind) return;
  g.userData.kind = kind;
  if (g.children.length > 1) g.remove(g.children[1]);
  const model = donor.group.clone();
  for (const o of model.children) if (o instanceof Mesh && o.material === donor.body) o.material = paints[c];
  g.add(model);
}
