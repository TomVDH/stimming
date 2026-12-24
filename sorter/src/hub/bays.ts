// The van lane: bays, the vans' timetable and the way a cage takes into a van.
// This file has no drawing code. cages.ts repeats wayLoad in its vertex shader.
import { PERIOD, hash } from './flow.ts';

// A van, from the middle of its rear axle on the floor. It faces along its yaw.
export const VAN = { wide: 2.3, long: 5.4, tail: 1.1, base: 3.2, box: 3.5, floor: 0.6 };
// Each bay sits between two columns, so the pitch divides the 24 m frame.
export const BAY = {
  count: 62, pitch: 4.8, z0: 15.6, lean: Math.PI / 3,
  // Staging lanes, the apron, and the point where a cage turns to the van.
  lanes: 4, lane: 1.2, stage: 52.4, apron: 53.5, turn: 57.2,
  // Metres along the bay's axis: the ramp's foot, its top, the van's tail.
  foot: 1.6, top: 4.9, tail: 5,
};
// The two lanes at the wall: a van turns in one and drives in the other.
export const ROAD = { turn: 68.4, drive: 72.6, in: -366, out: 66, gate: -338, merge: 14, r: 6.2 };
export const bayZ = (b: number) => BAY.z0 - BAY.pitch * b;
export const laneZ = (b: number, j: number) => bayZ(b) + (j - (BAY.lanes - 1) / 2) * BAY.lane;

const SIN = Math.sin(BAY.lean), COS = Math.cos(BAY.lean);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const wrap = (t: number, period: number, lead: number) => (((t + lead) % period) + period) % period - lead;

// --- The way from a staging lane into the van ---
// Two cages stand side by side in a van, two deep. The first two go deep.
export const SEAT = { side: 0.55, deep: [1.9, 1.9, 0.78, 0.78].map(v => BAY.tail + v) };
export const sideOf = (j: number) => (j % 2 ? 1 : -1) * SEAT.side;
// A loaded tugger drives slower than a belt.
export const LOAD_SPEED = 0.6;
export interface Way { x: number, y: number, z: number, yaw: number, shown: boolean }
export const way = (): Way => ({ x: 0, y: 0, z: 0, yaw: 0, shown: true });
// The straight parts of the way: to the apron, to the bay's middle, to the turn, to the seat.
export function loadLengths(j: number) {
  const side = sideOf(j), from = side * SIN / COS;
  const cross = Math.abs((j - (BAY.lanes - 1) / 2) * BAY.lane), over = BAY.turn + side / COS - BAY.apron;
  return { out: BAY.apron - BAY.stage, cross, over, from, seat: SEAT.deep[j] - from, all: BAY.apron - BAY.stage + cross + over + SEAT.deep[j] - from };
}
export function wayLoad(b: number, j: number, d: number, out: Way): Way {
  const n = loadLengths(j), z = laneZ(b, j), zb = bayZ(b), side = sideOf(j);
  const turnAt = n.out + n.cross + n.over;
  out.y = 0; out.yaw = BAY.lean * smooth((d - turnAt + 0.7) / 1.4); out.shown = true;
  d = Math.min(n.all, Math.max(0, d));
  if (d <= n.out) { out.x = BAY.stage + d; out.z = z; return out; }
  d -= n.out; out.x = BAY.apron;
  if (d <= n.cross) { out.z = z + Math.sign(zb - z) * d; return out; }
  d -= n.cross; out.z = zb;
  if (d <= n.over) { out.x += d; return out; }
  const q = n.from + d - n.over;
  out.x = BAY.turn + q * SIN + side * COS;
  out.z = zb + q * COS - side * SIN;
  out.y = VAN.floor * clamp((q - BAY.foot) / (BAY.top - BAY.foot));
  return out;
}

// --- The vans' road ---
// Lane metres for each run metre.
export const V = 1.6;
const ARC = ROAD.r * BAY.lean, AXLE = BAY.tail + VAN.tail;
// The straight pull out of the bay, before the turn into the lane.
export const PULL = (ROAD.turn - ROAD.r * (1 - COS) - BAY.turn - AXLE * SIN) / SIN;
const joinZ = (b: number) => bayZ(b) + (AXLE + PULL) * COS + ROAD.r * SIN;
// A van leaves at full speed after this distance, and brakes over this distance.
const RUNUP = PULL + ARC + 2, BRAKE = 14, OVERRUN = 1;
const T_UP = 2 * RUNUP / V, T_BRAKE = 2 * BRAKE / V, T_STOP = 2;
const BACK = OVERRUN + ARC + PULL, T_BACK = BACK / 0.5;
// The gap in the lane between two vans' places.
const PLACE = V * PERIOD / BAY.count;
// Neighbour bays leave far apart in time.
export const ORDER = 23;
// A bay stays empty this long. Then an arriving van drives between two that leave.
const EMPTY_FOR = T_BACK + T_STOP + T_BRAKE + T_UP - (BRAKE + 1) / V + 4.5 * PLACE / V;
// The run at which the van of bay b starts to leave.
export const LEAVES = Array.from({ length: BAY.count }, (_, b) => {
  const t = (joinZ(b) + ((b * ORDER) % BAY.count) * PLACE) / V;
  return ((t % PERIOD) + PERIOD) % PERIOD;
});
// Run metres before a van leaves: it docks, its doors open and close, each cage starts to load.
export const DOCKED = PERIOD - EMPTY_FOR;
export const DOORS_OPEN = { from: DOCKED - 2, to: DOCKED - 10 };
export const DOORS_SHUT = { from: 14, to: 6 };
export const LOAD_AT = [0, 1, 2, 3].map(j => 62 + (BAY.lanes - 1 - j) * 200);
// The stock of a shut van hides at this time.
export const HIDE_AT = 5;

export interface VanPose extends Way { door: number, steer: number, roll: number, speed: number, brake: boolean }
export const vanPose = (): VanPose => ({ x: 0, y: 0, z: 0, yaw: 0, shown: true, door: 0, steer: 0, roll: 0, speed: 0, brake: false });

// Changes lane over u of the merge, from x0 to x1.
function merge(x0: number, x1: number, z0: number, u: number, out: VanPose) {
  const k = clamp(u / ROAD.merge), h = x1 - x0, bend = h * (6 - 12 * k) / ROAD.merge ** 2;
  out.x = x0 + h * smooth(k); out.z = z0 + u;
  out.yaw = Math.atan(h * 6 * k * (1 - k) / ROAD.merge);
  out.steer = Math.atan(VAN.base * bend) * clamp(k * 6) * clamp((1 - k) * 6);
}
// The point s metres along the way out of bay b. A van backs in on the same way.
function wayFromBay(b: number, s: number, out: VanPose) {
  const zb = bayZ(b), x0 = BAY.turn + AXLE * SIN, z0 = zb + AXLE * COS;
  out.yaw = BAY.lean; out.steer = 0;
  if (s <= PULL) { out.x = x0 + s * SIN; out.z = z0 + s * COS; return; }
  s -= PULL;
  if (s <= ARC) {
    out.yaw = BAY.lean - s / ROAD.r;
    out.x = x0 + PULL * SIN + ROAD.r * (Math.cos(out.yaw) - COS);
    out.z = z0 + PULL * COS + ROAD.r * (SIN - Math.sin(out.yaw));
    out.steer = -Math.atan(VAN.base / ROAD.r) * clamp(s) * clamp(ARC - s);
    return;
  }
  s -= ARC;
  out.yaw = 0; out.x = ROAD.turn; out.z = joinZ(b) + s;
  if (s > 2) merge(ROAD.turn, ROAD.drive, joinZ(b) + 2, s - 2, out);
}
const vanLead = (b: number) => DOCKED + T_BACK + T_STOP + T_BRAKE + (joinZ(b) + OVERRUN - BRAKE - ROAD.in) / V;

// Two vans take turns at each bay. The age is zero when a van starts to leave.
export const vanAge = (b: number, v: number, run: number) => wrap(run - LEAVES[b] - v * PERIOD, 2 * PERIOD, vanLead(b));
export function vanAt(b: number, v: number, run: number, out: VanPose): VanPose {
  const t = vanAge(b, v, run);
  out.shown = true; out.y = 0; out.door = 0; out.brake = false; out.steer = 0;
  if (t >= 0) {
    // It pulls out, speeds up, changes lane and drives to the near gate.
    const s = t < T_UP ? V * t * t / (2 * T_UP) : RUNUP + V * (t - T_UP);
    wayFromBay(b, s, out);
    out.roll = s; out.speed = V * Math.min(1, t / T_UP);
    if (out.z > ROAD.out) out.shown = false;
    return out;
  }
  const w = -t;
  if (w <= DOCKED) {
    wayFromBay(b, 0, out);
    out.roll = 0; out.speed = 0;
    out.door = Math.min(smooth((DOORS_OPEN.from - w) / (DOORS_OPEN.from - DOORS_OPEN.to)), smooth((w - DOORS_SHUT.to) / (DOORS_SHUT.from - DOORS_SHUT.to)));
    return out;
  }
  if (w <= DOCKED + T_BACK) {
    const k = (w - DOCKED) / T_BACK, s = BACK * smooth(k);
    wayFromBay(b, s, out);
    out.roll = s; out.speed = -BACK * 6 * k * (1 - k) / T_BACK;
    return out;
  }
  const u = w - DOCKED - T_BACK, stop = joinZ(b) + OVERRUN;
  out.x = ROAD.turn; out.z = stop; out.yaw = 0; out.roll = BACK; out.speed = 0; out.brake = true;
  if (u <= T_STOP) return out;
  // The metres still to drive to the stop.
  const e = u - T_STOP, left = e < T_BRAKE ? V * e * e / (2 * T_BRAKE) : BRAKE + V * (e - T_BRAKE);
  out.speed = V * Math.min(1, e / T_BRAKE); out.brake = e < T_BRAKE; out.roll = BACK - left;
  out.z = stop - left;
  if (left > 6) {
    const u1 = ROAD.merge + 6 - left;
    if (u1 > 0) merge(ROAD.drive, ROAD.turn, stop - 6 - ROAD.merge, u1, out); else out.x = ROAD.drive;
  }
  if (out.z < ROAD.in) out.shown = false;
  return out;
}

// Which cages a staging lane sends: a cage loads in these periods of every m.
export interface Queue { m: number, on: boolean[] }
export const QUEUES: Queue[][] = Array.from({ length: BAY.count }, () => Array.from({ length: BAY.lanes }, () => ({ m: 1, on: [false] })));
// The number of the period that ends when the van of bay b leaves.
export const roundOf = (b: number, run: number) => Math.floor((run - LEAVES[b]) / PERIOD) + 1;
export const loads = (b: number, j: number, round: number) => { const q = QUEUES[b][j]; return q.on[((round % q.m) + q.m) % q.m]; };

// The loader of bay b: one tugger that takes each staged cage up the ramp.
export function loaderAt(b: number, run: number, out: Way): Way {
  const round = roundOf(b, run), w = LEAVES[b] + round * PERIOD - run;
  // It waits under the next cage it must load.
  let last = 0;
  for (let j = 0; j < BAY.lanes; j++) {
    if (!loads(b, j, round)) continue;
    const t = LOAD_AT[j] - w, trip = loadLengths(j).all / LOAD_SPEED;
    if (t < 0) return slide(b, last, j, LOAD_AT[j] - w + 60, out);
    if (t < 2 * trip) return wayLoad(b, j, LOAD_SPEED * (t < trip ? t : 2 * trip - t), out);
    last = j;
  }
  return slide(b, last, 0, 8 - w, out);
}
// It passes under the staged cages, from lane i to lane j.
function slide(b: number, i: number, j: number, t: number, out: Way): Way {
  out.x = BAY.stage; out.y = 0; out.yaw = 0; out.shown = true;
  out.z = laneZ(b, i) + (laneZ(b, j) - laneZ(b, i)) * smooth(t / 8);
  return out;
}
// The paint of a van: three quiet tones.
export const toneOf = (b: number, v: number) => { const h = hash(b, v, 41); return h < 0.62 ? 0 : h < 0.85 ? 1 : 2; };
