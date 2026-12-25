// The block: soil, subway, concourse, street, main station.
import { BoxGeometry, ExtrudeGeometry, Path, Shape } from 'three';
import { AVENUE, BIKE_RAMP, BLOCK, BUS_LANE, COLS, CYCLE, DOOR_PIERS, FAR, FAR_FRONT, FLIGHTS, FLOOR, GAUGE, HALL_X, holeOf, ISLAND, LANES, LIFT, LIFT_HOLE, LINE, PIER_ROWS, PIERS, RING, ROOF, SIDE, SQUARE, STATION, STRIP, SUB, subZ, UNDER, WALL } from '../dims.ts';
import { add, bend, box, escalator, into, plate, slab, weld } from './grey.ts';
import type { Tone } from './grey.ts';
import { curb } from './curb.ts';
import { cycle } from './cycle.ts';
import { furniture } from './furniture.ts';
import { platforms } from './platform.ts';
import { RAIL, rails } from './rails.ts';
import { lamps } from './lamps.ts';
import { signals } from './signals.ts';
import { square } from './square.ts';
import { tracks } from './switches.ts';
import { wires } from './wires.ts';
import { STOP } from '../lanes.ts';

const { x0: X0, x1: X1, front: Z0 } = BLOCK;
// The block's end on a side, -1 or 1.
const end = (s: number) => s > 0 ? X1 : X0;
const SIDES = [-1, 1];
const F = FLIGHTS;

// The inner faces of the back and front walls.
const back = BLOCK.back + WALL, front = Z0 - WALL;
const railB = FLOOR.subB - SUB.rise, bed = railB - RAIL;
box('soil', X0, X1, BLOCK.base, UNDER.cavern, Z0, BLOCK.back);

// The hall's floor, then the outer walls of the hall and the concourse.
box('wall', X0, X1, UNDER.cavern, bed, Z0, BLOCK.back);
for (const [side, z0, z1] of [['front', Z0, front], ['back', back, BLOCK.back]] as const) into(side, () => {
  box('wall', X0, X1, bed, UNDER.concourse, z0, z1);
  box('wall', X0, X1, FLOOR.concourse, UNDER.street, z0, z1);
});

const cos = Math.cos(SUB.turn);
// A box in a line's own frame: s along it, o across it to the viewer.
function along(side: number, tone: Tone, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number) {
  add(new BoxGeometry(s1 - s0, y1 - y0, o1 - o0).translate((s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2).rotateY(-side * SUB.turn).translate(0, 0, SUB.z), tone);
}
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
    box('wall', end(s), end(s) - s * WALL, FLOOR.concourse, UNDER.street, front, back);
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

// The concourse: floor and columns.
const subs = [F.aNear, F.aFar, F.bNear, F.bFar].map(f => holeOf(f, FLOOR.concourse - UNDER.concourse));
slab('floor', X0, X1, UNDER.concourse, FLOOR.concourse, Z0, BLOCK.back, subs);
for (const x of COLS.x) for (const z of COLS.z) box('slab', x - 0.35, x + 0.35, FLOOR.concourse, UNDER.street, z - 0.35, z + 0.35);

// The street: the slab, the kerbs, the lane marks, the tram rails.
const street = [F.pavement, BIKE_RAMP, F.island, F.hallNear, F.hallFar].map(f => holeOf(f, f.y1 - UNDER.street)).concat(LIFT_HOLE);
const [K0, K1] = AVENUE.kerb;
slab('road', X0, X1, UNDER.street, FLOOR.road, Z0, BLOCK.back, street);
for (const s of SIDES) box('road', end(s) + s * 0.04, s * FAR, UNDER.street, FLOOR.road, Z0, BLOCK.back);
// The avenue's arm runs on to the front.
box('road', K0 - 6, K1 + 3, UNDER.street, FLOOR.road, Z0 + 0.04, FAR_FRONT);
const [R0, R1] = STRIP.road;
/** A pavement with one round corner, at (x, z). It runs to x1 and z1. */
function corner(x: number, z: number, x1: number, z1: number) {
  plate('floor', [...bend(x, z, Math.sign(x1 - x), Math.sign(z1 - z)), [x1, z], [x1, z1], [x, z1]], FLOOR.road, FLOOR.pavement);
}
corner(K0, R0, K0 - 6, Z0);
corner(K1, R0, K1 + 6, Z0);
box('floor', -FAR, K0 - 6, FLOOR.road, FLOOR.pavement, ...STRIP.pavement);
slab('floor', K1 + 6, FAR, FLOOR.road, FLOOR.pavement, ...STRIP.pavement, street);
for (const [x0, x1] of [[K0 - 6, K0], [K1, K1 + 3]]) box('floor', x0, x1, FLOOR.road, FLOOR.pavement, Z0, FAR_FRONT);
slab('floor', ISLAND.x0, ISLAND.x1, FLOOR.road, FLOOR.platform, ...STRIP.island, street);
for (const [x0, x1] of [[-FAR, K0], [K1, FAR]]) box('floor', x0, x1, FLOOR.road, FLOOR.pavement, ...STRIP.fore);
// The avenue's pavements run under the station. The square takes them on.
for (const [x0, x1] of [[K0 - 6, K0], [K1, HALL_X]]) box('floor', x0, x1, FLOOR.road, FLOOR.pavement, STRIP.station[0], RING.taper);
slab('floor', HALL_X, X1, FLOOR.road, FLOOR.pavement, ...STRIP.station, street);
// The avenue's median: under the station and on the front arm.
const M0 = AVENUE.mid - AVENUE.median / 2, M1 = AVENUE.mid + AVENUE.median / 2;
for (const [z0, z1] of [[-22, SQUARE.walk[0] + 1.7], [R0 + 4, FAR_FRONT]]) box('floor', M0, M1, FLOOR.road, FLOOR.pavement, z0, z1);
// The curbs of the front, the tram island, the strip before the station and the median.
for (const [k, s] of [[K0, -1], [K1, 1]] as const) {
  // The round corner stops at the cycle crossing, where the path slopes down.
  const [c0] = CYCLE.cross, round = R0 + 4, meet = k + s * (4 - Math.sqrt(16 - (round - c0) ** 2));
  curb([[s * FAR, R0], ...bend(k, R0, s, 1).reverse().filter(([, z]) => z < c0 - 0.1), [meet, c0]], [s * FAR, R0 + 1]);
  curb([[k, round], [k, FAR_FRONT]], [k + s, FAR_FRONT]);
  curb([[s * FAR, STRIP.fore[0]], [k, STRIP.fore[0]]], [s * FAR, STRIP.fore[1]], { gutter: false });
}
curb([[ISLAND.x0, STRIP.island[1]], [ISLAND.x0, R1], [ISLAND.x1, R1], [ISLAND.x1, STRIP.island[1]]], [ISLAND.x1, R1 - 1], { high: () => FLOOR.platform });
for (const [z0, z1] of [[-22, SQUARE.walk[0] + 1.7], [R0 + 4, FAR_FRONT]]) curb([[M0, z0], [M0, z1], [M1, z1], [M1, z0], [M0, z0]], [M1, z0], { gutter: false });
const mark = (x0: number, x1: number, z0: number, z1: number) => box('paint', x0, x1, 0, 0.02, z0, z1);
// Dashes part the lanes of one direction; two lines part the directions. The junction stays free.
const { right, left } = LANES, { north, south } = AVENUE;
const between = (a: number, b: number) => (a + b) / 2;
for (const [x0, x1] of [[-FAR, STOP.east], [STOP.west, FAR]]) {
  const mid = between(right.inner, left.inner);
  for (const z of [mid - 0.15, mid + 0.15]) mark(x0, x1, z - 0.06, z + 0.06);
  for (const l of [right, left]) for (const z of [between(l.kerb, l.mid), between(l.mid, l.inner)]) {
    // Before the junction a full line keeps the drivers in their lane: long at the turning lane, short at the kerb lane.
    const comes = l === right ? x0 < STOP.east : x0 >= STOP.west, full = comes ? (z === between(l.mid, l.inner) ? 30 : 12) : 0;
    const a = l === left ? x0 + full : x0, b = l === right ? x1 - full : x1;
    // A thick line of long dashes parts a bus lane from the cars.
    const bus = z === between(l.kerb, l.mid) && x0 >= STOP.west;
    if (bus) for (let x = l === left ? BUS_LANE.left[1] + 1 : BUS_LANE.right[0]; x < FAR; x += 3.5) mark(x, x + 2.5, z - 0.15, z + 0.15);
    else for (let x = a; x + 3 <= b; x += 9) mark(x, x + 3, z - 0.06, z + 0.06);
    if (full && !bus) mark(l === left ? x0 : b, l === left ? a : x1, z - 0.06, z + 0.06);
  }
}
/** A lane arrow, 5 m long, for drivers who go along x by dir. u runs ahead of its foot at x, and v to their right. */
function arrow(way: 'on' | 'left' | 'right', x: number, z: number, dir: 1 | -1) {
  const side = way === 'left' ? -1 : 1;
  const line: [number, number][] = way === 'on' ? [[0, -0.08], [3.3, -0.08], [3.3, -0.4], [5, 0], [3.3, 0.4], [3.3, 0.08], [0, 0.08]]
    : [[0, -0.08], [3.75, -0.08], [3.75, 0.55], [4.45, 0.55], [3.6, 1.25], [2.75, 0.55], [3.45, 0.55], [3.45, 0.08], [0, 0.08]];
  plate('paint', line.map(([u, v]) => [x + dir * u, z + dir * side * v]), 0, 0.02);
}
// The word on the bus lanes, 4 m long so that a driver can read it from afar. Each stroke is a box: v0, v1, u0, u1 in the letter.
const T = 0.17, H = 0.34, LETTERS = {
  B: [[0, T, 0, 4], [T, 0.6, 0, H], [T, 0.6, 1.83, 2.17], [T, 0.6, 4 - H, 4], [0.6 - T / 2, 0.6 + T / 2, H, 1.83], [0.6 - T / 2, 0.6 + T / 2, 2.17, 4 - H]],
  U: [[0, T, H, 4], [0.68 - T, 0.68, H, 4], [T / 2, 0.68 - T / 2, 0, H]],
  S: [[T / 2, 0.68, 4 - H, 4], [0, T, 2.17, 4 - H], [T / 2, 0.68 - T / 2, 1.83, 2.17], [0.68 - T, 0.68, H, 1.83], [0, 0.68 - T / 2, 0, H]],
};
function busWord(x: number, z: number, dir: 1 | -1) {
  (['B', 'U', 'S'] as const).forEach((c, i) => { for (const [v0, v1, u0, u1] of LETTERS[c]) mark(x + dir * u0, x + dir * u1, z + dir * (v0 + (i - 1) * 0.92 - 0.34), z + dir * (v1 + (i - 1) * 0.92 - 0.34)); });
}
for (const x of [-14, 36, 72]) busWord(x, right.kerb, 1);
for (const x of [86, 50, -12]) busWord(x, left.kerb, -1);
// The inner lane turns left only. The kerb lane to the right also turns right.
for (const [l, dir, stop] of [[right, 1, STOP.east], [left, -1, STOP.west]] as const) for (const back of [9, 27]) {
  const x = stop - dir * back;
  arrow('left', x, l.inner - dir * 0.35, dir);
  arrow('on', x, l.mid, dir);
  if (dir === 1) arrow('on', x, l.kerb, dir);
  if (dir === 1) arrow('right', x, l.kerb, dir);
}
for (const l of [north, south]) for (const x of [between(l.kerb, l.mid), between(l.mid, l.inner)]) {
  for (let z = STOP.south - 2; z - 3 > (x === between(l.kerb, l.mid) ? RING.taper : SQUARE.walk[0] + 1.3); z -= 9) mark(x - 0.06, x + 0.06, z, z - 3);
  for (let z = STOP.north + 2; z + 3 < FAR_FRONT; z += 9) mark(x - 0.06, x + 0.06, z, z + 3);
}
// A crossing on each arm of the junction.
for (let z = R0 - 0.6; z > R1 + 0.5; z -= 1) for (const x of [K0 - 3.4, K1 + 0.8]) mark(x, x + 2.6, z, z - 0.5);
for (let x = K0 + 0.4; x < K1 - 0.4; x += 1) for (const z of [-18.2, R0 + 2.3]) mark(x, x + 0.5, z, z - 2.6);
// Tram rails lie flush; they stand 1 cm proud, so that they show.
for (const z of [LINE.tram1, LINE.tram2]) rails(z, 0.01, -FAR, FAR, 0.02);

// The main station: a street hall under a viaduct, with six tracks and three platforms on top.
const railTop = FLOOR.station - STATION.rise, deck = railTop - RAIL;
const ups = [F.p1Left, F.p1Right, F.p2Left, F.p2Right, F.p3Left, F.p3Right].map(f => holeOf(f, FLOOR.station - UNDER.station));
slab('slab', -FAR, FAR, UNDER.station, deck, ...STRIP.station, ups);
tracks(STATION.tracks, railTop);
for (const p of STATION.platforms) slab('floor', ...STATION.ends, deck, FLOOR.station, p[0], p[1], ups);
for (const x of [...PIERS, -66, 71, 83]) for (const z of PIER_ROWS) box('slab', x - 0.5, x + 0.5, FLOOR.road, UNDER.station, z - 0.5, z + 0.5);
into('front', () => {
  const z = STRIP.station[0];
  box('wall', X0, X1, deck, FLOOR.station + 0.4, z, z - 0.3);
  // Tall doorways stand between the piers.
  box('wall', HALL_X, X1, 4.8, UNDER.station, z, z - 0.5);
  for (let x = HALL_X; x < X1; x += 9.7) box('wall', x, Math.min(X1, x + 2.2), FLOOR.pavement, 4.8, z, z - 0.5);
});
into('back', () => {
  box('wall', X0, X1, deck, FLOOR.station + 0.4, back + 0.3, BLOCK.back);
  // The entrance from the square stands between slim piers.
  const [d0, d1] = SQUARE.door, z = [back, BLOCK.back] as const;
  box('wall', HALL_X, d0, FLOOR.pavement, UNDER.station, ...z);
  box('wall', d1, X1, FLOOR.pavement, UNDER.station, ...z);
  box('wall', d0, d1, 4.8, UNDER.station, ...z);
  for (const x of DOOR_PIERS) box('wall', x - 0.3, x + 0.3, FLOOR.pavement, 4.8, ...z);
});
into('left', () => box('wall', HALL_X, HALL_X + 0.5, FLOOR.pavement, UNDER.station, ...STRIP.station));
into('right', () => box('wall', X1 - 0.5, X1, FLOOR.pavement, UNDER.station, ...STRIP.station));
// The arched roof: its ribs and its long bars.
{
  const { x0, x1, rise } = STATION.roof, { mid, half } = ROOF, bars = 14;
  for (let x = x0; x <= x1; x += 8) {
    const r = new Shape().absellipse(0, 0, half, rise, 0, Math.PI, false, 0);
    r.absellipse(0, 0, half - 0.4, rise - 0.4, Math.PI, 0, true, 0);
    add(new ExtrudeGeometry(r, { depth: 0.3, bevelEnabled: false, curveSegments: 56 }).translate(0, FLOOR.station, -0.15).rotateY(Math.PI / 2).translate(x, 0, mid), 'steel');
  }
  for (let i = 1; i < bars; i++) {
    const a = Math.PI * i / bars, y = FLOOR.station + Math.sin(a) * (rise - 0.2), z = mid + Math.cos(a) * (half - 0.2);
    box('steel', x0, x1, y - 0.08, y + 0.08, z - 0.08, z + 0.08);
  }
}

for (const f of Object.values(F)) escalator(f);
// The lift shaft: four posts.
for (const a of SIDES) for (const b of SIDES) {
  const x = LIFT.x + a * (LIFT.w / 2 - 0.08), z = LIFT.z + b * (LIFT.w / 2 - 0.08);
  box('steel', x - 0.08, x + 0.08, FLOOR.concourse, FLOOR.platform + 2.8, z - 0.08, z + 0.08);
}
square();
signals();
cycle();
furniture();
platforms();
lamps();
wires();
weld();
