// Grey stand-ins of the true size: they stand still, so that the spacing can be judged.
import { BEAM, FLOOR, LANES, LINE, SIDE, SIDE_ST, STATION, SUB } from '../dims.ts';
import { box } from './grey.ts';
import type { Tone } from './grey.ts';

/** Puts a box in a line's own frame: along it, up, and across it. */
type Put = (tone: Tone, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number) => void;

// One body: the lower part, a dark window band and the roof.
function body(put: Put, tone: Tone, s0: number, s1: number, y0: number, y1: number, o: number, w: number) {
  const h = y1 - y0, a = y0 + h * 0.42, b = y0 + h * 0.78, r = w / 2;
  put(tone, s0, s1, y0, a, o - r, o + r);
  put('glass', s0 + 0.05, s1 - 0.05, a, b, o - r + 0.05, o + r - 0.05);
  put(tone, s0, s1, b, y1, o - r, o + r);
}
// A row of equal bodies, coupled, with its middle at mid.
function set(put: Put, tone: Tone, mid: number, count: number, long: number, y0: number, y1: number, o: number, w: number) {
  const step = long + 0.5, from = mid - (count * step - 0.5) / 2;
  for (let i = 0; i < count; i++) body(put, tone, from + i * step, from + i * step + long, y0, y1, o, w);
}
function car(put: Put, tone: Tone, s: number, o: number, dir: number) {
  put(tone, s - 2.2, s + 2.2, 0.25, 0.85, o - 0.9, o + 0.9);
  // The cabin sits a little behind the middle.
  const c = s - dir * 0.25;
  put('glass', c - 1.3, c + 1.2, 0.85, 1.38, o - 0.78, o + 0.78);
  put(tone, c - 1.05, c + 0.95, 1.38, 1.45, o - 0.72, o + 0.72);
}
const van = (put: Put, tone: Tone, s: number, o: number) => body(put, tone, s - 2.7, s + 2.7, 0.3, 2.4, o, 2);

// A fixed row of numbers from 0 to 1, so that each load looks the same.
let seed = 7;
const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const PAINT: Tone[] = ['car1', 'car2', 'car3', 'car4'];
// A queue: from the stop line back, one car after the other. gap is the longest free space.
function queue(put: Put, from: number, to: number, o: number, dir: number, gap: number) {
  for (let s = from; dir > 0 ? s > to : s < to;) {
    const tall = next() < 0.18, half = tall ? 2.7 : 2.2, paint = PAINT[Math.floor(next() * 4)];
    if (tall) van(put, paint, s - dir * half, o); else car(put, paint, s - dir * half, o, dir);
    s -= dir * (2 * half + 1.4 + next() * gap);
  }
}

/** Places every vehicle. along puts a box on a subway line. */
export function traffic(along: (side: number, ...a: Parameters<Put>) => void) {
  const x: Put = box;
  const z: Put = (tone, s0, s1, y0, y1, o0, o1) => box(tone, o0, o1, y0, y1, s0, s1);
  // The road: a queue at the lights from the right, and moving cars from the left.
  queue(x, -23.5, 98, LANES.carL, -1, 1.5);
  queue(x, 98, -20, LANES.carR, 1, 9);
  queue(x, -41, -98, LANES.carR, 1, 1.5);
  // City buses are 12 m long, bendy buses 18 m.
  body(x, 'bus', -6, 6, 0.3, 3, LANES.busR, 2.55);
  body(x, 'bus', 24, 36, 0.3, 3, LANES.busR, 2.55);
  for (const s of [2, 60]) { body(x, 'bus', s, s + 10, 0.3, 3, LANES.busL, 2.55); body(x, 'bus', s + 10.9, s + 18, 0.3, 3, LANES.busL, 2.55); }
  // The side street: a queue at the trams, and cars that leave.
  queue(z, -23, -88, SIDE_ST.come, 1, 1.5);
  queue(z, -88, -24, SIDE_ST.go, -1, 9);
  // Trams have five parts.
  set(x, 'tram', 6, 5, 6, 0.25, 3.6, LINE.tram2, 2.65);
  set(x, 'tram', 58, 5, 6, 0.25, 3.6, LINE.tram1, 2.65);
  // Trains stand behind their platforms, so that the platforms show.
  const rail = FLOOR.station - STATION.rise;
  set(x, 'train', 0, 3, 25, rail + 0.3, rail + 4.25, STATION.tracks[1], 2.82);
  set(x, 'train', 14, 4, 25, rail + 0.3, rail + 4.25, STATION.tracks[3], 2.82);
  set(x, 'mono', -46, 3, 14.2, BEAM.top + 0.1, BEAM.top + 3.7, LINE.monorail, 2.95);
  // The skirts reach down past the beam top.
  for (const o of [-1, 1]) set(x, 'mono', -46, 3, 14.2, BEAM.top - 1.4, BEAM.top + 0.1, LINE.monorail + o, 0.8);
  for (const [side, floor] of [[SIDE.A, FLOOR.subA], [SIDE.B, FLOOR.subB]]) {
    const y = floor - SUB.rise;
    set((...a) => along(side, ...a), 'sub', 0, 3, 17.2, y + 0.25, y + 3.6, -SUB.track, 2.7);
  }
}
