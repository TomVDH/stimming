// The stone building at the square: its wings with their roofs, the dome, the towers and the porches. Plain shapes, read from the height model.
import { CircleGeometry, CylinderGeometry, RingGeometry } from 'three';
import { DOME, HOUSE, TOWERS } from '../dims.ts';
import { faces } from '../../shapes.ts';
import { PARTS } from './grey.ts';

type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
/** A roof with four slopes over a rectangle: from y0 at the edge to y1, by in metres further in. */
function hip([a, b, c, d]: Rect, y0: number, y1: number, by: number) {
  const [p, q, r, s] = [a + by, b - by, c + by, d - by];
  PARTS.known('zinc', faces([
    [[a, y0, d], [b, y0, d], [q, y1, s], [p, y1, s]], [[b, y0, c], [a, y0, c], [p, y1, r], [q, y1, r]],
    [[b, y0, d], [b, y0, c], [q, y1, r], [q, y1, s]], [[a, y0, c], [a, y0, d], [p, y1, s], [p, y1, r]],
    [[p, y1, s], [q, y1, s], [q, y1, r], [p, y1, r]],
  ]), [{ lo: [a + by * 0.6, y0 - 0.5, c + by * 0.6], hi: [b - by * 0.6, y1 - 0.4, d - by * 0.6] }]);
}
const block = (tone: 'wall' | 'pale' | 'slab', [a, b, c, d]: Rect, y0: number, y1: number, out = 0) => PARTS.box(tone, a - out, b + out, y0, y1, c - out, d + out);
/** Builds the wings, the court between them, and the porches. */
function wings() {
  const { eaves, top, court, west, east, north, inner, porch, gable } = HOUSE;
  for (const r of [west, east, north]) {
    block('wall', r, 0, eaves);
    // Two pale bands: over the arcade, and under the roof.
    block('pale', r, 11.2, 11.9, 0.25);
    block('pale', r, eaves - 0.9, eaves, 0.45);
    hip(r, eaves, top, 4.4);
  }
  block('slab', inner, 0, court);
  for (const { rect, eaves: y, top: t } of [porch, gable]) { block('wall', rect, 0, y); block('pale', rect, y - 0.7, y, 0.3); hip(rect, y, t, 3); }
}
/** Builds the dome: a square drum with a half-round window in each side, four curved faces, and the lantern. */
function dome() {
  const { x, z, half, foot, curve, lantern, fan, tip } = DOME, base = HOUSE.court;
  PARTS.box('wall', x - half, x + half, base, foot, z - half, z + half);
  PARTS.box('pale', x - half - 0.5, x + half + 0.5, foot - 0.8, foot, z - half - 0.5, z + half + 0.5);
  const quads: number[][][] = [], at = ([w, y]: [number, number], k: number, s: number) => { const [u, v] = [[w * s, w], [w, -w * s], [-w * s, -w], [-w, w * s]][k]; return [x + u, y, z + v]; };
  curve.slice(1).forEach((q, i) => { for (let k = 0; k < 4; k++) quads.push([at(curve[i], k, -1), at(curve[i], k, 1), at(q, k, 1), at(q, k, -1)]); });
  // The field knows it as a pile of flat boxes that lie inside.
  PARTS.known('zinc', faces(quads), curve.slice(1).map(([w, y], i) => ({ lo: [x - w, curve[i][1], z - w], hi: [x + w, y, z + w] })));
  // The arms of the hall below: a round roof to each side of the drum.
  for (const k of [0, 1, 2, 3]) {
    const turn = k * Math.PI / 2, lift = half + 0.25;
    const on = (g: CircleGeometry | RingGeometry, out: number, y: number) => g.translate(0, y, lift + out).rotateY(turn).translate(x, 0, z);
    PARTS.add(on(new CircleGeometry(fan.r, 28, 0, Math.PI), 0, fan.y), 'black');
    PARTS.add(on(new RingGeometry(fan.r, fan.r + 1.3, 28, 1, 0, Math.PI), 0.12, fan.y), 'white');
    PARTS.add(on(new RingGeometry(3, 3.5, 20, 1, 0, Math.PI), 0.08, fan.y), 'white');
    for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8, g = new CylinderGeometry(0.14, 0.14, fan.r - 3, 4).translate(0, 3 + (fan.r - 3) / 2, 0).rotateZ(a - Math.PI / 2); PARTS.add(g.translate(0, fan.y, lift + 0.06).rotateY(turn).translate(x, 0, z), 'white'); }
    // The window goes on down to the court's roof.
    const w = fan.r, [u, v] = [[0, 1], [1, 0], [0, -1], [-1, 0]][k], [px, pz] = [x + u * lift, z + v * lift], [dx, dz] = [u ? 0.05 : w, v ? 0.05 : w];
    PARTS.box('black', px - dx, px + dx, base + 1.5, fan.y - 0.4, pz - dz, pz + dz);
  }
  const { r, top, cap } = lantern, low = curve[curve.length - 1][1];
  PARTS.known('pale', new CylinderGeometry(r, r, top - low, 8).translate(x, (top + low) / 2, z), [{ lo: [x - r * 0.8, low, z - r * 0.8], hi: [x + r * 0.8, top, z + r * 0.8] }]);
  PARTS.add(new CylinderGeometry(r + 0.4, r + 0.4, 0.5, 8).translate(x, top, z), 'pale');
  PARTS.add(new CylinderGeometry(0.9, r, cap - top, 8).translate(x, (cap + top) / 2, z), 'zinc');
  PARTS.add(new CylinderGeometry(0.05, 0.7, tip - cap, 8).translate(x, (tip + cap) / 2, z), 'zinc');
}
/** Builds the towers: a round wall, a bell-shaped cap, and a thin top. */
function towers() {
  for (const { x, z, r, top, tip } of TOWERS) {
    const n = r > 4 ? 24 : 12, tall = tip - top, foot = r > 4 ? 0 : HOUSE.eaves - 1;
    PARTS.known('wall', new CylinderGeometry(r, r, top - foot, n).translate(x, (top + foot) / 2, z), [{ lo: [x - r * 0.8, foot, z - r * 0.8], hi: [x + r * 0.8, top, z + r * 0.8] }]);
    PARTS.add(new CylinderGeometry(r + 0.35, r + 0.35, 0.7, n).translate(x, top, z), 'pale');
    // Each ring is a share of the radius at a share of the height.
    const cap: [number, number][] = [[1, 0], [0.97, 0.12], [0.85, 0.24], [0.62, 0.34], [0.3, 0.41], [0.24, 0.44], [0.24, 0.62], [0.3, 0.64], [0.12, 0.76], [0.015, 1]];
    cap.slice(1).forEach(([b, v], i) => { const [a, u] = cap[i]; PARTS.add(new CylinderGeometry(b * r, a * r, (v - u) * tall, n, 1, true).translate(x, top + (u + v) / 2 * tall, z), 'zinc'); });
  }
}
/** The four short round roofs that lead from the dome to the wings and to the train hall. */
function arms() {
  const { x, z, half } = DOME, [a, b, c, d] = HOUSE.inner, y = HOUSE.court, r = 8.5, rise = 6;
  const line = (n = 12): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * i / n; return [-Math.cos(t) * r, y + Math.sin(t) * rise]; });
  PARTS.prism('zinc', line().map(([u, h]) => [z + u, h]), 'x', x + half, b);
  PARTS.prism('zinc', line().map(([u, h]) => [z + u, h]), 'x', a, x - half);
  PARTS.prism('zinc', line().map(([u, h]) => [x + u, h]), 'z', z + half, d);
  PARTS.prism('zinc', line().map(([u, h]) => [x + u, h]), 'z', c, z - half);
}
/** Builds all of it. The walls are shut: the hall inside comes later. */
export function building() { wings(); arms(); dome(); towers(); }
