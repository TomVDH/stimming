// The harbour ferry at true size: an aluminium catamaran of 34.29 m by 12.65 m with two equal ends.
// x runs along it, y is height over the water, z is across it. It never turns: the end that leads changes.
import { CylinderGeometry, Path, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { rubber, wall } from './carriage.js';
import type { Window } from './carriage.js';
import { clear, steps } from './hull.js';
import { box, finish, flat, pane, part, push, round, skin, under } from './kit.js';
import type { Finish, Leaf } from './kit.js';
import { made } from './marine.js';
import { rod } from './panto.js';
import { SHIPS } from './sizes.js';

const P = {
  blue: made('hull', finish(0x0f3a9c, 0.3)), keel: made('keel', finish(0x5e2018, 0.7)), white: made('house', finish(0xcdd1d2, 0.4)), black: made('house', finish(0x0b0d0f, 0.2)), ochre: made('house', finish(0xd8901a, 0.4)), roof: made('deck', finish(0x565b5f, 0.8)), deck: made('deck', finish(0x6a7074, 0.85)),
  dark: finish(0x14171a, 0.8), rubber: made('rubber', finish(0x101112, 0.9)), grey: made('house', finish(0x8c9296, 0.5, 0.2)), grille: finish(0x2a2e31, 0.7, 0.2), steel: made('alloy', finish(0xb9bdbf, 0.4, 0.4)),
  lining: finish(0xd2d3cd, 0.6, 0, 0.4), floor: finish(0x4a5560, 0.75, 0, 0.45), seat: finish(0x2c4a78, 0.75, 0, 0.55), strip: finish(0xfff3dc, 0.5, 0, 0, 1),
  mast: finish(0xfff6e6, 0.4, 0, 0, 1),
  // Green shows to starboard and red to port. The two sides change places with the end that leads.
  green: finish(0x0f9a4a, 0.4, 0, 0, 2), greenBack: finish(0x0f9a4a, 0.4, 0, 0, 3), red: finish(0xd01a10, 0.4, 0, 0, 2), redBack: finish(0xd01a10, 0.4, 0, 0, 3),
};
type Flat = [x: number, z: number];
type Point = [number, number, number];
const { long, wide, floor: FLOOR, doors: DOORS } = SHIPS.ferry, HALF = long / 2, W = wide / 2, ENDS = [-1, 1], UP = new Vector3(0, 1, 0);
// The heights are guesses from photographs: the deck, the windows, and the roof's foot and top.
const DECK = FLOOR - 0.04, SILL = 2.75, HEAD = 4.3, CANT = 4.62, ROOF = 4.88;
// The cabin's side wall stands back from the deck's edge. The two ends are as wide as the deck.
const SIDE = 5.35, END = 12.4, DOOR = 0.9;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Eight points round a box with its corners cut off by c. */
const eight = (x: number, z: number, c: number): Flat[] => [[x, z - c], [x - c, z], [c - x, z], [-x, z - c], [-x, c - z], [c - x, -z], [x - c, -z], [x, c - z]];
/** A level slab from an outline. */
function slab(line: Flat[], y0: number, y1: number, f: Finish) {
  const s = new Shape();
  line.forEach(([x, z], i) => { if (i) s.lineTo(x, -z); else s.moveTo(x, -z); });
  s.closePath();
  part(push(s, 0, y1 - y0).rotateX(-Math.PI / 2).translate(0, y0, 0), f);
}
/** One flat face. f null makes it glass. */
function face(a: Point, b: Point, c: Point, d: Point, out: Vector3, f: Finish | null) {
  const g = skin(1, 1, (r, k) => r ? k ? c : d : k ? b : a, out);
  if (f) part(g, f); else pane(g);
}
/** The faces between two outlines with as many points. */
function rise(low: Flat[], y0: number, high: Flat[], y1: number, f: Finish | null) {
  low.forEach(([x, z], i) => {
    const j = (i + 1) % low.length, [u, v] = low[j], [p, q] = high[i], [r, s] = high[j];
    face([x, y0, z], [u, y0, v], [r, y1, s], [p, y1, q], new Vector3(x + u, 0, z + v), f);
  });
}

// One hull. Each row holds its height, its middle, half its width, and how far it reaches to the ends.
const SECTION: [y: number, mid: number, half: number, reach: number][] = [[-1.55, 4.5, 0.12, 14.4], [-1.2, 4.5, 0.72, 15], [-0.6, 4.5, 1.08, 15.7], [0.12, 4.5, 1.24, 16.2], [0.12, 4.5, 1.24, 16.2], [0.55, 4.52, 1.38, 16.5], [1.2, 4.55, 1.68, 16.95]];
function hulls() {
  const COLS = 36;
  for (const n of ENDS) for (const s of ENDS) for (const [from, to, f] of [[0, 3, P.keel], [4, 6, P.blue]] as const) part(skin(to - from, COLS, (r, c) => {
    // More points stand near the pointed ends.
    const u = Math.sin(Math.PI * (c / COLS - 0.5)), [y, mid, half, reach] = SECTION[from + r];
    return [u * reach, y, n * (mid + s * half * Math.max(0, 1 - Math.abs(u) ** 5) ** 0.8)];
  }, new Vector3(0, 0, n * s)), f);
}

/** The outline of an end at a height, from its +z side round to its -z side. The window leans back. */
function ring(y: number): Flat[] {
  const t = (y - SILL) / (CANT - SILL), side = mix(W - 0.05, 5.95, Math.max(0, (y - DECK) / (CANT - DECK))), tip = t < 0 ? 16.98 : mix(16.98, 15.05, t);
  return [[END, side], [tip - 1.3, side], [tip, side - 1.35], [tip, 1.35 - side], [tip - 1.3, -side], [END, -side]];
}
/** The five faces of an end: how many panes each one has. */
const PANES = [3, 1, 7, 1, 3];
function end(d: number) {
  const at = (i: number, s: number, y: number, lift = 0): Point => {
    const line = ring(y), [a, b] = [line[i], line[i + 1]], u = b[0] - a[0], v = b[1] - a[1], far = Math.hypot(u, v);
    return [d * (mix(a[0], b[0], s) - v / far * lift), y, mix(a[1], b[1], s) + u / far * lift];
  };
  PANES.forEach((count, i) => {
    const [a, b] = [ring(DECK)[i], ring(DECK)[i + 1]], out = new Vector3(-d * (b[1] - a[1]), 0, b[0] - a[0]), back = out.clone().negate();
    const band = (lo: (s: number) => number, hi: (s: number) => number, f: Finish | null, s0 = 0, s1 = 1, lift = 0, inside = false) => {
      const cols = i === 2 && s1 - s0 > 0.5 ? 16 : 1, g = skin(1, cols, (r, c) => { const s = mix(s0, s1, c / cols); return at(i, s, r ? hi(s) : lo(s), lift); }, inside ? back : out);
      if (f) part(g, f); else pane(g);
    };
    // The ochre line dips in the middle of the end.
    const dip = (s: number) => 2.42 - (i === 2 ? 0.34 * (1 - (2 * s - 1) ** 2) : 0);
    band(() => DECK, s => dip(s), P.blue);
    band(s => dip(s), s => dip(s) + 0.1, P.ochre);
    band(s => dip(s) + 0.1, () => SILL, P.black);
    band(() => HEAD, () => CANT, P.black);
    band(() => SILL, () => HEAD, null);
    band(() => FLOOR, () => SILL, P.lining, 0, 1, -0.07, true);
    for (const s of steps(0, 1, count)) { const wide = 0.07 / Math.hypot(b[0] - a[0], b[1] - a[1]); band(() => SILL, () => HEAD, P.black, Math.max(0, s - wide), Math.min(1, s + wide), 0.012); }
  });
  // The end's back wall closes the step to the narrow side.
  for (const n of ENDS) {
    const low = ring(DECK)[0][1], high = ring(CANT)[0][1];
    face([d * END, DECK, n * (SIDE - 0.05)], [d * END, DECK, n * low], [d * END, CANT, n * high], [d * END, CANT, n * (SIDE - 0.05)], new Vector3(-d, 0, 0), P.white);
  }
}

/** Two sliding leaves at x. They hang on the outside of the wall. */
function door(n: number, x: number) {
  const top = HEAD + 0.02;
  box(P.dark, x - DOOR, x + DOOR, DECK, FLOOR, n * (SIDE - 0.06), n * (SIDE + 0.02));
  for (const d of ENDS) {
    const a = d < 0 ? x - DOOR + 0.01 : x + 0.008, b = d < 0 ? x - 0.008 : x + DOOR - 0.01, leaf: Leaf = [d * 1.3, 0, 0], hole = [a + 0.12, b - 0.12, 2.55, top - 0.2, 0.07] as const;
    const s = round(new Shape(), a, b, FLOOR + 0.02, top, 0.03);
    s.holes.push(round(new Path(), ...hole));
    part(push(s, n > 0 ? SIDE - 0.02 : -0.03 - SIDE, 0.05), P.white, leaf);
    pane(flat(round(new Shape(), ...hole), n * SIDE), leaf);
  }
}
/** The side between the two ends: doors, windows, and the engine room's air in the middle. */
function side(n: number) {
  const free = clear(3.1, END, DOORS.filter(x => x > 0), DOOR + 0.12), windows = free.filter(([a, b]) => b - a > 0.5).flatMap(([a, b]) => ENDS.map((d): Window => [d * (a + b) / 2, (b - a) / 2 - 0.06, SILL, HEAD - 0.04]));
  wall(n, -END, END, { w: SIDE, foot: DECK, sill: SILL - 0.08, head: HEAD + 0.02, cant: CANT, floor: FLOOR, low: P.blue, band: P.black, high: P.black, lining: P.lining }, DOORS, DOOR, windows);
  for (const [a, b] of clear(-END, END, DOORS, DOOR)) box(P.ochre, a, b, 2.42, 2.52, n * (SIDE - 0.01), n * (SIDE + 0.008));
  for (const x of DOORS) door(n, x);
  for (const w of windows) rubber(n, SIDE, w);
  // The middle is a plain grey housing with two grilles.
  box(P.grey, -2.9, 2.9, DECK, CANT, n * (SIDE - 0.02), n * (SIDE + 0.22));
  for (const d of ENDS) {
    box(P.grille, d * 0.35, d * 2.5, 2.9, 4.2, n * (SIDE + 0.2), n * (SIDE + 0.23));
    for (const y of steps(2.98, 4.1, 7)) box(P.grey, d * 0.35, d * 2.5, y, y + 0.045, n * (SIDE + 0.21), n * (SIDE + 0.26));
    // A white locker stands between two doors.
    box(P.white, d * 5.55, d * 6.6, DECK, 3.2, n * (SIDE + 0.09), n * (SIDE + 0.55));
    box(P.dark, d * 5.6, d * 6.55, 2.42, 2.44, n * (SIDE + 0.54), n * (SIDE + 0.556));
    // Bollards, and a tyre that hangs on the edge.
    for (const x of [3.6, 11.6]) for (const u of [0, 0.36]) part(new CylinderGeometry(0.075, 0.075, 0.34, 10).translate(d * (x + u), DECK + 0.17, n * (W - 0.22)), P.dark);
    for (const x of [2.2, 9.2]) part(new TorusGeometry(0.25, 0.1, 7, 16).translate(d * x, 1.3, n * (W + 0.08)), P.rubber);
  }
  box(P.ochre, -END, END, DECK - 0.01, DECK + 0.03, n * (W - 0.1), n * W);
}

/** The seats, in rows across the cabin, clear of the doors. */
function cabin() {
  box(P.floor, -16.6, 16.6, FLOOR - 0.04, FLOOR, -SIDE + 0.06, SIDE - 0.06);
  slab(eight(14.9, SIDE - 0.06, 1.4), CANT - 0.1, CANT - 0.05, P.lining);
  for (const z of [-3.6, -1.2, 1.2, 3.6]) box(P.strip, -14.4, 14.4, CANT - 0.13, CANT - 0.1, z - 0.07, z + 0.07);
  for (const d of ENDS) for (const x of [5.65, 6.45, 8.75, 9.5, 12, 12.9, 13.8, 14.7, 15.55]) for (const [a, b] of [[-4.6, -2.7], [-1.9, 1.9], [2.7, 4.6]]) {
    box(P.seat, d * (x - 0.22), d * (x + 0.2), FLOOR + 0.36, FLOOR + 0.46, a, b);
    box(P.seat, d * (x - 0.3), d * (x - 0.22), FLOOR + 0.4, FLOOR + 0.98, a, b);
  }
  // The stair to the bridge stands in the middle, in a box of its own.
  box(P.lining, -2.8, 2.8, FLOOR, CANT - 0.06, -1.7, 1.7);
}

/** What stands on the roof: the bridge, the hatches and the mast. */
function bridge() {
  const foot = eight(5.9, 3.5, 1.3), lip = eight(5.75, 3.35, 1.25), top = eight(2.95, 2.6, 0.95);
  rise(foot, ROOF - 0.02, lip, ROOF + 0.34, P.white);
  rise(lip, ROOF + 0.34, top, 6.65, P.white);
  slab(top, 6.55, 6.65, P.white);
  const TOP = 6.65, low = eight(2.3, 2.1, 0.85), high = eight(2.12, 1.95, 0.8);
  rise(low, TOP, low, TOP + 0.5, P.white);
  rise(low, TOP + 0.5, high, 8.05, null);
  low.forEach(([x, z], i) => {
    const [p, q] = high[i], j = (i + 1) % 8, m: Flat = [(x + low[j][0]) / 2, (z + low[j][1]) / 2], o: Flat = [(p + high[j][0]) / 2, (q + high[j][1]) / 2];
    rod([x, TOP + 0.5, z], [p, 8.05, q], 0.06, P.white);
    // The four long faces have a post in the middle.
    if (Math.hypot(low[j][0] - x, low[j][1] - z) > 1.5) rod([m[0], TOP + 0.5, m[1]], [o[0], 8.05, o[1]], 0.035, P.white);
  });
  slab(eight(2.65, 2.45, 1), 8.05, 8.25, P.white);
  box(P.dark, -1.2, 1.2, TOP + 0.02, TOP + 0.62, -0.8, 0.8);
  // The rail on the step round the bridge.
  const rail = eight(2.85, 2.5, 0.92);
  rail.forEach(([x, z], i) => { const [u, v] = rail[(i + 1) % 8]; rod([x, TOP, z], [x, TOP + 0.95, z], 0.022, P.steel); for (const y of [0.5, 0.95]) rod([x, TOP + y, z], [u, TOP + y, v], 0.018, P.steel); });
  for (const n of ENDS) {
    // A dark slot under the bridge, and the side lamps over it.
    box(P.black, -1.6, 1.6, 5.42, 5.62, n * 2.6, n * 3.24);
    for (const [k, f] of [[1, n > 0 ? P.green : P.red], [-1, n > 0 ? P.redBack : P.greenBack]] as const) {
      box(P.dark, k * 0.16, k * 0.5, 8.08, 8.42, n * 2.2, n * 2.28);
      part(new SphereGeometry(0.1, 12, 8).translate(k * 0.33, 8.3, n * 2.36), f);
    }
    for (const d of ENDS) {
      // A white air box, a life raft in its drum, and hatches with an ochre rim.
      for (const [x, half, high, z] of [[13.05, 0.45, 0.62, 4.5], [7.9, 0.3, 0.45, 4.8]]) {
        part(push(round(new Shape(), d * x - half, d * x + half, ROOF - 0.02, ROOF + high, 0.07), n * z - 0.4 * half / 0.45, 0.8 * half / 0.45, 4), P.white);
        box(P.grille, d * (x - half * 0.7), d * (x + half * 0.7), ROOF + 0.12, ROOF + high * 0.6, n * z - 0.41 * half / 0.45, n * z + 0.41 * half / 0.45);
      }
      part(new CylinderGeometry(0.33, 0.33, 1.3, 16).rotateZ(Math.PI / 2).translate(d * 4.6, ROOF + 0.42, n * 4.75), P.white);
      for (const x of [9.1, 11.2]) { const [a, b, c, e] = [d * x, d * (x + 1.3), n * 1.7, n * 2.9]; box(P.ochre, a, b, ROOF - 0.02, ROOF + 0.05, c, e); box(P.roof, a + d * 0.09, b - d * 0.09, ROOF, ROOF + 0.1, c + n * 0.09, e - n * 0.09); }
    }
  }
  // The mast with two radars, a dome and its lamps.
  part(new CylinderGeometry(0.09, 0.17, 4.2, 10).translate(0, 10.3, 0), P.white);
  for (const [y, r] of [[9.3, 1], [10.6, 0.8], [11.6, 0.6]]) { rod([0, y, -r], [0, y, r], 0.035, P.white); rod([0, y - 0.35, 0], [0, y, r * 0.8], 0.02, P.white); rod([0, y - 0.35, 0], [0, y, -r * 0.8], 0.02, P.white); }
  rod([0, 9.1, 0], [0.9, 9.3, 0], 0.05, P.white);
  rod([0, 10.1, 0], [-0.8, 10.3, 0], 0.045, P.white);
  box(P.white, 0.72, 1.06, 9.32, 9.5, -0.14, 0.14);
  box(P.white, 0.82, 0.96, 9.52, 9.62, -1.05, 1.05);
  box(P.white, -0.95, -0.66, 10.32, 10.48, -0.12, 0.12);
  box(P.white, -0.86, -0.75, 10.5, 10.58, -0.7, 0.7);
  part(new SphereGeometry(0.24, 14, 10).translate(0, 9.55, 0.9), P.white);
  for (const y of [11.2, 12.2]) part(new SphereGeometry(0.09, 10, 8).translate(0, y, 0.16), P.mast);
  for (const z of [-0.5, 0.55]) rod([0, 11.6, z], [0, 12.75, z], 0.012, P.steel);
  for (const [x, z] of [[-1.6, 1.4], [1.7, -1.3]]) rod([x, 8.25, z], [x, 10.6, z], 0.015, P.steel);
}

/** The ferry. Its doors at +z and at -z open by themselves. */
export function ferry() {
  hulls();
  const deck = eight(HALF, W, 1.3);
  slab(deck, 1.12, DECK, P.blue);
  slab(eight(HALF + 0.09, W + 0.09, 1.3), 1.47, 1.6, P.rubber);
  slab(eight(HALF - 0.03, W - 0.03, 1.3), DECK - 0.01, DECK + 0.015, P.deck);
  under(() => slab(eight(16.4, 3.4, 0.5), 0.98, 1.13, P.dark));
  for (const n of ENDS) side(n);
  for (const d of ENDS) end(d);
  cabin();
  slab(eight(15.1, 5.98, 1.3), CANT, ROOF - 0.02, P.white);
  slab(eight(14.92, 5.8, 1.25), ROOF - 0.03, ROOF, P.roof);
  bridge();
}
