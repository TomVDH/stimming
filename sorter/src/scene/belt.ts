// The belts: rubber that runs, steel rails, legs and the feed hatch.
import { CanvasTexture, MeshStandardMaterial, Mesh, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three';
import { END_Z, GATE_SIDE, SIDE_X, SIDE_Z, START_Z } from '../belts.ts';
import { BELT_Y, block, mat, scene } from './world.ts';

export const BELT_W = 1.1;
// One rubber slat's length in scene units.
const SLAT = 0.5;

const steel = mat(0x5a616b, 0.45, 0.7);
const dark = mat(0x23262b, 0.7, 0.4);

function rubber() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2c2d30'; g.fillRect(0, 0, 8, 64);
  g.fillStyle = '#47494e'; g.fillRect(0, 0, 8, 5);
  g.fillStyle = '#17181a'; g.fillRect(0, 5, 8, 3);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const runs: CanvasTexture[] = [];
// A strip from a to b: its top, its body and two rails with gaps.
function strip(len: number, x: number, z: number, turn: number, lift: number) {
  const t = rubber();
  t.repeat.set(1, len / SLAT);
  runs.push(t);
  const top = new Mesh(new PlaneGeometry(BELT_W, len), new MeshStandardMaterial({ map: t, roughness: 0.85 }));
  top.rotation.set(-Math.PI / 2, 0, turn);
  top.position.set(x, BELT_Y + lift, z);
  top.receiveShadow = true;
  scene.add(top);
  const body = block(BELT_W, 0.22, len, dark, x, BELT_Y - 0.12, z);
  body.rotation.y = turn;
  scene.add(body);
}
// A rail along z or along x, from one end to the other.
const railZ = (x: number, z0: number, z1: number) => scene.add(block(0.08, 0.14, z1 - z0, steel, x, BELT_Y + 0.02, (z0 + z1) / 2));
const railX = (z: number, x0: number, x1: number) => scene.add(block(Math.abs(x1 - x0), 0.14, 0.08, steel, (x0 + x1) / 2, BELT_Y + 0.02, z));
const leg = (x: number, z: number) => scene.add(block(0.12, BELT_Y - 0.2, 0.12, steel, x, (BELT_Y - 0.2) / 2, z));

const half = BELT_W / 2;
strip(END_Z - START_Z + 0.5, 0, (END_Z + START_Z - 0.5) / 2, 0, 0);
for (const z of [START_Z, -4, -2.2, 0.4, 2.8, END_Z - 0.2]) { leg(-half + 0.1, z); leg(half - 0.1, z); }

for (const g of [0, 1] as const) {
  const side = GATE_SIDE[g], z = SIDE_Z[g];
  const len = SIDE_X - half;
  // The side strip sits a hair high, so the join never flickers.
  strip(len, side * (half + len / 2), z, side * Math.PI / 2, 0.002);
  railX(z - half, side * half, side * SIDE_X);
  railX(z + half, side * half, side * SIDE_X);
  leg(side * (SIDE_X - 0.15), z - half + 0.1);
  leg(side * (SIDE_X - 0.15), z + half - 0.1);
}
// The main rails open where a side belt leaves.
for (const side of [-1, 1]) {
  const g = GATE_SIDE.indexOf(side as -1 | 1);
  const x = side * (half + 0.04);
  railZ(x, START_Z - 0.4, SIDE_Z[g] - half);
  railZ(x, SIDE_Z[g] + half, END_Z);
}

// The feed hatch: parcels come out from behind its flaps.
const wall = mat(0x39404a, 0.7, 0.3);
const hz = START_Z - 0.2;
scene.add(
  block(0.18, 1.0, 1.1, wall, -half - 0.12, BELT_Y + 0.5, hz),
  block(0.18, 1.0, 1.1, wall, half + 0.12, BELT_Y + 0.5, hz),
  block(BELT_W + 0.42, 0.18, 1.1, wall, 0, BELT_Y + 1.05, hz),
  block(BELT_W + 0.1, 0.95, 0.05, mat(0x07080a, 1), 0, BELT_Y + 0.48, hz - 0.5),
);
const flap = mat(0x15171b, 0.9);
for (let i = 0; i < 5; i++) scene.add(block(0.2, 0.34, 0.04, flap, -0.44 + i * 0.22, BELT_Y + 0.8, hz + 0.54));

// Runs the rubber by this many scene units.
export function runBelts(move: number) {
  for (const t of runs) t.offset.y = (t.offset.y + move / SLAT) % 1;
}
