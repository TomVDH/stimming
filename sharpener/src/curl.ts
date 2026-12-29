// The shaving: how it grows, and when it breaks. Pure maths.

// max: the most turns a second the shaving takes.
// jump: the most the speed may leap over its recent average.
// quick, calm: seconds of smoothing for the speed and its average.
// perTurn: centimetres of curl for one turn.
// turns: turns from a blunt pencil to a sharp point.
export const RULE = { max: 2.6, jump: 1.1, quick: 0.06, calm: 0.35, perTurn: 2, turns: 14 };
// A curl shorter than this cannot snap, so every hand sees wood.
const SNAP = 2;
// A curl shorter than this may still change its way round.
const LOOSE = 0.4;

export interface Curl {
  // The length in hand, and the turns cut on this pencil.
  cm: number; cut: number;
  // The way the curl turns: 1, -1, or 0 before it starts.
  dir: number;
  // The turn speed, and its recent average, in turns a second.
  quick: number; calm: number;
}
export const newCurl = (): Curl => ({ cm: 0, cut: 0, dir: 0, quick: 0, calm: 0 });
// A hand that comes back starts from rest.
export function settle(c: Curl) { c.quick = 0; c.calm = 0; }

// How near the curl is to a break: 1 breaks it.
export function strain(c: Curl): number {
  const along = c.dir || Math.sign(c.quick);
  return Math.max(0, Math.abs(c.quick) / RULE.max, (c.quick - c.calm) * along / RULE.jump);
}

// A piece that comes off: broken, or whole when the point is sharp.
export type Off = { cm: number, why: 'broke' | 'sharp' } | null;

// One step of `turned` turns in `dt` seconds.
// judge is false after a hitch, so a stall breaks nothing.
export function step(c: Curl, turned: number, dt: number, judge = true): Off {
  if (dt <= 0) return null;
  const v = turned / dt;
  c.quick += (v - c.quick) * (1 - Math.exp(-dt / RULE.quick));
  c.calm += (v - c.calm) * (1 - Math.exp(-dt / RULE.calm));
  if (c.cm < LOOSE && Math.abs(c.quick) > 0.1) c.dir = Math.sign(c.quick);
  if (judge && c.cm >= SNAP && strain(c) >= 1) {
    const cm = c.cm;
    c.cm = 0; c.dir = 0;
    return { cm, why: 'broke' };
  }
  // The other way turns the pencil but cuts nothing.
  const add = Math.min(turned * c.dir, RULE.turns - c.cut);
  if (add <= 0) return null;
  c.cut += add;
  c.cm += add * RULE.perTurn;
  if (c.cut < RULE.turns - 1e-9) return null;
  const cm = c.cm;
  c.cm = 0; c.cut = 0; c.dir = 0;
  return { cm, why: 'sharp' };
}

// A held arrow key turns the pencil: turns a second, and seconds to reach it.
export const KEY = { rate: 1, ease: 0.25 };
// The key's speed eases to its target, so the start is no jerk.
export function keySpeed(v: number, dir: number, dt: number): number {
  const next = v + (dir * KEY.rate - v) * (1 - Math.exp(-dt / KEY.ease));
  return dir === 0 && Math.abs(next) < 0.01 ? 0 : next;
}

export type Point = { x: number, y: number };
// The centre of the circle the hand draws, by least squares.
// Null for a few points, a near straight line, or a huge circle.
export function centreOf(path: Point[]): Point | null {
  const n = path.length;
  if (n < 8) return null;
  let mx = 0, my = 0;
  for (const p of path) { mx += p.x / n; my += p.y / n; }
  let uu = 0, uv = 0, vv = 0, a = 0, b = 0;
  for (const p of path) {
    const u = p.x - mx, v = p.y - my;
    uu += u * u; uv += u * v; vv += v * v;
    a += u * (u * u + v * v) / 2;
    b += v * (u * u + v * v) / 2;
  }
  const det = uu * vv - uv * uv;
  if (det < 0.012 * (uu + vv) ** 2) return null;
  const x = (a * vv - b * uv) / det, y = (b * uu - a * uv) / det;
  const r = Math.sqrt(x * x + y * y + (uu + vv) / n);
  return r < 600 ? { x: mx + x, y: my + y } : null;
}
