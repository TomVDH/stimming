// Grandview Park: its lawn, paving and paths, the memorial in its ring of low walls, tables, benches, the flag, the shelter and the hire bicycles.
import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, ShapeUtils, TorusGeometry, Vector2 } from 'three';
import type { BufferGeometry, Color } from 'three';
import type { Tone } from '../../../../shared/diorama/parts.js';
import type { Point } from '../../lines.ts';
import { ground, STREET } from '../dims.ts';
import { PARASOLS } from '../built.ts';
import { BENCHES, BINS, DARK, EARTH, FLAG, LAWN, MEMORIAL, path, PATHS, PAVED, SHELTER, SLABS, STANDS, STEP, TABLES, WALL, WALLS } from '../park.ts';
import { sheet } from './built.ts';
import { band, bar, PARTS } from './grey.ts';
import { as } from './wall.ts';

// The grounds lie over each other in this order, over the land.
const TOPS = { lawn: 0.05, earth: 0.07, path: 0.09, paved: 0.11, dark: 0.125 };
const IRON = as(0x2a2c2e), TEAL = as(0x3f9c9a);
/** Puts pieces round one place: x and z of the place, and its turn. y counts from by over the ground there. */
function at([x, z]: Point, turn = 0, by = TOPS.paved) {
  const y = ground(x, z) + by, put = (g: BufferGeometry, tone: Tone, tint?: Color) => PARTS.add(g.rotateY(turn).translate(x, y, z), tone, undefined, tint);
  const box = (tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint?: Color) => put(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone, tint);
  const disc = (tone: Tone, r: number, y0: number, y1: number, tint?: Color, r1 = r, n = 32) => put(new CylinderGeometry(r1, r, y1 - y0, n).translate(0, (y0 + y1) / 2, 0), tone, tint);
  return { put, box, disc };
}
/** A flat ground of any outline. The shared sheet takes shapes with no hollow corner, so it goes there as triangles. */
function lay(tone: Tone, line: readonly Point[], top: number, tint?: Color) {
  for (const tri of ShapeUtils.triangulateShape(line.map(([x, z]) => new Vector2(x, z)), [])) sheet(tone, tri.map(i => line[i]), top, tint);
}
/** The memorial: a tall pointed shaft of pale stone with lower shoulders, on two round steps, with wreaths at its foot. */
function memorial() {
  const { put, box, disc } = at(MEMORIAL), stone = as(0xa09f99);
  disc('cream', 2.5, -0.2, 0.14, as(0x8b8a85)); disc('cream', 1.6, 0.14, 0.3, as(0x96958f)); box('cream', -0.8, 0.8, 0.3, 0.5, -0.8, 0.8, as(0x77777a));
  // Four sides that lean in.
  const shaft = (wide: number, deep: number, high: number, top: number, tint: Color) => { const g = new BoxGeometry(wide, high, deep), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * top); p.setZ(i, p.getZ(i) * top); } g.computeVertexNormals(); put(g.translate(0, 0.5 + high / 2, 0), 'cream', tint); };
  shaft(0.72, 1.06, 6.6, 0.52, stone); shaft(1.16, 0.6, 5.7, 0.56, as(0x96958f)); box('cream', -0.24, 0.24, 1.6, 2.3, 0.44, 0.5, as(0x5b5a55));
  for (const [x, z, turn] of [[-0.55, 1, 0.1], [0.1, 1.06, 0], [0.7, 0.95, -0.15], [1.05, 0.2, -1.4]]) {
    put(new TorusGeometry(0.21, 0.06, 6, 12).rotateX(-0.4).rotateY(-turn).translate(x, 0.55, z), 'leaf');
    for (let k = 0; k < 5; k++) put(new IcosahedronGeometry(0.05, 0).translate(x + 0.2 * Math.cos(k * 1.26), 0.57 + 0.18 * Math.sin(k * 1.26), z + 0.08), 'cream', as(0xb02a2c));
  }
}
/** A table of dark steel with four seats. */
function table(p: Point, i: number) {
  const { box, disc } = at(p, i * 0.5);
  disc('steel', 0.06, 0, 0.74, undefined, 0.06, 8); disc('cream', 0.62, 0.72, 0.77, as(0x2f4f49), 0.62, 8);
  for (let k = 0; k < 4; k++) { const a = at(p, i * 0.5 + k * Math.PI / 2); a.box('cream', 0.72, 1.06, 0.42, 0.46, -0.42, 0.42, IRON); a.box('cream', 0.05, 0.9, 0.2, 0.25, -0.03, 0.03, IRON); a.box('cream', 0.85, 0.9, 0.2, 0.42, -0.03, 0.03, IRON); }
  box('steel', -0.3, 0.3, 0, 0.03, -0.3, 0.3);
}
/** A bench of boards. It looks along its own z. */
function bench({ at: p, deg, hue }: typeof BENCHES[number]) {
  const { box } = at(p, deg * Math.PI / 180, TOPS.lawn), tint = hue === 'blue' ? as(0x2f7fb8) : as(0xc4762c);
  box('slab', -1.1, 1.1, -0.1, 0.05, -0.5, 0.5);
  for (let k = 0; k < 3; k++) box('cream', -0.9, 0.9, 0.46, 0.5, -0.2 + k * 0.15, -0.08 + k * 0.15, tint);
  for (let k = 0; k < 3; k++) box('cream', -0.9, 0.9, 0.58 + k * 0.14, 0.69 + k * 0.14, -0.3 - k * 0.03, -0.26 - k * 0.03, tint);
  for (const s of [-0.75, 0.75]) { box('cream', s - 0.03, s + 0.03, 0.05, 0.46, -0.2, 0.2, IRON); box('cream', s - 0.03, s + 0.03, 0.46, 0.98, -0.38, -0.32, IRON); }
}
/** The flag hangs down in still air. */
function flag() {
  const { put, box, disc } = at(FLAG, 0, TOPS.lawn);
  disc('steel', 0.24, -0.1, 0.12, undefined, 0.2, 12); disc('cream', 0.075, 0.1, 8, as(0x2f3f38), 0.045, 10); put(new IcosahedronGeometry(0.12, 1).translate(0, 8.05, 0), 'steel');
  // The cloth hangs in folds: a red field, a pale one and a red one.
  ([[7.75, 7.15, 0xb0262c, 0.1], [7.2, 6.55, 0xd8d5cd, 0.16], [6.6, 5.95, 0xb0262c, 0.22]] as const).forEach(([up, low, tint, wide], i) => { for (let k = 0; k < 3; k++) box('cream', 0.05 + k * wide * 0.7, 0.05 + (k + 1) * wide * 0.72, low - k * 0.12, up - k * 0.1, -0.05 + 0.05 * ((k + i) % 2), 0.01 + 0.05 * ((k + i) % 2), as(tint)); });
}
/** The shelter of the bus stop: glass on dark posts, a flat clear roof, a bench, and a plain lit panel at its end. */
function shelter() {
  const { x0, x1, z0, z1 } = SHELTER, m: Point = [(x0 + x1) / 2, (z0 + z1) / 2], { box } = at(m), w = (x1 - x0) / 2, d = (z1 - z0) / 2;
  box('floor', -w - 0.6, w + 0.6, -0.25, 0.01, -d - 0.3, d + 0.3);
  for (let i = 0; i < 4; i++) { const x = -w + i * 2 * w / 3; box('cream', x - 0.04, x + 0.04, 0, 2.5, -d, -d + 0.08, IRON); box('cream', x - 0.03, x + 0.03, 2.4, 2.5, -d, d + 0.2, IRON); }
  for (const v of [0.35, 2.42]) box('cream', -w, w, v, v + 0.06, -d, -d + 0.07, IRON);
  for (const x of [-w, w]) box('cream', x - 0.04, x + 0.04, 0, 2.5, d - 0.08, d, IRON);
  for (let i = 0; i < 3; i++) box('pale', -w + 0.08 + i * 2 * w / 3, -w - 0.08 + (i + 1) * 2 * w / 3, 0.42, 0.5, -d + 0.02, -d + 0.05);
  box('zinc', -w - 0.1, w + 0.1, 2.5, 2.57, -d - 0.1, d + 0.35, as(0xaab3b2, 'zinc'));
  box('wood', -w + 0.5, w - 1, 0.45, 0.5, -d + 0.2, -d + 0.6); for (const x of [-w + 0.8, 0, w - 1.3]) box('cream', x - 0.03, x + 0.03, 0, 0.45, -d + 0.3, -d + 0.5, IRON);
  box('cream', -w - 0.1, -w + 0.1, 0.1, 2.2, -d, d, IRON); for (const s of [-1, 1]) box('glow', -w + s * 0.1 - 0.012, -w + s * 0.1 + 0.012, 0.35, 2.05, -d + 0.14, d - 0.14, as(0xb7b9b2, 'glow'));
}
/** One hire bicycle. It looks along its own x. */
function bicycle(p: Point, turn: number) {
  const { put, box } = at(p, turn, STREET.kerb), PAINT = as(0x3d7f9e);
  const tube = (a: number[], b: number[], r: number, tint: Color) => { const dx = b[0] - a[0], dy = b[1] - a[1]; put(new BoxGeometry(Math.hypot(dx, dy), r, r).rotateZ(Math.atan2(dy, dx)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), 'cream', tint); };
  for (const x of [-0.52, 0.52]) { put(new TorusGeometry(0.31, 0.025, 5, 16).translate(x, 0.34, 0), 'black'); box('cream', x - 0.3, x + 0.3, 0.48, 0.66, -0.03, 0.03, PAINT); }
  tube([-0.52, 0.34], [-0.05, 0.32], 0.04, PAINT); tube([-0.05, 0.32], [0.38, 0.72], 0.06, PAINT); tube([-0.05, 0.32], [-0.18, 0.86], 0.045, PAINT); tube([0.52, 0.34], [0.36, 0.98], 0.045, IRON);
  box('black', -0.32, -0.06, 0.86, 0.92, -0.08, 0.08); box('cream', 0.32, 0.38, 0.97, 1.01, -0.28, 0.28, IRON); box('cream', 0.42, 0.72, 0.72, 0.94, -0.17, 0.17, IRON);
}
/** The stands of the hire bicycles, and a red post at their end. */
function stands() {
  const { x, from, to, step, full } = STANDS, n = Math.floor((from - to) / step), y = (z: number) => ground(x, z) + STREET.kerb;
  bar('steel', [x + 0.45, from], [x + 0.45, to], y(from) + 0.05, y(to) + 0.05, 0.5, 0.05);
  for (let i = 0; i < n; i++) {
    const z = from - (i + 0.5) * step, { box } = at([x + 0.5, z], 0, STREET.kerb), taken = (Math.sin(i * 12.99 + 4.1) * 43758.5 % 1 + 1) % 1 < full;
    box('cream', -0.06, 0.12, 0, 0.72, -0.09, 0.09, as(0x7a7d80)); box('cream', -0.08, 0.14, 0.62, 0.78, -0.1, 0.1, IRON);
    if (taken) bicycle([x - 0.3, z], 0);
  }
  const { box } = at([x + 0.4, from + 0.9], 0, STREET.kerb); box('cream', -0.2, 0.2, 0, 2.1, -0.12, 0.12, as(0xb0322f)); box('glass', -0.14, 0.14, 1.1, 1.5, 0.12, 0.13);
}
/** The red parasols at the kerb before the orange house across the street, each with a long table. */
function parasols() {
  for (const p of PARASOLS) {
    const { put, box, disc } = at(p, 0, STREET.kerb), cloth = as(0xb8322e);
    disc('cream', 0.03, 0, 2.7, IRON, 0.03, 8); put(new CylinderGeometry(0.06, 1.42, 0.52, 8, 1).translate(0, 2.56, 0), 'cream', cloth); put(new CylinderGeometry(1.42, 1.42, 0.2, 8, 1, true).translate(0, 2.21, 0), 'cream', cloth);
    box('cream', -0.75, 0.75, 0.72, 0.77, -0.28, 0.28, TEAL); for (const s of [-1, 1]) box('cream', -0.75, 0.75, 0.42, 0.46, s * 0.4 - 0.09, s * 0.4 + 0.09, TEAL); for (const s of [-0.55, 0.55]) box('wood', s - 0.04, s + 0.04, 0, 0.72, -0.2, 0.2);
  }
}
/** Builds the park. */
export function park() {
  sheet('grass', LAWN, TOPS.lawn);
  sheet('floor', EARTH, TOPS.earth, as(0x7d7261, 'floor'));
  for (const p of PATHS) lay('floor', path(p), TOPS.path, as(0x6f6f6e, 'floor'));
  for (const line of PAVED) lay('floor', line, TOPS.paved, as(0xa09c91, 'floor'));
  for (const line of DARK) lay('floor', line, TOPS.dark, as(0x66676a, 'floor'));
  for (const { at: [x, z], long, wide } of SLABS) sheet('floor', [[x - long / 2, z - wide / 2], [x + long / 2, z - wide / 2], [x + long / 2, z + wide / 2], [x - long / 2, z + wide / 2]], TOPS.dark, as(0xa09c91, 'floor'));
  const over = (by: number) => (x: number, z: number) => ground(x, z) + by;
  for (const line of WALLS) band('slab', line, -WALL.half, WALL.half, over(-0.2), over(TOPS.paved + WALL.high));
  band('slab', STEP, -0.22, 0.22, over(-0.1), over(TOPS.paved + 0.13), false);
  TABLES.forEach(table);
  BENCHES.forEach(bench);
  for (const [i, p] of BINS.entries()) { const { box } = at(p, 0.2 * i); box('cream', -0.3, 0.3, 0.05, 1, -0.34, 0.34, IRON); box('cream', -0.33, 0.33, 1, 1.08, -0.38, 0.38, as(0x3a3c40)); }
  stands();
  // The high things sink with the row on the west side. The parasols go with the east side.
  PARTS.into('back', () => { memorial(); flag(); shelter(); });
  PARTS.into('front', parasols);
}
