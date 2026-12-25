// The cranes' slots and moves. Each half of the hull has its own crane, door and pallets.
// Slot i is row r of bay b on level l: i = (l * BAYS + b) * ROWS + r. Row 0 blocks row 1 behind it.
// Pure: no three.js, no DOM.
import { goneAt, ELEVATOR, PAD, timeOf } from '../pace.ts';
import { BAYS, bayX, EACH, HOLD, HOME, levelY, ROW, ROWS, SLOTS } from './dims.ts';

export const NONE = -1;
/** A place for the crane, in metres. */
export interface Stop { x: number; y: number }
export const levelOf = (i: number) => Math.floor(i / (BAYS * ROWS));
export const bayOf = (i: number) => Math.floor(i / ROWS) % BAYS;
export const rowOf = (i: number) => i % ROWS;
/** The half that holds slot i: 0 on the left, 1 on the right. */
export const halfOf = (i: number) => +(bayOf(i) >= BAYS / 2);
export const stopOf = (i: number): Stop => ({ x: bayX(bayOf(i)), y: levelY(levelOf(i)) });
/** The crane's stop at the door of half c. */
export const doorStop = (c: number): Stop => ({ x: c ? HOME : -HOME, y: levelY(HOLD) });
/** The slot between slot i and the aisle, or -1. */
export const before = (i: number) => (rowOf(i) ? i - 1 : NONE);

/** A hull with its pallets, from a seed. A free slot at the back always has a free one in front. */
export function makeHull(seed: number): Int16Array {
  const slot = new Int16Array(SLOTS).fill(NONE);
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (const c of [0, 1]) {
    const own = [...slot.keys()].filter(i => halfOf(i) === c), front = own.filter(i => !rowOf(i));
    for (let i = front.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [front[i], front[j]] = [front[j], front[i]]; }
    const free = new Set([front[0] + 1, ...front.slice(0, own.length - EACH - 1)]);
    let p = c * EACH;
    for (const i of own) if (!free.has(i)) slot[i] = p++;
  }
  return slot;
}
/** The free slots of half c that its crane can fill now, with no hole left behind. */
export const places = (slot: Int16Array, c: number) => [...slot.keys()].filter(i => halfOf(i) === c && slot[i] === NONE && (rowOf(i) ? slot[i - 1] === NONE : slot[i + 1] !== NONE));

/** Speeds and pulls in metres and seconds: the crane along the aisle, its lift, a pallet, and a crane that keeps the balance. pause: the rest between steps. wait: the time for a second tap. */
export const PACE = { run: 1.8, tug: 0.5, lift: ELEVATOR.speed, pull: ELEVATOR.pull, slide: PAD.speed, shove: PAD.pull, poise: 1.6, pause: 0.5, wait: 0.9 };
/** The seconds of a move with a pallet. The slower of the run and the lift counts. */
export const goTime = (a: Stop, b: Stop) => Math.max(timeOf(Math.abs(b.x - a.x), PACE.run, PACE.tug), timeOf(Math.abs(b.y - a.y), PACE.lift, PACE.pull));
const deep = (i: number) => -ROW[rowOf(i)];
export const slideTime = (i: number) => timeOf(deep(i), PACE.slide, PACE.shove);
const share = (d: number, v: number, a: number, t: number) => (d ? goneAt(d, v, a, t) / d : 1);
/** The crane's place at time t of a move that takes own seconds. The rows can change the pace, so the move's own time counts. */
export function goAt(a: Stop, b: Stop, t: number, own: number): Stop {
  const most = goTime(a, b), u = own ? t / own * most : most;
  return { x: a.x + (b.x - a.x) * share(Math.abs(b.x - a.x), PACE.run, PACE.tug, u), y: a.y + (b.y - a.y) * share(Math.abs(b.y - a.y), PACE.lift, PACE.pull, u) };
}
/** A pallet's place across the hull at time t of its slide from slot i to the aisle. */
export const slideAt = (i: number, t: number, own: number) => -deep(i) * (1 - share(deep(i), PACE.slide, PACE.shove, t / own * slideTime(i)));
/** Moves a crane that keeps the balance towards x, at a soft speed. It changes w. */
export function follow(w: { x: number; v: number }, x: number, dt: number) {
  const left = x - w.x, want = Math.sign(left) * Math.min(PACE.poise, Math.sqrt(2 * PACE.tug * 0.7 * Math.abs(left))), by = PACE.tug * dt;
  w.v += Math.max(-by, Math.min(by, want - w.v));
  w.x += w.v * dt;
  if (Math.abs(x - w.x) < 0.004 && Math.abs(w.v) < 0.03) { w.x = x; w.v = 0; }
}
