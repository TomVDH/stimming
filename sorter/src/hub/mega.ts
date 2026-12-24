// The megastructure's layout: decks, giant belts, coils, bridges and cores.
// It holds no drawing code. megalines.ts repeats lineAt() in its vertex shader.
import { LOOPS, LOOP, PERIOD, hash, type Spot } from './flow.ts';
import { ZONES } from './goods.ts';

export const MEGA = { near: 54, far: PERIOD * -1 + 54, roof: 190, x: 260 };
// One roof bay holds one glass strip across the hall.
// Sunlight falls in the void between the decks, half to each side.
export const ROOF = { bay: 48, gap: 16, half: 104 };
// Three blocks of four decks a side; each block stands back from the one below.
export const DECK = { first: 16, rise: 13, count: 12, block: 4, edge: 84, back: 18, deep: 34 };
// Pylons stand at each deck edge from the second block up.
export const PYLON = { first: -82, step: 96, foot: 56 };
export const DECKS = Array.from({ length: DECK.count }, (_, i) => ({
  y: DECK.first + DECK.rise * i, edge: DECK.edge + DECK.back * Math.floor(i / DECK.block),
}));
// The girders that carry the first giant belts and the hung tiers.
export const GIRDER = { y: 40, x: [43.5, 50] };
// The great spirals: six belts wound round one shaft.
export const CORE = { x: 2, r: 60, strands: 6, y0: 8, y1: 176, z: [-470, -800, -1130] };

export interface Line {
  // The belt is this whole share of the period, so its boxes loop without a jump.
  share: number,
  // Boxes grow by this factor; gap is the metres between two of them.
  scale: number, gap: number,
  // The zones on this belt: one for a sorted belt, or all.
  zone: number,
  run?: { at: [number, number, number], dir: [number, number, number] },
  coil?: { x: number, z: number, r: number, y0: number, y1: number, turns: number, start: number },
}
export const lengthOf = (n: Line) => PERIOD / n.share;
const round = (r: number, rise: number, share: number) => Math.sqrt((PERIOD / share) ** 2 - rise * rise) / (2 * Math.PI * r);

const girders: Line[] = [-1, 1].flatMap(side => GIRDER.x.map((x, i): Line => (
  { share: 3, scale: 5, gap: 3.6, zone: -1, run: i ? { at: [side * x, GIRDER.y, 50], dir: [0, 0, -1] } : { at: [side * x, GIRDER.y, 50 - PERIOD / 3], dir: [0, 0, 1] } })));
// One sorted belt runs along the edge of each deck.
const decks: Line[] = [-1, 1].flatMap(side => DECKS.map(({ y, edge }, i): Line => {
  const ahead = (i + (side > 0 ? 1 : 0)) % 2;
  return { share: 1, scale: 7, gap: 5, zone: (i * 3 + (side > 0 ? 4 : 0)) % ZONES.length, run: { at: [side * (edge + 3), y + 1, ahead ? MEGA.near : MEGA.far], dir: [0, 0, ahead ? -1 : 1] } };
}));
// Coils on the cliff face join the bottom deck of a block to its top deck.
export const COIL = { r: 5.5, off: 7.6, first: -34, step: 96, count: 8 };
const coils: Line[] = [-1, 1].flatMap(side => [0, 1, 2].flatMap(b => Array.from({ length: COIL.count }, (_, k): Line => {
  const { y, edge } = DECKS[b * DECK.block], up = (b + k) % 2, rise = DECK.rise * (DECK.block - 1);
  return { share: 5, scale: 3, gap: 2.3, zone: -1, coil: {
    x: side * (edge - COIL.off), z: COIL.first - COIL.step * k - 32 * b, r: COIL.r,
    y0: up ? y + 1 : y + rise + 1, y1: up ? y + rise + 1 : y + 1, turns: side * round(COIL.r, rise, 5), start: side > 0 ? 0 : Math.PI,
  } };
})));
// Bridges cross the void from cliff to cliff, two belts each.
export const BRIDGES = [
  // The near ones run high or low, so the core shows between them.
  [-95, 5], [-128, 7], [-176, 2], [-214, 9], [-250, 1], [-308, 10], [-336, 0], [-356, 11], [-384, 3],
  [-576, 5], [-606, 8], [-650, 3], [-690, 6], [-716, 9], [-886, 6], [-930, 9], [-970, 2],
].map(([z, deck]) => ({ z, deck, y: DECKS[deck].y + 1, share: [7, 6, 5][Math.floor(deck / DECK.block)] }));
const bridges: Line[] = BRIDGES.flatMap(b => [-1, 1].map((e): Line => (
  { share: b.share, scale: 8, gap: 6, zone: -1, run: { at: [e * PERIOD / b.share / 2, b.y, b.z + e * 2.8], dir: [-e, 0, 0] } })));
// This bridge opens in the middle for the house-size box.
// half: the length of a leaf.
// clear: the metres from the middle with no box.
export const DRAW = { z: -384, half: 13, clear: 15.4 };
export const isDraw = (n: Line) => !!n.run && Math.abs(n.run.at[2] - DRAW.z) < 3;
const cores: Line[] = CORE.z.flatMap(z => Array.from({ length: CORE.strands }, (_, i): Line => (
  { share: 1, scale: 14, gap: 11, zone: i, coil: { x: CORE.x, z, r: CORE.r, y0: CORE.y0, y1: CORE.y1, turns: round(CORE.r, CORE.y1 - CORE.y0, 1), start: 2 * Math.PI * i / CORE.strands } })));
// Gantries over each loop carry two more belts.
export const GANTRY = { y: 12, off: 3.6, half: LOOP.r + 0.95, first: -21.2, step: 12, count: 23, near: 12 };
const air: Line[] = LOOPS.flatMap(cx => [-1, 1].map((e): Line => (
  { share: 4, scale: 1.8, gap: 1.6, zone: -1, run: { at: [cx + e * GANTRY.off, GANTRY.y + 0.4, e > 0 ? GANTRY.near : GANTRY.near - PERIOD / 4], dir: [0, 0, -e] } })));

// The lamp rows. down: metres below the deck, the gantry or the belt; in: metres in from the deck edge.
export const LAMPS = {
  deck: { in: 2.2, down: 1.5, step: 12, long: 6 },
  gantry: { down: 0.4, long: 5 },
  // One lamp under each belt at each twelfth of a turn.
  core: { down: 2.55, long: 7, turns: cores[0].coil!.turns },
};

export const GROUPS = { girders, decks, coils, bridges, cores, air };
export const ALL: Line[] = Object.values(GROUPS).flat();

// Where a box is, t metres after the start of its belt.
export function lineAt(n: Line, t: number, out: Spot): Spot {
  const long = lengthOf(n);
  t = ((t % long) + long) % long;
  out.shown = true;
  if (n.run) {
    const { at, dir } = n.run;
    out.x = at[0] + dir[0] * t; out.y = at[1] + dir[1] * t; out.z = at[2] + dir[2] * t;
    out.yaw = Math.atan2(dir[0], -dir[2]);
    return out;
  }
  const c = n.coil!, a = c.start + t / long * c.turns * 2 * Math.PI;
  out.x = c.x + c.r * Math.cos(a); out.y = c.y0 + (c.y1 - c.y0) * t / long; out.z = c.z - c.r * Math.sin(a);
  out.yaw = a;
  return out;
}

export interface Giant { line: number, at: number, zone: number, seed: number }
// Tall kinds come most, so the stickers show.
const GIANT_KINDS = [2, 1, 2, 0, 1, 2, 3, 1];
export const kindOf = (g: Giant) => GIANT_KINDS[Math.floor(g.seed * 997) % GIANT_KINDS.length];
// Every box on every giant belt; about one place in nine is empty.
export function giants(): Giant[] {
  const list: Giant[] = [];
  ALL.forEach((n, line) => {
    const count = Math.floor(lengthOf(n) / n.gap), step = lengthOf(n) / count;
    for (let i = 0; i < count; i++) {
      if (hash(i, line, 19) < 0.11) continue;
      // Both belts have the same two bare stretches.
      const off = i * step % (lengthOf(n) / 2);
      if (isDraw(n) && Math.min(off, lengthOf(n) / 2 - off) < DRAW.clear) continue;
      list.push({ line, at: i * step, zone: n.zone < 0 ? Math.floor(hash(line, i, 57) * ZONES.length) : n.zone, seed: hash(i + 3, line, 83) });
    }
  });
  return list;
}
