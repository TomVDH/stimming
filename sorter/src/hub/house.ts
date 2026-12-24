// A box the size of a house comes down in front of the core.
// Every belt stops, and the bridge there opens to let it pass.
// Pure: the timetable, the pose and the camera.
import { KINDS } from './goods.ts';
import { curve, smooth } from './fall.ts';
import { ALL, BRIDGES, DRAW, isDraw, lengthOf } from './mega.ts';

type V = [number, number, number];
const KIND = 1, SCALE = 56, SIZE = KINDS[KIND];
// The narrow end faces the hall, so x takes the depth.
export const HOUSE = {
  kind: KIND, scale: SCALE, x: 0, z: -385,
  half: [SIZE.d * SCALE / 2, SIZE.h * SCALE / 2, SIZE.w * SCALE / 2] as V,
  // Seconds: the first box, between two, and between two in its own view.
  first: 260, every: 420, rest: 12,
};
const TALL = 2 * HOUSE.half[1];
/** The height of the bridge's belts. */
export const DECK_Y = BRIDGES.find(b => b.z === DRAW.z)!.y;
/** The pit and the housing under the roof, as half sizes. */
export const PIT = { x: 12.4, z: 14.4, deep: 64 };
export const HEAD = { x: 13.2, z: 13.8, low: 170, high: 189.8 };
/** The four cables, from the middle of the box. */
export const CABLE = { x: HOUSE.half[0] + 0.62, z: HOUSE.half[2] + 0.58 };

// --- The way down ---
// The height is that of the box's underside.
const TOP = 171.6, LOW = -46, FAST = 3.4, SLOW = 2.2, PULL = 0.6, STEP = 0.05;
// The box is over the open leaves, then below the truss.
const OVER = DECK_Y + 15.4, UNDER = DECK_Y - 6.6 - TALL;
// It eases off the housing, and it goes slowly through the bridge.
function paceAt(y: number) {
  const pass = smooth((OVER + 16 - y) / 14) * (1 - smooth((UNDER + 3 - y) / 12));
  return Math.min(FAST + (SLOW - FAST) * pass, 0.1 + Math.sqrt(2 * PULL * Math.max(0, TOP - y)), 0.1 + Math.sqrt(2 * PULL * Math.max(0, y - LOW)));
}
const WAY = [TOP];
while (WAY[WAY.length - 1] > LOW) WAY.push(Math.max(LOW, WAY[WAY.length - 1] - paceAt(WAY[WAY.length - 1]) * STEP));
const timeOf = (y: number) => WAY.findIndex(v => v <= y) * STEP;

// --- The timetable ---
// Second zero is the moment at which every belt stands still.
const OPEN = { at: 0.8, long: 8 }, WIDE = 1.53, BRAKE = 5;
/** The seconds from the housing to second zero. */
export const PRE = timeOf(OVER) - OPEN.at - OPEN.long - 0.4;
export const SHUT = timeOf(UNDER) - PRE + 0.4;
/** The belts start again. */
export const GO = SHUT + OPEN.long + 0.5;
/** The box rests in the pit, and the climbers go back up. */
export const FREE = WAY.length * STEP - PRE + 1;
// The first second that a new view shows.
const LEAD = 18;
const RISE = { speed: 6, ease: 4 };
export const END = FREE + (TOP - LOW) / RISE.speed + RISE.ease + 1;
/** The camera stays until the box is under the floor. */
export const STAY = timeOf(-TALL - 3) - PRE + 2;

/** The height of the box's underside at second t. */
export function boxAt(t: number) {
  const k = Math.min(WAY.length - 1, Math.max(0, (t + PRE) / STEP)), i = Math.min(WAY.length - 2, Math.floor(k));
  return WAY[i] + (WAY[i + 1] - WAY[i]) * (k - i);
}
/** The height of the climbers, which go back up without the box. */
export function climbAt(t: number) {
  if (t <= FREE) return boxAt(t);
  const { speed, ease } = RISE, s = t - FREE, long = (TOP - LOW) / speed + ease, u = Math.min(s, long);
  const up = u < ease ? speed * u * u / (2 * ease) : u > long - ease ? TOP - LOW - speed * (long - u) ** 2 / (2 * ease) : speed * (u - ease / 2);
  return LOW + up;
}
/** The angle of the two leaves of the bridge. */
export const leafAt = (t: number) => WIDE * (smooth((t - OPEN.at) / OPEN.long) - smooth((t - SHUT) / OPEN.long));

// --- The event ---
// Each half length brings a bare stretch to the middle.
const TURN = lengthOf(ALL.find(isDraw)!) / 2;
export const house = { phase: 'idle' as 'idle' | 'on', t: -PRE, wait: HOUSE.first, stop: 0, still: false, rate: 1, trip: 0 };
/** True while a camera that runs by itself shows the box. */
export const housing = () => house.phase === 'on' && house.t < STAY;
/** Asks for the next box; a new view gets it at once. */
export const askHouse = (now: boolean) => { if (house.phase === 'idle') house.wait = Math.min(house.wait, now ? 0 : HOUSE.rest); };
/** Keeps the next box some seconds away. */
export const holdHouse = (s: number) => { house.wait = Math.max(house.wait, s); };
export const resetHouse = () => { Object.assign(house, { phase: 'idle', t: -PRE, wait: HOUSE.first, still: false, rate: 1 }); };

// The belts lose their speed evenly in the last metres before the stop.
const brakeWay = (speed: number) => speed * BRAKE / 2;
/** The seconds until belts with this many metres left stand still. */
export function timeLeft(left: number, speed: number) {
  const way = brakeWay(speed);
  return left > way ? (left - way) / speed + BRAKE : BRAKE * Math.sqrt(Math.max(0, left) / way);
}
// The metres that are left after dt more seconds.
function leftAfter(left: number, speed: number, dt: number) {
  return wayAt(Math.max(0, timeLeft(left, speed) - dt), speed);
}
// The metres that the belts still move, t seconds before the stop.
const wayAt = (t: number, speed: number) => t > BRAKE ? brakeWay(speed) + (t - BRAKE) * speed : brakeWay(speed) * (t / BRAKE) ** 2;
// Starts the event, and gives the metres that the belts skip.
function plan(belt: number, speed: number, cut: boolean) {
  // A cut hides the skip, so the box keeps its full speed.
  const lead = cut ? LEAD : PRE, stop = Math.ceil((belt + wayAt(lead, speed)) / TURN) * TURN;
  const skip = cut ? stop - wayAt(lead, speed) - belt : 0, time = timeLeft(stop - belt - skip, speed);
  Object.assign(house, { phase: 'on', t: -lead, stop, still: false, rate: Math.min(1, lead / time), trip: house.trip + 1 });
  return skip;
}
/** Moves on by dt seconds, and gives the metres that the belts move.
 * free: it may start now.
 * cut: the picture changes when it starts. */
export function stepHouse(dt: number, belt: number, speed: number, free: boolean, cut: boolean): number {
  if (house.phase === 'idle') {
    house.wait -= dt;
    if (house.wait > 0 || !free) return speed * dt;
    const skip = plan(belt, speed, cut);
    if (skip > 0) return skip;
  }
  if (!house.still) {
    const left = leftAfter(house.stop - belt, speed, dt), time = timeLeft(left, speed);
    // A change of pace changes the speed of the box.
    const want = time > 0 ? Math.min(1, Math.max(0.1, -house.t / time)) : 1;
    house.rate += (want - house.rate) * Math.min(1, 2 * dt);
    house.t = Math.min(house.t + dt * house.rate, time > 0 ? -0.001 : Infinity);
    house.still = left < 1e-6;
    return house.stop - belt - (house.still ? 0 : left);
  }
  house.t += dt;
  const move = speed * dt * smooth((house.t - GO) / BRAKE);
  if (house.t > END) Object.assign(house, { phase: 'idle', t: -PRE, wait: HOUSE.every, still: false, rate: 1 });
  return move;
}
/** Goes to one second, and gives the belt metres that fit it. */
export function seekHouse(t: number, belt: number, speed: number): number {
  if (house.phase === 'idle') { house.stop = Math.ceil(belt / TURN + 1) * TURN; house.trip++; }
  Object.assign(house, { phase: 'on', t, still: t >= 0, rate: 1 });
  if (t < 0) return house.stop - wayAt(-t, speed);
  const s = Math.max(0, t - GO), u = Math.min(1, s / BRAKE);
  return house.stop + speed * (BRAKE * (u ** 3 - u ** 4 / 2) + Math.max(0, s - BRAKE));
}

// --- The camera ---
// Second, eye, aim: far off, near the bridge, then over the pit.
const PATH: [number, V, V][] = [
  [-PRE, [46, 76, -254], [4, 126, -392]],
  [0, [40, 72, -288], [1, 85, -390]],
  [SHUT - 8, [32, 68, -314], [0, 58, -386]],
  [SHUT + 6, [29, 54, -322], [0, 30, -386]],
  [STAY, [27, 40, -328], [0, 4, -386]],
  [END, [46, 76, -254], [4, 126, -392]],
];
// The speed at a key point is zero at both ends.
const slope = (i: number, part: 1 | 2, a: number) => i <= 0 || i >= PATH.length - 1 ? 0 : (PATH[i + 1][part][a] - PATH[i - 1][part][a]) / (PATH[i + 1][0] - PATH[i - 1][0]);
/** Sets the eye and its aim; a calm eye stands still. */
export function houseEye(calm: boolean, eye: V, look: V) {
  const t = calm ? SHUT - 14 : Math.min(END, Math.max(-PRE, house.t));
  let i = 0;
  while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++;
  const [from] = PATH[i], long = PATH[i + 1][0] - from;
  for (let a = 0; a < 3; a++) {
    eye[a] = curve(t - from, long, PATH[i][1][a], slope(i, 1, a), PATH[i + 1][1][a], slope(i + 1, 1, a));
    look[a] = curve(t - from, long, PATH[i][2][a], slope(i, 2, a), PATH[i + 1][2][a], slope(i + 1, 2, a));
  }
}
