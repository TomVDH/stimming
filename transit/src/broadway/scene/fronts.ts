// The parts of a real front: panes of glass with rooms behind them, shop windows, and joints between panels.
import { Color } from 'three';
import type { onWall } from './shapes.ts';

export type Wall = ReturnType<typeof onWall>;
// A shop's curtain by day, a room's ceiling lamps, and the rooms behind the windows.
const CURTAIN = new Color(1.9, 1.9, 1.8), ROOM = new Color(1.5, 1.75, 2.1);
const LIT = [new Color(1, 1, 1), new Color(0.95, 1.12, 1.35), new Color(0.75, 0.7, 0.62), new Color(0.4, 0.36, 0.3)];
/** The same share for the same place, 0 to 1. */
const chance = (a: number, b: number) => { const r = Math.sin(a * 37.7 + b * 78.2) * 43758.5; return r - Math.floor(r); };
/** A pane of coloured glass, each a little lighter or darker. In this share of them the ceiling lamps of a room show at the top. */
export function office({ box }: Wall, s0: number, s1: number, y0: number, y1: number, d: number, tint: Color, share = 0.5) {
  const h = chance(s0 + d, y0), high = Math.min(0.5, (y1 - y0) * 0.24);
  box('glass', s0, s1, y0, y1, d - 0.05, d, tint.clone().multiplyScalar(0.82 + 0.36 * chance(y0, s0)));
  if (h < share) box('glow', s0, s1, y1 - high, y1, d - 0.05, d + 0.01, ROOM);
}
/** A pane of a shop. This share of them has a light behind it. */
export function pane({ box }: Wall, s0: number, s1: number, y0: number, y1: number, d: number, share: number, tint: Color) {
  const h = chance(s0 + d, y0);
  if (h < share) box('glow', s0, s1, y0, y1, d - 0.05, d, LIT[Math.floor(h / share * LIT.length)]); else box('glass', s0, s1, y0, y1, d - 0.05, d, tint);
}
/** A shop window: panes in a dark frame over a low wall. A door goes down to the pavement. */
export function shop(w: Wall, s0: number, s1: number, y0: number, y1: number, d: number, n = Math.max(1, Math.round((s1 - s0) / 1.45))) {
  const step = (s1 - s0) / n;
  w.box('black', s0, s1, y0, y1, d - 0.08, d);
  for (let i = 0; i < n; i++) pane(w, s0 + i * step + 0.05, s0 + (i + 1) * step - 0.05, y0 + 0.06, y1 - 0.06, d + 0.03, 0.8, CURTAIN);
}
/** Joints between panels, at these places along the wall and at these heights. */
export function joints({ box }: Wall, along: number[], up: number[], [s0, s1, y0, y1]: number[], d: number) {
  for (const s of along) box('black', s - 0.012, s + 0.012, y0, y1, d - 0.05, d + 0.006);
  for (const y of up) box('black', s0, s1, y - 0.012, y + 0.012, d - 0.05, d + 0.006);
}
export const every = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n - 1 }, (_, i) => a + (b - a) * (i + 1) / n); };
