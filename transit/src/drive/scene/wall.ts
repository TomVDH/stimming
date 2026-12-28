// A wall's own frame, and the plain pieces of a front: walls in any colour, windows, doors, awnings and shop fronts. For the houses of the Drive.
import { BoxGeometry, Color, ExtrudeGeometry, Matrix4, Path, Shape, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import type { Point } from '../../lines.ts';
import { ground, STREET } from '../dims.ts';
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
  return { long, left, right, foot, put, box, plate, run, pavement, pane, window, shop, awning };
}
export type Wall = ReturnType<typeof onWall>;
export const WHITE = as(0xdcdad2), BLACK = as(0x1c1d1f), GREY = as(0x6b6e70);
