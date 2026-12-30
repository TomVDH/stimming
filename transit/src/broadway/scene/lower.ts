// The lower station: an island between two tracks, escalators under a metal roof with two wings, timber beams, screens and boards, after photographs. No names.
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute } from 'three';
import { DOWN, edges, HALL, ledgeAt, LOWER, lower, trench } from '../dims.ts';
import { BOARDS, COLUMN, COLUMNS, ENDS, LIFT, middleAt, ROOF, roofAt, roofOver, ROOFS, SCREEN, SCREENS, SIGNS, step, STEPS, stepZ, TIMBERS, WALL } from '../lower.ts';
import type { Point } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { band, bar, body, glass, post } from './shapes.ts';
import { studs } from './studs.ts';

const { x0, x1, mid } = LOWER, SILVER = new Color(0.92, 0.95, 1), WARM = new Color(1.15, 1.08, 0.95), AMBER = new Color(1.6, 0.75, 0.12), LIGHT = new Color(1.5, 1.5, 1.4);
const box = (tone: Tone, a: number, b: number, y0: number, y1: number, c: number, d: number, tint?: Color) => PARTS.add(new BoxGeometry(b - a, y1 - y0, d - c).translate((a + b) / 2, (y0 + y1) / 2, (c + d) / 2), tone, undefined, tint);
const pipe = (tone: Tone, x: number, z: number, low: number, high: number, r: number, tint?: Color) => PARTS.add(new CylinderGeometry(r, r, high - low, 16).translate(x, (low + high) / 2, z), tone, undefined, tint);
/** One smooth sheet of a roof, lift metres over its underside. up is false for the side that people see. */
function sheet(roof: number, lift: number, up: boolean) {
  const { from, to } = ROOFS[roof], N = Math.ceil(to - from), M = 16, at: number[] = [], index: number[] = [];
  for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { const x = from + (to - from) * i / N, off = ROOF.wide * (2 * k / M - 1); at.push(x, roofAt(x, off, roof) + lift, mid + off); if (i < N && k < M) { const p = i * (M + 1) + k, q = p + M + 1; index.push(...(up ? [p, p + 1, q, q, p + 1, q + 1] : [p, q, p + 1, q, q + 1, p + 1])); } }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g.toNonIndexed();
}
/** A bar over the roof's width at x, short metres less at each end and dy metres from the underside, in pieces that follow the wings. */
function across(tone: Tone, x: number, roof: number, dy: number, broad: number, thick: number, short = 0) {
  const w = ROOF.wide - short, n = 8;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n].map(t => s * t * w); bar(tone, [x, mid + a], [x, mid + b], roofAt(x, a, roof) + dy, roofAt(x, b, roof) + dy, broad, thick); }
}
/** The roofs: silver sheets with seams, a white edge, and timber on a white beam under them. */
function roofs() {
  ROOFS.forEach(({ from, to }, i) => {
    const roof = i, n = Math.ceil((to - from) / 2.2), xs = Array.from({ length: n + 1 }, (_, k) => from + (to - from) * k / n);
    PARTS.add(sheet(roof, ROOF.thick, true), 'zinc', undefined, SILVER);
    PARTS.add(sheet(roof, 0, false), 'zinc', undefined, new Color(0.62, 0.62, 0.62));
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const [a, b] = [xs[k], xs[k + 1]]; bar('white', [a, mid + s * ROOF.wide], [b, mid + s * ROOF.wide], roofAt(a, ROOF.wide, roof) + ROOF.thick + 0.03, roofAt(b, ROOF.wide, roof) + ROOF.thick + 0.03, 0.1, 0.3); }
    for (const x of [from, to]) across('white', x, roof, ROOF.thick + 0.02, 0.1, 0.22);
    // Seams lie over the metal, and catch the light.
    for (let x = from + 0.55; x < to - 0.2; x += 0.55) across('zinc', x, roof, ROOF.thick + 0.035, 0.035, 0.05, 0.06);
    // The white beam in the low middle has a yellow line at its foot.
    for (let k = 0; k < n; k++) { const [a, b] = [xs[k], xs[k + 1]], [p, q] = [middleAt(a, roof), middleAt(b, roof)]; bar('white', [a, mid], [b, mid], p - 0.02, q - 0.02, 0.4, 0.5); bar('yellow', [a, mid], [b, mid], p - 0.47, q - 0.47, 0.42, 0.07); }
  });
  for (const { x, roof } of TIMBERS) across('wood', x, roof, -0.02, 0.2, 0.34);
}
/** The columns. One that holds a roof has struts to the wings. White ones fork over the hall. */
function columns() {
  for (const { x, z, foot, holds } of COLUMNS) {
    const y = foot === 'hall' ? HALL.y : lower(x), own = z - mid, roof = roofOver(x), top = holds === 'hall' ? HALL.y - 0.8 : roofAt(x, own, roof) - 0.35, metal = roof ? 'steel' : 'white';
    pipe('pale', x, z, y - 0.1, top, COLUMN, WARM);
    pipe('steel', x, z, y, y + 0.12, COLUMN + 0.05);
    if (holds === 'hall') continue;
    for (const s of own ? [Math.sign(own)] : [-1, 1]) for (const k of [-1.3, 1.3]) bar(metal, [x, z], [x + k, mid + s * ROOF.wide * 0.62], top - 1.1, roofAt(x + k, ROOF.wide * 0.62, roof) - 0.3, 0.13, 0.13);
  }
}
/** The lift: a steel frame with glass from the platform to the hall, and a way over from the hall. */
function lift() {
  const { x0: a, x1: b, half, top } = LIFT, y = lower(a), ring: Point[] = [[a, mid - half], [b, mid - half], [b, mid + half], [a, mid + half]], n = 6;
  glass(ring, y, top);
  for (let i = 0; i <= n; i++) for (const [k, p] of ring.entries()) { const q = ring[(k + 1) % 4], h = y + (top - y) * i / n; bar('steel', p, q, h + 0.05, h + 0.05, 0.12, 0.1); }
  body('zinc', ring, top, top + 0.2);
  box('floor', b, HALL.x0 + 0.05, HALL.y - 0.4, HALL.y, mid - half, mid + half);
  for (const s of [-1, 1]) { box('steel', b, HALL.x0, HALL.y + 1, HALL.y + 1.06, mid + s * half - 0.03, mid + s * half + 0.03); PARTS.into('pane', () => box('glass', b, HALL.x0, HALL.y, HALL.y + 1, mid + s * half - 0.02, mid + s * half + 0.02)); }
}
/** What stands on the platform: glass screens with benches and a map, boards for the next trains, and rails at both ends. */
function furniture() {
  for (const x of SCREENS) {
    const y = lower(x), a = x - SCREEN.long / 2, b = x + SCREEN.long / 2, h = SCREEN.high;
    PARTS.into('pane', () => { box('glass', a, b, y + 0.15, y + h, mid - 0.02, mid + 0.02); for (const s of [a, b]) box('glass', s - 0.02, s + 0.02, y + 0.15, y + h, mid - SCREEN.wing, mid + SCREEN.wing); });
    for (const s of [a, (a + b) / 2, b]) box('steel', s - 0.035, s + 0.035, y, y + h + 0.03, mid - 0.035, mid + 0.035);
    for (const s of [a, b]) for (const k of [-1, 1]) box('steel', s - 0.03, s + 0.03, y, y + h + 0.03, mid + k * SCREEN.wing - 0.03, mid + k * SCREEN.wing + 0.03);
    box('steel', a, b, y + h, y + h + 0.06, mid - 0.03, mid + 0.03);
    // A bench at each side of one half, and a blank map on the other.
    for (const k of [-1, 1]) { box('wood', a + 0.15, x - 0.15, y + 0.43, y + 0.49, mid + k * 0.27 - 0.2, mid + k * 0.27 + 0.2); for (const s of [a + 0.35, x - 0.4]) box('steel', s, s + 0.06, y, y + 0.43, mid + k * 0.27 - 0.15, mid + k * 0.27 + 0.15); }
    box('white', x + 0.35, b - 0.35, y + 0.85, y + 1.95, mid - 0.05, mid + 0.05);
    for (const k of [-1, 1]) box('blue', x + 0.35, b - 0.35, y + 1.75, y + 1.95, mid + k * 0.055 - 0.004, mid + k * 0.055 + 0.004);
  }
  for (const x of BOARDS) {
    const roof = 1, y = middleAt(x, roof) - 0.62;
    for (const s of [-1.55, 1.55]) {
      box('black', x - 0.09, x + 0.09, y - 0.42, y, mid + s - 0.85, mid + s + 0.85);
      for (const k of [-0.65, 0.65]) box('steel', x - 0.015, x + 0.015, y, roofAt(x, s, roof), mid + s + k - 0.015, mid + s + k + 0.015);
      // Two lines of amber light, one longer than the other. Nobody can read them.
      for (const side of [-1, 1]) for (const [i, long] of [1.35, 0.95].entries()) box('glow', x + side * 0.095 - 0.004, x + side * 0.095 + 0.004, y - 0.16 - i * 0.16, y - 0.09 - i * 0.16, mid + s - 0.72, mid + s - 0.72 + long, AMBER);
    }
  }
  for (const { x, north, south } of ENDS) {
    const y = lower(x), into = x > 0 ? -0.12 : 0.12;
    for (const h of [0.5, 1.05]) box('steel', x + into - 0.025, x + into + 0.025, y + h - 0.03, y + h + 0.03, north + 0.1, south - 0.1);
    for (let z = north + 0.1; z <= south; z += (south - north - 0.2) / 6) box('steel', x + into - 0.025, x + into + 0.025, y, y + 1.05, z - 0.025, z + 0.025);
  }
}
/** The walls beside the tracks: a low one with blank boards to the south, and planted concrete steps to the north. */
function walls() {
  const { from, to, high, bay } = WALL, n = Math.round((to - from) / bay);
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n, { ledge, floor } = trench((a + b) / 2), [p, q] = [ledgeAt(a), ledgeAt(b)], turn = Math.atan2(q - p, b - a);
    bar('slab', [a, p], [b, q], ledge + high, ledge + high, 0.24, high + 0.35);
    // Piers stand on the freight line's side, under a beam.
    bar('pale', [a, p + 0.22], [b, q + 0.22], ledge - 0.3, ledge - 0.3, 0.65, 0.45);
    post('pale', a, p + 0.2, turn, 0.6, 0.6, floor - 0.3, ledge - 0.3);
    post('steel', a, p, turn, 0.12, 0.3, ledge - 0.3, ledge + high + 0.1);
  }
  for (const x of SIGNS) {
    const y = lower(x), z = ledgeAt(x);
    for (const s of [-1, 1]) box('steel', x + s - 0.05, x + s + 0.05, y, y + 2.6, z - 0.05, z + 0.05);
    box('white', x - 1.5, x + 1.5, y + 1.75, y + 2.6, z - 0.14, z - 0.06);
    box('yellow', x - 1.5, x + 1.5, y + 1.75, y + 1.87, z - 0.15, z - 0.13);
  }
  // The steps sink with the bank that they hold.
  PARTS.into('earth', () => {
    const { from: a, to: b, rows, step: rise, beam } = STEPS, m = 14, xs = Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m);
    const line = (h: number): Point[] => xs.map(x => [x, stepZ(x, h)]);
    for (let r = 0; r < rows; r++) { const h = 0.5 + r * rise; band('slab', line(h), -0.28, 0.28, x => trench(x).ledge + h, x => trench(x).ledge + h + beam, false); }
    for (let x = a + 1.5; x < b; x += 3) { const h = 0.5 + rows * rise, t = trench(x).ledge; bar('slab', [x, stepZ(x, 0) - 0.05], [x + 0.001, stepZ(x, h) - 0.05], t, t, 0.3, 0.02); }
  });
}
/** Builds the lower station. */
export function lowerStation() {
  const xs = Array.from({ length: 13 }, (_, i) => x0 + (x1 - x0) * i / 12);
  // The island bends with its tracks, piece by piece.
  for (const [i, x] of xs.slice(1).entries()) { const a = edges(xs[i]), b = edges(x); body('floor', [[xs[i], a.north], [x, b.north], [x, b.south], [xs[i], a.south]], q => trench(q).ledge - 0.3, lower); }
  for (const k of ['north', 'south'] as const) studs(xs.map((x): Point => [x, edges(x)[k]]), [x0, mid], x => lower(x));
  roofs();
  columns();
  furniture();
  walls();
  lift();
  // Two escalators side by side, with dark handrails.
  PARTS.escalator(DOWN);
  for (const k of [-1, 0, 1]) { const z = DOWN.z + k * (DOWN.w / 2 - 0.06); bar('black', [DOWN.x1, z], [DOWN.x2, z], DOWN.y1 + 1.02, DOWN.y2 + 1.02, 0.1, 0.07); }
  // Dark treads lie on both.
  for (let x = DOWN.x1 + 0.35; x < DOWN.x2 - 0.1; x += 0.4) for (const k of [-1, 1]) box('black', x, x + 0.26, step(x) - 0.06, step(x) + 0.02, DOWN.z + k * DOWN.w / 4 - 0.42, DOWN.z + k * DOWN.w / 4 + 0.42);
  // Light lines hang over both edges of the platform.
  for (const s of [-1, 1]) for (let x = DOWN.x2 + 0.6; x < x1 - 2; x += 2.6) { const roof = 1; box('glow', x, x + 2.4, roofAt(x + 1.2, 4, roof) - 0.5, roofAt(x + 1.2, 4, roof) - 0.42, mid + s * 4 - 0.09, mid + s * 4 + 0.09, LIGHT); }
  post('steel', x1 - 1, mid, 0, 0.5, 0.5, lower(x1), lower(x1) + 0.95);
}
