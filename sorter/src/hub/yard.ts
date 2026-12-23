// Cages, tuggers and staging, with no drawing code.
// cages.ts runs the same paths in its vertex shader.
import {
  CARRIERS, CHUTE, CHUTES, DROP, LOOPS, PERIOD, TURNS, hash, parcel,
} from './flow.ts';
import { BAY, HIDE_AT, LEAVES, LOAD_AT, LOAD_SPEED, QUEUES, laneZ, wayLoad, type Way } from './bays.ts';

// A cage fills at its chute. A tugger brings an empty one, shuffles the two, and takes the full one out.

// The aisles between the cage rows; each has two lanes.
export const AISLES = [-37, -24, -11, 2, 15, 28, 41];
export const LANE = 0.6;
// Cross aisles at both ends: the way in, then the way out.
export const CROSSING = { near: [22, 26], far: [-302, -306], split: -140 };
// The right side: a lane in, a lane out, the row of empties. bays.ts has the staging lanes.
export const YARD = { in: 46, out: 50, stack: 47.3 };
// A waiting cage stands this far along the aisle from its chute.
export const SIDE = 1.4;
export const SHUFFLE = 2 * SIDE + 2 * LANE;
// A cage body is free this many run metres before it is due back.
export const PARK = 40;
// The boxes a cage aims to hold; its real count follows its chute.
export const FILL = 12;
// The floor distance from a chute's foot to the middle of its cage.
export const CAGE_OFF = 0.62;

export interface Station {
  l: number, k: number,
  // The cage spot, the two lanes, the cross aisles, the empties spot, the staging lane.
  x: number, z: number, l1: number, l2: number, zin: number, zout: number, ze: number, zs: number,
  // The van bay, and the lane's number there.
  bay: number, lane: number,
  dI: number, dO: number, inLen: number, outLen: number,
  // Arrivals a period, periods a cycle, the swap instant, and each arrival after it.
  n: number, m: number, cycle: number, t0: number, offsets: number[],
  // The box of each arrival: its carrier times TURNS, plus its turn.
  boxes: number[],
  // Run metres: a cage waits, the whole swap, the lead of an empty cage, the lift of a full one.
  waitA: number, waitB: number, swap: number, lead: number, lift: number,
  // The run metres its swap may move, and the body's age when it loads and when its van is shut.
  room: number, depart: number, hide: number,
}
// Chutes that no box takes. Each keeps one empty cage.
export const IDLE: { x: number, z: number, out: 1 | -1 }[] = [];

const mod = (v: number, by: number) => ((v % by) + by) % by;
// Moves the swap in its quiet gap, so the cage waits long in staging but leaves on time.
function timeSwap(s: Station, turn: number) {
  const load = LEAVES[s.bay] - LOAD_AT[s.lane], ride = LOAD_AT[s.lane] - HIDE_AT;
  const wait = (t0: number) => mod(load - t0 - s.outLen, PERIOD);
  // The longest wait that brings the body back in time.
  const most = Math.min(PERIOD - 14, s.cycle - s.lead - s.outLen - ride - PARK), least = 4;
  const goal = Math.min(most, (0.6 + 0.38 * hash(s.l, s.k, 17)) * PERIOD);
  // A later swap makes the wait shorter.
  let move = mod(wait(s.t0) - goal, PERIOD);
  if (move > s.room) {
    // Take the longest good wait that the gap allows.
    move = 0;
    if (wait(s.t0) > most) move = Math.min(s.room, wait(s.t0) - most);
    if (wait(s.t0 + move) < least) move = Math.min(s.room, move + 24);
  }
  s.t0 += move;
  const w = wait(s.t0);
  s.depart = s.cycle + s.outLen + w; s.hide = s.depart + ride;
  const order = s.offsets.map((t, i) => ({ t: mod(t - s.t0, PERIOD), box: s.boxes[i] })).sort((a, b) => a.t - b.t);
  s.offsets = order.map(o => o.t); s.boxes = order.map(o => o.box);
  // The cage takes its turn among the cages of its lane.
  const round = Math.round((s.t0 + s.outLen + w - load) / PERIOD);
  s.t0 = mod(s.t0, PERIOD) + PERIOD * mod(turn - round + Math.floor(s.t0 / PERIOD), s.m);
}

function stations(): Station[] {
  // When each box comes to rest, by chute.
  const lands: { t: number, box: number }[][][] = CHUTES.map(list => list.map(() => []));
  for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
    const p = parcel(l, c, turn);
    if (p.chute >= 0) lands[l][p.chute].push({ t: mod(p.start + p.ride + DROP, PERIOD), box: c * TURNS + turn });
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
    const landed = lands[l][k].sort((a, b) => a.t - b.t), times = landed.map(a => a.t), n = times.length;
    if (!n) { IDLE.push({ x, z, out: c.out }); return; }
    const m = Math.max(2, Math.round(FILL / n)), cycle = m * PERIOD;
    // The swap sits in the longest quiet gap of the chute.
    let best = 0, wide = -1;
    times.forEach((t, i) => { const gap = (times[(i + 1) % n] - t + PERIOD) % PERIOD || PERIOD; if (gap > wide) { wide = gap; best = i; } });
    const t0 = (times[best] + swap + 2) % PERIOD;
    list.push({
      l, k, x, z, l1, l2, zin, zout, ze, zs: 0, bay: 0, lane: 0, dI, dO, inLen: 0, outLen: 0, n, m, cycle, t0, offsets: times, boxes: landed.map(a => a.box),
      waitA, waitB, swap, lead: 0, lift: cycle - (SIDE + dI) - (dO + SIDE) - SHUFFLE, room: wide - swap - 6, depart: 0, hide: 0,
    });
  }));
  // Cages with one cycle share a staging lane, and take turns there.
  const queues: Station[][] = [];
  for (const m of new Set(list.map(s => s.m))) {
    const same = list.filter(s => s.m === m).sort((a, b) => b.z - a.z);
    for (let i = 0; i < same.length; i += m) queues.push(same.slice(i, i + m));
  }
  // The lanes follow the chutes along the hall, so a trip stays short.
  const mean = (q: Station[]) => q.reduce((sum, s) => sum + s.z, 0) / q.length;
  const slots = BAY.count * BAY.lanes;
  queues.sort((a, b) => mean(b) - mean(a)).forEach((queue, rank) => {
    const slot = Math.floor(rank * slots / queues.length), bay = Math.floor(slot / BAY.lanes), lane = slot % BAY.lanes;
    QUEUES[bay][lane] = { m: queue[0].m, on: Array.from({ length: queue[0].m }, (_, i) => i < queue.length) };
    queue.forEach((s, turn) => {
      s.bay = bay; s.lane = lane; s.zs = laneZ(bay, lane);
      s.inLen = s.dI + SIDE + Math.abs(s.zin - s.z - SIDE) + (YARD.in - s.l1) + Math.abs(s.ze - s.zin) + (YARD.stack - YARD.in);
      s.outLen = s.dO + SIDE + Math.abs(s.zout - s.z + SIDE) + (YARD.out - s.l2) + Math.abs(s.zs - s.zout) + (BAY.stage - YARD.out);
      s.lead = s.inLen + s.waitA;
      timeSwap(s, turn);
    });
  });
  return list;
}
export const STATIONS = stations();

export type Place = Way;
export { way as at } from './bays.ts';

// The point d metres from the cage spot, back along the way in.
export function wayIn(s: Station, d: number, out: Place): Place {
  out.shown = true; out.x = s.x; out.z = s.z; out.y = 0; out.yaw = 0;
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
// The point d metres from the cage spot, along the way out. It ends in the staging lane.
export function wayOut(s: Station, d: number, out: Place): Place {
  out.shown = true; out.x = s.x; out.z = s.z; out.y = 0; out.yaw = 0;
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
  out.x = YARD.out + Math.min(e, BAY.stage - YARD.out);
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
  if (t < s.lift) { out.x = s.x; out.z = s.z; out.y = 0; out.yaw = 0; out.shown = true; return out; }
  if (t > s.depart) {
    // The loader takes it up the ramp. The shut doors hide it.
    wayLoad(s.bay, s.lane, LOAD_SPEED * (t - s.depart), out);
    out.shown = t < s.hide;
    return out;
  }
  const v = t - s.lift, reach = s.dO + SIDE;
  wayOut(s, v <= reach ? v : v <= reach + s.waitB ? reach : v - s.waitB, out);
  return out;
}
// The boxes in cage body b now.
export function stock(s: Station, b: number, run: number): number {
  const t = bodyAge(s, b, run);
  if (t < 0) return 0;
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
