// The moving hall: thousands of parcels, their gates and bridges.
import { InstancedMesh, MeshLambertMaterial, MeshBasicMaterial, DynamicDrawUsage } from 'three';
import { kraft, label } from '../scene/tex.ts';
import { BOX, copies, setCopy, type Copy } from './parts.ts';
import { BELT_Y, INK, scene } from './build.ts';
import {
  GATES, LANES, LOOP, PITCH, SLOTS, gateSide, gateZ, parcelColour, place, target, type Spot,
} from './flow.ts';

// Cross bridges join the flanks, high over the floor lanes.
const BRIDGE_Z = [-26, -68, -116];
const BRIDGE_Y = 10;
const BRIDGE_HALF = 35;
const PER_BRIDGE = Math.floor((BRIDGE_HALF * 2) / PITCH);
const decks: Copy[] = [], sides: Copy[] = [];
for (const z of BRIDGE_Z) {
  decks.push({ x: 0, y: BRIDGE_Y - 0.08, z, sx: BRIDGE_HALF * 2, sy: 0.14, sz: 0.86 });
  for (const e of [-1, 1]) sides.push({ x: 0, y: BRIDGE_Y - 0.04, z: z + e * 0.5, sx: BRIDGE_HALF * 2, sy: 0.26, sz: 0.1 });
}
copies(scene, BOX, new MeshLambertMaterial({ color: 0x23262c }), decks);
copies(scene, BOX, new MeshLambertMaterial({ color: 0xc9a227 }), sides);

const ON_LANES = LANES.length * SLOTS;
const COUNT = ON_LANES + BRIDGE_Z.length * PER_BRIDGE;
const H = 0.36;

// One box shape and one lid label share the places.
const boxes: Copy[] = [], tags: Copy[] = [];
const SHADES = [0xffffff, 0xd8cfc2, 0xf6e6cf];
for (let i = 0; i < COUNT; i++) {
  const l = i < ON_LANES ? Math.floor(i / SLOTS) : 99;
  const ry = ((i * 0.618) % 1 - 0.5) * 0.3;
  boxes.push({ x: 0, y: -50, z: 0, ry, color: SHADES[i % 3] });
  tags.push({ x: 0, y: -50, z: 0, ry, color: INK[parcelColour(l, i % SLOTS)] });
}
const parcel = BOX.clone().scale(0.58, H, 0.58);
const lid = BOX.clone().scale(0.42, 0.02, 0.42).translate(0, H / 2 + 0.006, 0);
const body: InstancedMesh = copies(scene, parcel, new MeshLambertMaterial({ map: kraft('#c0905c') }), boxes);
const tagMesh = copies(scene, lid, new MeshLambertMaterial({ map: label('#ffffff') }), tags);
tagMesh.instanceMatrix = body.instanceMatrix;
body.instanceMatrix.setUsage(DynamicDrawUsage);
body.frustumCulled = tagMesh.frustumCulled = false;

// One swing arm per gate, on every lane.
const ARMS = LANES.length * GATES;
const turn = new Float32Array(ARMS);
const goal = new Uint8Array(ARMS);
const armCopy = (i: number): Copy => {
  const l = LANES[Math.floor(i / GATES)], k = i % GATES, side = gateSide(k), a = turn[i] * 0.75;
  const px = l.x - side * 0.44, pz = gateZ(k) + 0.42;
  return { x: px + side * Math.sin(a) * 0.52, y: l.y + BELT_Y + 0.16, z: pz - Math.cos(a) * 0.52, ry: -side * a, sx: 0.08, sy: 0.2, sz: 1.04 };
};
const arms = copies(scene, BOX, new MeshBasicMaterial({ color: 0xc9d2de }), Array.from({ length: ARMS }, (_, i) => armCopy(i)));
arms.instanceMatrix.setUsage(DynamicDrawUsage);

const spot: Spot = { dx: 0, dy: 0, z: 0, shown: true };
// The target of each parcel, kept until its next lap.
const lapOf = new Int32Array(ON_LANES).fill(-1);
const gateOf = new Int8Array(ON_LANES);

// Moves everything to where it is after run metres of belt.
export function move(run: number, dt: number) {
  const a = body.instanceMatrix.array as Float32Array;
  goal.fill(0);
  let i = 0;
  for (let l = 0; l < LANES.length; l++) {
    const lane = LANES[l];
    for (let slot = 0; slot < SLOTS; slot++, i++) {
      const d = run + slot * PITCH + lane.offset;
      const lap = Math.floor(d / LOOP);
      if (lap !== lapOf[i]) { lapOf[i] = lap; gateOf[i] = target(l, slot, lap); }
      const gate = gateOf[i];
      place(d - lap * LOOP, gate, spot);
      const at = i * 16;
      a[at + 12] = lane.x + spot.dx;
      a[at + 13] = spot.shown ? lane.y + BELT_Y + H / 2 + spot.dy : -50;
      a[at + 14] = spot.z;
      // The arm closes just before its parcel arrives.
      if (gate >= 0 && Math.abs(spot.dx) < 0.5 && spot.z > gateZ(gate) - 1.2) goal[l * GATES + gate] = 1;
    }
  }
  for (let b = 0; b < BRIDGE_Z.length; b++) {
    const way = b % 2 ? -1 : 1;
    for (let slot = 0; slot < PER_BRIDGE; slot++, i++) {
      const d = (run + slot * PITCH) % (PER_BRIDGE * PITCH);
      const at = i * 16;
      a[at + 12] = way * (d - BRIDGE_HALF);
      a[at + 13] = BRIDGE_Y + H / 2;
      a[at + 14] = BRIDGE_Z[b];
    }
  }
  body.instanceMatrix.needsUpdate = true;
  const k = 1 - Math.exp(-dt * 14);
  let swung = false;
  for (let g = 0; g < ARMS; g++) {
    const d = goal[g] - turn[g];
    if (Math.abs(d) < 0.002) continue;
    turn[g] += d * k;
    setCopy(arms, g, armCopy(g));
    swung = true;
  }
  if (swung) arms.instanceMatrix.needsUpdate = true;
}
