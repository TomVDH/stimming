// The station square behind the block: its ground, the roundabout and the soil under them.
import { AVENUE, BLOCK, FAR, FAR_BACK, FLOOR, HALL_X, RAMP, RING, SQUARE, SQUARE_BACK, standY, STRIP, TURN, UNDER } from '../dims.ts';
import { pose, TRACK, TRACK_IDS } from '../lanes.ts';
import { curb } from './curb.ts';
import { bend, box, into, plate, prism } from './grey.ts';
import { park } from './park.ts';
import { streetRails } from './rails.ts';
import { signs } from './signs.ts';
import { inBay, stops } from './stops.ts';

type Point = [number, number];
const { x0: X0, x1: X1, back } = BLOCK, [K0, K1] = AVENUE.kerb;
const { near, far, busOut, busIn, side, trams } = SQUARE, KERB = [busOut[0], busIn[1]];
// The avenue's kerbs at the ring.
const W = RING.x - RING.half, E = RING.x + RING.half;
const road = (x0: number, x1: number, z0: number, z1: number) => box('road', x0, x1, UNDER.street, FLOOR.road, z0, z1);
const path = (line: Point[]) => plate('floor', line, FLOOR.road, FLOOR.pavement);
const pave = (x0: number, x1: number, z0: number, z1: number) => box('floor', x0, x1, FLOOR.road, FLOOR.pavement, z0, z1);
const mark = (x0: number, x1: number, z0: number, z1: number) => box('paint', x0, x1, 0, 0.02, z0, z1);
/** Points on a circle round the ring's middle, from angle a to b. */
const arc = (r: number, a: number, b: number, n = 24): Point[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = n ? a + (b - a) * i / n : a;
  return [RING.x + r * Math.cos(t), RING.z + r * Math.sin(t)];
});

/** The ring's side from z0 to z1, off metres out. */
const edge = (z0: number, z1: number, off = 0) => { const r = RING.out + off; return arc(r, Math.asin((z0 - RING.z) / r), Math.asin((z1 - RING.z) / r), 16); };
// The middle of each tram bend.
const IN = { x: AVENUE.north.inner + TURN.in, z: SQUARE.tracks[0] + TURN.in }, OUT = { x: AVENUE.south.inner + TURN.out, z: SQUARE.tracks[1] + TURN.out };
/** The island as a disc of radius r, less a disc of radius cut round the middle of the bend that goes out. */
function isle(r: number, cut: number): Point[] {
  const dx = OUT.x - RING.x, dz = OUT.z - RING.z, d = Math.hypot(dx, dz), way = Math.atan2(dz, dx);
  const a = Math.acos((r * r + d * d - cut * cut) / (2 * r * d)), b = Math.acos((cut * cut + d * d - r * r) / (2 * cut * d));
  const bite = Array.from({ length: 11 }, (_, i): Point => {
    const t = way + Math.PI + b - 2 * b * i / 10;
    return [OUT.x + cut * Math.cos(t), OUT.z + cut * Math.sin(t)];
  });
  return [...arc(r, way + a, way + 2 * Math.PI - a, 40), ...bite];
}
const RAILS = TRACK_IDS.flatMap(t => Array.from({ length: 60 }, (_, i) => pose(t, TRACK[t].turn - 10 + i)));
/** True where a mark in the ring lies clear of the rails. */
const free = (r: number, a: number, gap: number) => !RAILS.some(p => Math.hypot(p.x - RING.x - r * Math.cos(a), p.z - RING.z - r * Math.sin(a)) < gap);

/** A tram platform from the kerb at the bus road to the edge at the track. It has a ramp at each end and at the short crossing. */
function deck(kerb: number, edge: number) {
  const { pavement: low, platform: high } = FLOOR, [a, b] = SQUARE.stand, m0 = SQUARE.short - 1.7, m1 = SQUARE.short + 1.7, inner = kerb + Math.sign(edge - kerb) * RAMP;
  prism('floor', [[a, 0], [b, 0], [b, low], [b - RAMP, high], [a + RAMP, high], [a, low]], 'z', inner, edge);
  prism('floor', [[a, 0], [m0, 0], [m0, high], [a + RAMP, high], [a, low]], 'z', kerb, inner);
  prism('floor', [[m1, 0], [b, 0], [b, low], [b - RAMP, high], [m1, high]], 'z', kerb, inner);
  prism('floor', [[kerb, 0], [inner, 0], [inner, high], [kerb, low]], 'x', m0, m1);
}

/** The end of the near strip in x. The tram's bend cuts it. */
const nose = (x: number, z: number) => Math.max(x, IN.x - Math.sqrt(Math.max(0, (TURN.in - 2) ** 2 - (z - IN.z) ** 2)));

function ground() {
  road(X0, X1, back, SQUARE_BACK);
  for (const [x, s] of [[X0, -1], [X1, 1]]) {
    road(x, s * FAR, KERB[0] + side, KERB[1] - side);
    pave(x, s * FAR, KERB[0] + side, KERB[0]);
    pave(x, s * FAR, KERB[1], KERB[1] - side);
  }
  road(W - side, E + side, SQUARE_BACK, FAR_BACK);
  for (const [x0, x1] of [[W - side, W], [E, E + side]]) pave(x0, x1, SQUARE_BACK, FAR_BACK);
  // The station's front, then the plaza. Each has a round corner at the ring.
  path([[K0, RING.taper], ...bend(W, KERB[0], -1, 1), [X0, KERB[0]], [X0, RING.taper]]);
  path([[K1, RING.taper], ...bend(E, KERB[0], 1, 1), [X1, KERB[0]], [X1, back], [HALL_X, back], [HALL_X, RING.taper]]);
  path([[W, SQUARE_BACK], ...bend(W, KERB[1], -1, -1), [X0, KERB[1]], [X0, SQUARE_BACK]]);
  path([[E, SQUARE_BACK], ...bend(E, KERB[1], 1, -1), [X1, KERB[1]], [X1, SQUARE_BACK]]);
  // A strip on each side of the tracks runs from the ring into the dark.
  path([...edge(near[0], near[1]).map(([x, z]): Point => [nose(x, z), z]), [FAR, near[1]], [FAR, near[0]]]);
  path([...edge(far[0], far[1]), [FAR, far[1]], [FAR, far[0]]]);
  // A lawn parts the two ways of the left road.
  const left = (off: number, z0: number, z1: number) => edge(z0, z1, off).map(([x, z]): Point => [2 * RING.x - x, z]);
  path([...left(0, near[0], far[1]), [-FAR, far[1]], [-FAR, near[0]]]);
  const [g0, g1, c0, c1] = [near[0] - 0.7, far[1] + 0.7, SQUARE.west - 2.4, SQUARE.west + 2.4];
  plate('grass', [...left(0.8, g0, g1).map(([x, z]): Point => [Math.max(x, c1), z]).reverse(), [c1, g0], [c1, g1]].reverse() as Point[], FLOOR.pavement, 0.35);
  box('grass', -FAR, c0, FLOOR.pavement, 0.35, g0, g1);
  deck(near[0], near[1]);
  deck(far[1], far[0]);
  for (const t of TRACK_IDS) streetRails(TRACK[t]);
}

/** The curbs of the square: the pavements at the avenue and the bus roads, the strips, the island and the median. */
function curbs() {
  for (const [k, e, s] of [[K0, W, -1], [K1, E, 1]] as const) {
    curb([[k, STRIP.fore[0]], [k, RING.taper], ...bend(e, KERB[0], s, 1), [s * FAR, KERB[0]]], [k + s, STRIP.fore[1]]);
    curb([[e, FAR_BACK], ...bend(e, KERB[1], s, -1), [s * FAR, KERB[1]]], [e + s, FAR_BACK]);
  }
  const [a, b] = SQUARE.stand, high = (x: number) => x > a && x < b ? standY(x, 0) : FLOOR.pavement;
  // The points where a tram platform's edge turns: its two ramps and the low part at the short crossing.
  const m = SQUARE.short, turns = [b, b - RAMP, m + 1.71, m + 1.69, m - 1.69, m - 1.71, a + RAMP, a];
  const sides = edge(near[0], near[1]), backs = edge(far[0], far[1]).reverse();
  curb([[FAR, near[0]], ...turns.map((x): Point => [x, near[0]]), ...sides.map(([x, z]): Point => [nose(x, z), z])], [FAR, near[1]], { high });
  curb([[FAR, far[1]], ...turns.map((x): Point => [x, far[1]]), ...backs], [FAR, far[0]], { high });
  curb([[-FAR, near[0]], ...edge(near[0], far[1]).map(([x, z]): Point => [2 * RING.x - x, z]), [-FAR, far[1]]], [-FAR, far[1]]);
  const round = isle(RING.island, TURN.out + 2.1);
  curb([...round, round[0]], [RING.x, RING.z]);
}

function ring() {
  // The tram's bend cuts the island. Grass lies on the rest.
  for (const [tone, r, gap, y0, y1] of [['floor', RING.island, 2.1, FLOOR.road, FLOOR.pavement], ['grass', RING.island - 0.7, 2.8, FLOOR.pavement, 0.5]] as const) plate(tone, isle(r, TURN.out + gap), y0, y1);
  // Dashes part the two lanes; the tracks stay free.
  const mid = (RING.inner + RING.outer) / 2, dash = (r: number, a: number, long: number, w: number) => {
    const d = long / r / 2;
    plate('paint', [...arc(r - w / 2, a - d, a + d, 4), ...arc(r + w / 2, a + d, a - d, 4)], 0, 0.02);
  };
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * 2 * (i + 0.5) / 18;
    if (free(mid, a, 2)) dash(mid, a, 2, 0.12);
  }
  // White triangles stand where each arm gives way to the ring. Their tips point at the drivers who wait.
  const TEETH = 136, line = RING.out + 0.4, gives = (x: number, z: number) => z > 0 && (x > 1.1 && x < RING.half - 0.3 || x < -RING.half - 0.3 && z > busOut[1] - RING.z + 0.3);
  for (let i = 0; i < TEETH; i++) {
    const a = Math.PI * 2 * i / TEETH, x = line * Math.cos(a), z = line * Math.sin(a);
    if ((gives(x, z) || gives(-x, -z)) && free(line, a, 1.2)) plate('paint', [...arc(line - 0.35, a - 0.26 / line, a + 0.26 / line, 1), ...arc(line + 0.35, a, a, 0)], 0, 0.02);
  }
}

function marks() {
  // The median breaks at each crossing and stops at the ring.
  const m = AVENUE.median / 2, [w0, w1] = SQUARE.walk, gap = 1.7, stop = RING.out + 0.4;
  // The trams pass close on both sides here.
  pave(RING.x - 0.5, RING.x + 0.5, w0 - gap, w0 - gap - 1.3);
  for (const [z0, z1] of [[RING.z - stop, w1 + gap], [w1 - gap, FAR_BACK]]) pave(RING.x - m, RING.x + m, z0, z1);
  for (const z of SQUARE.walk) for (let x = W + 0.45; x < E - 0.4; x += 1) mark(x, x + 0.5, z + 1.3, z - 1.3);
  // Bus roads and the left road: a crossing, then a dash between the lanes where no crossing and no bus stop lies.
  const zebras = [...SQUARE.cross, SQUARE.short, SQUARE.west], wide = 1.7;
  for (const [z0, z1] of [busOut, busIn]) {
    for (const x of zebras) for (let z = z0 - 0.25; z > z1 + 0.4; z -= 1) mark(x - wide, x + wide, z, z - 0.5);
    const z = (z0 + z1) / 2;
    for (const s of [-1, 1]) for (let d = RING.out + 2; d < FAR + RING.x * s; d += 9) {
      const a = RING.x + s * d, b = a + s * 3;
      if (!zebras.some(c => Math.max(a, b) > c - wide && Math.min(a, b) < c + wide) && !inBay(z0 === busOut[0], a, b)) mark(a, b, z - 0.06, z + 0.06);
    }
  }
  // A paved deck takes people over the tracks.
  for (const x of SQUARE.cross) box('floor', x - wide, x + wide, 0, 0.014, trams[0], trams[1]);
  // The avenue's lanes on to the back.
  for (const l of [AVENUE.north, AVENUE.south]) for (let z = w1 - 3; z - 3 > FAR_BACK; z -= 9) mark((l.mid + l.inner) / 2 - 0.06, (l.mid + l.inner) / 2 + 0.06, z, z - 3);
}

/** Adds the square to the block. */
export function square() {
  ground();
  curbs();
  ring();
  marks();
  signs();
  stops();
  park();
  // Soil lies under it all. It goes when the camera looks from this side.
  into('earth', () => box('soil', X0, X1, BLOCK.base, UNDER.street, back - 0.02, SQUARE_BACK));
}
