// The blockout: floor, loop tracks, feed belts, chutes, cages and dock doors.
import { Mesh, MeshStandardMaterial, PlaneGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { ribbon } from '../hall/structure.ts';
import { cage } from '../hall/lanes.ts';
import {
  CHUTE, CHUTES, DOCK_X, DOORS, FEED, HALL, INCLINE, INDUCT, INDUCT_LEN, INDUCT_Z, LAP, LOOP, LOOPS, SLIDE, STRAIGHT,
  doorZ, loopAt, spot, supplyX,
} from './flow.ts';

// A belt deck is this wide and this thick.
const BELT = { w: 0.84, h: 0.1 };
const rubber = new MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.82 });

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
  const belts: Copy[] = [], rails: Copy[] = [], legs: Copy[] = [], chutes: Copy[] = [], cages: Copy[] = [];
  const doors: Copy[] = [], frames: Copy[] = [], arches: Copy[] = [], lines: Copy[] = [];
  const Y = LOOP.y;
  // A flat belt between two floor points, at one height.
  const belt = (x0: number, z0: number, x1: number, z1: number, y: number, stand = true) => {
    const long = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
    const at = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, ry };
    belts.push({ ...at, y: y - BELT.h / 2, sx: BELT.w, sy: BELT.h, sz: long });
    rails.push({ ...at, y: y - 0.16, sx: BELT.w + 0.14, sy: 0.22, sz: long });
    if (!stand) return;
    for (let d = 1; d < long; d += 6) {
      const k = d / long;
      legs.push({ x: x0 + (x1 - x0) * k, y: (y - 0.27) / 2, z: z0 + (z1 - z0) * k, sx: 0.14, sy: y - 0.27, sz: 0.14 });
    }
  };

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

    // Induction: two angled belts off one supply belt.
    const sx = supplyX(l), f = FEED[l];
    const merges = INDUCT.d.map(d => LOOP.near - d);
    for (const z of merges) belt(sx, z + INDUCT_Z, sx - INDUCT.off + 0.5, z + INDUCT_Z * 0.5 / INDUCT.off, Y);
    belt(sx, merges[1] + INDUCT_Z, sx, f.turn + 0.4, Y);
    // A scan arch stands over the supply belt.
    const scanZ = f.turn - 6;
    for (const e of [-1, 1]) arches.push({ x: sx + e * 0.8, y: Y / 2 + 0.9, z: scanZ, sx: 0.2, sy: Y + 1.8, sz: 2.2 });
    arches.push({ x: sx, y: Y + 1.9, z: scanZ, sx: 1.8, sy: 0.3, sz: 2.2 });
    // The transfer, the incline and the collector.
    belt(f.x - 0.4, f.turn, sx + 0.4, f.turn, Y);
    const rise = Y - f.y, steep = Math.atan2(rise, INCLINE);
    belts.push({ x: f.x, y: (Y + f.y) / 2 - BELT.h / 2, z: f.turn - INCLINE / 2, sx: BELT.w, sy: BELT.h, sz: Math.hypot(INCLINE, rise), rx: -steep });
    const first = doorZ(l) - 2;
    belt(f.x, first, f.x, f.turn - INCLINE, f.y);
    // A boom from each dock door of this collector.
    for (let k = l; k < DOORS; k += 3) {
      const z = doorZ(k);
      belt(DOCK_X, z, f.x - 0.4, z, f.y, false);
      legs.push({ x: DOCK_X + 1.5, y: (f.y - 0.27) / 2, z, sx: 0.6, sy: f.y - 0.27, sz: 0.9 });
      doors.push({ x: -HALL.x + 0.25, y: 2.4, z, sx: 0.3, sy: 4.2, sz: 3.4 });
      frames.push({ x: -HALL.x + 0.3, y: 4.7, z, sx: 0.5, sy: 0.4, sz: 4 });
    }
  });
  void INDUCT_LEN;

  // Floor paint: the tugger aisle and the van bays on the right.
  const long = HALL.near - HALL.far, mid = HALL.far + long / 2;
  for (const x of [43, 49, 58]) lines.push({ x, y: 0.012, z: mid, sx: 0.18, sy: 0.02, sz: long });
  for (let z = -300; z < 40; z += 7) lines.push({ x: 68, y: 0.012, z, sx: 20, sy: 0.02, sz: 0.16, ry: 0.5 });

  copies(scene, BOX, rubber, belts, both);
  copies(scene, BOX, mats.frame, rails);
  copies(scene, BOX, mats.dark, legs);
  copies(scene, BOX, mats.spur, chutes, both);
  copies(scene, mergeGeometries([cage(-1, true), cage(1, true)]), mats.steel, cages, both);
  copies(scene, BOX, mats.dark, doors);
  copies(scene, BOX, mats.frame, frames);
  copies(scene, BOX, mats.dark, arches, both);
  copies(scene, BOX, mats.paintLine, lines);
}
