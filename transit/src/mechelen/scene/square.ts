// The city square: beds with plants, trees, cycle paths, road paint, terraces and the monument, where green.ts has them.
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, SphereGeometry, Vector3 } from 'three';
import { makeTrees } from '../../../../shared/diorama/trees.js';
import { within } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { PILLAR, STREET } from '../dims.ts';
import { BEDS, CYCLES, PIERS, PLANTERS, STROKES, TERRACES, TREES, pathY } from '../green.ts';
import { PAINT } from '../zebras.ts';
import { band, body, column, PARTS, post } from './grey.ts';

const T = makeTrees(PARTS), KERB = 0.16, WALK = STREET.walk - 0.05;
/** The plants of a bed: lavender, tall pale grass, green shrubs and pink flowers. share is how many of a hundred, and size a spray's own. */
const KINDS = [{ share: 34, tint: new Color(1.9, 0.95, 5.2), size: 0.2 }, { share: 24, tint: new Color(2.9, 2.0, 1.9), size: 0.27 }, { share: 32, tint: new Color(0.9, 1.05, 0.9), size: 0.24 }, { share: 10, tint: new Color(3.6, 0.7, 3.2), size: 0.17 }];
const EARTH = new Color(0.6, 0.55, 0.45), RED = new Color(1.75, 0.24, 1.05);
/** Smooth noise, 0 to 1, so that plants of one kind stand together. */
const patch = (x: number, z: number) => 0.5 + 0.25 * (Math.sin(x * 0.9 + 1.7 * Math.sin(z * 0.53)) + Math.sin(z * 1.1 + 2.1 * Math.sin(x * 0.61)));
/** Plants an outline from a height, thick with plants. */
function plants(line: readonly Point[], y: number, step = 0.4) {
  const xs = line.map(p => p[0]), zs = line.map(p => p[1]), spots = KINDS.map(() => [] as { x: number; y: number; z: number; n: Vector3; size: number }[]);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
    const u = x + (T.next() - 0.5) * step, v = z + (T.next() - 0.5) * step;
    if (![-0.25, 0.25].every(d => within([u + d, v], line) && within([u, v + d], line))) continue;
    let k = Math.min(99, Math.max(0, 100 * (patch(u, v) + (T.next() - 0.5) * 0.35)));
    const i = Math.max(0, KINDS.findIndex(q => (k -= q.share) < 0));
    spots[i].push({ x: u, y: y + KINDS[i].size * 0.35, z: v, n: new Vector3((T.next() - 0.5) * 0.7, 1, (T.next() - 0.5) * 0.7).normalize(), size: KINDS[i].size });
  }
  spots.forEach((s, i) => T.cover(s, KINDS[i].tint));
}
/** Lays the cycle paths and the paint on the roads. */
export function paths() {
  for (const { line, half } of CYCLES) if (line.length > 1) band('cycle', line, -half, half, (x, z) => pathY(x, z) - 0.1, pathY, false);
  for (const [a, b, half] of STROKES) band('paint', [a, b], -half, half, PAINT - 0.06, PAINT, false);
}
/** Builds the beds and the planters. */
export function beds() {
  for (const line of BEDS) { body('grass', line, -0.1, KERB, [], [], EARTH); plants(line, KERB); }
  for (const [x, z, long, wide] of PLANTERS) {
    const y = z < -110 && x < -30 ? WALK : 0, line: Point[] = [[x - long / 2, z - wide / 2], [x + long / 2, z - wide / 2], [x + long / 2, z + wide / 2], [x - long / 2, z + wide / 2]];
    post('sign', x, z, 0, long, wide, 0, y + 0.75);
    plants(line, y + 0.75, 0.26);
  }
}
/** Plants the trees. Each has its own green. */
export function trees() {
  for (const { x, z, high, red } of TREES) {
    const k = 0.88 + 0.26 * T.next(), warm = 0.92 + 0.16 * T.next();
    T.tree({ x, z, foot: 0, high, shape: 'round', lush: z < -88 ? 0.9 : 0.45, tint: red ? RED.clone().multiplyScalar(k) : new Color(1.05 * k * warm, 1.12 * k, 0.85 * k / warm) });
  }
}
/** A table with four chairs. */
function table(x: number, z: number, y: number) {
  PARTS.add(new CylinderGeometry(0.38, 0.38, 0.04, 12).translate(x, y + 0.74, z), 'wood');
  PARTS.add(new CylinderGeometry(0.03, 0.03, 0.72, 6).translate(x, y + 0.36, z), 'black');
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + x, c = Math.cos(a), s = Math.sin(a);
    PARTS.add(new BoxGeometry(0.42, 0.45, 0.42).rotateY(-a).translate(x + c * 0.72, y + 0.23, z + s * 0.72), 'black');
    PARTS.add(new BoxGeometry(0.05, 0.42, 0.42).rotateY(-a).translate(x + c * 0.92, y + 0.66, z + s * 0.92), 'black');
  }
}
/** Sets out the terraces: tables, sunshades, and glass screens at their sides. */
export function terraces() {
  TERRACES.forEach(([a, b, c, d], i) => {
    for (let x = a + 1.3; x < b - 0.9; x += 2.1) for (let z = c + 1.3; z < d - 0.9; z += 2.2) table(x, z, WALK);
    const shade = [new Color(0.55, 0.12, 0.12), new Color(1.25, 1.2, 1.05), new Color(0.2, 0.21, 0.23)][i];
    for (const x of [a + (b - a) * 0.27, a + (b - a) * 0.75]) {
      const z = (c + d) / 2;
      PARTS.add(new ConeGeometry(1.75, 0.5, 8, 1).translate(x, WALK + 2.7, z), 'cream', undefined, shade);
      PARTS.add(new CylinderGeometry(0.035, 0.035, 2.6, 6).translate(x, WALK + 1.3, z), 'zinc');
    }
    // The side at the houses stays open.
    const line: Point[] = [[a, c + 0.6], [a, d], [b, d], [b, c + 0.6]], gap = 0.9;
    for (const [p, q] of [[line[0], line[1]], [line[1], [(a + b) / 2 - gap, d]], [[(a + b) / 2 + gap, d], line[2]], [line[2], line[3]]] as [Point, Point][]) {
      PARTS.into('pane', () => band('glass', [p, q], -0.02, 0.02, WALK + 0.1, WALK + 1.45, false));
      for (const [x, z] of [p, q]) column('steel', x, z, 0.035, WALK, WALK + 1.5);
    }
  });
}
/** Builds the monument: brick piers with steel frames on top, a grey stone frame, and the old pillar with its ball. */
export function monument() {
  const [x, z] = PILLAR;
  for (const [u, v, high] of PIERS) {
    post('slab', u, v, 0, 1.36, 1.36, 0, 1.5);
    post('brick', u, v, 0, 1.25, 1.25, 1.5, high);
    PARTS.into('wire', () => {
      for (const i of [-0.55, 0.55]) for (const k of [-0.55, 0.55]) post('steel', u + i, v + k, 0, 0.07, 0.07, high, high + 1);
      for (const i of [-0.55, 0.55]) { post('steel', u + i, v, 0, 0.07, 1.17, high + 0.95, high + 1.02); post('steel', u, v + i, 0, 1.17, 0.07, high + 0.95, high + 1.02); }
    });
  }
  // The stone frame stands on the four inner piers and round the pillar.
  for (const i of [-1.7, 1.7]) { for (const k of [-1.7, 1.7]) post('slab', x + i, z + k, 0, 0.9, 0.9, 0, 7); post('slab', x + i, z, 0, 0.95, 4.3, 7, 7.8); post('slab', x, z + i, 0, 4.3, 0.95, 7, 7.8); }
  const dark = 'slab' as const;
  column(dark, x, z, 1.15, 0, 8.4);
  column(dark, x, z, 0.95, 8.4, 12.6);
  for (const y of [8.3, 10.3, 12.6]) column(dark, x, z, 1.12, y, y + 0.28);
  column(dark, x, z, 0.5, 12.88, 13.3);
  PARTS.add(new SphereGeometry(0.62, 14, 10).translate(x, 13.8, z), 'slab');
}
