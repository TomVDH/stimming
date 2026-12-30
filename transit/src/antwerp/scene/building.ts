// The stone building at the square: its wings round a cross-shaped hall, the glass front between two round towers, the two great gates and the towers.
// The dome has a file of its own. The floors' heights and the fronts follow photographs.
import { BufferGeometry, CylinderGeometry } from 'three';
import { CROSS, HOUSE, TOWERS } from '../dims.ts';
import type { Rect } from '../dims.ts';
import { faces } from '../../shapes.ts';
import { PARTS } from './grey.ts';
import { dome } from './dome.ts';
import { inside } from './inside.ts';
import { arch, block, EAST, glass, hole, NORTH, rail, ring, sash, SOUTH, wall, WEST } from './stone.ts';
import type { Face } from './stone.ts';

const { band, eaves, knee, top, court, west, east, north, inner, centre, gate } = HOUSE;
/** A roof with a steep part and a flat one, over a rectangle. */
function mansard([a, b, c, d]: Rect) {
  const ring4 = (by: number, y: number): number[][] => [[a + by, y, d - by], [b - by, y, d - by], [b - by, y, c + by], [a + by, y, c + by]];
  // The steep part swells a little, as it does there.
  const rings = [ring4(-0.3, eaves), ring4(0.35, eaves + 2.4), ring4(1.2, eaves + 4.3), ring4(2.3, knee), ring4(5.4, top)], quads: number[][][] = [];
  rings.slice(1).forEach((q, i) => { for (let k = 0; k < 4; k++) quads.push([rings[i][k], rings[i][(k + 1) % 4], q[(k + 1) % 4], q[k]]); });
  quads.push(rings[4]);
  PARTS.known('zinc', faces(quads), [{ lo: [a + 1.4, eaves - 0.2, c + 1.4], hi: [b - 1.4, knee - 0.4, d - 1.4] }, { lo: [a + 4, knee - 0.4, c + 4], hi: [b - 4, top - 0.3, d - 4] }]);
}
/** One bay of a wing's front: an arch at the street, two floors of windows, and a dormer in the roof. */
function bay(f: Face, u: number, w: number) {
  arch(f, u, w * 0.56, 0.6, 8.7);
  sash(f, u, w * 0.42, 13, 17.4, true);
  sash(f, u, w * 0.4, 19.5, 22.8);
  // The dormer: a small stone house with a window. It stands out of the steep roof.
  const r = w * 0.27;
  block(f, 'pale', u - r, u + r, eaves, eaves + 3.4, -2.4, 0.3);
  glass(f, u, r * 1.1, eaves + 0.7, eaves + 3, false, 0.33);
  block(f, 'pale', u - r - 0.25, u + r + 0.25, eaves + 3.4, eaves + 3.8, -2.4, 0.55);
  wall(f, 'pale', [[u - r - 0.2, eaves + 3.8], [u + r + 0.2, eaves + 3.8], [u, eaves + 4.9]], [], -2.4, 0.45);
}
/** The bands that run along a front from u0 to u1, and the pale stones at its two ends. */
function bands(f: Face, u0: number, u1: number, ends = true) {
  block(f, 'pale', u0, u1, 0, 0.6, 0, 0.3);
  block(f, 'pale', u0, u1, band - 1.1, band - 0.75, 0, 0.3);
  block(f, 'pale', u0, u1, band, band + 0.5, 0, 0.6);
  block(f, 'pale', u0, u1, 18.2, 18.5, 0, 0.25);
  block(f, 'pale', u0, u1, eaves - 0.55, eaves, 0, 0.75);
  block(f, 'pale', u0, u1, eaves - 1.9, eaves - 1.7, 0, 0.3);
  if (ends) PARTS.into('wire', () => { for (const [a, b] of [[u0, u0 + 1], [u1 - 1, u1]]) for (let y = 0.8; y < eaves - 2; y += 1.3) block(f, 'pale', a, b, y, y + 0.8, 0, 0.16); });
}
/** Builds the walls: solid stone with the cross-shaped hall left out, then the fronts. */
function wings() {
  const holes = Object.values(CROSS);
  for (const [r, y] of [[west, eaves], [east, eaves], [north, eaves], [inner, court]] as const) PARTS.slab('wall', r[0], r[1], 0, y, r[2], r[3], holes);
  // The court's roof closes the arms of the hall, but for the south one with its glass.
  PARTS.slab('slab', inner[0], inner[1], court, court + 0.4, inner[2], inner[3], [CROSS.square, CROSS.south]);
  for (const r of [west, east, north]) mansard(r);
  const { mid, half } = gate, [a, b] = [mid - half, mid + half];
  // The front at the square: three bays beside each tower.
  for (const [z0, z1] of [[12.4, 28], [-48.8, -33.2]]) {
    const f: Face = { x: west[0], z: (z0 + z1) / 2, turn: NORTH }, h = (z1 - z0) / 2;
    bands(f, -h, h);
    for (const k of [-1, 0, 1]) bay(f, k * h * 0.64, h * 0.64);
  }
  // The two long sides: three bays on each side of the gate.
  for (const [z, turn] of [[west[3], WEST], [east[2], EAST]] as const) for (const [x0, x1] of [[west[0], a], [b, west[1]]]) {
    const f: Face = { x: (x0 + x1) / 2, z, turn }, h = (x1 - x0) / 2, w = 2 * h / 3;
    bands(f, -h, h);
    for (const k of [-1, 0, 1]) bay(f, k * w * 0.96, w);
  }
}
/** Builds the middle of the front at the square: an arcade, a row of windows, the tall glass wall, a clock, and a round hood over it. */
function front() {
  const { x, z0, z1, bays, glass: [g0, g1], top: head, hood } = centre, f: Face = { x, z: (z0 + z1) / 2, turn: NORTH }, h = (z1 - z0) / 2, us = bays.map(z => z - f.z), mids = us.slice(1).map((u, i) => [(u + us[i]) / 2, u - us[i]]);
  // The wall is open where its glass is, so that daylight falls into the hall.
  wall(f, 'wall', [[-h, 0], [h, 0], [h, head], [-h, head]], [...mids.map(([u, w]) => hole(u, w * 0.62, 0, 8, true)), ...mids.map(([u, w]) => hole(u, w - 1.1, 12.6, 16, false)), hole(0, 2 * h - 0.8, g0, g1, false)], -1.2, 0);
  PARTS.known('wall', null, [{ lo: [x, 0, z0], hi: [x + 1.2, g0, z1] }, { lo: [x, g1, z0], hi: [x + 1.2, head, z1] }]);
  // The rooms behind the arcade are dark, and so are the windows over it.
  for (const [u, w] of mids) { glass(f, u, w * 0.62, 0, 8, true, -1.1); ring(f, 'pale', u, 8 - w * 0.31, w * 0.31, w * 0.31 + 0.6, 0, 0.3, 8); glass(f, u, w - 1.1, 12.6, 16, false, -0.6); }
  for (const [y, t, n] of [[band - 1.1, 0.35, 0.3], [band, 0.5, 0.6], [g0 - 0.5, 0.5, 0.6], [g1, 0.6, 0.4], [head - 0.5, 0.5, 0.8]]) block(f, 'pale', -h, h, y, y + t, 0, n);
  PARTS.into('pane', () => block(f, 'glass', -h + 0.4, h - 0.4, g0, g1, -0.7, -0.6));
  // Red stone posts part the bays of the glass, and pale bars its panes.
  for (const u of us.slice(1, -1)) block(f, 'red', u - 0.32, u + 0.32, g0, g1, -0.6, 0.15);
  PARTS.into('wire', () => {
    for (const y of [g0 + 3.6, g0 + 7.4]) block(f, 'white', -h + 0.4, h - 0.4, y - 0.14, y + 0.14, -0.7, -0.35);
    for (const [u, w] of mids) for (const s of w > 4 ? [-1, 1] : [0]) block(f, 'white', u + s * w / 6 - 0.08, u + s * w / 6 + 0.08, g0, g1, -0.7, -0.45);
  });
  rail(f, -h, -6.6, head, -0.4); rail(f, 6.6, h, head, -0.4);
  // The hood over the three middle bays: a round roof with a small steep one on top.
  const w = 6.5, [y0, y1, y2] = hood, line: [number, number][] = Array.from({ length: 11 }, (_, i) => { const t = Math.PI * i / 10; return [f.z - Math.cos(t) * w, y0 + Math.sin(t) ** 0.5 * (y1 - y0)]; });
  PARTS.prism('zinc', line, 'x', x + 0.6, north[0] + 6);
  PARTS.known('zinc', null, [{ lo: [x + 1, y0, f.z - w * 0.8], hi: [north[0] + 6, y1 - 0.8, f.z + w * 0.8] }]);
  PARTS.box('pale', x + 2.4, x + 9.4, y1 - 0.4, y1, f.z - 4.4, f.z + 4.4);
  PARTS.add(faces([[[x + 2.4, y1, f.z + 4.4], [x + 9.4, y1, f.z + 4.4], [x + 7.4, y2, f.z], [x + 4.4, y2, f.z]], [[x + 9.4, y1, f.z - 4.4], [x + 2.4, y1, f.z - 4.4], [x + 4.4, y2, f.z], [x + 7.4, y2, f.z]], [[x + 2.4, y1, f.z - 4.4], [x + 2.4, y1, f.z + 4.4], [x + 4.4, y2, f.z]], [[x + 9.4, y1, f.z + 4.4], [x + 9.4, y1, f.z - 4.4], [x + 7.4, y2, f.z]]]), 'zinc');
  // The clock stands before it.
  PARTS.add(new CylinderGeometry(1.75, 1.75, 0.5, 24).rotateZ(Math.PI / 2).translate(x - 0.1, head + 1.9, f.z), 'pale');
  PARTS.add(new CylinderGeometry(1.3, 1.3, 0.6, 24).rotateZ(Math.PI / 2).translate(x - 0.12, head + 1.9, f.z), 'black');
  // A floor closes the space between the front and the wing behind it. The hall's north arm runs through.
  PARTS.slab('slab', x, north[0], head - 0.5, head, z0, z1, []);
}
/** Builds one great gate: a block with a tall arch, a screen far inside it, a row of small arches on top, and a clock. */
function portal(z: number, turn: number) {
  const { mid, half, out, arch: r, spring, ring: wide, top: head, attic, back } = gate, f: Face = { x: mid, z, turn }, crown = spring + r;
  wall(f, 'wall', [[-half, 0], [half, 0], [half, head], [-half, head]], [hole(0, 2 * r, 0, crown, true)], -back, out, 14);
  const s = turn === WEST ? 1 : -1, lo = Math.min(z - s * back, z + s * out), hi = Math.max(z - s * back, z + s * out);
  PARTS.known('wall', null, [{ lo: [mid - half, 0, lo], hi: [mid - r, head, hi] }, { lo: [mid + r, 0, lo], hi: [mid + half, head, hi] }, { lo: [mid - half, crown, lo], hi: [mid + half, head, hi] }]);
  ring(f, 'pale', 0, spring, r, r + wide, out, out + 0.5, 16);
  // Bands: two under the top, and two that stop at the arch.
  for (const [y, t, n] of [[head - 0.7, 0.7, 0.9], [head - 2.6, 0.3, 0.3]]) block(f, 'pale', -half, half, y, y + t, out, out + n);
  for (const [y, t, n, from] of [[18.4, 0.5, 0.4, r + wide], [0, 0.8, 0.4, r]]) for (const q of [-1, 1]) block(f, 'pale', Math.min(q * from, q * half), Math.max(q * from, q * half), y, y + t, out, out + n);
  for (const q of [-1, 1]) { sash(at2(f, q * (r + half + wide * 0.4) / 2, out), 0, 1.7, 9.4, 12, true); arch(at2(f, q * (r + half + wide * 0.4) / 2, out), 0, 1.9, 0, 5.6, false); }
  // The screen: a door, three windows, and a half-round window in the arch.
  const g = at2(f, 0, -back + 0.6);
  wall(g, 'wall', [[-r - 0.4, 0], [r + 0.4, 0], [r + 0.4, spring], [-r - 0.4, spring]], [hole(0, 4.6, 0, 8.4, true), ...[-3.7, 0, 3.7].map(u => hole(u, 2.9, 11.4, 16.6, false))], -0.6, 0);
  ring(g, 'pale', 0, spring, 4.6, r + 0.3, -0.5, 0.1, 14);
  ring(g, 'pale', 0, 8.4 - 2.3, 2.3, 3, 0, 0.3, 10);
  PARTS.into('pane', () => { glass(g, 0, 9.2, spring, spring + 4.6, true, -0.3, 'glass'); for (const u of [-3.7, 0, 3.7]) glass(g, u, 2.9, 11.4, 16.6, false, -0.3, 'glass'); });
  PARTS.into('wire', () => { ring(g, 'white', 0, spring, 1.5, 1.9, -0.35, -0.1, 10); for (let i = 1; i < 7; i++) spoke(g, 0, spring, 1.8, 4.6, Math.PI * i / 7, 0.11, -0.2); });
  for (const y of [10, 17.4]) block(g, 'pale', -r, r, y, y + 0.5, 0, 0.5);
  // The attic: a wall with small arches on each side of the clock.
  const back2 = -1.6, small = [-6.4, -4.7, -3, 3, 4.7, 6.4];
  wall(f, 'pale', [[-half + 3.2, head], [half - 3.2, head], [half - 3.2, attic], [-half + 3.2, attic]], small.map(u => hole(u, 1.05, head + 0.8, attic - 0.7, true)), back2, back2 + 0.7, 5);
  block(f, 'pale', -half + 3, half - 3, attic, attic + 0.4, back2 - 0.2, back2 + 1);
  wall(f, 'pale', [[-2.2, head], [2.2, head], [2.2, attic + 1.4], [0, attic + 3.2], [-2.2, attic + 1.4]], [], back2, back2 + 1.3);
  PARTS.add(disc(1.5, 0.4).rotateY(turn).translate(...spot(f, 0, back2 + 1.3, head + 2.4)), 'black');
  ring(f, 'white', 0, head + 2.4, 1.5, 1.8, back2 + 1.3, back2 + 1.6, 12);
}
const disc = (r: number, t: number): BufferGeometry => new CylinderGeometry(r, r, t, 20).rotateX(Math.PI / 2);
const at2 = (f: Face, u: number, n: number): Face => ({ x: f.x + Math.cos(f.turn) * u + Math.sin(f.turn) * n, z: f.z - Math.sin(f.turn) * u + Math.cos(f.turn) * n, turn: f.turn });
const spot = (f: Face, u: number, n: number, y: number): [number, number, number] => { const p = at2(f, u, n); return [p.x, y, p.z]; };
/** A thin bar on a wall, from the radius r to R round a point, at an angle. */
export function spoke(f: Face, u: number, y: number, r: number, R: number, a: number, w: number, n: number) {
  PARTS.add(new CylinderGeometry(w, w, R - r, 4).translate(0, (R + r) / 2, 0).rotateZ(a - Math.PI / 2).translate(u, y, n).rotateY(f.turn).translate(f.x, 0, f.z), 'white');
}
/** A round or eight-sided piece on a line that stands upright. */
export function turned(tone: 'wall' | 'pale' | 'zinc' | 'white', x: number, z: number, n: number, line: [r: number, y: number][]) {
  line.slice(1).forEach(([b, v], i) => { const [a, u] = line[i]; if (v - u > 0.001) PARTS.add(new CylinderGeometry(b, a, v - u, n, 1, true).rotateY(Math.PI / n).translate(x, (u + v) / 2, z), tone); });
}
/** An open round top: a ring of posts, a small cap and a thin point. */
export function lantern(x: number, z: number, r: number, y0: number, y1: number, tip: number, n = 8) {
  turned('pale', x, z, n, [[r * 1.15, y0], [r * 1.15, y0 + (y1 - y0) * 0.16]]);
  turned('zinc', x, z, n, [[r * 0.55, y0], [r * 0.55, y1]]);
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * (i + 0.5) / n; PARTS.add(new CylinderGeometry(r * 0.13, r * 0.13, y1 - y0, 5).translate(x + Math.cos(a) * r * 0.92, (y0 + y1) / 2, z + Math.sin(a) * r * 0.92), 'white'); }
  const t = tip - y1;
  turned('pale', x, z, n, [[r * 1.12, y1 - (y1 - y0) * 0.14], [r * 1.12, y1]]);
  turned('zinc', x, z, n * 2, [[r * 1.02, y1], [r * 0.98, y1 + t * 0.12], [r * 0.78, y1 + t * 0.26], [r * 0.4, y1 + t * 0.37], [r * 0.14, y1 + t * 0.44], [r * 0.16, y1 + t * 0.52], [0.02, tip]]);
}
/** Builds the towers. */
function towers() {
  for (const { kind, x, z, r, top: head, tip } of TOWERS) {
    const eight = Math.cos(Math.PI / 8) * r;
    if (kind === 'wide') {
      PARTS.known('wall', new CylinderGeometry(r, r, head, 8).rotateY(Math.PI / 8).translate(x, head / 2, z), [{ lo: [x - eight, 0, z - eight * 0.42], hi: [x + eight, head, z + eight * 0.42] }, { lo: [x - eight * 0.42, 0, z - eight], hi: [x + eight * 0.42, head, z + eight] }, { lo: [x - r * 0.7, 0, z - r * 0.7], hi: [x + r * 0.7, head, z + r * 0.7] }]);
      for (const [y, t, by] of [[band, 0.5, 0.5], [18, 0.5, 0.35], [24.4, 0.5, 0.35], [head - 0.7, 0.7, 0.6]]) PARTS.add(new CylinderGeometry(r + by, r + by, t, 8).rotateY(Math.PI / 8).translate(x, y + t / 2, z), 'pale');
      // Five of the eight sides stand free: a door, a window, a round window, a window, and a dormer in the cap on each.
      for (let k = -2; k <= 2; k++) {
        const turn = NORTH + k * Math.PI / 4, f: Face = { x: x + Math.sin(turn) * eight, z: z + Math.cos(turn) * eight, turn };
        arch(f, 0, 2.3, 0, 8, false);
        sash(f, 0, 1.7, 12.7, 15.2);
        PARTS.add(disc(0.75, 0.1).rotateY(turn).translate(...spot(f, 0, 0.05, 17 - 0.1)), 'black');
        ring(f, 'pale', 0, 16.4, 1.5, 1.9, 0, 0.3, 8);
        sash(f, 0, 1.5, 20, 22.6);
        glass(f, 0, 1.5, 25.8, 27.2, false);
        block(f, 'pale', -1.15, 1.15, head, head + 2.6, -1.6, 0.25);
        glass(f, 0, 1.2, head + 0.4, head + 2.2, false, 0.28);
        ring(f, 'pale', 0, head + 2.6, 0.02, 1.25, -1.6, 0.25, 7);
        // Pale stones at each edge of the side.
        PARTS.into('wire', () => { for (const s of [-1, 1]) block(f, 'pale', s * 2.25 - 0.28, s * 2.25 + 0.28, 0, head - 0.7, -0.1, 0.2); });
      }
      const c = tip - head;
      turned('zinc', x, z, 16, [[r * 0.98, head], [r * 0.95, head + c * 0.12], [r * 0.84, head + c * 0.24], [r * 0.66, head + c * 0.34], [r * 0.44, head + c * 0.41], [r * 0.32, head + c * 0.44]]);
      PARTS.known('zinc', null, [{ lo: [x - r * 0.62, head, z - r * 0.62], hi: [x + r * 0.62, head + c * 0.3, z + r * 0.62] }]);
      lantern(x, z, 1.75, head + c * 0.44, head + c * 0.74, tip);
    } else if (kind === 'slim') {
      PARTS.known('wall', new CylinderGeometry(r, r, head, 8).rotateY(Math.PI / 8).translate(x, head / 2, z), [{ lo: [x - r * 0.8, 0, z - r * 0.8], hi: [x + r * 0.8, head, z + r * 0.8] }]);
      for (const y of [band, 18.4, 25.2, head - 0.6]) PARTS.add(new CylinderGeometry(r + 0.35, r + 0.35, 0.6, 8).rotateY(Math.PI / 8).translate(x, y + 0.3, z), 'pale');
      lantern(x, z, r * 0.95, head, head + (tip - head) * 0.46, tip);
    } else {
      // A square belfry with an arch in each side stands on the gate's corner.
      for (const [turn, w] of [[WEST, r], [SOUTH, r], [EAST, r], [NORTH, r]] as const) wall({ x: x + Math.sin(turn) * r, z: z + Math.cos(turn) * r, turn }, 'pale', [[-w, HOUSE.gate.top], [w, HOUSE.gate.top], [w, head], [-w, head]], [hole(0, r * 0.95, HOUSE.gate.top + 1.1, head - 1, true)], -0.5, 0, 6);
      PARTS.box('pale', x - r - 0.3, x + r + 0.3, head, head + 0.4, z - r - 0.3, z + r + 0.3);
      const c = tip - head;
      turned('zinc', x, z, 12, [[r * 1.02, head + 0.4], [r * 0.98, head + c * 0.14], [r * 0.8, head + c * 0.26], [r * 0.5, head + c * 0.34]]);
      lantern(x, z, r * 0.42, head + c * 0.34, head + c * 0.62, tip, 6);
    }
  }
}
/** Builds all of it. */
export function building() {
  wings(); front();
  portal(west[3], WEST); portal(east[2], EAST);
  towers(); dome(); inside();
}
