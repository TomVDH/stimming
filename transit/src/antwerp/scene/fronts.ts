// The houses on the east side of the square and at the tram street, after photographs: a white office, old fronts, a white hotel, a house with a domed tower, a long one with two gables, and the arches beside the zoo's gate.
// They sink when they stand in the way, so all of their parts go to one kind. There are no names and no signs.
import { ConeGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import type { Point } from '../../lines.ts';
import { HOUSES, SHEDS } from '../map.ts';
import { body, PARTS } from './grey.ts';
import { block, glass, hole, ring, wall, WEST } from './stone.ts';
import type { Face } from './stone.ts';

const FRONT = -47.45;
/** A front that looks to the west, from x a to b. u runs from its middle to the south. */
const west = (a: number, b: number, z = FRONT): Face & { half: number } => ({ x: (a + b) / 2, z, turn: WEST, half: (b - a) / 2 });
/** The front on the line from a to b. out is a point before it. */
function along(a: Point, b: Point, out: Point): Face & { half: number } {
  const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, u = b[0] - a[0], v = b[1] - a[1], s = -v * (out[0] - x) + u * (out[1] - z) > 0 ? 1 : -1;
  return { x, z, turn: Math.atan2(-v * s, u * s), half: Math.hypot(u, v) / 2 };
}
/** A window: dark glass, a frame with a cross, a sill and a stone over it. */
function window(f: Face, u: number, w: number, y0: number, y1: number, stone = true) {
  glass(f, u, w, y0, y1, false, 0.06);
  block(f, 'white', u - 0.045, u + 0.045, y0, y1, 0.05, 0.12);
  block(f, 'white', u - w / 2, u + w / 2, y0 + (y1 - y0) * 0.68 - 0.045, y0 + (y1 - y0) * 0.68 + 0.045, 0.05, 0.12);
  if (stone) { block(f, 'pale', u - w / 2 - 0.2, u + w / 2 + 0.2, y1, y1 + 0.3, 0, 0.22); block(f, 'pale', u - w / 2 - 0.2, u + w / 2 + 0.2, y0 - 0.2, y0, 0, 0.26); }
}
/** A shop front: dark glass between piers, under a band. */
function shops(f: Face, a: number, b: number, high: number, n: number) {
  const w = (b - a) / n;
  for (let i = 0; i < n; i++) { glass(f, a + (i + 0.5) * w, w - 0.6, 0.35, high - 0.7, false, 0.06); block(f, 'steel', a + (i + 0.5) * w - (w - 0.6) / 2, a + (i + 0.5) * w + (w - 0.6) / 2, 2.6, 2.75, 0.04, 0.14); }
  block(f, 'pale', a, b, high - 0.55, high - 0.1, 0, 0.35);
}
/** An iron balcony: a floor and a rail. */
function balcony(f: Face, a: number, b: number, y: number) {
  block(f, 'pale', a, b, y - 0.18, y, 0, 0.95);
  block(f, 'black', a, b, y + 0.9, y + 0.97, 0.86, 0.93);
  const n = Math.round((b - a) / 0.5);
  for (let i = 0; i <= n; i++) block(f, 'black', a + (b - a) * i / n - 0.02, a + (b - a) * i / n + 0.02, y, y + 0.9, 0.88, 0.92);
}
/** An old front: a shop, floors of windows that grow lower to the top, a cornice, and a slate roof with dormers. */
function old(f: Face & { half: number }, high: number, floors: number, bays: number, roof = true) {
  const { half } = f, foot = 4.2, step = (high - foot - 0.8) / floors, w = 2 * half / bays;
  shops(f, -half + 0.2, half - 0.2, foot, Math.max(2, Math.round(half / 2)));
  for (let k = 0; k < floors; k++) {
    for (let i = 0; i < bays; i++) window(f, -half + (i + 0.5) * w, Math.min(1.25, w * 0.5), foot + k * step + 0.65, foot + (k + 1) * step - 0.55 - k * 0.08);
    if (k) block(f, 'pale', -half, half, foot + k * step - 0.06, foot + k * step + 0.08, 0, 0.14);
  }
  block(f, 'pale', -half, half, high - 0.6, high, 0, 0.55);
  if (roof) for (let i = 0; i < bays; i += 2) { const u = -half + (i + 0.5) * w; block(f, 'pale', u - 0.7, u + 0.7, high, high + 1.7, -1.2, -0.25); glass(f, u, 0.9, high + 0.35, high + 1.45, false, -0.22); }
}
/** Long rows of windows on a white wall. */
function modern(f: Face & { half: number }, foot: number, high: number, floors: number, bays: number) {
  const step = (high - foot) / floors, w = 2 * f.half / bays;
  shops(f, -f.half + 0.15, f.half - 0.15, foot, Math.max(2, Math.round(f.half / 1.7)));
  for (let k = 0; k < floors; k++) for (let i = 0; i < bays; i++) {
    const u = -f.half + (i + 0.5) * w, y = foot + k * step;
    glass(f, u, w - 0.35, y + 0.95, y + step - 0.35, false, 0.05);
    for (const s of [-1, 1]) block(f, 'white', u + s * w / 6 - 0.04, u + s * w / 6 + 0.04, y + 0.95, y + step - 0.35, 0.04, 0.1);
    block(f, 'white', u - w / 2, u + w / 2, y + 0.7, y + 0.95, 0, 0.18);
  }
}
/** A steep slate roof behind a front, from x a to b: its foot, its ridge, and how far back it goes. */
const slate = (a: number, b: number, y: number, top: number, deep = 13) => PARTS.prism('zinc', [[FRONT - 0.5, y], [FRONT - 3.6, top], [FRONT - 5, top + 0.3], [FRONT - deep + 4, top + 0.3], [FRONT - deep, y]], 'x', a, b);
/** A stone gable with a round window over a wide one, and a post at each side. */
function gable(f: Face & { half: number }, y: number, top: number) {
  const h = f.half;
  wall(f, 'wall', [[-h, y], [h, y], [h, y + 1.6], [h * 0.42, top - 1], [0, top], [-h * 0.42, top - 1], [-h, y + 1.6]], [hole(0, 2.2, y + 0.5, y + 3.2, true)], -0.9, 0.12);
  glass(f, 0, 2.2, y + 0.5, y + 3.2, true, -0.5);
  ring(f, 'pale', 0, y + 2.1, 1.1, 1.45, 0.1, 0.3, 8);
  for (const s of [-1, 1]) { block(f, 'pale', s * h - 0.45, s * h + 0.45, y - 1, y + 3.6, -0.6, 0.3); PARTS.add(new ConeGeometry(0.55, 0.9, 4).rotateY(Math.PI / 4).translate(f.x + s * h, y + 4, f.z - 0.15), 'pale'); }
  block(f, 'pale', -0.25, 0.25, top - 0.2, top + 1.2, -0.5, 0.05);
}
/** The long house with two gables: shops, a row of flat windows, two floors with balconies, and an open gallery with six arches. */
function gabled() {
  const all = west(-109.6, -81.6), h = all.half, eaves = 21.8;
  shops(all, -h + 0.3, h - 0.3, 4.4, 9);
  for (let i = 0; i < 11; i++) glass(all, -h + (i + 0.5) * 2 * h / 11, 1.9, 4.75, 7.2, false, 0.06);
  balcony(all, -h + 0.2, h - 0.2, 7.8);
  for (const [a, b] of [[-109.6, -101.8], [-89.4, -81.6]]) {
    const f = west(a, b, FRONT + 0.15);
    block(f, 'wall', -f.half, f.half, 7.8, eaves, -0.4, 0);
    for (const y of [8.4, 12.7]) { window(f, 0, 2, y, y + 3); for (const s of [-1, 1]) window(f, s * 2.5, 0.8, y, y + 3); }
    balcony(f, -1.7, 1.7, 12.5);
    for (const u of [-2.7, -0.9, 0.9, 2.7]) window(f, u, 0.9, 17.6, 19.9, false);
    block(f, 'pale', -f.half, f.half, 20.9, 21.2, 0, 0.3);
    gable(f, eaves, 28.4);
  }
  const f = west(-101.8, -89.4), w = 2 * f.half / 6;
  for (let i = 0; i < 6; i++) {
    const u = -f.half + (i + 0.5) * w;
    window(f, u, 1.15, 8.4, 11.4); window(f, u, 1.15, 12.7, 15.6);
    glass(f, u, 1.5, 17, 20, true, 0.05, 'brick');
    ring(f, 'pale', u, 19.25, 0.75, 1, 0, 0.3, 8);
    glass(f, u, 0.8, 17.2, 19.2, false, 0.08);
    block(f, 'pale', u - w / 2 - 0.12, u - w / 2 + 0.12, 16.6, 19.3, 0, 0.3);
    block(f, 'black', u - 0.75, u + 0.75, 17.75, 17.82, 0.2, 0.26);
  }
  balcony(f, -f.half + 0.4, f.half - 0.4, 12.5);
  block(f, 'pale', -f.half, f.half, 16.2, 16.6, 0, 0.45);
  balustrade(f, eaves - 0.7);
  slate(-109.4, -81.8, eaves, 26.2);
  for (const u of [-3.6, -0.6, 2.4, 4.6]) { block(f, 'white', u - 0.6, u + 0.6, eaves + 1.6, eaves + 3, -3.6, -1.6); glass(f, u, 0.7, eaves + 1.8, eaves + 2.8, false, -1.57); }
}
/** A stone rail with posts along the top of a front. */
function balustrade(f: Face & { half: number }, y: number) {
  block(f, 'pale', -f.half, f.half, y, y + 0.45, 0, 0.5);
  block(f, 'pale', -f.half, f.half, y + 1.3, y + 1.5, 0.05, 0.4);
  const n = Math.round(2 * f.half / 0.5);
  for (let i = 0; i <= n; i++) { const u = -f.half + 2 * f.half * i / n, big = i % 6 === 0; block(f, 'pale', u - (big ? 0.2 : 0.08), u + (big ? 0.2 : 0.08), y + 0.45, y + (big ? 1.6 : 1.3), 0.08, 0.36); }
}
/** The corner house beside the zoo's gate: five bays with a tall window, and three lights under one wide arch over it. */
function arches() {
  const f = west(-81.4, -47.6, -47.15), n = 5, w = 2 * f.half / n;
  for (let i = 0; i < n; i++) {
    const u = -f.half + (i + 0.5) * w;
    glass(f, u, w - 1.6, 0.4, 4, false, 0.06); glass(f, u, w - 1.6, 4.9, 6.7, false, 0.06);
    block(f, 'steel', u - w / 2 + 0.7, u + w / 2 - 0.7, 4.2, 4.35, 0, 1.7);
    glass(f, u, 3.8, 8.4, 13, false, 0.06);
    for (const s of [-0.63, 0.63]) block(f, 'pale', u + s - 0.12, u + s + 0.12, 8.4, 13, 0.04, 0.24);
    block(f, 'pale', u - 2.2, u + 2.2, 13, 13.4, 0, 0.3);
    glass(f, u, 1.5, 14.7, 19.4, true, 0.06);
    for (const s of [-1, 1]) glass(f, u + s * 1.5, 0.95, 14.7, 18.4, true, 0.06);
    ring(f, 'pale', u, 17.6, 2.35, 2.85, 0, 0.3);
    block(f, 'pale', u - 2.6, u + 2.6, 14.2, 14.6, 0, 0.35);
    for (const s of [-1.1, 0, 1.1]) glass(f, u + s, 0.75, 20.9, 21.8, false, 0.06);
    block(f, 'pale', u - w / 2 - 0.4, u - w / 2 + 0.4, 0, 22.4, 0, 0.5);
  }
  block(f, 'pale', f.half - 0.6, f.half, 0, 22.4, 0, 0.5);
  balustrade(f, 7.2); balustrade(f, 22.4);
  slate(-81.2, -48.5, 22.2, 25.4, 12);
}
/** The house with the tower: three lights on each floor, an eight-sided drum, and a round slate dome with a tip. */
function tower() {
  const f = west(-121.7, -115.6, -47.05), x = f.x, z = f.z - 3.05, top = 23.6;
  body('wall', [[-121.7, -53.2], [-115.6, -53.2], [-115.6, -47.1], [-121.7, -47.1]], -0.05, top);
  shops(f, -f.half + 0.3, f.half - 0.3, 4.4, 1);
  for (const y of [5.2, 9, 12.9]) for (const u of [-1.35, 0, 1.35]) window(f, u, 1, y, y + 2.7, false);
  for (const u of [-1.2, 0, 1.2]) window(f, u, 0.95, 17, 20.4, false);
  balcony(f, -2.2, 2.2, 16.8);
  for (const y of [4.7, 8.5, 12.3, 16.2, 21.6]) block(f, 'pale', -f.half - 0.1, f.half + 0.1, y, y + 0.25, 0, 0.35);
  for (const s of [-1, 1]) for (const n of [-0.35, -5.75]) PARTS.box('pale', x + s * 2.75 - 0.5, x + s * 2.75 + 0.5, top - 1.5, top + 1.6, f.z + n - 0.5, f.z + n + 0.5);
  PARTS.add(new CylinderGeometry(2.75, 2.85, 3.6, 8).rotateY(Math.PI / 8).translate(x, top + 1.8, z), 'wall');
  PARTS.add(new CylinderGeometry(3.1, 3, 0.4, 8).rotateY(Math.PI / 8).translate(x, top + 3.7, z), 'pale');
  for (let i = 0; i < 8; i++) glass({ x: x + Math.sin(i * Math.PI / 4) * 2.55, z: z + Math.cos(i * Math.PI / 4) * 2.55, turn: i * Math.PI / 4 }, 0, 1, top + 1, top + 3, false, 0.12);
  PARTS.add(new LatheGeometry([[3, 0], [3.05, 0.9], [2.85, 2], [2.35, 3.2], [1.6, 4.2], [0.8, 4.9], [0.45, 5.1]].map(([r, y]) => new Vector2(r, y)), 16).translate(x, top + 3.9, z).toNonIndexed(), 'zinc');
  PARTS.add(new CylinderGeometry(0.4, 0.5, 0.9, 8).translate(x, top + 9.4, z), 'pale');
  PARTS.add(new ConeGeometry(0.4, 1.8, 8).translate(x, top + 10.7, z), 'zinc');
  // The two bays beside it are lower, with a slate roof.
  const g = west(-115.6, -109.6), eaves = 17.6;
  shops(g, -g.half + 0.2, g.half - 0.2, 4.4, 2);
  for (const u of [-1.5, 1.5]) { window(g, u, 1.6, 5.2, 7.8); window(g, u, 1.6, 9, 11.8); window(g, u, 1.6, 13, 15.8); }
  block(g, 'pale', -g.half, g.half, eaves - 0.5, eaves, 0, 0.45);
  slate(-115.6, -109.6, eaves, 21.6);
  block(g, 'pale', -0.9, 0.9, eaves, eaves + 2.6, -2, -0.3); glass(g, 0, 1.1, eaves + 0.5, eaves + 2.1, true, -0.27);
}
/** The height of a house's plain walls, where a roof of its own stands on them. */
const EAVES: Record<number, number> = { 7: 17.6, 8: 21.8, 9: 22.2 };
/** Builds the houses at the back, and the two small gate houses of the zoo. */
export function fronts() {
  PARTS.into('back', () => {
    HOUSES.forEach(({ high, line }, i) => {
      const top = EAVES[i] ?? high;
      body(i < 3 || i === 6 ? 'pale' : 'wall', line, -0.05, top);
      body('slab', line, top, top + 0.12);
    });
    // The white office at the corner of the tram street.
    const [a] = HOUSES, [p, q, r, s] = a.line;
    modern(along(p, q, [-209, -40]), 4.2, 23.6, 6, 3); modern(along(q, r, [-198, -42]), 4.2, 23.6, 6, 1);
    modern(along(r, s, [-190, -56]), 4.2, 23.6, 6, 3); modern(along(HOUSES[1].line[5], HOUSES[1].line[6], [-190, -65]), 4.2, 23.6, 6, 1);
    // Two rows of old houses, the hotel, then the three along the square.
    const [m, n] = HOUSES[3].line;
    old(along(m, HOUSES[3].line[4], [-190, -55]), 19.2, 4, 5); old(along(m, n, [-179, -46]), 19.2, 4, 1, false);
    old(west(-176.9, -160.8), 19.2, 4, 7);
    old(along(HOUSES[4].line[0], HOUSES[4].line[5], [-190, -66]), 17.5, 4, 3);
    old(west(-160.8, -151.2), 20.4, 4, 4); old(west(-151.2, -141.5), 20.4, 4, 4);
    modern(west(-141.5, -121.7), 4.4, 24.6, 7, 6);
    tower(); gabled(); arches();
    // The side of the corner house looks at the zoo's gate.
    old(along(HOUSES[9].line[6], HOUSES[9].line[7], [-44, -60]), 22.2, 4, 6, false);
    for (const { high, line } of SHEDS.filter(l => l.high > 5 || l.high > 3 && l.high < 3.5)) {
      body('pale', line, -0.05, high); body('zinc', line, high, high + 0.3);
    }
    // The gate between them: a beam on iron bars.
    PARTS.box('steel', -37.5, -34.1, 3.6, 3.8, -51.3, -51.1);
    for (let x = -37.3; x < -34; x += 0.35) PARTS.box('steel', x - 0.03, x + 0.03, 0, 3.6, -51.23, -51.17);
  });
}
