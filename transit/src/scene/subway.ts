// The two subway lines in their hall under the concourse. SUBWAY in dims.ts puts them in the block.
import { BoxGeometry, ExtrudeGeometry, Path, Shape } from 'three';
import { BLOCK, FAR, FLIGHTS, FLOOR, GAUGE, holeOf, SIDE, SUB, subZ, UNDER, WALL } from '../dims.ts';
import { add, box, into, plate } from './grey.ts';
import type { Tone } from './grey.ts';
import { RAIL } from './rails.ts';

const { x0: X0, x1: X1, front: Z0 } = BLOCK, back = BLOCK.back + WALL, front = Z0 - WALL, SIDES = [-1, 1];
const end = (s: number) => s > 0 ? X1 : X0;
const cos = Math.cos(SUB.turn);
// A box in a line's own frame: s along it, o across it to the viewer.
function along(side: number, tone: Tone, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number) {
  add(new BoxGeometry(s1 - s0, y1 - y0, o1 - o0).translate((s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2).rotateY(-side * SUB.turn).translate(0, 0, SUB.z), tone);
}
/** Adds the hall, its lines, its platforms and its columns. */
export function subway() {
  const railB = FLOOR.subB - SUB.rise, bed = railB - RAIL;
  box('soil', X0, X1, BLOCK.base, UNDER.cavern, Z0, BLOCK.back);

  // The hall's floor, then its outer walls.
  box('wall', X0, X1, UNDER.cavern, bed, Z0, BLOCK.back);
  for (const [side, z0, z1] of [['front', Z0, front], ['back', back, BLOCK.back]] as const) into(side, () => {
    box('wall', X0, X1, bed, UNDER.concourse, z0, z1);
  });

  for (const [side, floor] of [[SIDE.A, FLOOR.subA], [SIDE.B, FLOOR.subB]]) {
    const top = floor - SUB.rise, foot = top - RAIL, over = side === SIDE.A;
    const holes = [FLIGHTS.crossNear, FLIGHTS.crossFar];
    for (const n of SIDES) {
      // The platform ends square to the x axis.
      const x = SUB.half * cos, zAt = (at: number, o: number) => subZ(side, at, n * o);
      plate('floor', [[-x, zAt(-x, SUB.edge)], [x, zAt(x, SUB.edge)], [x, zAt(x, SUB.out)], [-x, zAt(-x, SUB.out)]],
        over ? floor - 0.6 : foot, floor, over ? [holeOf(holes[n > 0 ? 0 : 1], 0.6)] : []);
      // On the top line, a wall joins the platform to the trough.
      if (over) along(side, 'wall', -SUB.half, SUB.half, foot, floor, ...(n > 0 ? [SUB.edge - 0.2, SUB.edge] : [-SUB.edge, -SUB.edge + 0.2]) as [number, number]);
      for (const g of SIDES) {
        const o = n * SUB.track + g * GAUGE / 2;
        along(side, 'rail', -FAR, FAR, foot, top, o - 0.035, o + 0.035);
      }
      // The third rail stands between the tracks, under its cover board.
      along(side, 'rail', -FAR, FAR, foot + 0.1, top + 0.14, n * 0.66, n * 0.76);
      along(side, 'pale', -FAR, FAR, top + 0.24, top + 0.28, n * 0.58, n * 0.8);
    }
    if (over) along(side, 'slab', X0 / cos, X1 / cos, foot - 0.97, foot, -SUB.edge, SUB.edge);
    // The tubes run on into the dark, on the line's own bearing.
    const mid = top + SUB.up, half = Math.sqrt(SUB.tube ** 2 - SUB.up ** 2);
    for (const s of SIDES) {
      const r = new Shape().absarc(0, mid, SUB.tube + SUB.shell, 0, Math.PI * 2, false);
      r.holes.push(new Path().absarc(0, mid, SUB.tube, 0, Math.PI * 2, true));
      // The tube starts inside the end wall, so its square end stays hidden.
      const from = Math.abs(end(s)) / cos - 0.2;
      into(over ? 'tubeA' : 'tubeB', () => add(new ExtrudeGeometry(r, { depth: FAR - from, bevelEnabled: false, curveSegments: 72 }).rotateY(Math.PI / 2).translate(s > 0 ? from : -FAR, 0, 0).rotateY(-side * SUB.turn).translate(0, 0, SUB.z), 'slab'));
      along(side, 'wall', s > 0 ? from : -FAR, s > 0 ? FAR : -from, foot - 0.4, foot, -half, half);
    }
  }
  // The end walls, with a mouth for each tube.
  for (const s of SIDES) {
    const w = new Shape();
    // The shape lies in z and y; the turn below puts -z along its x.
    w.moveTo(-front, bed); w.lineTo(-back, bed); w.lineTo(-back, UNDER.concourse); w.lineTo(-front, UNDER.concourse); w.closePath();
    for (const [side, floor] of [[SIDE.A, FLOOR.subA], [SIDE.B, FLOOR.subB]]) {
      const top = floor - SUB.rise, mid = top + SUB.up, p = new Path();
      // The bed cuts the round, so the mouth has a flat foot.
      const low = Math.asin((RAIL - 0.001 + SUB.up) / SUB.tube);
      p.absellipse(-subZ(side, end(s) - s * WALL / 2), mid, SUB.tube / cos, SUB.tube, -low, Math.PI + low, false, 0);
      p.closePath();
      w.holes.push(p);
    }
    into(s > 0 ? 'right' : 'left', () => {
      add(new ExtrudeGeometry(w, { depth: WALL, bevelEnabled: false, curveSegments: 48 }).rotateY(Math.PI / 2).translate(s > 0 ? X1 - WALL : X0, 0, 0), 'wall');
    });
  }
  // Tall columns stand clear of both lines and carry the concourse.
  for (const [x, z] of [[-48, SUB.z], [-36, SUB.z], [36, SUB.z], [50, SUB.z], ...[-38, -20, 0, 20, 40].flatMap(x => [[x, -48], [x, -66]]), ...[-20, 0, 20, 40].flatMap(x => [[x, 14.5], [x, -33]])]) box('slab', x - 0.5, x + 0.5, bed, UNDER.concourse, z - 0.5, z + 0.5);
  // Piers carry the top line where the lower one leaves room.
  const reach = SUB.out / cos + 0.5;
  for (const x of [-26, -21, -12, 12, 21, 26]) for (const n of SIDES) {
    const z = subZ(SIDE.A, x, n * 6);
    if (Math.abs(z - subZ(SIDE.B, x)) > reach) box('slab', x - 0.4, x + 0.4, bed, FLOOR.subA - 0.6, z - 0.4, z + 0.4);
  }
}
