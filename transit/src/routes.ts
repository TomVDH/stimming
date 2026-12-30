// Where people can walk in the hub: each floor, what stands on it, and the flights between them. Pure.
import { AVENUE, BAYS, BIKE_RAMP, BLOCK, COLS, CYCLE, DOOR_PIERS, FAR_BACK, FLIGHTS, FLOOR, HALL_X, holeOf, ISLAND, LIFT, PARK, PARKING, PIER_ROWS, PIERS, RING, SHELTER, shelterOf, SIDE, SQUARE, SQUARE_BACK, SQUARE_WIRE, standY, STATION, STRIP, SUB, SUBWAY, UNDER, WIRE } from './dims.ts';
import type { Bay, Flight } from './dims.ts';
import { LAMP_POSTS, STOP_POLES } from './furniture.ts';
import { BUS_SIGNS, PEOPLE, POSTS, RING_SIGNS, TRAM_LIGHTS } from './lanes.ts';
import { ZEBRAS } from './zebras.ts';
import { foot, makeRoutes, post, round, top, wall, within } from '../../shared/diorama/routes.js';
import type { Floor, Wall } from '../../shared/diorama/routes.js';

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

/** The ways over all floors. */
export const ROUTES = makeRoutes<FloorId>({ floors: FLOORS, links: LINKS, crossings: ZEBRAS });
