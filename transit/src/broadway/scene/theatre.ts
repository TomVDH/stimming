// The theatre's front on Broadway, after photographs: dark tiles, a white and red arch, an upright sign, a round marquee, striped awnings. No name.
import { BoxGeometry, BufferGeometry, Color, ExtrudeGeometry, Matrix4, Shape, Vector2 } from 'three';
import { ALONG, at, FOOT, FRONT } from '../theatre.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

const { left, wide, mid, high, sign } = FRONT, turn = Math.atan2(ALONG[1], ALONG[0]);
// s runs along the front, y up from the pavement, and d out to the street.
const PLACE = new Matrix4().makeRotationY(-turn).setPosition(left[0], FOOT, left[1]);
// The tints: tiles, bronze, glass blocks, and the light of bulbs and neon.
const TILE = new Color(0.3, 0.2, 0.25), BASE = new Color(0.32, 0.19, 0.17), BRONZE = new Color(0.55, 0.42, 0.34), BLOCKS = new Color(1.25, 1.3, 1.3), RED = new Color(0.85, 0.62, 0.6), BULB = new Color(5, 6, 7), NEON = new Color(3.4, 0.1, 0.08), PRINT = new Color(0.55, 0.55, 0.58), HALL = new Color(1.3, 1.1, 0.9);
const put = (g: BufferGeometry, tone: Tone, tint?: Color) => PARTS.add(g.applyMatrix4(PLACE), tone, undefined, tint);
function box(tone: Tone, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, tint?: Color) {
  put(new BoxGeometry(s1 - s0, y1 - y0, d1 - d0).translate((s0 + s1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), tone, tint);
}
/** A box that the distance field knows too. */
function big(tone: Tone, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, tint?: Color) {
  const [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2), a = (s1 - s0) / 2, b = (d1 - d0) / 2;
  PARTS.known(tone, null, [{ lo: [x - a, FOOT + y0, z - b], hi: [x + a, FOOT + y1, z + b], turn }]);
  PARTS.into('big', () => box(tone, s0, s1, y0, y1, d0, d1, tint));
}
/** The points of an arch: straight sides from y0, and half a circle over them. */
const arch = (r: number, y0: number, top: number) => [[-r, y0], ...Array.from({ length: 25 }, (_, i) => { const t = Math.PI * (1 - i / 24); return [r * Math.cos(t), top - r + r * Math.sin(t)]; }), [r, y0]];
/** A flat band between two arches round the middle, or a full arch. */
function hoop(tone: Tone, outer: number[][], inner: number[][] | null, d0: number, d1: number, tint?: Color) {
  const s = new Shape([...outer, ...(inner ? [...inner].reverse() : [])].map(([u, y]) => new Vector2(u, y)));
  put(new ExtrudeGeometry(s, { depth: d1 - d0, bevelEnabled: false }).translate(mid, 0, d0), tone, tint);
}
/** An outline in d and y, run from s0 to s1. */
function run(tone: Tone, line: number[][], s0: number, s1: number, tint?: Color) {
  put(new ExtrudeGeometry(new Shape(line.map(([d, y]) => new Vector2(d, y))), { depth: s1 - s0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s1, 0, 0), tone, tint);
}
/** Bulbs along a line of points, every step metres. put() gets each place. */
function along(line: number[][], step: number, bulb: (u: number, v: number) => void) {
  let left = step / 2;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < long; left += step) bulb(a[0] + (b[0] - a[0]) * left / long, a[1] + (b[1] - a[1]) * left / long);
    left -= long;
  }
}
/** A bulb in a cream cup, so that it also shows by day. */
function bulb(s: number, y: number, d: number, r = 0.05) {
  box('cream', s - r - 0.02, s + r + 0.02, y - r - 0.02, y + r + 0.02, d - r - 0.02, d + r - 0.02);
  box('glow', s - r * 0.75, s + r * 0.75, y - r * 0.75, y + r * 0.75, d - r, d + r, BULB);
}

function wall() {
  big('pale', 0, wide, -0.8, high, -4, 0.3);
  box('zinc', -0.08, wide + 0.08, high, high + 0.12, -4, 0.38);
  big('pale', mid - 3.65, mid + 3.65, 2.9, high + 1.1, -0.6, 0.55, TILE);
  box('zinc', mid - 3.7, mid + 3.7, high + 1.1, high + 1.2, -0.6, 0.6);
  // Two strips of glass blocks, each with a window under it.
  for (const s of [mid - 5.5, mid + 5.7]) {
    box('lilac', s - 0.36, s + 0.36, 7.4, high - 0.5, 0.2, 0.34, BLOCKS);
    for (let y = 7.6; y < high - 0.6; y += 0.4) box('zinc', s - 0.36, s + 0.36, y - 0.015, y + 0.015, 0.2, 0.35);
    box('black', s - 0.46, s + 0.46, 5.4, 7.4, 0.2, 0.35);
    box('glass', s - 0.38, s + 0.38, 5.48, 7.32, 0.2, 0.37);
  }
  // Joints between the wall's panels.
  for (const s of [1.2, 4.1, 12.3, 15.4]) box('black', s - 0.012, s + 0.012, 4.2, high, 0.2, 0.306);
}
function arches() {
  const white = arch(2.2, 4.6, 12.7), red = arch(1.55, 4.6, 12.05), inside = arch(1.1, 4.6, 11.6);
  hoop('white', white, red, 0.5, 0.75);
  hoop('red', red, inside, 0.5, 0.68, RED);
  PARTS.into('wire', () => along(arch(1.32, 5.8, 11.82), 0.42, (u, y) => bulb(mid + u, y, 0.69)));
}
/** The upright sign. It stands out from the wall, with bulbs down its edges and a red tube on each side. */
function upright() {
  const y0 = 7.3, y1 = 13.9, r = 0.6, d0 = 0.55, t = 0.27, round = (c: number, y: number, from: number) => Array.from({ length: 7 }, (_, i) => { const a = from + Math.PI / 2 * i / 6; return [c + r * Math.cos(a), y + r * Math.sin(a)]; });
  const edge = [[d0, y0], ...round(sign - r, y0 + r, -Math.PI / 2), ...round(sign - r, y1 - r, 0), [d0, y1]];
  run('red', edge, mid - t, mid + t, RED);
  // Two stays hold it to the wall over the roof edge.
  for (const y of [8.6, 12.4]) box('steel', mid - 0.75, mid + 0.75, y - 0.04, y + 0.04, 0.55, 0.7);
  PARTS.into('wire', () => {
    along(edge.slice(1, -1), 0.34, (d, y) => { for (const k of [-1, 1]) bulb(mid + k * (t + 0.03), y, d + 0.01, 0.045); });
    const inner = [[d0 + 0.25, y0 + 0.45], [sign - 0.35, y0 + 0.45], [sign - 0.35, y1 - 0.45], [d0 + 0.25, y1 - 0.45], [d0 + 0.25, y0 + 0.45]];
    for (const k of [-1, 1]) for (let i = 1; i < inner.length; i++) {
      const [a, b] = [inner[i - 1], inner[i]], s = mid + k * (t + 0.025);
      box('glow', s - 0.025, s + 0.025, Math.min(a[1], b[1]) - 0.03, Math.max(a[1], b[1]) + 0.03, Math.min(a[0], b[0]) - 0.03, Math.max(a[0], b[0]) + 0.03, NEON);
    }
  });
}
/** The marquee: a white half circle in a bronze arch, over a board with rows of loose letters that nobody can read. */
function marquee() {
  const foot = 3.75, half = (r: number) => arch(r, foot, foot + r);
  hoop('ochre', half(2.62), half(2.25), 0.5, 2, BRONZE);
  hoop('white', half(2.1), null, 0.5, 1.7);
  hoop('red', half(1.98), half(1.9), 1.6, 1.72, RED);
  for (const k of [-1, 1]) box('black', mid + k * 2.6 - 0.5, mid + k * 2.6 + 0.5, 3.1, foot, 0.4, 1.95);
  box('black', mid - 2.1, mid + 2.1, 2.65, foot, 0.4, 1.78);
  box('white', mid - 1.98, mid + 1.98, 2.76, foot - 0.08, 1.7, 1.82);
  PARTS.into('wire', () => {
    for (let row = 0; row < 3; row++) {
      let s = mid - 1.8;
      for (let i = 0; s < mid + 1.7; i++) {
        const long = 0.16 + 0.34 * Math.abs(Math.sin(row * 7.3 + i * 2.7)), end = Math.min(s + long, mid + 1.8);
        if (Math.sin(row * 3.1 + i * 5.3) > -0.75) for (let u = s; u < end - 0.05; u += 0.1) box('black', u, u + 0.06, 2.88 + row * 0.27, 3.02 + row * 0.27, 1.8, 1.83);
        s = end + 0.14;
      }
    }
    along(half(2.44), 0.3, (u, y) => bulb(mid + u, y, 2.01));
    for (let s = mid - 1.8; s <= mid + 1.81; s += 0.4) for (const d of [0.75, 1.5]) bulb(s, 2.64, d, 0.04);
  });
}
/** A white awning with two red stripes on its edge. */
function awning(s0: number, s1: number) {
  const curve = (o: number) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 * i / 8; return [0.3 + (1.15 + o) * Math.sin(a), 3.3 + (0.85 + o) * Math.cos(a)]; });
  run('white', [[0.3, 2.85], [0.3, 4.15], ...curve(0).slice(1), [1.45, 2.85]].reverse(), s0, s1);
  for (const [y0, y1] of [[2.93, 3.05], [3.17, 3.29]]) box('red', s0 - 0.01, s1 + 0.01, y0, y1, 0.32, 1.465, RED);
}
function doors() {
  box('pale', 0, wide, -0.6, 2.85, 0.2, 0.36, BASE);
  // Four glass doors, and a sales window between them.
  box('black', mid - 2.35, mid + 2.35, -0.3, 2.65, 0.2, 0.42);
  for (const [a, b] of [[-2.25, -1.4], [-1.32, -0.62], [0.62, 1.32], [1.4, 2.25]]) box('glow', mid + a, mid + b, 0.12, 2.45, 0.3, 0.45, HALL);
  box('red', mid - 0.52, mid + 0.52, -0.3, 1, 0.3, 0.5, RED);
  box('glow', mid - 0.46, mid + 0.46, 1.05, 2.4, 0.3, 0.48, HALL);
  // Posters in lit cases.
  [[2.0, 1.5], [4.6, 0.75], [mid + 3.35, 0.75], [mid + 4.75, 1], [mid + 6.6, 1]].forEach(([s, w], i) => {
    box('black', s - w / 2 - 0.08, s + w / 2 + 0.08, 0.62, 2.38, 0.3, 0.44);
    box(['cream', 'teal', 'ochre', 'blue', 'pink'][i] as Tone, s - w / 2, s + w / 2, 0.7, 2.3, 0.4, 0.46, PRINT);
    box(['green', 'cream', 'black', 'ochre', 'cream'][i] as Tone, s - w * 0.2, s + w * 0.26, 1.2, 2, 0.4, 0.463, PRINT);
    box('white', s - w * 0.36, s + w * 0.36, 0.86, 1.02, 0.4, 0.465, PRINT);
  });
}
/** Builds the front. */
export function theatre() {
  wall();
  arches();
  upright();
  marquee();
  awning(0.15, mid - 3.15);
  awning(mid + 3.15, wide - 0.1);
  doors();
}
