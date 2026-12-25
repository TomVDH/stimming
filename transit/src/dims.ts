// Every size of the hub, in metres. No three.js here.
// x runs along the lines, y is height over the road, z comes to the viewer.

/** True puts the two subway lines under the concourse. They are out for now (Tom, 2026-12-25). */
export const SUBWAY: boolean = false;
/** The block: its left and right end, the cut face, the back, and the foot of the soil. */
export const BLOCK = { x0: -56, x1: 60, front: 20.6, back: -73.4, base: SUBWAY ? -28 : -10 };
/** The station square lies behind the block, on soil. It ends at this z. */
export const SQUARE_BACK = -136;
/** The outer walls are this thick. They stand inside the block's edge. */
export const WALL = 0.6;
/** The lines run on past the block to this x. The avenue runs back and forward to these z. */
export const FAR = 100;
export const FAR_BACK = -160;
export const FAR_FRONT = 70;

/** The floor of each level. */
export const FLOOR = { road: 0, pavement: 0.15, platform: 0.3, concourse: -5.4, subA: -16.2, subB: -22.2, station: 8.7 };
/** Vehicle doors: the seconds that they take, and the seconds before the start at which they shut. */
export const DOOR = { time: 2.5, shut: 3 };
/** The slab under each level, as its lower face. */
export const UNDER = { street: -1.2, concourse: -6.2, cavern: -24.6, station: 6 };

/** The street, front to back: each strip's near and far z. */
export const STRIP = { pavement: [20.6, 15.6], road: [15.6, -4.5], island: [-4.5, -10.5], trams: [-10.5, -16.7], fore: [-16.7, -22], station: [-22, -73.4] } as const;
/** Three lanes each way, as centre lines: at the kerb, in the middle, and inside for the left turns. */
export interface Lanes { kerb: number; mid: number; inner: number }
/** The main road's lanes in z: right goes +x, left goes -x. Buses use the kerb lanes. */
export const LANES: { right: Lanes; left: Lanes } = { right: { kerb: 13.85, mid: 10.5, inner: 7.15 }, left: { kerb: -2.75, mid: 0.6, inner: 3.9 } };
/** The bus lanes on the main road, as the x where each starts and ends for its drivers. They are the kerb lanes: right goes +x from the junction on, and left goes -x up to its stop line. */
export const BUS_LANE = { right: [-21, 100], left: [100, -24.6] } as const;
/** The avenue: its kerbs, its median, and its lanes in x. north goes -z, south goes +z. */
export const AVENUE: { kerb: readonly [number, number]; mid: number; median: number; north: Lanes; south: Lanes } = {
  kerb: [-50, -29], mid: -39.5, median: 1.6,
  north: { kerb: -30.7, mid: -33.9, inner: -37.1 }, south: { kerb: -48.3, mid: -45.1, inner: -41.9 },
};
/** The roundabout on the avenue: its middle, its edge, its island, and its two lanes as radii.
 * A lane joins it on a bend of radius join. Two lanes each way lead to it, half metres wide on each side.
 * The avenue narrows from the depth taper on. */
export const RING = { x: AVENUE.mid, z: -98.1, out: 16, island: 7.5, outer: 13.9, inner: 9.6, join: 12, half: 7.7, taper: -66 };
/** The square's trams turn off at the ring. The radius of each bend: into the square, and out of it. */
export const TURN = { in: 24, out: 22 };
/** The left road's lanes in z: in goes +x to the ring, out goes -x. The inner lanes run straight off the ring's inner lane. */
export const LEFT = { in: { kerb: -84.75, inner: RING.z + RING.inner }, out: { kerb: -111.45, inner: RING.z - RING.inner } };
/** The square's strips from the station out, its tram tracks, and in x: the platforms, the two crossings and the entrance.
 * short is the crossing from the entrance to the platforms, between two bus bays; west is the one on the left road.
 * walk holds the depth of the avenue's crossings. */
export const SQUARE = {
  fore: [BLOCK.back, -83], busOut: [-83, -90], near: [-90, -95], trams: [-95, -101.2], far: [-101.2, -106.2], busIn: [-106.2, -113.2], plaza: [-113.2, SQUARE_BACK],
  tracks: [-96.45, -99.75], stand: [-14, 37], cross: [-17.2, 39.3], short: 7.75, west: -61, door: [-10, 24], walk: [-77.2, -119],
  // Past the block, a pavement of this width follows each outer edge.
  side: 4,
} as const;
/** The square's bus stops: where the front bumper stops in x, the bus's length, and whether it pulls in from the passing lane.
 * order counts along the way of the buses. */
export interface Bay { front: number; long: 12 | 18; pulls: boolean; order: number }
export const BAYS: { near: Bay[]; far: Bay[] } = {
  near: [{ front: 6, long: 18, pulls: false, order: 0 }, { front: 21.5, long: 12, pulls: true, order: 1 }, { front: 37, long: 12, pulls: true, order: 2 }],
  far: [{ front: 25, long: 12, pulls: false, order: 0 }, { front: 9.5, long: 12, pulls: true, order: 1 }, { front: -12, long: 18, pulls: true, order: 2 }],
};
/** A bus shelter: its roof and its back count from the kerb. The bench stands before the back. */
export const SHELTER = { roof: 1.9, back: 3.5, bench: 0.6 };
/** The ends of a bay's shelter in x. dir is the way of the bus. */
export const shelterOf = ({ front, long }: Bay, dir: 1 | -1): [number, number] => { const mid = front - dir * long / 2, half = long === 18 ? 3.6 : 2.4; return [mid - half, mid + half]; };
/** The ramps up to the square's tram platforms are this long. One lies at each end, and one at the short crossing. */
export const RAMP = 1.5;
/** The height of a tram platform on the square, at x and off metres in from its bus road. */
export function standY(x: number, off: number): number {
  const part = (d: number) => Math.min(1, Math.max(0, d / RAMP)), [a, b] = SQUARE.stand;
  const up = Math.min(part(x - a), part(b - x), Math.abs(x - SQUARE.short) < 1.7 ? part(off) : 1);
  return FLOOR.pavement + (FLOOR.platform - FLOOR.pavement) * up;
}
/** A lawn: its convex outline, its height at the back and at the front, and its trees as x, z and size. */
export interface Lawn { line: [number, number][]; low: number; high: number; trees: [number, number, number][] }
// The park lies between the bus stops and the square's back edge. Its paths run straight from crossing to crossing.
const LAWN0 = -118.8, LAWN1 = SQUARE_BACK + 0.6;
export const PARK: { knoll: number; corner: Lawn; lawns: Lawn[] } = {
  // The knoll's height. It stands in the corner at the avenue.
  knoll: 3,
  corner: { line: [[-28.2, -120.8], [-28.2, LAWN1], [-7.6, LAWN1]], low: 0.3, high: 0.3, trees: [] },
  lawns: [
    { line: [[-22.6, LAWN0], [4.4, LAWN0], [-3.2, LAWN1]], low: 0.3, high: 0.3, trees: [[-1.2, -121.4, 1.15], [-4.2, -127, 1]] },
    // The big grass patch rises to a seat wall at the bus stops.
    { line: [[10.2, LAWN0], [33.6, LAWN0], [22.6, LAWN1], [1, LAWN1]], low: 0.3, high: 0.85, trees: [[12.6, -121.4, 1.1], [27.6, -122, 1.25], [21.4, -132.6, 1]] },
    { line: [[43.6, LAWN0], [58.8, LAWN0], [58.8, LAWN1], [27, LAWN1]], low: 0.3, high: 0.3, trees: [[37.8, -128.4, 1.2], [38.2, -133.4, 0.95], [47.4, -122.2, 1.1], [55.6, -125.4, 1.2], [49.8, -132.2, 1]] },
    { line: [[-55.4, -120.4], [-51.4, -124.4], [-51.4, LAWN1], [-55.4, LAWN1]], low: 0.3, high: 0.3, trees: [[-53.5, -125.6, 1], [-53.4, -132, 1.15]] },
  ],
};
/** The slim piers in the entrance, in x. */
export const DOOR_PIERS = [1, 2, 3, 4].map(i => SQUARE.door[0] + i * (SQUARE.door[1] - SQUARE.door[0]) / 5);
/** The station's street hall starts here and runs to the right end of the block. */
export const HALL_X = -26;
/** The island's ends leave the junction free. */
export const ISLAND = { x0: -24, x1: 36 };
/** The centre z of each line. */
export const LINE = { tram1: -11.95, tram2: -15.25 };
/** The main station on its viaduct: six tracks, three island platforms. */
export const STATION = {
  tracks: [-25.2, -37.1, -41.6, -53.5, -58, -69.9],
  platforms: [[-26.9, -35.4], [-43.3, -51.8], [-59.7, -68.2]],
  // The platforms' ends in x.
  ends: [-41, 41],
  // The rail tops lie this far under the platform.
  rise: 0.76,
  // The arched roof: its first and last rib, and its height over the platform.
  roof: { x0: -24, x1: 40, rise: 15 },
} as const;
/** The arched roof across the station: its middle in z and its half width. */
export const ROOF = { mid: (STRIP.station[0] + STRIP.station[1]) / 2, half: (STRIP.station[0] - STRIP.station[1]) / 2 - 0.3 };
/** The viaduct's column lines: across it in z, then along it in x. */
export const PIER_ROWS = [-23.2, -39.35, -55.75, -72.2];
export const PIERS = [-53, -39.5, -27.5, -18, -8, 2, 12, 22, 32, 41, 50, 59];

/** The two subway lines cross in an X, one over the other, in one open hall. */
export const SUB = {
  // Each line turns this far from the x axis; they cross at x 0 and this z.
  turn: 22 * Math.PI / 180, z: -10,
  // Across a line: its track centres, its platform edges and its outer edges.
  track: 1.9, edge: 3.3, out: 8.8,
  // Half a platform's length, and the platform's height over the rails.
  half: 30, rise: 1.05,
  // The round tube takes both tracks: its inner radius, shell, and centre over the rails.
  tube: 4.3, shell: 0.35, up: 1.6,
};
/** A line's side: A lies on top and goes back to the right; B goes the other way. */
export const SIDE = { A: -1, B: 1 } as const;
/** The z of a point on a line, at x and at off metres to the viewer's side. */
export const subZ = (side: number, x: number, off = 0) => SUB.z + side * x * Math.tan(SUB.turn) + off / Math.cos(SUB.turn);
export { GAUGE } from '../../shared/vehicles/sizes.js';
/** The tram wires: the contact wire's height, the carrier's rise over it at a support, the cross wires, and their poles. */
export const WIRE = { y: 5.5, rise: 0.9, span: 6.9, z: -5.2, poles: [-92, -72, -52.5, -22.5, -1.5, 21.5, 34.5, 54, 74, 94] };
/** The square's tram wires hang from cross wires between two rows of poles.
 * In the bend they hang from wires that fan out from a pole on the island, one wire for each angle, to a pole at the far side.
 * On the avenue's front arm they hang from poles in the median. */
export const SQUARE_WIRE = {
  poles: [-21.5, -8, 12, 32, 45, 63, 81], rows: [-91, -105.2],
  island: [-41.5, -96.6], bend: [{ at: Math.PI / 6, pole: [-28.6, -81.4] }, { at: Math.PI / 3, pole: [-21.5, -91] }], front: [21.5, 42, 62],
} as const;
/** The train wires. They hang from gantries over all tracks, and from the roof's ribs in the station. */
export const TRAIN_WIRE = { y: 13.25, rise: 1.2, beam: 15.2, gantries: [-88, -66, -44, 44, 66, 88], ribs: [-24, 0, 24] };

/** The concourse's columns: their lines along x and z. */
export const COLS = { x: [-48, -38, -28, -18, -8, 2, 12, 22, 32, 42, 52], z: [15, 9.5, -14, -34, -50, -66] };

/** A pair of escalators: the upper and lower end, the centre z and the width. */
export interface Flight { x1: number; y1: number; x2: number; y2: number; z: number; w: number }
// Escalators climb at 30 degrees.
const RUN = Math.sqrt(3);
// dir is 1 when the flight goes down to the right.
const flight = (x1: number, y1: number, y2: number, dir: 1 | -1, z: number, w: number): Flight => ({ x1, y1, x2: x1 + dir * (y1 - y2) * RUN, y2, z, w });
const [P1, P2, P3] = STATION.platforms.map(p => (p[0] + p[1]) / 2);
export const FLIGHTS = {
  pavement: flight(10, FLOOR.pavement, FLOOR.concourse, 1, 17.9, 1.6),
  island: flight(-8, FLOOR.platform, FLOOR.concourse, -1, -8.6, 1.6),
  hallNear: flight(-8, FLOOR.pavement, FLOOR.concourse, -1, -27, 2.4),
  hallFar: flight(8, FLOOR.pavement, FLOOR.concourse, 1, -43.6, 2.4),
  // Two flights from each station platform down to the street hall.
  p1Left: flight(-6, FLOOR.station, FLOOR.pavement, -1, P1, 2.4),
  p1Right: flight(6, FLOOR.station, FLOOR.pavement, 1, P1, 2.4),
  p2Left: flight(-6, FLOOR.station, FLOOR.pavement, -1, P2, 2.4),
  p2Right: flight(6, FLOOR.station, FLOOR.pavement, 1, P2, 2.4),
  p3Left: flight(-6, FLOOR.station, FLOOR.pavement, -1, P3, 2.4),
  p3Right: flight(6, FLOOR.station, FLOOR.pavement, 1, P3, 2.4),
  // One flight from the concourse to each subway platform, clear of the other line.
  aNear: flight(-7, FLOOR.concourse, FLOOR.subA, -1, SUB.z + 17, 2.4),
  aFar: flight(7, FLOOR.concourse, FLOOR.subA, 1, SUB.z - 17, 2.4),
  bNear: flight(-3.5, FLOOR.concourse, FLOOR.subB, 1, SUB.z + 17, 2.4),
  bFar: flight(3.5, FLOOR.concourse, FLOOR.subB, -1, SUB.z - 17, 2.4),
  // Where the lines cross, a flight joins A and B on each side.
  crossNear: flight(-5.196, FLOOR.subA, FLOOR.subB, 1, SUB.z + 7.6, 1.6),
  crossFar: flight(5.196, FLOOR.subA, FLOOR.subB, -1, SUB.z - 7.6, 1.6),
};
/** The cycle path on the front pavement: its near and far z along the block's front, and where it crosses the avenue. */
export const CYCLE = { wide: [18.95, 20.55], cross: [18.32, 19.5], bend: 7 } as const;
/** The cycle path's two edges in z, at x. It bends in to its crossing over the avenue. */
export function cycleZ(x: number): [number, number] {
  const [K0, K1] = AVENUE.kerb, off = Math.max(K0 - 2 - x, x - K1 - 2, 0) / CYCLE.bend, t = Math.min(1, off), k = t * t * (3 - 2 * t);
  return [0, 1].map(i => CYCLE.cross[i] + (CYCLE.wide[i] - CYCLE.cross[i]) * k) as [number, number];
}
/** The ramp from the front pavement down to the bike park. */
export const BIKE_RAMP = flight(33, FLOOR.pavement, FLOOR.concourse, 1, 17.9, 1.6);
/** The bike park in the concourse, front right: its ends in x, its back, the middle of each rack in z, the red aisles, and the height of the upper level. */
export const PARKING = { x0: 28.4, x1: 58.4, z0: 2.4, rows: [3.95, 8.15, 10.85, 15.6], aisles: [[4.95, 7.15], [11.85, 14.6]], tier: 1.32, pitch: 0.44 } as const;
/** A bicycle in a rack: its place, its height over the floor, which way it stands, how far it leans, and its paint. */
export interface Parked { x: number; y: number; z: number; back: boolean; lean: number; tone: number }
/** The bicycles in the park. Most places are taken. */
export const PARKED: Parked[] = (() => {
  const { x0, x1, rows, tier, pitch } = PARKING, list: Parked[] = [], foot = BIKE_RAMP.x2;
  let seed = 29;
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  rows.forEach((z, r) => {
    for (const [level, full] of [[0, 0.82], [1, 0.62]]) for (let x = x0 + 0.3; x < x1 - 0.2; x += pitch) {
      const dice = next(), lean = (next() - 0.5) * 0.1, tone = Math.floor(next() * 100);
      // The columns stand in the front rack, and the ramp needs a way through it.
      if (r === 3 && (COLS.x.some(c => Math.abs(x - c) < 0.75) || x > foot - 0.8 && x < foot + 2.6)) continue;
      if (dice < full) list.push({ x, y: level ? tier : 0.05, z, back: r % 2 === 1, lean, tone });
    }
  });
  return list;
})();
/** The lift joins the concourse and the island. */
export const LIFT = { x: -5.5, z: -8.6, w: 1.8 };

/** A hole in a slab: x from a to b, z from c to d. */
export interface Hole { a: number; b: number; c: number; d: number }
// Clear height over an escalator's steps.
const HEAD = 2.3;
/** The hole that a flight needs in the slab at its upper end, thick metres deep. */
export function holeOf(f: Flight, thick: number): Hole {
  const x = f.x1 + Math.sign(f.x2 - f.x1) * (thick + HEAD) * RUN;
  return { a: Math.min(f.x1, x), b: Math.max(f.x1, x), c: f.z - f.w / 2, d: f.z + f.w / 2 };
}
export const LIFT_HOLE: Hole = { a: LIFT.x - LIFT.w / 2, b: LIFT.x + LIFT.w / 2, c: LIFT.z - LIFT.w / 2, d: LIFT.z + LIFT.w / 2 };
