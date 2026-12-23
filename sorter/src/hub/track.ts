// The blockout: floor, loop tracks, chutes and cages.
import { Mesh, PlaneGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { ribbon } from '../hall/structure.ts';
import { cage } from '../hall/lanes.ts';
import {
  CHUTE, CHUTES, HALL, LAP, LOOP, LOOPS, SLIDE, STRAIGHT, loopAt, spot,
} from './flow.ts';


function buildFloor(scene: Scene) {
  const wide = HALL.x * 2, long = HALL.near - HALL.far;
  const g = new PlaneGeometry(wide, long).rotateX(-Math.PI / 2);
  // The floor map repeats every eight metres.
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wide / 8, uv.getY(i) * long / 8);
  const floor = new Mesh(g, mats.floor);
  floor.position.z = HALL.far + long / 2;
  floor.receiveShadow = true;
  scene.add(floor);
}

// The track bed of loop l at share t, with the normal that points out.
function bedAt(l: number, t: number) {
  const p = loopAt(l, t * LAP, spot());
  const arc = p.yaw !== 0, far = p.z < LOOP.far, right = p.x > LOOPS[l];
  const nx = arc ? (far ? Math.cos(p.yaw) : -Math.cos(p.yaw)) : right ? 1 : -1;
  const nz = arc ? (far ? -Math.sin(p.yaw) : Math.sin(p.yaw)) : 0;
  return { x: p.x, y: 0, z: p.z, nx, nz };
}

export function buildTrack(scene: Scene) {
  buildFloor(scene);
  const both = { cast: true };
  const legs: Copy[] = [], chutes: Copy[] = [], cages: Copy[] = [], lines: Copy[] = [];
  const Y = LOOP.y;

  LOOPS.forEach((cx, l) => {
    // The track bed and its skirt.
    const bed = new Mesh(ribbon(700, t => bedAt(l, t), 0.56, 0.05), mats.deck);
    bed.position.y = Y - 0.14;
    const skirt = new Mesh(ribbon(700, t => ({ ...bedAt(l, t), y: -0.4 }), 0.62, 0.26), mats.frame);
    skirt.position.y = Y - 0.14;
    bed.castShadow = skirt.castShadow = bed.receiveShadow = true;
    scene.add(bed, skirt);
    for (let d = 3; d < STRAIGHT; d += 6) for (const e of [-1, 1]) for (const o of [-0.45, 0.45]) {
      legs.push({ x: cx + e * LOOP.r + o, y: (Y - 0.5) / 2, z: LOOP.near - d, sx: 0.14, sy: Y - 0.5, sz: 0.14 });
    }

    // A slide and a cage for each chute.
    const tilt = Math.atan2(Y - CHUTE.low, CHUTE.run);
    for (const c of CHUTES[l]) {
      chutes.push({ x: c.x + c.out * (CHUTE.edge + CHUTE.run / 2), y: (Y + CHUTE.low) / 2 - 0.06, z: c.z, sx: SLIDE, sy: 0.05, sz: 1.1, rz: -c.out * tilt });
      cages.push({ x: c.x + c.out * (CHUTE.edge + CHUTE.run + 0.62), y: 0, z: c.z });
    }

  });

  // Floor paint: the tugger aisle and the van bays on the right.
  const long = HALL.near - HALL.far, mid = HALL.far + long / 2;
  for (const x of [43, 49, 58]) lines.push({ x, y: 0.012, z: mid, sx: 0.18, sy: 0.02, sz: long });
  for (let z = -300; z < 40; z += 7) lines.push({ x: 68, y: 0.012, z, sx: 20, sy: 0.02, sz: 0.16, ry: 0.5 });

  copies(scene, BOX, mats.dark, legs);
  copies(scene, BOX, mats.spur, chutes, both);
  copies(scene, mergeGeometries([cage(-1, true), cage(1, true)]), mats.steel, cages, both);
  copies(scene, BOX, mats.paintLine, lines);
}
