// The parts that stand still: the quays, the bed, the streets, the fenders and the bollards.
// The ramps and the ropes join the quays to the hull, so they follow it.
import { type BufferGeometry, Color, CylinderGeometry, Group, Object3D, TorusGeometry, Vector3 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { soil } from '../scene/soil.ts';
import { bare, box, coat, dress, painted, weld } from '../scene/steel.ts';
import { plant } from '../scene/trees.ts';
import { blocks, roads, scene } from '../scene/world.ts';
import { BED, CUT, FLAP, HALF, LAND, QUAY, STREET } from './dims.ts';
import { deckAt, hull } from './hull.ts';
import './water.ts';

const CAP = -0.35, WALL = 1.1, FOOT = BED - 1.4, { half, cut, back, low } = LAND;
const earth: BufferGeometry[] = [], stone: BufferGeometry[] = [], road: BufferGeometry[] = [], GAP = 0.025;
// A block between two corners.
const fill = (list: BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => box(list, Math.abs(x1 - x0), y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
fill(earth, -QUAY - WALL, QUAY + WALL, low, FOOT, back, CUT);
fill(earth, -QUAY, QUAY, FOOT, BED, back, CUT);
for (const s of [-1, 1]) {
  fill(earth, s * (QUAY + WALL), s * half, low, CAP, back, cut);
  fill(earth, s * QUAY, s * (QUAY + WALL), low, FOOT, CUT, cut);
  // The quay wall stands on the bed, and carries the edge of the plaza.
  fill(stone, s * QUAY, s * (QUAY + WALL), FOOT, CAP, back, cut);
  fill(stone, s * QUAY, s * half, CAP, STREET, back, cut);
  // The street runs out from the plaza.
  for (let i = 0; i < 11; i++) box(road, 6 - GAP, 0.4, 14.4, s * (half + (i + 0.5) * 6 + GAP), STREET - 0.2, 0);
}
blocks.push(weld(earth, soil));
weld(stone, cast);
weld(road, cast);

// A free front holds each door.
const DEEP = 0.34, HIGH = 3.05, SPAN = 4.6, OPEN = 2.5, IN = 2.4;
for (const group of roads) {
  const front: BufferGeometry[] = [], x = -QUAY - 0.3 + DEEP / 2, side = (SPAN - OPEN) / 2;
  for (const s of [-1, 1]) box(front, DEEP, HIGH - STREET, side, x, (HIGH + STREET) / 2, s * (OPEN + side) / 2);
  box(front, DEEP, HIGH - IN, OPEN, x, (HIGH + IN) / 2, 0);
  weld(front, cast, group);
}

// Rubber fenders hang on the quays, and bollards hold the ropes.
const rubber = new MeshStandardNodeMaterial({ color: 0x141516, roughness: 0.9 }), black = dress(new MeshStandardNodeMaterial({ color: new Color(0x24272a) }), coat);
const soft: BufferGeometry[] = [], iron: BufferGeometry[] = [], POSTS = [-8.2, 3.4];
for (const s of [-1, 1]) {
  for (const z of [-6.4, -2.6, 1.1]) {
    soft.push(new CylinderGeometry(0.42, 0.42, 2.2, 24).translate(s * (QUAY - 0.44), -1.55, z));
    for (const y of [-2.3, -0.8]) soft.push(new TorusGeometry(0.43, 0.04, 8, 24).rotateX(Math.PI / 2).translate(s * (QUAY - 0.44), y, z));
  }
  for (const z of POSTS) {
    iron.push(new CylinderGeometry(0.15, 0.19, 0.55, 20).translate(s * (QUAY + 0.5), STREET + 0.27, z));
    iron.push(new CylinderGeometry(0.24, 0.24, 0.12, 20).translate(s * (QUAY + 0.5), STREET + 0.56, z));
  }
}
weld(soft, rubber);
weld(iron, black);
// The hull's own cleats.
const cleats: BufferGeometry[] = [], CLEATS = [-7, 1.6];
for (const s of [-1, 1]) for (const z of CLEATS) box(cleats, 0.3, 0.14, 0.14, s * (HALF + 0.12), 0.35, z);
weld(cleats, black, hull);

// Each ramp turns on the quay, and its free end lies on the hull.
const LONG = QUAY - FLAP, yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
const ramps = [-1, 1].map(s => {
  const o = new Group(), plate: BufferGeometry[] = [], sides: BufferGeometry[] = [];
  o.position.set(s * QUAY, STREET, 0);
  scene.add(o);
  box(plate, LONG, 0.07, 2.4, -s * LONG / 2, -0.035, 0);
  for (let i = 1; i < 12; i++) box(plate, 0.04, 0.014, 2.3, -s * i * LONG / 12, 0.005, 0);
  for (const z of [-1, 1]) box(sides, LONG, 0.2, 0.06, -s * LONG / 2, 0.03, z * 1.22);
  weld(plate, bare, o);
  weld(sides, yellow, o);
  return { o, s };
});

// The ropes: from a bollard to a cleat, with a little slack.
const hemp = new MeshStandardNodeMaterial({ color: 0x8b7a58, roughness: 0.95 });
const from = new Vector3(), end = new Vector3(), aim = new Object3D();
const ropes = [-1, 1].flatMap(s => CLEATS.map((z, i) => {
  const o = weld([new CylinderGeometry(0.035, 0.035, 1, 8, 1, true).rotateX(Math.PI / 2)], hemp);
  return { o, foot: new Vector3(s * (QUAY + 0.4), STREET + 0.4, POSTS[i]), x: s * (HALF + 0.15), z };
}));
/** Moves the ramps and the ropes with the hull. */
export function follow() {
  for (const { o, s } of ramps) o.rotation.z = -s * Math.atan2(deckAt(s * FLAP), LONG);
  for (const { o, foot, x, z } of ropes) {
    end.set(x, 0.35, z).applyMatrix4(hull.matrixWorld);
    from.copy(foot);
    aim.position.copy(from).add(end).multiplyScalar(0.5);
    aim.lookAt(end);
    o.position.copy(aim.position);
    o.quaternion.copy(aim.quaternion);
    o.scale.z = from.distanceTo(end);
  }
}

plant([[-26.9, -9, 6.6], [27.2, -9.1, 7], [-32.3, -9.3, 7.2], [32, -9, 6.4]]);
