// The hub's layout and timetable, with no drawing code.
// parcels.ts runs the same paths in its vertex shader.
// One clock drives all: run, the metres a sorter carrier has moved.

export const HALL = { x: 80, near: 50, far: -366, roof: 40 };
// Carrier metres a second.
export const SPEEDS = { calm: 1.2, busy: 2.2, rush: 3.6 };

// A loop sorter: two straights and two half circles.
export const LOOP = { r: 7, near: 10, far: -290, y: 3.2 };
export const STRAIGHT = LOOP.near - LOOP.far;
export const ARC = Math.PI * LOOP.r;
export const LAP = 2 * (STRAIGHT + ARC);
// One carrier each metre, so a lap holds a whole count.
export const CARRIERS = Math.round(LAP);
export const PITCH = LAP / CARRIERS;
// The middle of each loop, left to right.
export const LOOPS = [-24, 2, 28];

export interface Spot { x: number, y: number, z: number, yaw: number, shown: boolean }
export const spot = (): Spot => ({ x: 0, y: 0, z: 0, yaw: 0, shown: true });

// The point d metres round loop l. A carrier starts on the right straight.
export function loopAt(l: number, d: number, out: Spot): Spot {
  const { r, near, far, y } = LOOP, cx = LOOPS[l];
  d = ((d % LAP) + LAP) % LAP;
  out.y = y; out.yaw = 0; out.shown = true;
  if (d < STRAIGHT) { out.x = cx + r; out.z = near - d; return out; }
  d -= STRAIGHT;
  if (d < ARC) { const a = d / r; out.x = cx + r * Math.cos(a); out.z = far - r * Math.sin(a); out.yaw = a; return out; }
  d -= ARC;
  if (d < STRAIGHT) { out.x = cx - r; out.z = far + d; return out; }
  const a = (d - STRAIGHT) / r;
  out.x = cx - r * Math.cos(a); out.z = near + r * Math.sin(a); out.yaw = a;
  return out;
}

// Chutes stand along both straights, on both sides of the track.
export const CHUTE = { gap: 2.4, edge: 0.5, run: 3, low: 1.3, first: 30, clear: 4 };
// Line-haul chutes: a row on the right straight that drops into a trench.
// The belt there runs with the carriers, so each box keeps its carrier's gap.
export const TAKE = { from: 150, count: 10, off: 0.45, half: 0.65, y: -1.5, deep: 2, fall: 1.6, tail: 1.2, cover: 0.6 };
// This share of boxes goes to line haul.
export const HAUL = 0.22;
export interface Chute { d: number, out: 1 | -1, x: number, z: number, along: 1 | -1, drop: boolean }
function chutesOf(l: number): Chute[] {
  const list: Chute[] = [], at = spot();
  const spans = [[CHUTE.first, STRAIGHT - CHUTE.clear], [STRAIGHT + ARC + CHUTE.clear, 2 * STRAIGHT + ARC - CHUTE.clear]];
  spans.forEach(([from, to], side) => {
    for (let d = from; d <= to; d += CHUTE.gap) for (const out of [1, -1] as const) {
      loopAt(l, d, at);
      const drop = !side && out > 0 && d > TAKE.from - 0.01 && d < TAKE.from + TAKE.count * CHUTE.gap - 0.01;
      list.push({ d, out, x: at.x, z: at.z, along: side ? 1 : -1, drop });
    }
  });
  return list;
}
export const CHUTES = LOOPS.map((_, l) => chutesOf(l));
// The drop chutes of a loop, by index. Each loop has the same ones.
export const DROPS = CHUTES[0].flatMap((c, k) => c.drop ? [k] : []);
// The open slot over each trench: its middle line and its two ends.
export const SLOT = {
  x: (l: number) => LOOPS[l] + LOOP.r + CHUTE.edge + CHUTE.run + TAKE.off,
  top: LOOP.near - TAKE.from + 0.8,
  end: LOOP.near - TAKE.from - (TAKE.count - 1) * CHUTE.gap - TAKE.tail,
};
// A box hides here, under the cover plate.
export const TAKE_HIDE = SLOT.end - 1;

// Two induction lines feed each loop, one after the other.
export const INDUCT = { d: [8, 22], off: 3.5, lean: Math.PI / 6 };
// The floor length of one angled induction belt, and its true length.
export const INDUCT_Z = INDUCT.off / Math.tan(INDUCT.lean);
export const INDUCT_LEN = Math.hypot(INDUCT.off, INDUCT_Z);
// The supply belt runs beside the right straight.
export const supplyX = (l: number) => LOOPS[l] + LOOP.r + INDUCT.off;

// One feed chain a loop: collector, incline, transfer.
// The collectors step up, so a boom can pass over the lower ones.
export const FEED = [
  { x: -66, y: 2.3, turn: 30 },
  { x: -69, y: 1.6, turn: 35 },
  { x: -72, y: 0.9, turn: 40 },
];
// The scan tunnel stands this far down the supply belt.
export const SCAN_BACK = 6;
// The floor length of an incline.
export const INCLINE = 14;
// All collectors: the three loops, then the two lines of the upper tiers.
export const COLLECT = [...FEED.map(({ x, y }) => ({ x, y })), { x: -60, y: 3.7 }, { x: -63, y: 3 }];
// Dock doors along the left wall, five in turn.
// The last door stands too near for its turn, so it feeds loop 2.
export const DOORS = 27;
export const lineOf = (door: number) => door === DOORS - 1 ? 2 : door % COLLECT.length;
export const doorsOf = (line: number) => Array.from({ length: DOORS }, (_, k) => k).filter(k => lineOf(k) === line);
const LOOP_DOORS = LOOPS.map((_, l) => doorsOf(l));
// A door sits in the middle of a 12 m wall bay.
export const doorZ = (k: number) => -288 + 12 * k;
// A boom reaches this far into its trailer.
export const DOCK_X = -84;

export const hash = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

// This share of carriers rides empty.
export const EMPTY = 0.12;
// Each carrier takes a box on every lap; two boxes take turns.
export const TURNS = 2;
export const PERIOD = TURNS * LAP;
// The longest feed chain a box may have ahead of its carrier.
export const AHEAD = 520;
// The chute: cross the carrier, slide, then fall into the cage.
export const CROSS = 1;
export const CARRY = 0.5;
export const SLIDE = Math.hypot(CHUTE.run, LOOP.y - CHUTE.low);
export const SLIDE_SPEED = 1.5;
// The fall from the chute's foot to a slot in the cage; goods.ts has its path.
export const LAND = 0.6;
// The metres from the chute's mouth to rest in the cage.
export const DROP = CROSS + SLIDE / SLIDE_SPEED + LAND;
// The longest time a box shows after its chute's mouth.
export const AFTER = Math.max(DROP, CROSS + SLIDE / SLIDE_SPEED + TAKE.fall + TAKE.count * CHUTE.gap + TAKE.tail + 2);

export interface Parcel {
  l: number, c: number, turn: number,
  // The induction line, the chute (-1 for none) and the dock door.
  line: number, chute: number, door: number,
  // The run at which the carrier takes the box, and the metres it rides.
  start: number, ride: number,
}
export function parcel(l: number, c: number, turn: number): Parcel {
  const line = c & 1, list = CHUTES[l];
  const pick = hash(c, turn + 5, l + 2);
  const chute = hash(l + 1, c, turn + 3) < EMPTY ? -1
    : hash(turn + 13, c, l + 6) < HAUL ? DROPS[Math.floor(pick * DROPS.length)] : Math.floor(pick * list.length);
  const door = LOOP_DOORS[l][Math.floor(hash(turn + 9, l + 4, c) * LOOP_DOORS[l].length)];
  const start = INDUCT.d[line] - c * PITCH + turn * LAP;
  // The box leaves early, since it still drifts with its carrier.
  const ride = chute < 0 ? 0 : list[chute].d - CARRY - INDUCT.d[line];
  return { l, c, turn, line, chute, door, start, ride };
}

// The lengths of the feed chain, from the carrier back to the dock.
export function feedLengths(p: Parcel) {
  const f = FEED[p.l], merge = LOOP.near - INDUCT.d[p.line];
  const supply = f.turn - (merge + INDUCT_Z);
  const transfer = supplyX(p.l) - f.x;
  const incline = Math.hypot(INCLINE, LOOP.y - f.y);
  const collector = f.turn - INCLINE - doorZ(p.door);
  const boom = f.x - DOCK_X;
  return { supply, transfer, incline, collector, boom, all: INDUCT_LEN + supply + transfer + incline + collector + boom };
}

// The life of a box: metres since its carrier took it, negative before.
export function life(p: Parcel, run: number): number {
  const t = run - p.start + AHEAD;
  return (((t % PERIOD) + PERIOD) % PERIOD) - AHEAD;
}

// Where a box is, b metres before it meets its carrier.
function feed(p: Parcel, b: number, out: Spot): Spot {
  const f = FEED[p.l], n = feedLengths(p), y = LOOP.y;
  const merge = LOOP.near - INDUCT.d[p.line], sx = supplyX(p.l);
  out.shown = true; out.yaw = 0;
  if (b < INDUCT_LEN) {
    const k = b / INDUCT_LEN;
    out.x = sx - INDUCT.off * (1 - k); out.y = y; out.z = merge + INDUCT_Z * k; out.yaw = INDUCT.lean * Math.min(1, b);
    return out;
  }
  b -= INDUCT_LEN;
  if (b < n.supply) { out.x = sx; out.y = y; out.z = merge + INDUCT_Z + b; return out; }
  b -= n.supply;
  if (b < n.transfer) { out.x = sx - b; out.y = y; out.z = f.turn; return out; }
  b -= n.transfer;
  if (b < n.incline) { const k = b / n.incline; out.x = f.x; out.y = y - (y - f.y) * k; out.z = f.turn - INCLINE * k; return out; }
  b -= n.incline;
  if (b < n.collector) { out.x = f.x; out.y = f.y; out.z = f.turn - INCLINE - b; return out; }
  b -= n.collector;
  if (b < n.boom) { out.x = f.x - b; out.y = f.y; out.z = doorZ(p.door); return out; }
  // The box is still in its trailer.
  out.shown = false;
  return out;
}

// Where a box is, u metres after its carrier reaches its chute.
function leave(p: Parcel, u: number, out: Spot): Spot {
  const c = CHUTES[p.l][p.chute];
  out.shown = true; out.yaw = 0;
  const k = Math.min(1, u / CROSS);
  out.z = c.z - c.along * CARRY * (1 - k) * (1 - k);
  out.x = c.x + c.out * CHUTE.edge * k;
  out.y = LOOP.y;
  if (u <= CROSS) return out;
  const f = Math.min(1, (u - CROSS) * SLIDE_SPEED / SLIDE);
  out.x = c.x + c.out * (CHUTE.edge + CHUTE.run * f);
  out.y = LOOP.y - (LOOP.y - CHUTE.low) * f;
  if (f < 1) return out;
  const w = u - CROSS - SLIDE / SLIDE_SPEED;
  if (c.drop) {
    // The box falls to the belt, then rides it under the floor.
    const g = Math.min(1, w / TAKE.fall);
    out.x += c.out * TAKE.off * (1 - (1 - g) * (1 - g));
    out.y -= (CHUTE.low - TAKE.y) * g * g;
    out.z += c.along * Math.max(0, w - TAKE.fall);
    if (c.along * (out.z - TAKE_HIDE) > 0) out.shown = false;
    return out;
  }
  // The cage's own stock takes over here.
  if (w > 1e-6) out.shown = false;
  return out;
}

// Where a box is at this run. A box with no chute never shows.
export function place(p: Parcel, run: number, out: Spot): Spot {
  if (p.chute < 0) { out.shown = false; return out; }
  const t = life(p, run);
  if (t < 0) return feed(p, -t, out);
  if (t <= p.ride) return loopAt(p.l, INDUCT.d[p.line] + t, out);
  return leave(p, t - p.ride, out);
}

// Where carrier c of loop l is at this run.
export const carrierAt = (l: number, c: number, run: number, out: Spot) => loopAt(l, c * PITCH + run, out);
