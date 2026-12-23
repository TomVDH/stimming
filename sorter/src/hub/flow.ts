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
// Dock doors along the left wall; door k feeds collector k mod 3.
export const DOORS = 27;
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
// The chute: cross the carrier, slide, land, rest, then hide.
export const CROSS = 1;
export const CARRY = 0.5;
export const SLIDE = Math.hypot(CHUTE.run, LOOP.y - CHUTE.low);
export const SLIDE_SPEED = 1.5;
export const LAND = 0.6;
// A landed box hands over to the cage's own stock at once.
export const REST = 0;
// The metres from the chute's mouth to rest in the cage.
export const DROP = CROSS + SLIDE / SLIDE_SPEED + LAND;
// The longest time a box shows after its chute's mouth.
export const AFTER = Math.max(DROP + REST, CROSS + SLIDE / SLIDE_SPEED + TAKE.fall + TAKE.count * CHUTE.gap + TAKE.tail + 2);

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
  const door = l + 3 * Math.floor(hash(turn + 9, l + 4, c) * (DOORS / 3));
  const start = INDUCT.d[line] - c * PITCH + turn * LAP;
  const ride = chute < 0 ? 0 : list[chute].d - INDUCT.d[line];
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
  out.z = c.z + c.along * CARRY * (1 - (1 - k) * (1 - k));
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
  const g = Math.min(1, w / LAND);
  out.x += c.out * 0.6 * g;
  out.y -= 0.5 * g * g;
  if (w > LAND + REST) out.shown = false;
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

// --- Cages and tuggers ---
// A cage fills at its chute. A tugger brings an empty one, shuffles the two, and takes the full one out.

// The aisles between the cage rows; each has two lanes.
export const AISLES = [-37, -24, -11, 2, 15, 28, 41];
export const LANE = 0.6;
// Cross aisles at both ends: the way in, then the way out.
export const CROSSING = { near: [22, 26], far: [-302, -306], split: -140 };
// The right side: a lane in, a lane out, the row of empties, the staging grid.
export const YARD = { in: 46, out: 50, stack: 47.3, x0: 52.6, gap: 1.4, rows: 7, z0: -280, pitch: 1.45 };
// A waiting cage stands this far along the aisle from its chute.
export const SIDE = 1.4;
export const SHUFFLE = 2 * SIDE + 2 * LANE;
// A staged cage leaves this many run metres before its body is due back.
export const PARK = 40;
// The boxes a cage aims to hold; its real count follows its chute.
export const FILL = 8;
// The floor distance from a chute's foot to the middle of its cage.
export const CAGE_OFF = 0.62;

export interface Station {
  l: number, k: number,
  // The cage spot, the two lanes, the cross aisles, the empties spot, the staging slot.
  x: number, z: number, l1: number, l2: number, zin: number, zout: number, ze: number, xs: number, zs: number,
  dI: number, dO: number, inLen: number, outLen: number,
  // Arrivals a period, periods a cycle, the swap instant, and each arrival after it.
  n: number, m: number, cycle: number, t0: number, offsets: number[],
  // Run metres: a cage waits, the whole swap, the lead of an empty cage, the lift of a full one.
  waitA: number, waitB: number, swap: number, lead: number, lift: number,
}

function stations(): Station[] {
  // When each box comes to rest, by chute.
  const lands: number[][][] = CHUTES.map(list => list.map(() => []));
  for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
    const p = parcel(l, c, turn);
    if (p.chute >= 0) lands[l][p.chute].push((((p.start + p.ride + DROP) % PERIOD) + PERIOD) % PERIOD);
  }
  const list: Station[] = [];
  CHUTES.forEach((chutes, l) => chutes.forEach((c, k) => {
    // A drop chute has no cage.
    if (c.drop) return;
    const x = c.x + c.out * (CHUTE.edge + CHUTE.run + CAGE_OFF), z = c.z;
    const aisle = c.out > 0 ? Math.min(...AISLES.filter(a => a > x)) : Math.max(...AISLES.filter(a => a < x));
    const l1 = aisle - LANE, l2 = aisle + LANE, dI = Math.abs(l1 - x), dO = Math.abs(l2 - x);
    const [zin, zout] = z > CROSSING.split ? CROSSING.near : CROSSING.far;
    const ze = Math.max(-284, Math.min(8, z));
    const waitA = (SIDE + dI) + (dO + SIDE) + SHUFFLE, waitB = SHUFFLE + (SIDE + dI) + (dO + SIDE);
    const swap = 2 * (SIDE + dI) + (dO + SIDE) + SHUFFLE;
    const times = lands[l][k].sort((a, b) => a - b), n = times.length;
    const m = n ? Math.max(1, Math.round(FILL / n)) : 4, cycle = m * PERIOD;
    // The swap sits in the longest quiet gap of the chute.
    let t0 = hash(l, k, 17) * PERIOD;
    if (n) {
      let best = 0, wide = -1;
      times.forEach((t, i) => { const gap = (times[(i + 1) % n] - t + PERIOD) % PERIOD || PERIOD; if (gap > wide) { wide = gap; best = i; } });
      t0 = (times[best] + swap + 2) % PERIOD;
    }
    const offsets = times.map(t => (((t - t0) % PERIOD) + PERIOD) % PERIOD).sort((a, b) => a - b);
    list.push({ l, k, x, z, l1, l2, zin, zout, ze, xs: 0, zs: 0, dI, dO, inLen: 0, outLen: 0, n, m, cycle, t0, offsets, waitA, waitB, swap, lead: 0, lift: cycle - (SIDE + dI) - (dO + SIDE) - SHUFFLE });
  }));
  // Staging slots follow the chutes along the hall, so a trip stays short.
  [...list].sort((a, b) => a.z - b.z).forEach((s, rank) => {
    s.xs = YARD.x0 + (rank % YARD.rows) * YARD.gap;
    s.zs = YARD.z0 + Math.floor(rank / YARD.rows) * YARD.pitch;
  });
  for (const s of list) {
    s.inLen = s.dI + SIDE + Math.abs(s.zin - s.z - SIDE) + (YARD.in - s.l1) + Math.abs(s.ze - s.zin) + (YARD.stack - YARD.in);
    s.outLen = s.dO + SIDE + Math.abs(s.zout - s.z + SIDE) + (YARD.out - s.l2) + Math.abs(s.zs - s.zout) + (s.xs - YARD.out);
    s.lead = s.inLen + s.waitA;
  }
  return list;
}
export const STATIONS = stations();

export interface Place { x: number, z: number, shown: boolean }
export const at = (): Place => ({ x: 0, z: 0, shown: true });

// The point d metres from the cage spot, back along the way in.
export function wayIn(s: Station, d: number, out: Place): Place {
  out.shown = true; out.x = s.x; out.z = s.z;
  if (d <= s.dI) { out.x = s.x + Math.sign(s.l1 - s.x) * Math.max(0, d); return out; }
  out.x = s.l1;
  let e = d - s.dI;
  if (e <= SIDE) { out.z = s.z + e; return out; }
  e -= SIDE;
  const a1 = Math.abs(s.zin - s.z - SIDE);
  if (e <= a1) { out.z = s.z + SIDE + Math.sign(s.zin - s.z - SIDE) * e; return out; }
  e -= a1; out.z = s.zin;
  const a2 = YARD.in - s.l1;
  if (e <= a2) { out.x = s.l1 + e; return out; }
  e -= a2; out.x = YARD.in;
  const a3 = Math.abs(s.ze - s.zin);
  if (e <= a3) { out.z = s.zin + Math.sign(s.ze - s.zin) * e; return out; }
  e -= a3; out.z = s.ze;
  out.x = YARD.in + Math.min(e, YARD.stack - YARD.in);
  if (e > YARD.stack - YARD.in) out.shown = false;
  return out;
}
// The point d metres from the cage spot, along the way out. It ends in the staging slot.
export function wayOut(s: Station, d: number, out: Place): Place {
  out.shown = true; out.x = s.x; out.z = s.z;
  if (d <= s.dO) { out.x = s.x + Math.sign(s.l2 - s.x) * Math.max(0, d); return out; }
  out.x = s.l2;
  let e = d - s.dO;
  if (e <= SIDE) { out.z = s.z - e; return out; }
  e -= SIDE;
  const b1 = Math.abs(s.zout - s.z + SIDE);
  if (e <= b1) { out.z = s.z - SIDE + Math.sign(s.zout - s.z + SIDE) * e; return out; }
  e -= b1; out.z = s.zout;
  const b2 = YARD.out - s.l2;
  if (e <= b2) { out.x = s.l2 + e; return out; }
  e -= b2; out.x = YARD.out;
  const b3 = Math.abs(s.zs - s.zout);
  if (e <= b3) { out.z = s.zout + Math.sign(s.zs - s.zout) * e; return out; }
  e -= b3; out.z = s.zs;
  out.x = YARD.out + Math.min(e, s.xs - YARD.out);
  return out;
}

const wrap = (t: number, period: number, lead: number) => (((t + lead) % period) + period) % period - lead;
// The age of cage body b: zero when it comes to rest at its chute.
export const bodyAge = (s: Station, b: number, run: number) => wrap(run - s.t0 - b * s.cycle, 2 * s.cycle, s.lead);

// Where cage body b of a station is. Two bodies take turns at the chute.
export function bodyAt(s: Station, b: number, run: number, out: Place): Place {
  const t = bodyAge(s, b, run);
  if (t < 0) {
    const w = -t, reach = s.dI + SIDE;
    return wayIn(s, w <= reach ? w : w <= reach + s.waitA ? reach : w - s.waitA, out);
  }
  if (t < s.lift) { out.x = s.x; out.z = s.z; out.shown = true; return out; }
  const v = t - s.lift, reach = s.dO + SIDE;
  wayOut(s, v <= reach ? v : v <= reach + s.waitB ? reach : v - s.waitB, out);
  // A van takes the cage from staging.
  if (t > 2 * s.cycle - s.lead - PARK) out.shown = false;
  return out;
}
// The boxes in cage body b now.
export function stock(s: Station, b: number, run: number): number {
  const t = bodyAge(s, b, run);
  if (t < 0 || !s.n) return 0;
  const whole = Math.min(s.m, Math.floor(t / PERIOD)), part = t - whole * PERIOD;
  return whole >= s.m ? s.m * s.n : whole * s.n + s.offsets.filter(o => o <= part).length;
}
// The run offset at which box j of a cage comes to rest.
export const stockAt = (s: Station, j: number) => Math.floor(j / s.n) * PERIOD + s.offsets[j % s.n];

// The age of a station's tugger: zero when the fresh cage is in place.
export const tugAge = (s: Station, run: number) => wrap(run - s.t0, s.cycle, s.lead);
// Where the tugger is. It hides between jobs.
export function tugAt(s: Station, run: number, out: Place): Place {
  const u = tugAge(s, run), e1 = SIDE + s.dI, e2 = s.dO + SIDE;
  if (u < -s.swap) return wayIn(s, -u - s.waitA, out);
  if (u >= 0) { wayOut(s, u, out); if (u > s.outLen) out.shown = false; return out; }
  let p = u + s.swap;
  // To the full cage, out with it, back for the empty one, in with it.
  if (p < e1) return wayIn(s, e1 - p, out);
  p -= e1;
  if (p < e2) return wayOut(s, p, out);
  p -= e2;
  if (p < SHUFFLE) {
    out.shown = true;
    if (p < SIDE) { out.x = s.l2; out.z = s.z - SIDE + p; }
    else if (p < SIDE + 2 * LANE) { out.x = s.l2 + Math.sign(s.l1 - s.l2) * (p - SIDE); out.z = s.z; }
    else { out.x = s.l1; out.z = s.z + (p - SIDE - 2 * LANE); }
    return out;
  }
  return wayIn(s, e1 - (p - SHUFFLE), out);
}
