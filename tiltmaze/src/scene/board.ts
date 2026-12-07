// The tilting board: a slab with real holes, rails, walls and the goal.
// It builds again for each layout.
// Its top is at y = 0.
import { ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, Path, Shape, TorusGeometry } from 'three';
import { HX, HZ, RAIL, RAILS, type Board } from '../boards.ts';
import { HOLE_R, type Box } from '../roll.ts';
import { room } from '../env.ts';
import { face, printFace } from './face.ts';
import { block, brass, dark } from './parts.ts';
import { scene } from './world.ts';

export const board = new Group();
scene.add(board);

const maple = new MeshPhysicalMaterial({ map: face, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.35, envMap: room, envMapIntensity: 0.4 });

const THICK = 0.1;
const WALL_H = 0.13;

// The collar has its own brass, so it alone can warm.
const gold = brass.clone();
gold.emissive.set(0x8a5206);
gold.emissiveIntensity = 0;
export const glow = (k: number) => { gold.emissiveIntensity = k; };

// The layout's own parts; the ball stays in the board group.
const parts = new Group();
board.add(parts);

function wall(b: Box, h: number) {
  parts.add(block(b.x1 - b.x0, h, b.z1 - b.z0, (b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2));
}

export function loadBoard(layout: Board) {
  for (const o of parts.children) if (o instanceof Mesh) o.geometry.dispose();
  parts.clear();
  printFace(layout);
  // The shape lies in x and y; the turn below maps y to -z.
  const w = HX + RAIL, d = HZ + RAIL;
  const outline = new Shape();
  outline.moveTo(-w, -d);
  outline.lineTo(w, -d);
  outline.lineTo(w, d);
  outline.lineTo(-w, d);
  outline.closePath();
  for (const h of [...layout.holes, layout.goal]) {
    const p = new Path();
    p.absarc(h.x, -h.z, HOLE_R, 0, Math.PI * 2, true);
    outline.holes.push(p);
  }
  const slab = new Mesh(
    new ExtrudeGeometry(outline, { depth: THICK, bevelEnabled: false, curveSegments: 32 })
      .rotateX(-Math.PI / 2).translate(0, -THICK, 0),
    // Group 0 is the two faces, group 1 the edges and hole walls.
    [maple, dark]);
  slab.castShadow = slab.receiveShadow = true;
  parts.add(slab);
  for (const b of layout.walls) wall(b, WALL_H);
  for (const b of RAILS) wall(b, WALL_H + 0.02);
  // The goal: a brass collar pressed into its hole.
  const collar = new Mesh(new TorusGeometry(HOLE_R + 0.02, 0.022, 16, 48), gold);
  collar.rotation.x = -Math.PI / 2;
  collar.scale.z = 0.35;
  collar.position.set(layout.goal.x, 0.001, layout.goal.z);
  collar.receiveShadow = true;
  parts.add(collar);
}
