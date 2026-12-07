// The shop round the press: a concrete floor, a block wall behind,
// and a worn yellow line on the floor round the machine.
import { Mesh, MeshPhysicalMaterial, PlaneGeometry } from 'three';
import { room } from '../env.ts';
import { CONCRETE_TILE, concreteMaps, paintMaps, painted, wallMaps } from './finish.ts';
import { scene } from './world.ts';

export const FLOOR_Y = -0.9;
const WALL_Z = -3.4, WALL_W = 16, WALL_H = 7;

const SIZE = 32;
const conc = concreteMaps(81);
for (const t of [conc.map, conc.roughnessMap, conc.bumpMap]) t.repeat.set(SIZE / CONCRETE_TILE, SIZE / CONCRETE_TILE);
const floor = new Mesh(new PlaneGeometry(SIZE, SIZE), new MeshPhysicalMaterial({
  ...conc, roughness: 1, metalness: 0, bumpScale: 1.5, envMap: room, envMapIntensity: 0.25,
}));
floor.rotation.x = -Math.PI / 2;
floor.position.y = FLOOR_Y;
scene.add(floor);

const wall = new Mesh(new PlaneGeometry(WALL_W, WALL_H), new MeshPhysicalMaterial({
  ...wallMaps(WALL_W, WALL_H, 83), roughness: 1, metalness: 0, bumpScale: 2, envMap: room, envMapIntensity: 0.2,
}));
wall.position.set(0, FLOOR_Y + WALL_H / 2, WALL_Z);
scene.add(wall);

// The safety line: four strips of worn yellow floor paint.
const YELLOW = [178, 140, 30];
const LINE = 0.09, LX = 2.4, LZ = 1.6;
for (const [i, [w, d, x, z]] of [[2 * LX + LINE, LINE, 0, LZ], [2 * LX + LINE, LINE, 0, -LZ], [LINE, 2 * LZ, LX, 0], [LINE, 2 * LZ, -LX, 0]].entries()) {
  const m = new Mesh(new PlaneGeometry(w, d), painted(paintMaps(YELLOW, w, d, 90 + x * 3 + z, 'box', false)));
  m.rotation.x = -Math.PI / 2;
  // Each strip sits a hair higher, so the corners never flicker.
  m.position.set(x, FLOOR_Y + 0.002 + i * 0.0005, z);
  scene.add(m);
}
