// The train tracks as ways through the switches, from the platforms to the city. No three.js here.
import type { Point } from '../lines.ts';
import { TRACKS } from './map.ts';

// Two pieces of track share a point of the map, so they meet at the same numbers.
const key = (p: Point) => `${p[0]},${p[1]}`;
const JOINTS = new Map<string, { at: Point; next: Point[] }>();
const joint = (p: Point) => { let j = JOINTS.get(key(p)); if (!j) JOINTS.set(key(p), j = { at: p, next: [] }); return j; };
for (const line of TRACKS) line.slice(1).forEach((p, i) => { joint(p).next.push(line[i]); joint(line[i]).next.push(p); });

// A train turns less than this at a joint, in radians.
const BEND = 0.35;
/** The straightest way from a point, to the right, until the map ends. */
export function wayFrom(start: Point): Point[] {
  const way: Point[] = [start];
  let turn = 0;
  for (;;) {
    const at = way[way.length - 1], last = way[way.length - 2];
    const best = JOINTS.get(key(at))!.next.filter(p => p !== last && (!last || key(p) !== key(last))).map(p => {
      const to = Math.atan2(p[1] - at[1], p[0] - at[0]);
      return { p, to, off: Math.abs(Math.atan2(Math.sin(to - turn), Math.cos(to - turn))) };
    }).filter(q => q.off < (last ? BEND : 1)).sort((a, b) => a.off - b.off)[0];
    if (!best) return way;
    way.push(best.p);
    turn = best.to;
  }
}
const left = Math.min(...[...JOINTS.values()].map(j => j.at[0]));
/** One way for each track that comes in from the platforms, from the back to the front. */
export const WAYS: Point[][] = [...JOINTS.values()].filter(j => j.at[0] < left + 0.2).sort((a, b) => a.at[1] - b.at[1]).map(j => wayFrom(j.at));
