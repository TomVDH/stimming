// The floor and its paint, the loop tracks, the chutes and the empties row.
import { Mesh, Path, Shape, ShapeGeometry, type Scene } from 'three';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { ribbon } from '../hall/structure.ts';
import { cageShape, still } from './cages.ts';
import { CROSSING, YARD } from './yard.ts';
import { BAY, ROAD, bayZ } from './bays.ts';
import {
  CHUTE, CHUTES, HALL, LAP, LOOP, LOOPS, SLIDE, SLOT, STRAIGHT, TAKE, loopAt, spot,
} from './flow.ts';


function buildFloor(scene: Scene) {
  // The shape lies in x and minus z; each trench slot is a hole.
  const shape = new Shape();
  shape.moveTo(-HALL.x, -HALL.near); shape.lineTo(HALL.x, -HALL.near); shape.lineTo(HALL.x, -HALL.far); shape.lineTo(-HALL.x, -HALL.far);
  LOOPS.forEach((_, l) => {
    const x = SLOT.x(l), a = -SLOT.top, b = -(SLOT.end - TAKE.cover), hole = new Path();
    hole.moveTo(x - TAKE.half, a); hole.lineTo(x - TAKE.half, b); hole.lineTo(x + TAKE.half, b); hole.lineTo(x + TAKE.half, a);
    shape.holes.push(hole);
  });
  const g = new ShapeGeometry(shape).rotateX(-Math.PI / 2);
  // The floor map repeats every eight metres.
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
  const floor = new Mesh(g, mats.floor);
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
  const legs: Copy[] = [], chutes: Copy[] = [], cheeks: Copy[] = [], props: Copy[] = [], empties: Copy[] = [], lines: Copy[] = [];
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

    // A slide with two cheeks and two props at its foot.
    const tilt = Math.atan2(Y - CHUTE.low, CHUTE.run);
    for (const c of CHUTES[l]) {
      const at = { x: c.x + c.out * (CHUTE.edge + CHUTE.run / 2), y: (Y + CHUTE.low) / 2 - 0.06, rz: -c.out * tilt };
      chutes.push({ ...at, z: c.z, sx: SLIDE, sy: 0.04, sz: 1.1 });
      for (const e of [-1, 1]) cheeks.push({ ...at, y: at.y + 0.11, z: c.z + e * 0.55, sx: SLIDE, sy: 0.22, sz: 0.03 });
      for (const e of [-0.5, 0.5]) props.push({ x: c.x + c.out * (CHUTE.edge + CHUTE.run - 0.3), y: (CHUTE.low - 0.05) / 2, z: c.z + e, sx: 0.06, sy: CHUTE.low - 0.05, sz: 0.06 });
    }
  });

  // Floor paint: the two tugger lanes on the right, and the cross aisles.
  const road = CROSSING.near[1] - CROSSING.far[1] + 2;
  for (const x of [YARD.in - 0.8, YARD.out + 0.8]) lines.push({ x, y: 0.012, z: CROSSING.far[1] - 1 + road / 2, sx: 0.14, sy: 0.02, sz: road });
  for (const [a, b] of [CROSSING.near, CROSSING.far]) for (const z of [Math.min(a, b) - 0.8, Math.max(a, b) + 0.8]) {
    lines.push({ x: (YARD.in - 38) / 2, y: 0.012, z, sx: YARD.in + 38, sy: 0.02, sz: 0.14 });
  }
  // The staging box of each bay, and the slanted line between two bays.
  const slant = { from: BAY.turn + 0.6, long: 10 };
  for (let b = 0; b <= BAY.count; b++) {
    const z = bayZ(b) + BAY.pitch / 2, s = Math.sin(BAY.lean), c = Math.cos(BAY.lean);
    lines.push({ x: BAY.stage, y: 0.012, z, sx: 1.3, sy: 0.02, sz: 0.08 });
    lines.push({ x: slant.from + slant.long / 2 * s, y: 0.012, z: z + slant.long / 2 * c, sx: 0.12, sy: 0.02, sz: slant.long, ry: BAY.lean });
  }
  // The edges of the van road, and dashes between its two lanes.
  const drive = HALL.near + 4 - ROAD.gate, middle = (HALL.near + 4 + ROAD.gate) / 2;
  lines.push({ x: ROAD.drive + 1.9, y: 0.012, z: middle, sx: 0.14, sy: 0.02, sz: drive });
  for (let z = ROAD.gate + 2; z < HALL.near; z += 6) lines.push({ x: (ROAD.turn + ROAD.drive) / 2, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 2.4 });
  // The empties: a long row of nested cages beside the lane in.
  for (let z = -284; z <= 8; z += 0.6) empties.push({ x: YARD.stack + 0.05, y: 0, z, ry: Math.PI / 2 });

  copies(scene, BOX, mats.dark, legs);
  copies(scene, BOX, mats.spur, chutes, both);
  copies(scene, BOX, mats.steel, cheeks);
  copies(scene, BOX, mats.frame, props);
  copies(scene, cageShape(), still, empties);
  copies(scene, BOX, mats.paintLine, lines);
}
