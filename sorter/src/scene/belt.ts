// The belts: running rubber, painted frames, drums and the feed hatch.
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type CanvasTexture } from 'three';
import { END_Z, GATE_SIDE, SIDE_X, SIDE_Z, START_Z } from '../belts.ts';
import { BELT_Y, block, mat, rod, scene } from './world.ts';
import { rubber } from './tex.ts';
import { bake } from './merge.ts';

export const BELT_W = 1.1;
// One rubber slat's length in scene units.
const SLAT = 0.5;

const steel = mat(0xaab1b8, 0.34, 0.9);
// A dull lip lets the pale gate arms stand out.
const lipSteel = mat(0x5d656d, 0.62, 0.7);
const frame = mat(0x3c5052, 0.45, 0.55);
const dark = mat(0x1b1d21, 0.7, 0.4);
// The frames and legs never move, so they join at the end.
const still = new Group();

const runs: CanvasTexture[] = [];
// A strip: its running top and its dark bed.
function strip(len: number, x: number, z: number, turn: number, lift: number) {
  const t = rubber();
  t.repeat.set(1, len / SLAT);
  runs.push(t);
  const top = new Mesh(new PlaneGeometry(BELT_W, len), new MeshStandardMaterial({ map: t, roughness: 0.72 }));
  top.rotation.set(-Math.PI / 2, 0, turn);
  top.position.set(x, BELT_Y + lift, z);
  top.receiveShadow = true;
  scene.add(top);
  const bed = block(BELT_W, 0.16, len, dark, x, BELT_Y - 0.09, z);
  bed.rotation.y = turn;
  still.add(bed);
}
const half = BELT_W / 2;
// A side wall of the frame: painted channel, steel lip and bolts.
function wall(x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(x1 - x0, z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const side = block(0.09, 0.3, len, frame, cx, BELT_Y - 0.08, cz);
  const lip = block(0.12, 0.04, len, lipSteel, cx, BELT_Y + 0.09, cz);
  side.rotation.y = lip.rotation.y = turn;
  still.add(side, lip);
  for (let d = 0.25; d < len; d += 0.7) {
    const x = x0 + (x1 - x0) * d / len, z = z0 + (z1 - z0) * d / len;
    still.add(block(0.14, 0.05, 0.05, dark, x, BELT_Y - 0.1, z));
  }
}
// A leg with a foot plate.
function leg(x: number, z: number) {
  still.add(
    block(0.1, BELT_Y - 0.2, 0.1, frame, x, (BELT_Y - 0.2) / 2, z),
    block(0.22, 0.03, 0.22, steel, x, 0.015, z),
  );
}
// The drum at a belt end, with its axle caps.
function drum(x: number, z: number, along: 'x' | 'z') {
  const r = 0.11, w = half + 0.02;
  const [ax, az] = along === 'x' ? [w, 0] : [0, w];
  still.add(
    rod([x - ax, BELT_Y - r, z - az], [x + ax, BELT_Y - r, z + az], r, dark),
    rod([x - ax * 1.18, BELT_Y - r, z - az * 1.18], [x + ax * 1.18, BELT_Y - r, z + az * 1.18], 0.05, steel),
  );
}

strip(END_Z - START_Z + 0.5, 0, (END_Z + START_Z - 0.5) / 2, 0, 0);
drum(0, END_Z, 'x');
for (const z of [START_Z, -4, -2.2, 0.4, 2.8, END_Z - 0.2]) {
  leg(-half, z); leg(half, z);
  still.add(rod([-half, 0.24, z], [half, 0.24, z], 0.025, steel));
}

for (const g of [0, 1] as const) {
  const side = GATE_SIDE[g], z = SIDE_Z[g];
  const len = SIDE_X - half;
  // The side strip sits a hair high, so the join never flickers.
  strip(len, side * (half + len / 2), z, side * Math.PI / 2, 0.002);
  wall(side * half, z - half - 0.03, side * SIDE_X, z - half - 0.03);
  wall(side * half, z + half + 0.03, side * SIDE_X, z + half + 0.03);
  drum(side * SIDE_X, z, 'z');
  leg(side * (SIDE_X - 0.15), z - half);
  leg(side * (SIDE_X - 0.15), z + half);
  // A drive motor hangs by each side drum.
  still.add(
    block(0.36, 0.26, 0.26, dark, side * (SIDE_X - 0.3), BELT_Y - 0.36, z + half - 0.05),
    rod([side * (SIDE_X - 0.5), BELT_Y - 0.36, z + half - 0.05], [side * (SIDE_X - 0.7), BELT_Y - 0.36, z + half - 0.05], 0.1, steel),
  );
}
// The main walls open where a side belt leaves.
for (const side of [-1, 1]) {
  const g = GATE_SIDE.indexOf(side as -1 | 1);
  const x = side * (half + 0.04);
  wall(x, START_Z - 0.4, x, SIDE_Z[g] - half);
  wall(x, SIDE_Z[g] + half, x, END_Z);
}

// The feed hatch: parcels come out from behind its flaps.
const hood = mat(0x46555c, 0.5, 0.5);
const hz = START_Z - 0.2;
still.add(
  block(0.18, 1.0, 1.1, hood, -half - 0.14, BELT_Y + 0.5, hz),
  block(0.18, 1.0, 1.1, hood, half + 0.14, BELT_Y + 0.5, hz),
  block(BELT_W + 0.46, 0.18, 1.1, hood, 0, BELT_Y + 1.05, hz),
  block(BELT_W + 0.56, 0.05, 0.08, steel, 0, BELT_Y + 0.98, hz + 0.57),
  block(BELT_W + 0.1, 0.95, 0.05, mat(0x050608, 1), 0, BELT_Y + 0.48, hz - 0.5),
);
const flap = mat(0x14171a, 0.55, 0.1);
for (let i = 0; i < 6; i++) still.add(block(0.17, 0.42, 0.03, flap, -0.46 + i * 0.184, BELT_Y + 0.74, hz + 0.54));
bake(still, scene);

// Runs the rubber by this many scene units.
export function runBelts(move: number) {
  for (const t of runs) t.offset.y = (t.offset.y + move / SLAT) % 1;
}
