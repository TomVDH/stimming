// A wall's own frame, and the plain pieces of a front: walls in any colour, windows, doors, awnings and shop fronts. For the houses of the Drive.
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Matrix4, Path, Shape, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import type { Point } from '../../lines.ts';
import { ground, ROAD, STREET } from '../dims.ts';
import { PARTS, TONE } from './grey.ts';

/** The tint that turns a tone into this colour. The tone still gives the surface: cream is plaster, white is boards, brick is brick, ribs is ribbed metal. */
export const as = (hex: number, tone: Tone = 'cream') => { const c = new Color(hex), t = TONE[tone]; return new Color(c.r / t.r, c.g / t.g, c.b / t.b); };
/** The same share for the same place, 0 to 1. */
const chance = (a: number, b: number) => { const r = Math.sin(a * 37.7 + b * 78.2) * 43758.5; return r - Math.floor(r); };
// The rooms behind the windows, and a shop's inside.
const LIT = [new Color(1, 1, 1), new Color(0.95, 1.12, 1.35), new Color(0.75, 0.7, 0.62), new Color(0.4, 0.36, 0.3)];

// Cloth of blinds and curtains, and paper on shop windows.
const BLINDS = [0xc9c7be, 0xb9c0c2, 0xd4cfc0, 0xa9b0b0].map(c => as(c)), NOTES = [0xd9d6cc, 0xc9a13a, 0x4d7fa8, 0xb4513c, 0x7fa06a].map(c => as(c));

/** Makes the frame. left and right are the wall's ends as the street sees them. s runs along it, y up from foot, and d out to the street. */
export function onWall(left: Point, right: Point, foot: number) {
  const long = Math.hypot(right[0] - left[0], right[1] - left[1]), m = new Matrix4().makeRotationY(-Math.atan2(right[1] - left[1], right[0] - left[0])).setPosition(left[0], foot, left[1]);
  const put = (g: BufferGeometry, tone: Tone, tint?: Color) => PARTS.add(g.applyMatrix4(m), tone, undefined, tint);
  const box = (tone: Tone, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, tint?: Color) => put(new BoxGeometry(s1 - s0, y1 - y0, d1 - d0).translate((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), tone, tint);
  /** An outline in s and y, from d0 to d1. holes are outlines in it. */
  function plate(tone: Tone, line: number[][], d0: number, d1: number, tint?: Color, holes: number[][][] = []) {
    const at = (l: number[][]) => l.map(([s, y]) => new Vector2(s, y)), shape = new Shape(at(line));
    shape.holes = holes.map(h => new Path(at(h)));
    put(new ExtrudeGeometry(shape, { depth: d1 - d0, bevelEnabled: false }).translate(0, 0, d0), tone, tint);
  }
  /** An outline in d and y, from s0 to s1. */
  const run = (tone: Tone, line: number[][], s0: number, s1: number, tint?: Color) => put(new ExtrudeGeometry(new Shape(line.map(([d, y]) => new Vector2(d, y))), { depth: s1 - s0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s1, 0, 0), tone, tint);
  /** The pavement's height over the foot, at s on the wall. */
  const pavement = (s: number) => { const t = s / long; return ground(left[0] + (right[0] - left[0]) * t, left[1] + (right[1] - left[1]) * t) + STREET.kerb - foot; };

  /** The ground's height over the foot, at s on the wall and d metres before it. */
  const floor = (s: number, d: number) => { const t = s / long, u = d / long, dx = right[0] - left[0], dz = right[1] - left[1], z = left[1] + dz * t + dx * u; return ground(left[0] + dx * t - dz * u, z) + (Math.abs(z) < STREET.pave ? STREET.kerb : ROAD) - foot; };

  /** A pane of glass. Behind this share of them a light burns in the dusk. */
  function pane(s0: number, s1: number, y0: number, y1: number, d: number, share = 0.45, tint?: Color) {
    const h = chance(s0 + left[0], y0 + left[1]);
    if (h < share) box('glow', s0, s1, y0, y1, d - 0.04, d, LIT[Math.floor(h / share * LIT.length)]); else box('glass', s0, s1, y0, y1, d - 0.04, d, tint);
  }
  /** A blind behind some of the panes. It hangs down over a part of the glass. */
  function blind(s0: number, s1: number, y0: number, y1: number, d: number) {
    const h = chance(s0 * 3.1 + left[0], y0 + left[1]);
    if (h < 0.55) box('cream', s0, s1, y1 - (y1 - y0) * (h < 0.2 ? 1 : 0.25 + h), y1, d - 0.02, d + 0.006, BLINDS[Math.floor(h * 100) % BLINDS.length]);
  }
  /** A window: a frame, and panes side by side. up parts each pane at that share of its height. */
  function window(s0: number, s1: number, y0: number, y1: number, { n = 2, frame = WHITE, wide = 0.07, d = 0.05, up = 0, share = 0.45 }: { n?: number; frame?: Color; wide?: number; d?: number; up?: number; share?: number } = {}) {
    box('cream', s0 - wide, s1 + wide, y0 - wide, y1 + wide, -0.05, d, frame);
    const step = (s1 - s0) / n, y = y0 + (y1 - y0) * up;
    for (let i = 0; i < n; i++) {
      const a = s0 + i * step + (i ? wide / 2 : 0), b = s0 + (i + 1) * step - (i < n - 1 ? wide / 2 : 0);
      if (up) pane(a, b, y0, y - wide / 2, d + 0.02, share);
      const low = up ? y + wide / 2 : y0;
      pane(a, b, low, y1, d + 0.02, share);
      if (chance(a + left[0], low + left[1]) >= share) blind(a, b, low, y1, d + 0.02);
    }
  }
  /** A shop front from s0 to s1: a low wall, panes with a strip of small ones over them, and a door in the bay with this number. */
  function shop(s0: number, s1: number, high: number, { n = Math.max(1, Math.round((s1 - s0) / 1.5)), door = -1, frame = BLACK, sill = 0.5, base = frame, strip = 0.5, d = 0.05 }: { n?: number; door?: number; frame?: Color; sill?: number; base?: Color; strip?: number; d?: number } = {}) {
    const y = pavement((s0 + s1) / 2), step = (s1 - s0) / n, top = y + high, mid = top - strip;
    box('cream', s0, s1, y - 0.4, top, -0.04, d, frame);
    if (sill) box('cream', s0, s1, y - 0.4, y + sill - 0.05, 0, d + 0.05, base);
    for (let i = 0; i < n; i++) {
      const a = s0 + i * step + 0.05, b = s0 + (i + 1) * step - 0.05, open = i === door;
      if (open && sill) box('cream', a, b, y - 0.4, y + sill, 0, d + 0.07, frame);
      pane(a + (open ? 0.08 : 0), b - (open ? 0.08 : 0), open ? y + 0.14 : y + sill, strip ? mid - 0.06 : top - 0.08, d + (open ? 0.09 : 0.03), 0.8);
      if (strip) pane(a, b, mid, top - 0.08, d + 0.03, 0.8);
      // Plain sheets of paper hang on some of the panes.
      const note = chance(a * 1.7 + left[0], left[1]), at = a + 0.12 + note * 0.3;
      if (!open && note < 0.4 && b - a > 0.8) box('cream', at, at + 0.34, y + sill + 0.45 + note, y + sill + 0.93 + note, d + 0.02, d + 0.036, NOTES[Math.floor(note * 100) % NOTES.length]);
    }
  }
  /** An awning: it slopes from the wall to its edge, with a short flap. */
  function awning(s0: number, s1: number, high: number, low: number, out: number, tint: Color, { flap = 0.25, tone = 'cream' as Tone, y = pavement((s0 + s1) / 2) } = {}) {
    run(tone, [[0, y + high], [out, y + low], [out, y + low - flap], [out - 0.04, y + low - flap], [out - 0.04, y + low - 0.05], [0, y + high - 0.07]], s0, s1, tint);
  }
  /** A boxed awning: a slope down to a tall upright face. board is the colour of a plain field on the face. */
  function hood(s0: number, s1: number, high: number, low: number, out: number, tint: Color, { face = 0.8, board, tone = 'cream' as Tone, y = pavement((s0 + s1) / 2) }: { face?: number; board?: Color; tone?: Tone; y?: number } = {}) {
    run(tone, [[0, y + low], [out, y + low], [out, y + low + face], [0, y + high]], s0, s1, tint);
    if (board) box('cream', s0 + 0.08, s1 - 0.08, y + low + 0.07, y + low + face - 0.05, out, out + 0.015, board);
  }
  /** A round awning: an upright face, and a quarter of a tube over it. flap is the colour of a strip under the face. */
  function barrel(s0: number, s1: number, high: number, low: number, out: number, tint: Color, { face = 0.35, board, flap, y = pavement((s0 + s1) / 2) }: { face?: number; board?: Color; flap?: Color; y?: number } = {}) {
    const from = y + low + face, up = high - low - face;
    run('cream', [[0, y + low], [out, y + low], ...Array.from({ length: 7 }, (_, i) => { const t = Math.PI / 2 * i / 6; return [out * Math.cos(t), from + up * Math.sin(t)]; })], s0, s1, tint);
    if (board) box('cream', s0 + 0.1, s1 - 0.1, y + low + 0.12, from + 0.02, out, out + 0.015, board);
    if (flap) box('cream', s0, s1, y + low - 0.24, y + low + 0.03, out - 0.05, out + 0.02, flap);
  }
  /** Upright bars before a window, each step metres. */
  function bars(s0: number, s1: number, y0: number, y1: number, d: number, step = 0.17, tint = WHITE) {
    for (let s = s0 + step / 2; s < s1; s += step) box('white', s - 0.01, s + 0.01, y0, y1, d, d + 0.02, tint);
  }
  /** A parasol, open, on the ground d metres before the wall. */
  function parasol(s: number, d: number, tint: Color, r = 1.3) {
    const y = floor(s, d);
    put(new CylinderGeometry(0.025, 0.025, 2.4, 6).translate(s, y + 1.2, d), 'steel');
    put(new ConeGeometry(r, 0.45, 8, 1).translate(s, y + 2.35, d), 'cream', tint);
  }
  /** A small table with two chairs. */
  function table(s: number, d: number, tint = BLACK) {
    const y = floor(s, d);
    box('cream', s - 0.3, s + 0.3, y + 0.7, y + 0.74, d - 0.3, d + 0.3, tint); box('cream', s - 0.03, s + 0.03, y, y + 0.7, d - 0.03, d + 0.03, tint);
    for (const k of [-1, 1]) { const c = s + k * 0.62; box('cream', c - 0.2, c + 0.2, y + 0.42, y + 0.46, d - 0.2, d + 0.2, tint); box('cream', c + k * 0.18 - 0.02, c + k * 0.18 + 0.02, y + 0.42, y + 0.86, d - 0.2, d + 0.2, tint); for (const e of [-0.17, 0.17]) box('cream', c - 0.02, c + 0.02, y, y + 0.42, d + e - 0.02, d + e + 0.02, tint); }
  }
  /** A rail with thin bars, from s0 to s1 at d. y is its foot. */
  function rail(s0: number, s1: number, y: number, d: number, high = 0.95, step = 0.14, tint = BLACK) {
    for (const up of [0.08, high]) box('cream', s0, s1, y + up - 0.03, y + up + 0.02, d - 0.03, d + 0.03, tint);
    for (let s = s0; s <= s1; s += step) box('cream', s, s + 0.02, y + 0.08, y + high, d - 0.01, d + 0.01, tint);
  }
  return { hood, barrel, bars, parasol, table, rail, floor, long, left, right, foot, put, box, plate, run, pavement, pane, window, shop, awning };
}
export type Wall = ReturnType<typeof onWall>;
export const WHITE = as(0xdcdad2), BLACK = as(0x1c1d1f), GREY = as(0x6b6e70);
