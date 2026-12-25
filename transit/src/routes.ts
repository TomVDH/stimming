// Where people can walk: each floor, what stands on it, and the shortest way over all floors. Pure.
import { AVENUE, BAYS, BIKE_RAMP, BLOCK, COLS, CYCLE, DOOR_PIERS, FAR_BACK, FLIGHTS, FLOOR, HALL_X, holeOf, ISLAND, LIFT, PARK, PARKING, PIER_ROWS, PIERS, RING, SHELTER, shelterOf, SIDE, SQUARE, SQUARE_BACK, SQUARE_WIRE, standY, STATION, STRIP, SUB, SUBWAY, UNDER, WIRE } from './dims.ts';
import type { Bay, Flight } from './dims.ts';
import { LAMP_POSTS, STOP_POLES } from './furniture.ts';
import { BUS_SIGNS, PEOPLE, POSTS, RING_SIGNS, TRAM_LIGHTS } from './lanes.ts';
import { lengthOver, ZEBRAS } from './zebras.ts';

/** One side of a wall: the way out of it, and how far out it lies. */
interface Side { x: number; z: number; d: number }
/** Something convex to walk round. pad is the room that people leave to it. */
export interface Wall { sides: Side[]; pad: number }
/** One floor. lane is how far people keep to the right of their line. rise gives the height where the floor is not level. */
export interface Floor { y: number; inside: (x: number, z: number) => boolean; walls: Wall[]; lane: number; rise?: (x: number, z: number) => number }
export interface Spot { floor: FloorId; x: number; z: number }
/** A corner of a way. ride: people stand on the escalator to get here, and it is its width. over: they walk over this crossing. */
export interface Point { x: number; y: number; z: number; floor: FloorId; ride: number; over?: number }

/** A wall round a convex outline. */
function round(line: readonly (readonly [number, number])[], pad = 0.5): Wall {
  const mx = line.reduce((s, p) => s + p[0], 0) / line.length, mz = line.reduce((s, p) => s + p[1], 0) / line.length;
  return { pad, sides: line.map(([ax, az], i) => {
    const [bx, bz] = line[(i + 1) % line.length], long = Math.hypot(bx - ax, bz - az), x = (bz - az) / long, z = (ax - bx) / long;
    const out = Math.sign((ax - mx) * x + (az - mz) * z);
    return { x: x * out, z: z * out, d: (ax * x + az * z) * out };
  }) };
}
const wall = (x0: number, x1: number, z0: number, z1: number, pad = 0.5) => round([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], pad);
const post = (x: number, z: number, half: number, pad = 0.5) => wall(x - half, x + half, z - half, z + half, pad);
// The level part of a balustrade, and the room that a person needs under a flight.
const RAIL = 1.1, UNDERNEATH = 5.5, STAND = 1.3;
const dir = (f: Flight) => Math.sign(f.x2 - f.x1);
// The pad already lies inside a flight's open end, so that people can step on.
/** A flight's place on the floor at its top: the balustrade and the hole. */
const top = (f: Flight, thick: number, pad = 0.35) => {
  const h = holeOf(f, thick), d = dir(f);
  return wall(f.x1 - d * (RAIL - pad), d > 0 ? h.b : h.a, h.c, h.d, pad);
};
/** A flight's place on the floor at its foot. */
const foot = (f: Flight, pad = 0.35) => wall(f.x2 + dir(f) * (RAIL - pad), f.x2 - dir(f) * UNDERNEATH, f.z - f.w / 2, f.z + f.w / 2, pad);
const within = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => x > x0 && x < x1 && z > z0 && z < z1;

/** The junction's posts, on every floor that they stand on. */
const LIGHTS = [...Object.values(POSTS), ...[...PEOPLE, ...TRAM_LIGHTS].filter(s => s.own).map(s => [s.x, s.z] as const)].map(([x, z]) => post(x, z, 0.12, 0.3));
/** The signs at the ring and at the bus lanes, the stop poles, and the lamp posts of the street. */
const SIGNS = [...RING_SIGNS, ...BUS_SIGNS, ...STOP_POLES, ...LAMP_POSTS.filter(p => p.dz)].map(({ x, z }) => post(x, z, 0.05, 0.3));
const F = FLIGHTS, [K0, K1] = AVENUE.kerb, STREET = FLOOR.pavement - UNDER.street, DARK = 95;
// The station's front on the square: its kerb, and the inner edge of the pavement past the block.
const KERB = SQUARE.fore[1], EDGE = KERB + SQUARE.side, [D0, D1] = SQUARE.door;
// The avenue's kerbs at the ring, and the plaza's front kerb.
const W = RING.x - RING.half, E = RING.x + RING.half, PLAZA = SQUARE.busIn[1], NARROW = SQUARE.walk[0];
/** A bus stop's shelter. out points from the kerb to the people. */
function shelter(bay: Bay, kerb: number, out: 1 | -1): Wall[] {
  const dir = out, [x0, x1] = shelterOf(bay, dir), at = (d: number) => kerb + out * d;
  return [wall(x0, x1, at(SHELTER.back - SHELTER.bench), at(SHELTER.back), 0.3)];
}
/** A tram platform on the square. kerb is its edge at the bus road, in is the way to the tracks. */
const stand = (kerb: number, track: number, poles: number): Floor => ({
  y: FLOOR.platform, lane: 0.6, rise: (x, z) => standY(x, Math.abs(z - kerb)),
  inside: (x, z) => within(x, z, -20, 42, Math.min(kerb, track) + 0.3, Math.max(kerb, track) - 0.3),
  walls: [...SQUARE_WIRE.poles.map(x => post(x, poles, 0.1, 0.3)), ...SIGNS],
});
const median = (z: number): Floor => ({ y: FLOOR.road, lane: 0, walls: [], inside: (x, pz) => within(x, pz, RING.x - 0.8, RING.x + 0.8, z - 1.3, z + 1.3) });
const lift = post(LIFT.x, LIFT.z, LIFT.w / 2, 0.28);
const piers = PIERS.flatMap(x => PIER_ROWS.map(z => post(x, z, 0.5, 0.35)));
const cos = Math.cos(SUB.turn), sin = Math.sin(SUB.turn);
/** A point on a subway line: s along it, o across it to the viewer. */
export const onLine = (side: number, s: number, o: number): [number, number] => [s * cos - o * side * sin, SUB.z + s * side * sin + o * cos];
// n is 1 for the platform near the viewer, -1 for the far one.
const under = (side: number, n: number, y: number, walls: Wall[]): Floor => ({
  y, walls, lane: 0.5,
  inside: (x, z) => {
    const o = n * (-x * side * sin + (z - SUB.z) * cos);
    return Math.abs(x) < SUB.half * cos - 0.4 && o > SUB.edge + 0.3 && o < SUB.out - 0.3;
  },
});
// back is how far people keep from the far edge.
const station = ([near, far]: readonly [number, number], walls: Wall[], back = 0.3): Floor => ({ y: FLOOR.station, walls, lane: 0.6, inside: (x, z) => within(x, z, STATION.ends[0] + 0.5, STATION.ends[1] - 0.5, far + back, near - 0.3) });
const cross = UNDER.concourse, deep = FLOOR.concourse - cross, high = FLOOR.station - UNDER.station;

export const FLOORS = {
  // The front pavement right of the avenue, and the avenue's front arm. People keep off the cycle path, and cross it at the avenue.
  pavement: {
    y: FLOOR.pavement, lane: 0.5,
    inside: (x, z) => within(x, z, K1 + 4, 93, 15.9, CYCLE.wide[0] - 0.1) || within(x, z, K1 + 0.3, K1 + 9, 17.6, 20.3) || within(x, z, K1 + 0.3, K1 + 2.7, 17.6, 69),
    walls: [top(F.pavement, STREET), top(BIKE_RAMP, STREET), wall(K1 + 8.5, DARK, CYCLE.wide[0], 72, 0.15), wall(K1 + 3, DARK, BLOCK.front, 72, 0.3), ...LIGHTS, ...SIGNS],
  },
  // The street hall, the pavement before it, the avenue's pavement, and the station's front on the square.
  hall: {
    y: FLOOR.pavement, lane: 0.6,
    inside: (x, z) => within(x, z, K1 + 0.3, 93, -21.7, -17) || within(x, z, HALL_X + 0.8, BLOCK.x1 - 0.8, BLOCK.back + 0.9, -17) || within(x, z, K1 + 0.3, HALL_X - 0.3, KERB + 0.3, -17)
      || within(x, z, HALL_X - 0.4, BLOCK.x1, KERB + 0.3, BLOCK.back - 0.3) || within(x, z, D0 + 0.3, D1 - 0.3, KERB + 0.3, -72) || within(x, z, BLOCK.x1 - 1, 93, KERB + 0.3, EDGE - 0.3)
      || within(x, z, E + 0.6, HALL_X, NARROW - 1.8, NARROW + 1.8),
    walls: [
      // The avenue narrows to the ring; the kerb is round at the corner.
      wall(E - 1, K1, -17, NARROW + 2, 0.3), wall(E - 1, E + 4, KERB, NARROW - 2, 0.3), ...BAYS.near.flatMap(b => shelter(b, KERB, 1)),
      wall(BLOCK.x1 - 0.5, DARK, -22, BLOCK.back, 0.3), wall(BLOCK.x1, DARK, -22, EDGE, 0.3), wall(HALL_X, HALL_X + 0.5, -22, BLOCK.back, 0.3),
      // The back wall, with the entrance and its piers.
      wall(HALL_X, D0, BLOCK.back + 0.6, BLOCK.back, 0.3), wall(D1, BLOCK.x1, BLOCK.back + 0.6, BLOCK.back, 0.3), ...DOOR_PIERS.map(x => wall(x - 0.3, x + 0.3, BLOCK.back + 0.6, BLOCK.back, 0.35)),
      // The doorways' piers in the front wall.
      ...Array.from({ length: Math.ceil((BLOCK.x1 - HALL_X) / 9.7) }, (_, i) => wall(HALL_X + i * 9.7, HALL_X + i * 9.7 + 2.2, -22, -22.5, 0.35)),
      ...LIGHTS, ...SIGNS, ...piers, top(F.hallNear, STREET), top(F.hallFar, STREET), foot(F.p1Left), foot(F.p1Right), foot(F.p2Left), foot(F.p2Right), foot(F.p3Left), foot(F.p3Right),
    ],
  },
  island: {
    y: FLOOR.platform, lane: 0.2, inside: (x, z) => within(x, z, ISLAND.x0 + 0.5, ISLAND.x1 - 0.5, STRIP.island[1] + 0.3, STRIP.island[0] - 0.3),
    walls: [top(F.island, FLOOR.platform - UNDER.street, 0.3), lift, ...SIGNS, ...WIRE.poles.map(x => post(x, WIRE.z, 0.12, 0.3))],
  },
  // The express passes at the far edge of the first platform.
  station1: station(STATION.platforms[0], [top(F.p1Left, high), top(F.p1Right, high)], 1.4),
  station2: station(STATION.platforms[1], [top(F.p2Left, high), top(F.p2Right, high)]),
  station3: station(STATION.platforms[2], [top(F.p3Left, high), top(F.p3Right, high)]),
  concourse: {
    y: FLOOR.concourse, lane: 0.6, inside: (x, z) => within(x, z, BLOCK.x0 + 1, BLOCK.x1 - 1, BLOCK.back + 1, BLOCK.front - 1),
    walls: [
      ...COLS.x.flatMap(x => COLS.z.map(z => post(x, z, 0.35))), lift, foot(F.pavement), foot(F.island), foot(F.hallNear), foot(F.hallFar),
      wall(PARKING.x0 - 1, BLOCK.x1, PARKING.z0, BLOCK.front),
      ...(SUBWAY ? [F.aNear, F.aFar, F.bNear, F.bFar].map(f => top(f, deep)) : []),
    ],
  },
  aNear: under(SIDE.A, 1, FLOOR.subA, [foot(F.aNear), top(F.crossNear, 0.6)]),
  aFar: under(SIDE.A, -1, FLOOR.subA, [foot(F.aFar), top(F.crossFar, 0.6)]),
  bNear: under(SIDE.B, 1, FLOOR.subB, [foot(F.bNear), foot(F.crossNear)]),
  bFar: under(SIDE.B, -1, FLOOR.subB, [foot(F.bFar), foot(F.crossFar)]),
  // The square: two tram platforms, the plaza with its park, and the corners at the left road.
  standNear: stand(SQUARE.near[0], SQUARE.near[1], SQUARE_WIRE.rows[0]),
  standFar: stand(SQUARE.far[1], SQUARE.far[0], SQUARE_WIRE.rows[1]),
  plaza: {
    y: FLOOR.pavement, lane: 0.6,
    inside: (x, z) => within(x, z, E + 0.3, BLOCK.x1 - 0.3, SQUARE_BACK + 0.3, PLAZA - 0.3) || within(x, z, BLOCK.x1 - 1, 93, PLAZA - 3.7, PLAZA - 0.3) || within(x, z, E + 0.3, E + 3.7, FAR_BACK + 2, SQUARE_BACK + 1),
    walls: [
      ...[PARK.corner, ...PARK.lawns].map(l => round(l.line, 0.35)), ...BAYS.far.flatMap(b => shelter(b, PLAZA, -1)), ...SIGNS,
      wall(E, E + 4, PLAZA, PLAZA - 4, 0.3), wall(E + 4, DARK, SQUARE_BACK, FAR_BACK, 0.3), wall(BLOCK.x1, DARK, PLAZA - 4, FAR_BACK, 0.3),
    ],
  },
  refuge: { y: FLOOR.pavement, lane: 0.5, walls: [], inside: (x, z) => within(x, z, SQUARE.west - 2.1, SQUARE.west + 2.1, SQUARE.far[1] + 0.3, SQUARE.near[0] - 0.3) },
  westPlaza: {
    y: FLOOR.pavement, lane: 0.5,
    inside: (x, z) => within(x, z, -93, W - 0.3, PLAZA - 3.7, PLAZA - 0.3) || within(x, z, BLOCK.x0 + 0.3, W - 0.3, SQUARE_BACK + 0.3, PLAZA - 0.3) || within(x, z, W - 3.7, W - 0.3, FAR_BACK + 2, SQUARE_BACK + 1),
    walls: [
      ...PARK.lawns.map(l => round(l.line, 0.35)), ...SIGNS, wall(W, W - 4, PLAZA, PLAZA - 4, 0.3),
      wall(-DARK, BLOCK.x0, PLAZA - 4, FAR_BACK, 0.3), wall(-DARK, W - 4, SQUARE_BACK, FAR_BACK, 0.3),
    ],
  },
  medianFront: median(SQUARE.walk[0]),
  medianBack: median(SQUARE.walk[1]),
  // The two corners left of the avenue. No way leads from the front one to the hub.
  westBack: {
    y: FLOOR.pavement, lane: 0.5, inside: (x, z) => within(x, z, -93, K0 - 0.3, -21.7, -17) || within(x, z, K0 - 5.7, K0 - 0.3, EDGE - 0.4, -17) || within(x, z, -93, K0 - 0.9, KERB + 0.3, EDGE - 0.3)
      || within(x, z, K0 - 1, W - 0.6, NARROW - 1.8, NARROW + 1.8),
    walls: [wall(-DARK, K0 - 6, -22, EDGE, 0.3), wall(K0, W + 1, -17, NARROW + 2, 0.3), wall(W - 4, W + 1, KERB, NARROW - 2, 0.3), ...LIGHTS, ...SIGNS, ...piers],
  },
  westFront: {
    y: FLOOR.pavement, lane: 0.5, inside: (x, z) => within(x, z, -93, K0 - 4, 15.9, CYCLE.wide[0] - 0.1) || within(x, z, K0 - 9, K0 - 4, 15.9, 20.3) || within(x, z, K0 - 5.7, K0 - 0.3, 19.6, 69),
    walls: [wall(-DARK, K0 - 6, BLOCK.front, 72, 0.3), wall(-DARK, K0 - 8.5, CYCLE.wide[0], 72, 0.15), ...LIGHTS],
  },
} satisfies Record<string, Floor>;
export type FloorId = keyof typeof FLOORS;
export const floorOf = (id: FloorId): Floor => FLOORS[id];
/** The height of a floor at a point. */
export const heightOf = (id: FloorId, x: number, z: number) => { const f = floorOf(id); return f.rise ? f.rise(x, z) : f.y; };
const IDS = Object.keys(FLOORS) as FloorId[];

/** Each flight: the floor at its top and the floor at its foot. */
export const LINKS: [Flight, FloorId, FloorId][] = [
  [F.pavement, 'pavement', 'concourse'], [F.island, 'island', 'concourse'],
  [F.hallNear, 'hall', 'concourse'], [F.hallFar, 'hall', 'concourse'],
  [F.p1Left, 'station1', 'hall'], [F.p1Right, 'station1', 'hall'], [F.p2Left, 'station2', 'hall'], [F.p2Right, 'station2', 'hall'],
  [F.p3Left, 'station3', 'hall'], [F.p3Right, 'station3', 'hall'],
  ...(SUBWAY ? [
    [F.aNear, 'concourse', 'aNear'], [F.aFar, 'concourse', 'aFar'], [F.bNear, 'concourse', 'bNear'], [F.bFar, 'concourse', 'bFar'],
    [F.crossNear, 'aNear', 'bNear'], [F.crossFar, 'aFar', 'bFar'],
  ] as [Flight, FloorId, FloorId][] : []),
];

/** True when a point lies in a wall, with room p round it. */
export const hits = (w: Wall, x: number, z: number, p = w.pad) => w.sides.every(s => s.x * x + s.z * z < s.d + p);
/** True when a person can stand here. */
export const free = (id: FloorId, x: number, z: number) => FLOORS[id].inside(x, z) && !floorOf(id).walls.some(w => hits(w, x, z));
/** True when a passing person has room here. */
export const clear = (id: FloorId, x: number, z: number) => FLOORS[id].inside(x, z) && !floorOf(id).walls.some(w => hits(w, x, z, 0.2));

// True when the straight line from a to b meets the padded wall.
function meets(w: Wall, ax: number, az: number, bx: number, bz: number) {
  let lo = 0, hi = 1;
  for (const s of w.sides) {
    // How far out of this side each end lies.
    const a = s.x * ax + s.z * az - s.d - w.pad, b = s.x * bx + s.z * bz - s.d - w.pad;
    if (a > -1e-9 && b > -1e-9) return false;
    if (a > 0) lo = Math.max(lo, a / (a - b)); else if (b > 0) hi = Math.min(hi, a / (a - b));
  }
  return hi - lo > 1e-6;
}
const sees = (id: FloorId, a: { x: number; z: number }, b: { x: number; z: number }) => !floorOf(id).walls.some(w => meets(w, a.x, a.z, b.x, b.z));

// The net: the corners of all walls and the ends of all flights, joined where a straight line is free.
const WALK = 1.3, RIDE = 0.5;
interface Knot extends Spot { near: { to: number; cost: number; by?: Flight; over?: number }[] }
const net: Knot[] = [];
const byFloor = Object.fromEntries(IDS.map(id => [id, [] as number[]])) as Record<FloorId, number[]>;
const knot = (floor: FloorId, x: number, z: number) => (byFloor[floor].push(net.length), net.push({ floor, x, z, near: [] }) - 1);
for (const [f, a, b] of LINKS) {
  const i = knot(a, f.x1 - dir(f) * STAND, f.z), j = knot(b, f.x2 + dir(f) * STAND, f.z);
  const cost = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / RIDE + 2 * STAND / WALK;
  net[i].near.push({ to: j, cost, by: f });
  net[j].near.push({ to: i, cost, by: f });
}
// The wait at a crossing counts as this many seconds.
const PAUSE = 5;
ZEBRAS.forEach((c, over) => {
  if (c.rides) return;
  const i = knot(c.ends[0], ...c.a), j = knot(c.ends[1], ...c.b), cost = lengthOver(c) / WALK + PAUSE;
  net[i].near.push({ to: j, cost, over });
  net[j].near.push({ to: i, cost, over });
});
const cost = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z) / WALK;
for (const id of IDS) {
  for (const { sides, pad } of floorOf(id).walls) sides.forEach((s, i) => {
    // The corner where this side meets the next one, just out of the pad.
    const q = sides[(i + 1) % sides.length], det = s.x * q.z - s.z * q.x, a = s.d + pad + 0.01, b = q.d + pad + 0.01;
    const x = (a * q.z - b * s.z) / det, z = (s.x * b - q.x * a) / det;
    if (free(id, x, z)) knot(id, x, z);
  });
  const own = byFloor[id];
  own.forEach((i, k) => {
    for (const j of own.slice(k + 1)) if (sees(id, net[i], net[j])) {
      const c = cost(net[i], net[j]);
      net[i].near.push({ to: j, cost: c });
      net[j].near.push({ to: i, cost: c });
    }
  });
}
export const KNOTS = net;

// The quickest ways from one knot to all others. Each tree is made once, when a person first needs it.
interface Tree { time: Float64Array; from: Int32Array }
const trees: Tree[] = [];
function treeOf(root: number): Tree {
  if (trees[root]) return trees[root];
  const time = new Float64Array(net.length).fill(Infinity), from = new Int32Array(net.length).fill(-1), done = new Uint8Array(net.length);
  time[root] = 0;
  for (;;) {
    let i = -1, t = Infinity;
    for (let k = 0; k < net.length; k++) if (!done[k] && time[k] < t) { t = time[k]; i = k; }
    if (i < 0) return trees[root] = { time, from };
    done[i] = 1;
    for (const { to, cost: c } of net[i].near) if (t + c < time[to]) { time[to] = t + c; from[to] = i; }
  }
}

/** The quickest way from a to b, as corners. Null when no way leads there. */
export function route(a: Spot, b: Spot): Point[] | null {
  const at = (s: Spot, over?: number): Point => ({ x: s.x, y: heightOf(s.floor, s.x, s.z), z: s.z, floor: s.floor, ride: 0, over });
  if (a.floor === b.floor && sees(a.floor, a, b)) return [at(a), at(b)];
  const ends = byFloor[b.floor].filter(j => sees(b.floor, b, net[j])).map(j => [j, cost(b, net[j])]);
  let best = Infinity, end = -1, tree: Tree | null = null;
  for (const i of byFloor[a.floor]) if (sees(a.floor, a, net[i])) {
    const own = treeOf(i), first = cost(a, net[i]);
    for (const [j, c] of ends) if (first + own.time[j] + c < best) { best = first + own.time[j] + c; end = j; tree = own; }
  }
  if (!tree) return null;
  const chain = [end];
  while (tree.from[chain[0]] >= 0) chain.unshift(tree.from[chain[0]]);
  const way = [at(a)];
  chain.forEach((i, k) => {
    const { by, over } = k ? net[chain[k - 1]].near.find(n => n.to === i)! : {};
    if (by) {
      const down = net[i].x === by.x2 + dir(by) * STAND, one = { x: by.x1, y: by.y1, z: by.z }, two = { x: by.x2, y: by.y2, z: by.z };
      const [p, q] = down ? [one, two] : [two, one];
      way.push({ ...p, floor: net[chain[k - 1]].floor, ride: 0 }, { ...q, floor: net[i].floor, ride: by.w });
    }
    way.push(at(net[i], over));
  });
  way.push(at(b));
  return way;
}
