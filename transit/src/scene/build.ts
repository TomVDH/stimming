// The block in grey: soil, subway, concourse, street, monorail station.
import { BoxGeometry, ExtrudeGeometry, Path, Shape } from 'three';
import { BEAM, BLOCK, COLS, DECK, FAR, FLIGHTS, FLOOR, GAUGE, holeOf, LIFT, LIFT_HOLE, LINE, PYLONS, SIDE, STRIP, SUB, subZ, TRAIN_RAIL, UNDER, WALL } from '../dims.ts';
import { add, box, escalator, into, plate, slab, weld } from './grey.ts';
import type { Tone } from './grey.ts';

const X = BLOCK.x, Z0 = BLOCK.front;
const SIDES = [-1, 1];
// A rail stands this high over its bed.
const RAIL = 0.18;
const F = FLIGHTS;

/** Two rails; top is their upper face. */
function rails(z: number, top: number, x0: number, x1: number, h = RAIL) {
  for (const s of SIDES) box('steel', x0, x1, top - h, top, z + s * GAUGE / 2 - 0.035, z + s * GAUGE / 2 + 0.035);
}

// The inner faces of the back and front walls.
const back = BLOCK.back + WALL, front = Z0 - WALL;
const railB = FLOOR.subB - SUB.rise, bed = railB - RAIL;
box('soil', -X, X, BLOCK.base, UNDER.cavern, Z0, BLOCK.back);

// The hall's floor, then the outer walls of the hall and the concourse.
box('wall', -X, X, UNDER.cavern, bed, Z0, BLOCK.back);
for (const [side, z0, z1] of [['front', Z0, front], ['back', back, BLOCK.back]] as const) into(side, () => {
  box('wall', -X, X, bed, UNDER.concourse, z0, z1);
  box('wall', -X, X, FLOOR.concourse, UNDER.street, z0, z1);
});

const cos = Math.cos(SUB.turn);
// A box in a line's own frame: s along it, o across it to the viewer.
function along(side: number, tone: Tone, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number) {
  add(new BoxGeometry(s1 - s0, y1 - y0, o1 - o0).translate((s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2).rotateY(-side * SUB.turn).translate(0, 0, SUB.z), tone);
}
const LONG = X / cos;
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
      along(side, 'steel', -FAR, FAR, foot, top, o - 0.035, o + 0.035);
    }
  }
  if (over) along(side, 'slab', -LONG, LONG, foot - 0.97, foot, -SUB.edge, SUB.edge);
  // The tubes run on into the dark, on the line's own bearing.
  const mid = top + SUB.up, half = Math.sqrt(SUB.tube ** 2 - SUB.up ** 2);
  for (const s of SIDES) {
    const r = new Shape().absarc(0, mid, SUB.tube + SUB.shell, 0, Math.PI * 2, false);
    r.holes.push(new Path().absarc(0, mid, SUB.tube, 0, Math.PI * 2, true));
    // The tube starts inside the end wall, so its square end stays hidden.
    const from = LONG - 0.2;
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
    p.absellipse(-subZ(side, s * (X - WALL / 2)), mid, SUB.tube / cos, SUB.tube, -low, Math.PI + low, false, 0);
    p.closePath();
    w.holes.push(p);
  }
  into(s > 0 ? 'right' : 'left', () => {
    add(new ExtrudeGeometry(w, { depth: WALL, bevelEnabled: false, curveSegments: 48 }).rotateY(Math.PI / 2).translate(s > 0 ? X - WALL : -X, 0, 0), 'wall');
    box('wall', s * X, s * (X - WALL), FLOOR.concourse, UNDER.street, front, back);
  });
}
// Tall columns stand clear of both lines and carry the concourse.
for (const [x, z] of [[-29.5, SUB.z], [29.5, SUB.z], ...[-9, 0, 9].flatMap(x => [[x, 6.5], [x, -20.5]])]) box('slab', x - 0.5, x + 0.5, bed, UNDER.concourse, z - 0.5, z + 0.5);
// Piers carry the top line where the lower one leaves room.
const reach = SUB.out / cos + 0.5;
for (const x of [-24, -13, 13, 24]) for (const n of SIDES) {
  const z = subZ(SIDE.A, x, n * 5.4);
  if (Math.abs(z - subZ(SIDE.B, x)) > reach) box('slab', x - 0.35, x + 0.35, bed, FLOOR.subA - 0.6, z - 0.35, z + 0.35);
}

// The concourse: floor, columns and beams.
const subs = [F.aNear, F.aFar, F.bNear].map(f => holeOf(f, FLOOR.concourse - UNDER.concourse));
slab('floor', -X, X, UNDER.concourse, FLOOR.concourse, Z0, BLOCK.back, subs);
const stand = (x: number, z: number) => box('slab', x - 0.35, x + 0.35, FLOOR.concourse, UNDER.street, z - 0.35, z + 0.35);
for (const x of COLS) {
  stand(x, -7.4);
  stand(x, -16.5);
  box('slab', x - 0.3, x + 0.3, UNDER.street - 0.45, UNDER.street, 6.8, -8.8);
}
for (const x of [-9, 0, 9]) stand(x, 6.5);

// The street: the road slab, the kerbs, the train's bed.
const down = [F.island, F.pavement, F.broad].map(f => holeOf(f, f.y1 - UNDER.street));
const street = [...down, LIFT_HOLE];
slab('slab', -X, X, UNDER.street, FLOOR.road, Z0, STRIP.broad[1], street);
slab('floor', -X, X, FLOOR.road, FLOOR.pavement, ...STRIP.pavement, street);
slab('floor', -X, X, FLOOR.road, FLOOR.platform, ...STRIP.island, street);
slab('floor', -X, X, FLOOR.road, FLOOR.platform, ...STRIP.broad, street);
const ballast = TRAIN_RAIL - RAIL;
box('soil', -FAR, FAR, UNDER.street, ballast, ...STRIP.bed);
into('back', () => box('wall', -X, X, ballast, 0.9, BLOCK.back + 0.3, BLOCK.back));
for (const z of [LINE.train1, LINE.train2]) rails(z, TRAIN_RAIL, -FAR, FAR);
// Tram rails lie flush; they stand 1 cm proud, so that they show.
for (const z of [LINE.tram1, LINE.tram2]) rails(z, 0.01, -FAR, FAR, 0.02);
// Past the block, the street runs on.
for (const s of SIDES) box('slab', s * (X + 0.04), s * FAR, UNDER.street, FLOOR.road, Z0, STRIP.broad[1]);

// The monorail: the beam, its pylons, the deck and the roof.
const beamFoot = BEAM.top - BEAM.h, M = LINE.monorail;
box('slab', -FAR, FAR, beamFoot, BEAM.top, M - BEAM.w / 2, M + BEAM.w / 2);
for (const x of [...PYLONS, -41, 41, -57, 57]) {
  const inside = Math.abs(x) < X;
  box('slab', x - 0.45, x + 0.45, inside ? FLOOR.platform : FLOOR.road, beamFoot, M - 0.45, M + 0.45);
  if (!inside) continue;
  // The cross head carries the deck in front and the roof post behind.
  box('slab', x - 0.4, x + 0.4, beamFoot - 0.9, beamFoot, DECK.near - 0.3, M - 2.3);
  for (const z of [DECK.near - 0.6, DECK.far + 0.45]) box('slab', x - 0.25, x + 0.25, beamFoot, UNDER.monorail, z - 0.25, z + 0.25);
  box('steel', x - 0.12, x + 0.12, beamFoot, DECK.roof, M - 2.17, M - 1.93);
}
slab('floor', -DECK.x, DECK.x, UNDER.monorail, FLOOR.monorail, DECK.near, DECK.far, [holeOf(F.monorail, FLOOR.monorail - UNDER.monorail), LIFT_HOLE]);
box('steel', -DECK.x - 2, DECK.x + 2, DECK.roof, DECK.roof + 0.25, DECK.near + 0.5, M - 2.3);

for (const f of Object.values(F)) escalator(f);
// The lift shaft: four posts.
for (const a of SIDES) for (const b of SIDES) {
  const x = LIFT.x + a * (LIFT.w / 2 - 0.08), z = LIFT.z + b * (LIFT.w / 2 - 0.08);
  box('steel', x - 0.08, x + 0.08, FLOOR.concourse, FLOOR.monorail + 2.8, z - 0.08, z + 0.08);
}
weld();
