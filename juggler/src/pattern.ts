// The juggling pattern: beats, throws, catches and the break. Pure; no three.js.
import { stepDrop } from './drop.ts';

export const G = 9.81;
// Seconds a hand holds a ball before the throw.
export const DWELL = 0.28;
// The least seconds an empty hand needs between throws.
export const EMPTY_MIN = 0.12;
// Throw height in metres: least, start and most.
export const H_MIN = 0.2;
export const H_START = 0.7;
export const H_MAX = 3;
export const N_START = 3;
export const N_MAX = 12;
// A throw that lands farther off than this is a drop.
export const REACH = 0.16;
// Hands release near the middle and catch outside.
export const IN_X = 0.12;
export const OUT_X = 0.34;
export const HAND_Y = 1.05;
export const BALL_R = 0.06;
// Seconds a crowded pattern holds before the throws collide.
export const STRAIN = 0.9;
// Seconds the balls lie loose before a restart.
export const LOOSE = 3.5;

export const flightTime = (h: number) => 2 * Math.sqrt(2 * h / G);
export const heightFor = (f: number) => G * f * f / 8;
// Shannon: (F + D) H = (V + D) N, with H = 2 hands.
export const emptyTime = (n: number, h: number) => 2 * (flightTime(h) + DWELL) / n - DWELL;
export const neededHeight = (n: number) => heightFor(Math.max(0, n * (DWELL + EMPTY_MIN) / 2 - DWELL));
// The spread of a landing grows with the square of the height.
export const throwError = (h: number) => 0.017 * h * h;
export const beatTime = (n: number, h: number) => (flightTime(h) + DWELL) / n;

export type Hand = 0 | 1;
export const side = (hand: Hand) => hand === 0 ? -1 : 1;

export interface Ball {
  id: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  // The beat at which the ball is thrown next.
  due: number;
  // In a hand, or in the air toward that hand.
  held: boolean;
  hand: Hand;
  // Throw time, catch time and arc height of the last flight.
  t0: number; t1: number; peak: number;
  // Start x of the flight, and the catch point.
  fx: number; cx: number; cz: number;
  miss: boolean;
  born: number;
}

export interface Sim {
  t: number;
  h: number;
  balls: Ball[];
  // The next beat's number and time.
  beat: number;
  next: number;
  lastThrow: [number, number];
  mode: 'juggle' | 'loose';
  // Seconds in a crowded pattern, or seconds since the break.
  strain: number;
  loose: number;
  nextId: number;
  rnd: () => number;
}

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSim(rnd: () => number = Math.random): Sim {
  const sim: Sim = { t: 0, h: H_START, balls: [], beat: 0, next: 0, lastThrow: [-1, -1], mode: 'juggle', strain: 0, loose: 0, nextId: 0, rnd };
  restart(sim);
  return sim;
}

// A fresh pattern of three balls in the hands.
export function restart(sim: Sim) {
  sim.balls = [];
  sim.mode = 'juggle';
  sim.strain = 0;
  sim.loose = 0;
  sim.beat = 0;
  sim.next = sim.t + 0.5;
  sim.lastThrow = [sim.t - 1, sim.t - 1];
  for (let i = 0; i < N_START; i++) addBall(sim);
}

const taken = (sim: Sim, beat: number, self?: Ball) => sim.balls.some(b => b !== self && b.due === beat);

// The new ball waits in a hand for the first free beat.
export function addBall(sim: Sim): boolean {
  if (sim.mode !== 'juggle' || sim.balls.length >= N_MAX) return false;
  let due = sim.beat;
  while (taken(sim, due)) due++;
  const hand = (due % 2) as Hand;
  const x = side(hand) * OUT_X;
  sim.balls.push({
    id: sim.nextId++, x, y: HAND_Y + BALL_R, z: 0, vx: 0, vy: 0, vz: 0,
    due, held: true, hand, t0: sim.t, t1: sim.t - DWELL, peak: 0, fx: x, cx: x, cz: 0, miss: false, born: sim.t,
  });
  return true;
}

export function setHeight(sim: Sim, h: number) {
  sim.h = Math.min(H_MAX, Math.max(H_MIN, h));
}

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

function throwBall(sim: Sim, b: Ball, at: number) {
  const n = sim.balls.length, tau = beatTime(n, sim.h);
  const from = (sim.beat % 2) as Hand;
  let due = sim.beat + n;
  while (taken(sim, due, b)) due++;
  const flight = Math.max(0.12, (due - sim.beat) * tau - DWELL);
  const err = throwError(sim.h);
  const ex = gauss(sim.rnd) * err, ez = gauss(sim.rnd) * err * 0.6;
  b.due = due;
  b.hand = (due % 2) as Hand;
  b.held = false;
  b.t0 = at;
  b.t1 = at + flight;
  b.peak = heightFor(flight);
  b.fx = side(from) * IN_X;
  b.cx = side(b.hand) * OUT_X + ex;
  b.cz = ez;
  b.miss = Math.hypot(ex, ez) > REACH;
  sim.lastThrow[from] = at;
}

// All balls leave the pattern with their own speed and a bump.
export function breakPattern(sim: Sim) {
  if (sim.mode !== 'juggle') return;
  const kick = () => (sim.rnd() - 0.5) * 1.2;
  for (const b of sim.balls) {
    if (b.held) {
      b.vx = kick() * 0.6; b.vy = sim.rnd() * 0.5; b.vz = kick() * 0.6;
      continue;
    }
    const f = b.t1 - b.t0, s = Math.min(1, (sim.t - b.t0) / f);
    b.vx = (b.cx - b.fx) / f + kick();
    b.vy = 4 * b.peak * (1 - 2 * s) / f;
    b.vz = b.cz / f + kick();
  }
  sim.mode = 'loose';
  sim.loose = 0;
}

export function step(sim: Sim, dt: number) {
  sim.t += dt;
  if (sim.mode === 'loose') {
    sim.loose += dt;
    stepDrop(sim.balls, dt, BALL_R);
    if (sim.loose >= LOOSE) restart(sim);
    return;
  }
  // Too short a flight for the count crowds the hands.
  if (emptyTime(sim.balls.length, sim.h) < EMPTY_MIN - 1e-9) {
    sim.strain += dt;
    if (sim.strain >= STRAIN) { breakPattern(sim); return; }
  } else sim.strain = 0;

  for (const b of sim.balls) {
    if (b.held || sim.t < b.t1) continue;
    if (b.miss) { place(sim); breakPattern(sim); return; }
    b.held = true;
  }
  while (sim.t >= sim.next) {
    const b = sim.balls.find(o => o.due === sim.beat);
    if (b) {
      // The beat waits for a late ball.
      const ready = b.t1 + DWELL * 0.5;
      if (!b.held || sim.next < ready) {
        sim.next = Math.max(sim.next, ready);
        if (!b.held || sim.t < sim.next) break;
      }
      throwBall(sim, b, sim.next);
    }
    sim.beat++;
    sim.next += beatTime(sim.balls.length, sim.h);
  }
  place(sim);
}

const smooth = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };

// The ball a hand throws next, from those it holds.
const nextHeld = (sim: Sim, hand: Hand) => sim.balls
  .filter(b => b.held && b.hand === hand)
  .sort((a, b) => a.due - b.due);

export function handPos(sim: Sim, hand: Hand): { x: number, y: number, z: number } {
  const s = side(hand), first = nextHeld(sim, hand)[0];
  let coming = first;
  if (!coming) for (const b of sim.balls) if (!b.held && b.hand === hand && (!coming || b.t1 < coming.t1)) coming = b;
  const cx = coming ? coming.cx : s * OUT_X, cz = coming ? coming.cz : 0;
  // After a throw, the hand goes back out.
  const back = Math.min(0.25, Math.max(0.08, emptyTime(Math.max(1, sim.balls.length), sim.h)));
  const r = smooth((sim.t - sim.lastThrow[hand]) / back);
  let x = s * IN_X + (cx - s * IN_X) * r, y = HAND_Y, z = cz * r;
  if (first) {
    const at = sim.next + (first.due - sim.beat) * beatTime(sim.balls.length, sim.h);
    const start = Math.max(first.t1, at - DWELL);
    if (sim.t >= start) {
      // The carry: a scoop down and in, to the release point.
      const u = Math.min(1, (sim.t - start) / Math.max(0.01, at - start));
      x = cx + (s * IN_X - cx) * smooth(u);
      y = HAND_Y - 0.09 * Math.sin(Math.PI * u);
      z = cz * (1 - smooth(u));
    }
  }
  return { x, y, z };
}

// Puts each ball on its arc or in its hand.
function place(sim: Sim) {
  for (const hand of [0, 1] as Hand[]) {
    const p = handPos(sim, hand);
    nextHeld(sim, hand).forEach((b, j) => {
      // Spare balls sit behind the one in play.
      b.x = p.x + (j ? side(hand) * (j % 2 ? 0.06 : -0.03) : 0);
      b.y = p.y + BALL_R + j * 0.012;
      b.z = p.z - j * 0.075;
    });
  }
  for (const b of sim.balls) {
    if (b.held) continue;
    const s = Math.min(1, Math.max(0, (sim.t - b.t0) / (b.t1 - b.t0)));
    b.x = b.fx + (b.cx - b.fx) * s;
    b.y = HAND_Y + BALL_R + 4 * b.peak * s * (1 - s);
    b.z = b.cz * s;
  }
}
