// The tilting board: a slab with real holes, rails, walls and marks.
// Its top is at y = 0.
import {
  BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, RingGeometry, Shape, type Material,
} from 'three';
import { BOARD, HX, HZ, RAIL, RAILS } from '../boards.ts';
import { HOLE_R, type Box, type Spot } from '../roll.ts';
import { scene } from './world.ts';

export const board = new Group();
scene.add(board);

const maple = new MeshStandardMaterial({ color: 0xd2a56a, roughness: 0.5 });
const walnut = new MeshStandardMaterial({ color: 0x6b3d22, roughness: 0.45 });
const ink = new MeshStandardMaterial({ color: 0x241208, roughness: 0.8 });
const brass = new MeshStandardMaterial({ color: 0xb98a36, metalness: 0.8, roughness: 0.4 });

const THICK = 0.1;
const WALL_H = 0.13;

function solid(m: Mesh) {
  m.castShadow = m.receiveShadow = true;
  board.add(m);
}

// The shape lies in x and y; the turn below maps y to -z.
const w = HX + RAIL, d = HZ + RAIL;
const outline = new Shape();
outline.moveTo(-w, -d);
outline.lineTo(w, -d);
outline.lineTo(w, d);
outline.lineTo(-w, d);
outline.closePath();
for (const h of [...BOARD.holes, BOARD.goal]) {
  const p = new Path();
  p.absarc(h.x, -h.z, HOLE_R, 0, Math.PI * 2, true);
  outline.holes.push(p);
}
const slab = new ExtrudeGeometry(outline, { depth: THICK, bevelEnabled: false, curveSegments: 24 })
  .rotateX(-Math.PI / 2).translate(0, -THICK, 0);
// Group 0 is the two faces, group 1 the edges and hole walls.
solid(new Mesh(slab, [maple, walnut]));

function wall(b: Box, h: number, mat: Material) {
  const m = new Mesh(new BoxGeometry(b.x1 - b.x0, h, b.z1 - b.z0), mat);
  m.position.set((b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2);
  solid(m);
}
for (const b of BOARD.walls) wall(b, WALL_H, walnut);
for (const b of RAILS) wall(b, WALL_H + 0.02, walnut);

// A flat ring on the wood, round a spot.
function ring(at: Spot, inner: number, outer: number, mat: Material) {
  const m = new Mesh(new RingGeometry(inner, outer, 40), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(at.x, 0.0015, at.z);
  m.receiveShadow = true;
  board.add(m);
}
for (const h of BOARD.holes) ring(h, HOLE_R, HOLE_R + 0.012, ink);
ring(BOARD.goal, HOLE_R, HOLE_R + 0.045, brass);
ring(BOARD.start, 0.088, 0.1, ink);
