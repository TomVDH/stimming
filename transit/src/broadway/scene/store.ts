// The drugstore under the guideway and the station's front beside it, after Street View: brick piers, wide windows, a red band, a thin canopy. No name.
import { Color } from 'three';
import { street, within } from '../dims.ts';
import type { Point } from '../map.ts';
import { ENTRY, FRONTS, STORE, TALL } from '../store.ts';
import { face } from './buildings.ts';
import { PARTS } from './grey.ts';
import { band, bar, body, post } from './shapes.ts';

const RED = new Color(0.62, 0.4, 0.42);
/** One front: brick at both ends and between the bays, windows over a low wall, and a red band from share a to share b of it. */
function front([a, b]: [Point, Point], bays: number, red: [number, number][], doors: number[] = []) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), out: Point = [(b[1] - a[1]) / long, (a[0] - b[0]) / long], mid: Point = [(a[0] + b[0]) / 2 + out[0], (a[1] + b[1]) / 2 + out[1]], away: Point = STORE.some(l => within(mid, l)) ? [-out[0], -out[1]] : out;
  const { put, pane } = face(a, b, away), y = Math.max(street(...a), street(...b)), pier = 0.7, bay = (long - pier) / bays;
  for (let i = 0; i < bays; i++) {
    const s0 = pier + i * bay, s1 = s0 + bay - pier, door = doors.includes(i);
    put('black', s0 - 0.05, s1 + 0.05, y + (door ? 0 : 0.35), y + 3.35, 0.05);
    const n = Math.max(1, Math.round((s1 - s0) / 1.5)), w = (s1 - s0) / n;
    for (let k = 0; k < n; k++) pane(s0 + k * w + 0.03, s0 + (k + 1) * w - 0.03, y + (door ? 0.1 : 0.45), y + 3.25, 0.09, 0.95);
  }
  put('zinc', -0.05, long + 0.05, y + 3.4, y + 3.52, 1.3);
  for (const [u, v] of red) put('red', u * long, v * long, y + 3.95, y + 4.95, 0.2, RED);
  put('pale', -0.08, long + 0.08, y + TALL - 0.14, y + TALL + 0.12, 0.14);
}
/** Builds the store and the station's front. */
export function store() {
  const top = street(...FRONTS.low[0]) + TALL, low = Math.min(...STORE.flat().map(p => street(...p))) - 0.5;
  for (const line of STORE) { body('brick', line, low, top); body('road', line, top - 0.05, top + 0.05, false); }
  PARTS.into('wire', () => {
    front(FRONTS.side, 2, [[0.45, 1]]);
    front(FRONTS.low, 3, [[0, 1]], [0]);
    front(FRONTS.main, 6, [[0.38, 0.72]]);
  });
  // The front: a white beam with a blue field on two white piers, glass at both sides, and a glass roof as far as the gates.
  const { wide, piers, high, deep, at, u } = ENTRY, foot = Math.max(street(...at(0)), street(...at(wide))), turn = Math.atan2(u[1], u[0]);
  bar('white', at(0), at(wide), foot + high + 0.15, foot + high + 0.15, 0.4, 1.05);
  bar('blue', at(piers[0][1] + 0.2, -0.21), at(piers[1][0] - 0.2, -0.21), foot + high - 0.12, foot + high - 0.12, 0.04, 0.5);
  for (const [a, b] of piers) post('white', ...at((a + b) / 2), turn, b - a, 0.5, foot - 0.4, foot + high);
  PARTS.into('pane', () => { for (const [a, b] of [[0, piers[0][0]], [piers[1][1], wide]]) band('glass', [at(a), at(b)], -0.03, 0.03, foot - 0.2, foot + high - 0.9, false); body('glass', [at(0), at(wide), at(wide, deep), at(0, deep)], foot + high, foot + high + 0.06, false); });
  for (let d = 2; d <= deep; d += 2) bar('white', at(0, d), at(wide, d), foot + high, foot + high, 0.14, 0.22);
  for (const o of [0.1, wide - 0.1]) bar('white', at(o), at(o, deep), foot + high, foot + high, 0.14, 0.22);
}
