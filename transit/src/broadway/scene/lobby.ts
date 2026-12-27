// The station's south lobby under the platforms, after Street View: a white front with two wide doors and blue fields, glass on the west side, and white rooms in the middle. No name.
import { Color } from 'three';
import { street } from '../dims.ts';
import { grid, LOBBY } from '../south.ts';
import { PARTS } from './grey.ts';
import { onWall } from './shapes.ts';

const POSTER = new Color(0.6, 0.6, 0.65);
/** Builds the lobby. */
export function lobby() {
  const { west, front, back, rooms, high } = LOBBY, foot = street(...grid(-12, 0)), low = -0.6;
  // The front, from the market to the bank, as the street sees it.
  const f = onWall(grid(0, front), grid(west, front), foot), e = (v: number) => -v, open = 3.4;
  f.box('white', 0, f.long, open, open + 1, -0.35, 0.25);
  f.box('pale', 0, f.long, open + 1, high, -0.2, 0);
  for (const [a, b] of [[e(-0.9), e(rooms.e1) - 0.5], [e(rooms.e0) + 0.5, e(west) - 0.6]]) f.box('blue', a, Math.min(b, a + 5.6), open + 0.24, open + 0.76, 0.2, 0.28, new Color(0.45, 0.5, 0.85));
  for (const [a, b] of [[0, 0.5], [e(rooms.e1) - 0.4, e(rooms.e0) + 0.4], [f.long - 0.5, f.long]]) f.box('white', a, b, low, open, -0.3, 0.2);
  // Maps and a screen on the middle wall.
  for (const [i, a] of [10.2, 11.9, 13.9].entries()) { f.box('black', a - 0.06, a + 1.36, 0.94, 2.36, 0.18, 0.24); f.box((['cream', 'teal', 'glow'] as const)[i], a, a + 1.3, 1, 2.3, 0.2, 0.26, i < 2 ? POSTER : undefined); }
  // The rooms in the middle.
  const r = onWall(grid(rooms.e1, front + 0.3), grid(rooms.e0, front + 0.3), foot), deep = rooms.n - front - 0.3;
  r.box('white', 0, r.long, low, high, -deep, -deep + 0.2);
  for (const s of [0, r.long - 0.2]) r.box('white', s, s + 0.2, low, high, -deep, 0);
  // The back wall, and the glass on the west side with a white frame in a zigzag.
  const b = onWall(grid(0, back), grid(west, back), foot), w = onWall(grid(west, front), grid(west, back), foot);
  b.box('white', 0, b.long, low, high, -0.3, 0);
  PARTS.into('pane', () => w.box('glass', 0, w.long, low, high - 0.3, -0.05, 0.02));
  w.box('white', 0, w.long, high - 0.3, high, -0.15, 0.12);
  w.box('white', 0, w.long, low, 0.15, -0.15, 0.12);
  const n = 10, step = w.long / n;
  for (let i = 0; i <= n; i++) w.box('white', i * step - 0.08, i * step + 0.08, low, high, -0.12, 0.1);
  for (let i = 0; i < n; i++) {
    const [a, z] = i % 2 ? [i * step, (i + 1) * step] : [(i + 1) * step, i * step];
    w.plate('white', a < z ? [[a, 0.1], [a + 0.2, 0.1], [z, high - 0.35], [z - 0.2, high - 0.35]] : [[a - 0.2, 0.1], [a, 0.1], [z + 0.2, high - 0.35], [z, high - 0.35]], -0.1, 0.06);
  }
}
