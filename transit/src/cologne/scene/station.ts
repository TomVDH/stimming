// The station: the viaduct with its rails and platforms, and the Stadtbahn under the square.
import { beside, fine, nearest, path, within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { strips } from '../../shapes.ts';
import { CITY, DECK, RAIL, ROOM } from '../dims.ts';
import { CITY as LINES, DECK as DECKS, PLATFORMS, STOPS, TRACKS, WELLS } from '../map.ts';
import { band, body, column, shut } from './grey.ts';
import { raised } from './land.ts';

const rails = (line: readonly Point[], foot: number, top: number) => { for (const s of [-1, 1]) band('rail', line, s * 0.75 - 0.05, s * 0.75 + 0.05, foot, top, false); };
/** Builds the viaduct. The streets run through under it. */
export function viaduct() { for (const l of DECKS) raised(l, DECK.top, DECK.thick, 'bed'); }
/** Lays two rails on each track. */
export function tracks() { for (const l of TRACKS) rails(l, DECK.top - 0.05, RAIL); }
/** Builds the platforms, with a pale edge, and a low wall round the well of each stair. */
export function platforms() {
  for (const { line, high } of PLATFORMS) {
    const y = RAIL + high;
    body('floor', line, DECK.top, y, strips(line, DECK.top, y, 4));
    band('white', shut(line), -0.25, 0.25, y - 0.1, y + 0.012, false);
  }
  for (const w of WELLS) {
    const y = RAIL + PLATFORMS.find(p => within(w[0], p.line))!.high;
    body('black', w, y, y + 0.02);
    band('pale', shut(w), -0.08, 0.08, y, y + 1, false);
  }
}
/** Builds the Stadtbahn: the walls of its room and of its tunnels, its platforms and its rails. */
export function stadtbahn() {
  const { platform, rail, floor, ceiling, half } = CITY;
  /** The parts of a wall that stand in no other tunnel. */
  const wall = (l: readonly Point[], free: (p: Point) => boolean) => {
    let now: Point[] = [];
    const end = () => { if (now.length > 1) band('wall', now, -0.15, 0.15, floor, ceiling); now = []; };
    l.slice(1).forEach((b, i) => { const a = l[i]; if (!free([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) return end(); if (!now.length) now.push(a); now.push(b); });
    end();
  };
  const other = (p: Point, not?: readonly Point[]) => LINES.some(l => l !== not && nearest(l, p).d < half - 0.1);
  wall(fine(shut(ROOM), 1), p => !other(p) && p[0] < 150.5);
  for (const l of LINES) {
    for (const s of [-1, 1]) wall(beside(fine(l, 1), s * half), p => !within(p, ROOM) && !other(p, l));
    rails(l, floor, rail);
  }
  body('bed', ROOM, floor - 0.1, floor + 0.03);
  for (const l of STOPS) {
    body('floor', l, floor, platform, strips(l, floor, platform, 4));
    // One row of columns stands along the middle of each platform.
    const [a, b] = [Math.min(...l.map(p => p[0])), 150];
    for (let x = a + 5; x < b - 1; x += 9) {
      const zs = Array.from({ length: 80 }, (_, i) => -64 + i * 0.4).filter(z => within([x, z], l));
      if (zs.length > 5) column('pale', x, (zs[0] + zs[zs.length - 1]) / 2, 0.36, platform, ceiling);
    }
  }
}
/** The point on a run at some metres from its start. */
export const on = (line: readonly Point[], s: number) => path(line).at(s);
