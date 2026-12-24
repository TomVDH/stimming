// Where people can walk: each floor, what stands on it, and the shortest way over all floors. Pure.
import { AVENUE, BLOCK, COLS, DOOR_PIERS, FLIGHTS, FLOOR, HALL_X, holeOf, ISLAND, LIFT, PIER_ROWS, PIERS, SIDE, SQUARE, STATION, STRIP, SUB, UNDER, WIRE } from './dims.ts';
import type { Flight } from './dims.ts';

/** Something to walk round. pad is the room that people leave to it. */
export interface Wall { x0: number; x1: number; z0: number; z1: number; pad: number }
/** One floor. lane is how far people keep to the right of their line. */
export interface Floor { y: number; inside: (x: number, z: number) => boolean; walls: Wall[]; lane: number }
export interface Spot { floor: FloorId; x: number; z: number }
/** A corner of a way. ride: people stand on the escalator to get here. w is its width. */
export interface Point { x: number; y: number; z: number; floor: FloorId; ride: number }

const wall = (x0: number, x1: number, z0: number, z1: number, pad = 0.5): Wall => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), pad });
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

const F = FLIGHTS, [K0, K1] = AVENUE.kerb, STREET = FLOOR.pavement - UNDER.street, DARK = 95;
// The station's front on the square: its kerb, and the inner edge of the pavement past the block.
const KERB = SQUARE.fore[1], EDGE = KERB + SQUARE.side, [D0, D1] = SQUARE.door;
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
const station = ([near, far]: readonly [number, number], walls: Wall[]): Floor => ({ y: FLOOR.station, walls, lane: 0.6, inside: (x, z) => within(x, z, STATION.ends[0] + 0.5, STATION.ends[1] - 0.5, far + 0.3, near - 0.3) });
const cross = UNDER.concourse, deep = FLOOR.concourse - cross, high = FLOOR.station - UNDER.station;

export const FLOORS = {
  // The front pavement right of the avenue, and the avenue's front arm.
  pavement: {
    y: FLOOR.pavement, lane: 0.5,
    inside: (x, z) => within(x, z, K1 + 4, 93, 15.9, 20.3) || within(x, z, K1 + 0.3, K1 + 4.1, 18.5, 20.3) || within(x, z, K1 + 0.3, K1 + 2.7, 18.5, 69),
    walls: [top(F.pavement, STREET), wall(K1 + 3, DARK, BLOCK.front, 72, 0.3)],
  },
  // The street hall, the pavement before it, the avenue's pavement, and the station's front on the square.
  hall: {
    y: FLOOR.pavement, lane: 0.6,
    inside: (x, z) => within(x, z, K1 + 0.3, 93, -21.7, -17) || within(x, z, HALL_X + 0.8, BLOCK.x1 - 0.8, BLOCK.back + 0.9, -17) || within(x, z, K1 + 0.3, HALL_X - 0.3, KERB + 0.3, -17)
      || within(x, z, HALL_X - 0.4, BLOCK.x1, KERB + 0.3, BLOCK.back - 0.3) || within(x, z, D0 + 0.3, D1 - 0.3, KERB + 0.3, -72) || within(x, z, BLOCK.x1 - 1, 93, KERB + 0.3, EDGE - 0.3),
    walls: [
      wall(BLOCK.x1 - 0.5, DARK, -22, BLOCK.back, 0.3), wall(BLOCK.x1, DARK, -22, EDGE, 0.3), wall(HALL_X, HALL_X + 0.5, -22, BLOCK.back, 0.3),
      // The back wall, with the entrance and its piers.
      wall(HALL_X, D0, BLOCK.back + 0.6, BLOCK.back, 0.3), wall(D1, BLOCK.x1, BLOCK.back + 0.6, BLOCK.back, 0.3), ...DOOR_PIERS.map(x => wall(x - 0.3, x + 0.3, BLOCK.back + 0.6, BLOCK.back, 0.35)),
      // The doorways' piers in the front wall.
      ...Array.from({ length: 7 }, (_, i) => wall(HALL_X + i * 9.7, HALL_X + i * 9.7 + 2.2, -22, -22.5, 0.35)),
      ...piers, top(F.hallNear, STREET), top(F.hallFar, STREET), foot(F.p1Left), foot(F.p1Right), foot(F.p2Left), foot(F.p2Right), foot(F.p3Left), foot(F.p3Right),
      post(K1 + 0.8, -17.6, 0.2, 0.3),
    ],
  },
  island: {
    y: FLOOR.platform, lane: 0.2, inside: (x, z) => within(x, z, ISLAND.x0 + 0.5, ISLAND.x1 - 0.5, STRIP.island[1] + 0.3, STRIP.island[0] - 0.3),
    walls: [top(F.island, FLOOR.platform - UNDER.street, 0.3), lift, ...WIRE.poles.map(x => post(x, WIRE.z, 0.12, 0.3))],
  },
  station1: station(STATION.platforms[0], [top(F.p1Left, high), top(F.p1Right, high)]),
  station2: station(STATION.platforms[1], [top(F.p2Left, high), top(F.p2Right, high)]),
  station3: station(STATION.platforms[2], [top(F.p3Left, high), top(F.p3Right, high)]),
  concourse: {
    y: FLOOR.concourse, lane: 0.6, inside: (x, z) => within(x, z, BLOCK.x0 + 1, BLOCK.x1 - 1, BLOCK.back + 1, BLOCK.front - 1),
    walls: [
      ...COLS.x.flatMap(x => COLS.z.map(z => post(x, z, 0.35))), lift, foot(F.pavement), foot(F.island), foot(F.hallNear), foot(F.hallFar),
      top(F.aNear, deep), top(F.aFar, deep), top(F.bNear, deep), top(F.bFar, deep),
    ],
  },
  aNear: under(SIDE.A, 1, FLOOR.subA, [foot(F.aNear), top(F.crossNear, 0.6)]),
  aFar: under(SIDE.A, -1, FLOOR.subA, [foot(F.aFar), top(F.crossFar, 0.6)]),
  bNear: under(SIDE.B, 1, FLOOR.subB, [foot(F.bNear), foot(F.crossNear)]),
  bFar: under(SIDE.B, -1, FLOOR.subB, [foot(F.bFar), foot(F.crossFar)]),
  // The two corners left of the avenue. No way leads from them to the hub yet.
  westBack: {
    y: FLOOR.pavement, lane: 0.5, inside: (x, z) => within(x, z, -93, K0 - 0.3, -21.7, -17) || within(x, z, K0 - 5.7, K0 - 0.3, EDGE - 0.4, -17) || within(x, z, -93, K0 - 0.9, KERB + 0.3, EDGE - 0.3),
    walls: [wall(-DARK, K0 - 6, -22, EDGE, 0.3), ...piers],
  },
  westFront: {
    y: FLOOR.pavement, lane: 0.5, inside: (x, z) => within(x, z, -93, K0 - 4, 15.9, 20.3) || within(x, z, K0 - 5.7, K0 - 0.3, 19.6, 69),
    walls: [wall(-DARK, K0 - 6, BLOCK.front, 72, 0.3), post(K0 - 0.8, 17.2, 0.5, 0.3)],
  },
} satisfies Record<string, Floor>;
export type FloorId = keyof typeof FLOORS;
export const floorOf = (id: FloorId): Floor => FLOORS[id];
const IDS = Object.keys(FLOORS) as FloorId[];

/** Each flight: the floor at its top and the floor at its foot. */
export const LINKS: [Flight, FloorId, FloorId][] = [
  [F.pavement, 'pavement', 'concourse'], [F.island, 'island', 'concourse'],
  [F.hallNear, 'hall', 'concourse'], [F.hallFar, 'hall', 'concourse'],
  [F.p1Left, 'station1', 'hall'], [F.p1Right, 'station1', 'hall'], [F.p2Left, 'station2', 'hall'], [F.p2Right, 'station2', 'hall'],
  [F.p3Left, 'station3', 'hall'], [F.p3Right, 'station3', 'hall'],
  [F.aNear, 'concourse', 'aNear'], [F.aFar, 'concourse', 'aFar'], [F.bNear, 'concourse', 'bNear'], [F.bFar, 'concourse', 'bFar'],
  [F.crossNear, 'aNear', 'bNear'], [F.crossFar, 'aFar', 'bFar'],
];

/** True when a point lies in a wall, with room p round it. */
export const hits = (w: Wall, x: number, z: number, p = w.pad) => x > w.x0 - p && x < w.x1 + p && z > w.z0 - p && z < w.z1 + p;
/** True when a person can stand here. */
export const free = (id: FloorId, x: number, z: number) => FLOORS[id].inside(x, z) && !floorOf(id).walls.some(w => hits(w, x, z));
/** True when a passing person has room here. */
export const clear = (id: FloorId, x: number, z: number) => FLOORS[id].inside(x, z) && !floorOf(id).walls.some(w => hits(w, x, z, 0.2));

// True when the straight line from a to b meets the padded wall.
function meets(w: Wall, ax: number, az: number, bx: number, bz: number) {
  let lo = 0, hi = 1;
  for (const [a, d, n, m] of [[ax, bx - ax, w.x0 - w.pad, w.x1 + w.pad], [az, bz - az, w.z0 - w.pad, w.z1 + w.pad]]) {
    if (Math.abs(d) < 1e-9) { if (a <= n || a >= m) return false; continue; }
    const p = (n - a) / d, q = (m - a) / d;
    lo = Math.max(lo, Math.min(p, q));
    hi = Math.min(hi, Math.max(p, q));
  }
  return hi - lo > 1e-6;
}
const sees = (id: FloorId, a: { x: number; z: number }, b: { x: number; z: number }) => !floorOf(id).walls.some(w => meets(w, a.x, a.z, b.x, b.z));

// The net: the corners of all walls and the ends of all flights, joined where a straight line is free.
const WALK = 1.3, RIDE = 0.5;
interface Knot extends Spot { near: { to: number; cost: number; by?: Flight }[] }
const net: Knot[] = [];
const byFloor = Object.fromEntries(IDS.map(id => [id, [] as number[]])) as Record<FloorId, number[]>;
const knot = (floor: FloorId, x: number, z: number) => (byFloor[floor].push(net.length), net.push({ floor, x, z, near: [] }) - 1);
for (const [f, a, b] of LINKS) {
  const i = knot(a, f.x1 - dir(f) * STAND, f.z), j = knot(b, f.x2 + dir(f) * STAND, f.z);
  const cost = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / RIDE + 2 * STAND / WALK;
  net[i].near.push({ to: j, cost, by: f });
  net[j].near.push({ to: i, cost, by: f });
}
const cost = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z) / WALK;
for (const id of IDS) {
  for (const w of floorOf(id).walls) for (const x of [w.x0 - w.pad - 0.01, w.x1 + w.pad + 0.01]) for (const z of [w.z0 - w.pad - 0.01, w.z1 + w.pad + 0.01]) if (free(id, x, z)) knot(id, x, z);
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

/** The quickest way from a to b, as corners. Null when no way leads there. */
export function route(a: Spot, b: Spot): Point[] | null {
  const at = (s: Spot, ride = 0): Point => ({ x: s.x, y: floorOf(s.floor).y, z: s.z, floor: s.floor, ride });
  if (a.floor === b.floor && sees(a.floor, a, b)) return [at(a), at(b)];
  const time = new Float64Array(net.length).fill(Infinity), from = new Int32Array(net.length).fill(-1), done = new Uint8Array(net.length);
  for (const i of byFloor[a.floor]) if (sees(a.floor, a, net[i])) time[i] = cost(a, net[i]);
  const last = new Map(byFloor[b.floor].filter(i => sees(b.floor, b, net[i])).map(i => [i, cost(b, net[i])]));
  let best = Infinity, end = -1;
  for (;;) {
    let i = -1, t = best;
    for (let k = 0; k < net.length; k++) if (!done[k] && time[k] < t) { t = time[k]; i = k; }
    if (i < 0) break;
    done[i] = 1;
    const l = last.get(i);
    if (l !== undefined && t + l < best) { best = t + l; end = i; }
    for (const { to, cost: c } of net[i].near) if (t + c < time[to]) { time[to] = t + c; from[to] = i; }
  }
  if (end < 0) return null;
  const chain = [end];
  while (from[chain[0]] >= 0) chain.unshift(from[chain[0]]);
  const way = [at(a)];
  chain.forEach((i, k) => {
    const by = k && net[chain[k - 1]].near.find(n => n.to === i)!.by;
    if (by) {
      const down = net[i].x === by.x2 + dir(by) * STAND, one = { x: by.x1, y: by.y1, z: by.z }, two = { x: by.x2, y: by.y2, z: by.z };
      const [p, q] = down ? [one, two] : [two, one];
      way.push({ ...p, floor: net[chain[k - 1]].floor, ride: 0 }, { ...q, floor: net[i].floor, ride: by.w });
    }
    way.push(at(net[i]));
  });
  way.push(at(b));
  return way;
}
