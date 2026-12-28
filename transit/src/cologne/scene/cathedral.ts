// The cathedral as plain mass, at its true size. It is a back wall of the kit: it sinks when the view comes from the south, and leaves its floor plan.
import { ConeGeometry, CylinderGeometry } from 'three';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { strips } from '../../shapes.ts';
import { DOM, TERRACE } from '../dims.ts';
import { CATHEDRAL } from '../map.ts';
import { band, body, column, PARTS, post, shut } from './grey.ts';
import type { Tone } from './grey.ts';

const FLOOR = TERRACE.top;
/** An upright shape with eight sides: its radius to a side at the foot and at the top. */
function eight(tone: Tone, [x, z]: Point, r0: number, r1: number, low: number, high: number) {
  const k = 1 / Math.cos(Math.PI / 8), g = r1 > 0 ? new CylinderGeometry(r1 * k, r0 * k, high - low, 8) : new ConeGeometry(r0 * k, high - low, 8);
  PARTS.add(g.toNonIndexed().rotateY(Math.PI / 8).translate(x, FLOOR + (low + high) / 2, z), tone);
}
/** A square shaft. */
const shaft = (tone: Tone, [x, z]: Point, half: number, low: number, high: number) => PARTS.box(tone, x - half, x + half, FLOOR + low, FLOOR + high, z - half, z + half);
/** A house with a pitched roof along x or z. */
function gabled(along: 'x' | 'z', a: number, b: number, mid: number, half: number, eaves: number, ridge: number) {
  const y = [0, eaves, ridge].map(v => FLOOR + v);
  PARTS.prism('wall', [[mid - half, y[0]], [mid + half, y[0]], [mid + half, y[1]], [mid - half, y[1]]], along, a, b);
  PARTS.prism('steel', [[mid - half - 0.5, y[1]], [mid + half + 0.5, y[1]], [mid, y[2]]], along, a, b);
}
/** The piers along the nave: every bay on both sides, clear of the arms and the towers. */
const BAYS = Array.from({ length: 13 }, (_, i) => 18 + i * 7.5).filter(x => Math.abs(x - DOM.arms.x) > 11 && x < 108);
function mass() {
  const { tower, base, storey, turret, gallery, ridge, eaves, aisle, middle, towers, crossing, choir, nave, arms } = DOM;
  body('wall', CATHEDRAL, FLOOR + 0.02, FLOOR + aisle - 3);
  // The aisles' roofs lean on the nave.
  for (const s of [-1, 1]) { const a = nave.z + s * nave.half, b = nave.z + s * 22; PARTS.add(faces([[[nave.x0, FLOOR + aisle - 3, b], [111, FLOOR + aisle - 3, b], [111, FLOOR + aisle + 6, a], [nave.x0, FLOOR + aisle + 6, a]]].map(q => s > 0 ? q : [...q].reverse())), 'steel'); }
  gabled('x', nave.x0, nave.x1, nave.z, nave.half, eaves, ridge);
  gabled('z', arms.z0, arms.z1, arms.x, arms.half, eaves, ridge);
  // The choir ends round.
  eight('wall', choir, nave.half, nave.half, 0, eaves);
  eight('steel', choir, nave.half + 0.5, 0, eaves, ridge);
  eight('wall', choir, 15.5, 15.5, 0, aisle + 2);
  // The small tower over the crossing.
  eight('zinc', crossing, 3.6, 3.4, eaves, 80);
  eight('zinc', crossing, 3.4, 0, 80, middle);
  // Each pier carries a point.
  for (const x of BAYS) for (const s of [-1, 1]) {
    const p: Point = [x, nave.z + s * 20.5];
    PARTS.box('wall', x - 0.8, x + 0.8, FLOOR, FLOOR + 31, p[1] - 2, p[1] + 2);
    eight('wall', p, 0.9, 0, 31, 40);
  }
  for (const t of towers) {
    shaft('wall', t, 10.6, 0, storey);
    shaft('wall', t, 9.6, storey, base);
    eight('wall', t, 8.4, 8.2, base, gallery);
    eight('wall', t, 7.7, 0, gallery, tower);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const p: Point = [t[0] + a * 8.6, t[1] + b * 8.6];
      shaft('wall', [t[0] + a * 9.4, t[1] + b * 9.4], 2, 0, storey + 8);
      eight('wall', p, 1.7, 1.5, base, base + 22);
      eight('wall', p, 1.6, 0, base + 22, turret);
    }
  }
}
/** Builds the cathedral, and the floor plan that stays when it has sunk. */
export function cathedral() {
  body('floor', CATHEDRAL, 0, FLOOR + 0.01, strips(CATHEDRAL, 0, FLOOR, 5));
  band('wall', shut(CATHEDRAL), -0.9, 0, FLOOR, FLOOR + 0.8, false);
  for (const x of BAYS) for (const off of [-15, -7.6, 7.6, 15]) column('wall', x, DOM.nave.z + off, 1, FLOOR, FLOOR + 0.8);
  for (const [x, z] of DOM.towers) for (const a of [-7, 7]) for (const b of [-7, 7]) post('wall', x + a, z + b, 0, 4.5, 4.5, FLOOR, FLOOR + 0.8);
  PARTS.into('back', mass);
}
