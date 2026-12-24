// The station square behind the block: its ground, the roundabout and the soil under them.
import { AVENUE, BLOCK, FAR, FAR_BACK, FLOOR, HALL_X, RING, SQUARE, SQUARE_BACK, UNDER } from '../dims.ts';
import { bend, box, into, plate } from './grey.ts';
import { park } from './park.ts';
import { rails } from './rails.ts';

type Point = [number, number];
const { x0: X0, x1: X1, back } = BLOCK, [K0, K1] = AVENUE.kerb;
const { near, far, busOut, busIn, side, trams } = SQUARE, KERB = [busOut[0], busIn[1]];
// The avenue's kerbs at the ring.
const W = RING.x - RING.half, E = RING.x + RING.half;
const road = (x0: number, x1: number, z0: number, z1: number) => box('road', x0, x1, UNDER.street, FLOOR.road, z0, z1);
const path = (line: Point[]) => plate('floor', line, FLOOR.road, FLOOR.pavement);
const pave = (x0: number, x1: number, z0: number, z1: number) => box('floor', x0, x1, FLOOR.road, FLOOR.pavement, z0, z1);
const mark = (x0: number, x1: number, z0: number, z1: number) => box('pale', x0, x1, 0, 0.02, z0, z1);
/** Points on a circle round the ring's middle, from angle a to b. */
const arc = (r: number, a: number, b: number, n = 24): Point[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = a + (b - a) * i / n;
  return [RING.x + r * Math.cos(t), RING.z + r * Math.sin(t)];
});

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
  for (const s of [-1, 1]) for (const [z0, z1] of [near, far]) {
    const a = Math.asin((z0 - RING.z) / RING.out), b = Math.asin((z1 - RING.z) / RING.out);
    path([...arc(RING.out, a, b, 8).map(([x, z]): Point => [RING.x + s * (x - RING.x), z]), [s * FAR, z1], [s * FAR, z0]]);
  }
  for (const [z0, z1] of [near, far]) box('floor', ...SQUARE.stand, FLOOR.road, FLOOR.platform, z0, z1);
  for (const z of SQUARE.tracks) rails(z, 0.01, -FAR, FAR, 0.02);
}

function ring() {
  // The tracks part the island in two. Grass lies on each half.
  const half = (trams[0] - trams[1]) / 2;
  for (const n of [1, -1]) for (const [tone, r, gap, y0, y1] of [['floor', RING.island, half, FLOOR.road, FLOOR.pavement], ['grass', RING.island - 0.7, half + 0.7, FLOOR.pavement, 0.5]] as const) {
    const a = Math.asin(gap / r);
    plate(tone, arc(r, n * a, n * (Math.PI - a)), y0, y1);
  }
  // Dashes part the two lanes; the tracks stay free.
  const mid = (RING.inner + RING.outer) / 2, dash = (r: number, a: number, long: number, w: number) => {
    const d = long / r / 2;
    plate('pale', [...arc(r - w / 2, a - d, a + d, 4), ...arc(r + w / 2, a + d, a - d, 4)], 0, 0.02);
  };
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * 2 * (i + 0.5) / 18;
    if (Math.abs(mid * Math.sin(a)) > half + 1.4) dash(mid, a, 2, 0.12);
  }
  // Short dashes stand where each arm gives way to the ring.
  const line = RING.out + 0.3, gives = (x: number, z: number) => z > 0 && (x > 1.1 && x < RING.half - 0.3 || x < -RING.half - 0.3 && z > busOut[1] - RING.z + 0.3);
  for (let i = 0; i < 102; i++) {
    const a = Math.PI * 2 * i / 102, x = line * Math.cos(a), z = line * Math.sin(a);
    if (gives(x, z) || gives(-x, -z)) dash(line, a, 0.6, 0.4);
  }
}

function marks() {
  // The median breaks at each crossing and stops at the ring.
  const m = AVENUE.median / 2, [w0, w1] = SQUARE.walk, gap = 1.7, stop = RING.out + 0.4;
  for (const [z0, z1] of [[w0 - gap, RING.z + stop], [RING.z - stop, w1 + gap], [w1 - gap, FAR_BACK]]) pave(RING.x - m, RING.x + m, z0, z1);
  for (const z of SQUARE.walk) for (let x = W + 0.45; x < E - 0.4; x += 1) mark(x, x + 0.5, z + 1.3, z - 1.3);
  // Bus roads and the left road: a crossing, then a dash between the lanes where no crossing lies.
  const zebras = [...SQUARE.cross, SQUARE.short, SQUARE.west], wide = 1.7;
  for (const [z0, z1] of [busOut, busIn]) {
    for (const x of zebras) for (let z = z0 - 0.25; z > z1 + 0.4; z -= 1) mark(x - wide, x + wide, z, z - 0.5);
    const z = (z0 + z1) / 2;
    for (const s of [-1, 1]) for (let d = RING.out + 2; d < FAR + RING.x * s; d += 9) {
      const a = RING.x + s * d, b = a + s * 3;
      if (!zebras.some(c => Math.max(a, b) > c - wide && Math.min(a, b) < c + wide)) mark(a, b, z - 0.06, z + 0.06);
    }
  }
  // A paved deck takes people over the tracks.
  for (const x of [...SQUARE.cross, SQUARE.west]) box('floor', x - wide, x + wide, 0, 0.006, trams[0], trams[1]);
  // The avenue's lanes on to the back.
  for (const l of [AVENUE.north, AVENUE.south]) for (let z = w1 - 3; z - 3 > FAR_BACK; z -= 9) mark((l.mid + l.inner) / 2 - 0.06, (l.mid + l.inner) / 2 + 0.06, z, z - 3);
}

/** Adds the square to the block. */
export function square() {
  ground();
  ring();
  marks();
  park();
  // Soil lies under it all. It goes when the camera looks from this side.
  into('earth', () => box('soil', X0, X1, BLOCK.base, UNDER.street, back - 0.02, SQUARE_BACK));
}
