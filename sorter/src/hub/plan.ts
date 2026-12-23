// Where each machine of the works stands. It holds no drawing code.
import { FEED, HALL, INDUCT, LOOP, LOOPS, hash, supplyX } from './flow.ts';
import { CORE, DECKS, GANTRY, MEGA } from './mega.ts';
import { AISLES, CROSSING, IDLE, STATIONS } from './yard.ts';

export const KIND_IDS = ['smelter', 'packer', 'splitter', 'baler', 'carousel', 'press', 'tanks'] as const;
export type KindId = typeof KIND_IDS[number];
export interface Stand { kind: KindId, x: number, y: number, z: number, scale: number, ry: number }
// The room one machine takes, before its scale.
export const FOOT = { x: 13, y: 7.9, z: 11 };

const list: Stand[] = [];
const put = (kind: KindId, x: number, z: number, scale = 1, ry = 0, y = 0) => list.push({ kind, x, y, z, scale, ry });

// The works under the left tiers: cages melt, get stamped, and boxes get made and split.
export const STRIP = { x: -46.1, first: -14, step: 12, count: 28 };
const CHAIN: KindId[] = ['smelter', 'press', 'packer', 'splitter', 'baler', 'carousel', 'smelter', 'tanks', 'packer', 'press', 'splitter', 'carousel'];
for (let k = 0; k < STRIP.count; k++) put(CHAIN[k % CHAIN.length], STRIP.x, STRIP.first - STRIP.step * k, 0.94, k % 2 ? Math.PI : 0);
put('carousel', STRIP.x, 0.4, 0.9); put('packer', STRIP.x, 16.4, 0.94);
// The row by the near wall.
(['smelter', 'packer', 'carousel', 'press', 'splitter', 'tanks', 'smelter', 'baler', 'press'] as KindId[]).forEach((kind, i) => put(kind, -54 + i * 13.8, 47.4, 1, i % 2 ? Math.PI : 0));
// The furnace field round the cores.
export const FIELD = { half: 62, step: 20.6, row: 19.4, from: -330, to: MEGA.far + 30 };
let n = 0;
for (let z = FIELD.from; z > FIELD.to; z -= FIELD.row) for (let i = 0; i < 7; i++, n++) {
  const x = -FIELD.half + i * FIELD.step;
  // The hatches of the upper tiers and the van tunnel stay clear.
  if (z > -376 && Math.abs(x) > 34) continue;
  if (CORE.z.some(c => Math.hypot(x - CORE.x, z - c) < 27)) continue;
  put(KIND_IDS[(n * 5 + i) % 7 === 3 ? 0 : (n * 3 + i) % 7], x, z, 1.5, (n % 4) * Math.PI / 2);
}
// One row on every deck, behind its belt.
export const ROW = { off: 16.5, step: 18.6, near: 38, plain: -620 };
export const PLAIN: { x: number, y: number, z: number, tone: number }[] = [];
for (const side of [-1, 1]) DECKS.forEach(({ y, edge }, i) => {
  for (let k = 0, z = ROW.near; z > MEGA.far + 10; k++, z -= ROW.step) {
    const x = side * (edge + ROW.off);
    if (z > ROW.plain) put(KIND_IDS[(k * 3 + i * 2 + (side > 0 ? 1 : 0)) % 7], x, z, 1.42, side > 0 ? Math.PI / 2 : -Math.PI / 2, y);
    else PLAIN.push({ x, y, z, tone: k * 3 + i });
  }
});
export const STANDS = list;

// Small units fill what is left of the floor round the sorting loops.
export const SMALL_IDS = ['robot', 'pallet', 'printer', 'drums', 'silo'] as const;
export type SmallId = typeof SMALL_IDS[number];
export interface Unit { kind: SmallId, x: number, z: number, ry: number }
export const UNIT = { half: 1.15, step: 2.6 };
// Floor that belongs to something else: x from and to, z from and to.
export const TAKEN: [number, number, number, number][] = [
  ...AISLES.map((x): [number, number, number, number] => [x - 1.25, x + 1.25, CROSSING.far[1] - 1, CROSSING.near[1] + 1]),
  [-38.5, HALL.x, CROSSING.near[0] - 1, CROSSING.near[1] + 1], [-38.5, HALL.x, CROSSING.far[1] - 1, CROSSING.far[0] + 1],
  ...FEED.flatMap(({ turn }, l): [number, number, number, number][] => [
    [-70, supplyX(l) + 1, turn - 0.8, turn + 0.8],
    // The supply belt with its platform, then the angled lines.
    [supplyX(l) - 1, supplyX(l) + 2.8, -INDUCT.d[1], turn + 2.6], [LOOPS[l] + LOOP.r, supplyX(l), -INDUCT.d[1], LOOP.near],
    [supplyX(l) - 1.8, supplyX(l) + 1.8, turn - 10, turn - 3],
  ]),
  ...LOOPS.flatMap(cx => [-1, 1].map((e): [number, number, number, number] => [cx + e * GANTRY.off - 1, cx + e * GANTRY.off + 1, GANTRY.near - 0.4, GANTRY.near + 1.6])),
  // The cages with their chutes.
  ...[...STATIONS, ...IDLE].map((s): [number, number, number, number] => {
    const track = LOOPS.flatMap(cx => [cx - LOOP.r, cx + LOOP.r]).reduce((a, b) => Math.abs(a - s.x) < Math.abs(b - s.x) ? a : b);
    return [Math.min(s.x - 0.65, track), Math.max(s.x + 0.65, track), s.z - 0.65, s.z + 0.65];
  }),
  // The strip, the near row, and the yard with its road.
  [-60, -38.2, -400, 23.5], [-70, 80, 41.6, 54], [42.5, 80, -400, 27], [63.5, 80, -400, 54],
  [-56.4, -53.6, -400, 54],
];
// The distance from the middle of the nearest track.
const toTrack = (x: number, z: number) => Math.min(...LOOPS.map(cx => {
  const over = z > LOOP.near ? z - LOOP.near : z < LOOP.far ? z - LOOP.far : 0;
  return Math.abs(Math.hypot(x - cx, over) - LOOP.r);
}));
export const UNITS: Unit[] = [];
for (const [from, to] of [[40.4, -19], [-286, -323]]) for (let z = from; z > to; z -= 0.3) {
  // The spans of x that this row cannot use, from left to right.
  const spans = TAKEN.filter(([, , z0, z1]) => z + UNIT.half > z0 && z - UNIT.half < z1).map(([x0, x1]) => [x0 - UNIT.half, x1 + UNIT.half])
    .concat(UNITS.filter(u => u.z - z < UNIT.step).map(u => [u.x - UNIT.step, u.x + UNIT.step])).sort((a, b) => a[0] - b[0]);
  for (let x = -52, n = 0; x < 63;) {
    while (n < spans.length && spans[n][1] <= x) n++;
    if (n < spans.length && spans[n][0] < x) { x = spans[n][1]; continue; }
    if (toTrack(x, z) < UNIT.half + 0.7) { x += 0.3; continue; }
    addUnit(x, z);
    x += UNIT.step;
  }
}
// Units of one kind stand in groups.
function addUnit(x: number, z: number) {
  const i = UNITS.length, group = hash(Math.floor(x / 8), Math.floor(z / 8), 5), own = hash(i, 3, 71);
  UNITS.push({ kind: SMALL_IDS[Math.floor((own < 0.3 ? hash(i, 9, 13) : group) * 5)], x, z, ry: Math.floor(hash(i, 1, 29) * 4) * Math.PI / 2 });
}
