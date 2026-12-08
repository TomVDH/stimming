// One swing arm per gate; it closes just before its parcel.
import { DynamicDrawUsage, InstancedMesh, type Scene } from 'three';
import { BOX, setCopy, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { BELT_Y } from './lanes.ts';
import { targets } from './parcels.ts';
import { GATES, LANES, armWanted, gateSide, gateZ } from './flow.ts';

const COUNT = LANES.length * GATES;
const turn = new Float32Array(COUNT);
const copy = (i: number): Copy => {
  const l = LANES[Math.floor(i / GATES)], k = i % GATES, side = gateSide(k), a = turn[i] * 0.75;
  const px = l.x - side * 0.44, pz = gateZ(k) + 0.42;
  return { x: px + side * Math.sin(a) * 0.52, y: l.y + BELT_Y + 0.16, z: pz - Math.cos(a) * 0.52, ry: -side * a, sx: 0.08, sy: 0.2, sz: 1.04 };
};
let mesh: InstancedMesh;

export function buildArms(scene: Scene) {
  mesh = new InstancedMesh(BOX, mats.arm, COUNT);
  for (let i = 0; i < COUNT; i++) setCopy(mesh, i, copy(i));
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
}
export function swingArms(run: number, dt: number) {
  const k = 1 - Math.exp(-dt * 14);
  let moved = false;
  for (let i = 0; i < COUNT; i++) {
    const goal = armWanted(run, targets[Math.floor(i / GATES)], i % GATES) ? 1 : 0;
    const d = goal - turn[i];
    if (Math.abs(d) < 0.002) continue;
    turn[i] += d * k;
    setCopy(mesh, i, copy(i));
    moved = true;
  }
  if (moved) mesh.instanceMatrix.needsUpdate = true;
}
