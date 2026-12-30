// What a driver sees: who is ahead on the way, and who comes where it wants to join. Buses and cars share it. Pure: no three.js here.
import type { Ahead, Driver } from '../../shared/trafficsim.js';

/** A line where one waits before it joins others. s is the front's place, and clear the length of way that it needs free. */
export interface Stop { key: string; s: number; clear: number }
/** A way as points, one for each metre: x, then z. */
export interface Way { spots: Float32Array; gives: readonly Stop[] }
/** One who drives on a way. passed counts the lines that it no longer waits at. claim is how far along its way the others keep the lane free for it. */
export interface Body extends Driver { route: Way; out: boolean; passed: number; claim?: number }

/** Calls see for points of b between two lengths on its way, step metres apart. True as soon as see is. */
function points({ route: { spots } }: Body, from: number, upTo: number, step: number, see: (x: number, z: number) => boolean): boolean {
  const last = spots.length / 2 - 1;
  for (let s = from; ; s += step) {
    const k = 2 * Math.min(last, Math.max(0, Math.round(Math.min(s, upTo))));
    if (see(spots[k], spots[k + 1])) return true;
    if (s >= upTo) return false;
  }
}
/** The free way ahead of a, and the speed of what drives or stands there. sight is how far it looks.
 * Two on one way are nearer than near; two lanes lie farther apart. */
export function look(a: Body, all: readonly Body[], ahead: Ahead, { sight, near, step }: { sight: number; near: number; step: number }) {
  ahead.gap = 1e3;
  ahead.v = a.v;
  const { spots } = a.route, k0 = Math.round(a.s), at = 2 * Math.min(spots.length / 2 - 1, Math.max(0, k0));
  for (const b of all) {
    if (b === a || b.out) continue;
    // One that is farther off than its length and the sight is not ahead.
    const s = b.route.spots, k = 2 * Math.min(s.length / 2 - 1, Math.max(0, Math.round(b.s))), far = sight + b.long + near + 2 + Math.max(0, (b.claim ?? 0) - b.s);
    if ((s[k] - spots[at]) ** 2 + (s[k + 1] - spots[at + 1]) ** 2 > far * far) continue;
    // One that is in the claimed part already drives on out of it.
    const upTo = b.claim && b.claim > b.s && !points(b, b.s, b.claim, step, (u, v) => (u - spots[at]) ** 2 + (v - spots[at + 1]) ** 2 < near * near) ? b.claim : b.s;
    for (let d = 1; d < Math.min(sight, ahead.gap); d++) {
      const k = 2 * (k0 + d);
      if (k + 1 >= spots.length) break;
      const x = spots[k], z = spots[k + 1];
      if (!points(b, b.s - b.long, upTo, step, (u, v) => (u - x) ** 2 + (v - z) ** 2 < near * near)) continue;
      ahead.gap = Math.max(0.1, d - 0.4);
      // A claim stands still, whatever the speed of the one who made it.
      ahead.v = upTo > b.s && !points(b, b.s - b.long, b.s, step, (u, v) => (u - x) ** 2 + (v - z) ** 2 < near * near) ? 0 : b.v;
      break;
    }
  }
}
// One that waits at its own line comes no farther than this many metres before it.
const SHORT = 4;
/** True when nobody drives where a joins, and nobody comes there soon. far gives how many metres b may come on. skip leaves one out.
 * Two are in each other's way when their middles come nearer than room. */
export function clear(a: Body, { s, clear: long }: Stop, all: readonly Body[], step: number, far: (b: Body) => number, skip: (b: Body) => boolean = () => false, room = 3): boolean {
  const { spots } = a.route;
  return !all.some(b => {
    if (b === a || b.out || skip(b)) return false;
    const own = b.route.gives[b.passed], upTo = Math.max(b.claim ?? 0, Math.min(own ? own.s - SHORT : Infinity, b.s + far(b)));
    return points(b, b.s - b.long, upTo, step, (x, z) => {
      for (let d = 2; d < long; d += 2) { const k = 2 * Math.round(s + d); if (k + 1 < spots.length && (spots[k] - x) ** 2 + (spots[k + 1] - z) ** 2 < room * room) return true; }
      return false;
    });
  });
}
