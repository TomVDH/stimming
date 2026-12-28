// The cathedral as faces, in metres over its own floor: two towers with open spires, the nave and the arms, their arches and piers, and the round choir. Pure: no three.js here.
// It has a grid of its own: a runs to the west from the middle of the choir, and b to the north. The map gives the plan, and books give the main heights. Old drawings and photographs give the rest.
import { DOM } from './dims.ts';
import { flyer, frame, gable, heap, hook, knob, pinnacle, pointed, railing, rect, ring, rise, rod, shaft, shift, skyward, slab, stroke, tip, windowAt } from './stone.ts';
import type { Frame, Heap, V3 } from './stone.ts';

/** The middle of the choir on the map, and how far the nave leans from the block's x. */
const { choir: MID, lean } = DOM, C = Math.cos(lean), S = Math.sin(lean);
/** A point of the grid on the map. */
export const spot = (a: number, b: number): [number, number] => [MID[0] + a * C + b * S, MID[1] - a * S + b * C];
const way = (a: number, b: number): [number, number] => [a * C + b * S, -a * S + b * C];
/** A frame on a wall at a, b that looks along na, nb. */
const wall = (a: number, b: number, na: number, nb: number) => frame(...spot(a, b), way(na, nb));

/** The plan, in metres of the grid. The piers stand between the bays. */
export const PLAN = {
  half: 7.3, aisle: 23.3, pier: 27.4, inner: 15.3, choir: [3.9, 11.5, 19, 26.6], nave: [56.8, 64.4, 72, 79.6, 87.4], arm: 41.7, armHalf: 7.5, armAisle: 15.5, armEnd: 38.5, armPiers: [22.6, 30.4],
  tower: 106.3, side: 16.75, west: 117, east: 95,
} as const;
const { eaves, ridge, aisle, tower: TOP, base, storey, gallery, turret, middle } = DOM, LOW = 20.3, TURN = lean;
const P = PLAN, both = [-1, 1] as const;

/** The leaning roofs over the aisles, the walls over them with their windows, and the main roofs. */
function nave(h: Heap) {
  const clear = (f: Frame, s: number, w: number, lights: number) => { windowAt(h, f, s, 27, w, 16.6, lights); gable(h, f, s, 41.6, w + 0.9, 6.6, 3); };
  // One long wall on each side, and the same for the arms.
  for (const k of both) {
    for (const [a0, a1] of [[0, P.arm - P.armHalf], [P.arm + P.armHalf, P.west]]) { const f = wall((a0 + a1) / 2, k * P.half, 0, k), l = (a1 - a0) / 2; slab(h.wall, f, rect(-l, l, 15, eaves), -0.5, 0); railing(h.wall, shift(f, 0, 0.35), -l, Math.min(l, l), eaves); }
    for (const a of [7.7, 15.25, 22.8, 30.4, 53, 60.6, 68.2, 75.8, 83.5, 91.2]) clear(wall(a, k * P.half, 0, k), 0, 5.5, 4);
    for (const m of both) {
      const f = wall(P.arm + m * P.armHalf, k * (P.half + P.armEnd) / 2, m, 0), l = (P.armEnd - P.half) / 2;
      slab(h.wall, f, rect(-l, l, 15, eaves), -0.5, 0);
      railing(h.wall, shift(f, 0, 0.35), -l, l, eaves);
      for (const b of [11.3, 18.8, 26.5, 34.2]) clear(wall(P.arm + m * P.armHalf, k * b, m, 0), 0, 5.4, 4);
    }
    // Lead roofs lean on the walls over the aisles.
    const lean = (a0: number, a1: number, b0: number, b1: number) => { const q = [[a0, b1, aisle - 0.6], [a1, b1, aisle - 0.6], [a1, b0, aisle + 5.4], [a0, b0, aisle + 5.4]].map(([a, b, y]): V3 => { const [x, z] = spot(a, k * b); return [x, y, z]; }); h.steel.push(skyward(q)); };
    lean(0, P.arm - P.armHalf, P.half, P.inner); lean(P.arm + P.armHalf, P.east + 1, P.half, P.inner);
  }
  // The two main roofs cross. Each has a row of leaves on its ridge.
  const roof = (p: [number, number], q: [number, number], n: [number, number]) => {
    const e = P.half + 0.5, at = ([a, b]: [number, number], k: number, y: number): V3 => { const [x, z] = spot(a + n[0] * k, b + n[1] * k); return [x, y, z]; };
    for (const k of both) { const s = [at(p, k * e, eaves), at(q, k * e, eaves), at(q, 0, ridge), at(p, 0, ridge)]; h.steel.push(skyward(s)); }
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let i = 1.5; i < long - 1; i += 2.6) { const t = i / long, [x, y, z] = at([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], 0, ridge); knob(h.steel, [x, y + 0.4, z], 0.42); }
  };
  roof([0, 0], [P.west - 0.6, 0], [0, -1]);
  roof([P.arm, -P.armEnd + 0.6], [P.arm, P.armEnd - 0.6], [1, 0]);
}
/** A pier that carries arches, with its points. at is a, b; out is the way from the church. */
function pier(h: Heap, at: [number, number], out: [number, number]) {
  const p = (d: number) => spot(at[0] + out[0] * d, at[1] + out[1] * d), f = frame(...p(0), way(...out)), turn = Math.atan2(...way(...out));
  const step = (d0: number, d1: number, half: number, y0: number, y1: number) => { slab(h.wall, shift(f, 0, d0), rect(-half, half, y0, y1), 0, d1 - d0); slab(h.wall, { at: (s, y, d) => f.at(-s, y, d0 - d) }, rect(-half, half, y0, y1), 0, 0); };
  step(-0.2, 4.1, 1.05, 0, 23);
  step(0, 3, 0.85, 23, 31.5);
  // Slim bars run up its face.
  for (const s of [-0.62, 0, 0.62]) stroke(h.wall, shift(f, s, 4.1), [[0, 1], [0, 22]], 0.2, 0, 0.2);
  for (const s of [-0.5, 0.5]) stroke(h.wall, shift(f, s, 3), [[0, 24], [0, 31]], 0.18, 0, 0.18);
  gable(h, shift(f, 0, 4.1), 0, 20.4, 2.3, 4.2, 0);
  pinnacle(h.wall, ...p(3.55), 0.5, 23, 27.5, 32.5, turn);
  pinnacle(h.wall, ...p(1.7), 0.95, 31.5, 36.5, 45, turn, 4);
  for (const k of both) { const [x, , z] = f.at(k * 0.75, 0, 2.7); pinnacle(h.wall, x, z, 0.3, 31, 33.5, 37, turn); }
}
/** The pier between the two aisles. */
function mast(h: Heap, a: number, b: number, turn = TURN) {
  const [x, z] = spot(a, b);
  shaft(h.wall, ring(x, z, 0.95, 4, turn), 17, 36);
  pinnacle(h.wall, x, z, 0.8, 36, 39, 47, turn, 4);
  for (const [u, w] of ring(x, z, 0.85, 4, turn)) pinnacle(h.wall, u, w, 0.3, 33, 36.5, 40, turn);
}
/** Two arches over each other between two points of the grid. */
function arches(h: Heap, from: [number, number], to: [number, number], y0: number, y1: number) {
  const p = spot(...from), q = spot(...to);
  flyer(h.wall, p, q, y0, y1, 4.2);
  flyer(h.wall, p, q, y0 + 6.2, y1 + 6.4, 2.6);
}
/** The piers and arches along the nave, the straight part of the choir and the arms. */
function props(h: Heap) {
  for (const k of both) {
    for (const a of [...P.choir, ...P.nave]) {
      const corner = a === 26.6 || a === 56.8;
      if (!corner) { pier(h, [a, k * P.aisle], [0, k]); arches(h, [a, k * (P.aisle + 0.4)], [a, k * (P.inner + 0.9)], 25.5, 28); }
      mast(h, a, k * P.inner);
      arches(h, [a, k * (P.inner - 0.9)], [a, k * P.half], 28.6, 33.6);
    }
    for (const m of both) for (const b of P.armPiers) {
      const a = P.arm + m * P.armAisle;
      if (b < 25) mast(h, a, k * b); else pier(h, [a - m * 0.2, k * b], [m, 0]);
      arches(h, [a - m * 0.6, k * b], [P.arm + m * P.armHalf, k * b], 28, 33.6);
    }
    // The windows of the aisles, between the piers.
    for (const a of [7.7, 15.25, 68.2, 75.8, 83.5]) low(h, wall(a, k * P.aisle, 0, k), 4.6, 3);
    for (const m of both) low(h, wall(P.arm + m * P.armAisle, k * 26.6, m, 0), 4.4, 3);
  }
}
/** A window of the lower storey under its gable, with a railing over it. */
function low(h: Heap, f: Frame, w: number, lights: number) {
  slab(h.wall, f, rect(-2.75, 2.75, 0, aisle - 1), -0.8, 0);
  windowAt(h, f, 0, 4.2, w, 12, lights);
  gable(h, f, 0, 14.6, w + 0.6, 6.4, 2);
  railing(h.wall, f, -2.7, 2.7, aisle - 1);
}
/** The choir's round end: seven chapels below, five tall windows above, and six arches between them. */
function choir(h: Heap) {
  const at = (deg: number, r: number): [number, number] => { const t = deg * Math.PI / 180; return [-Math.cos(t) * r, Math.sin(t) * r]; }, out = (deg: number) => at(deg, 1);
  const edge = P.half / Math.cos(Math.PI / 12), line = [[3, -P.half], ...[-75, -45, -15, 15, 45, 75].map(d => at(d, edge)), [3, P.half]] as [number, number][];
  // Each side faces out of the round.
  line.slice(1).forEach((q, i) => {
    const p = line[i], [x0, z0] = spot(...p), [x1, z1] = spot(...q);
    h.wall.push([[x0, 15, z0], [x1, 15, z1], [x1, eaves, z1], [x0, eaves, z0]]);
    const [u, w] = [spot(p[0] * 1.07, p[1] * 1.07), spot(q[0] * 1.07, q[1] * 1.07)], top = spot(0.5, 0);
    h.steel.push(skyward([[w[0], eaves, w[1]], [u[0], eaves, u[1]], [top[0], ridge, top[1]]]));
  });
  for (const d of [-60, -30, 0, 30, 60]) { const f = wall(...at(d, P.half), ...out(d)); windowAt(h, f, 0, 27, 2.9, 16.6, 2); gable(h, f, 0, 42, 3.6, 6.4, 2); railing(h.wall, shift(f, 0, 0.3), -1.95, 1.95, eaves); }
  for (const d of [-75, -45, -15, 15, 45, 75]) {
    const t = Math.atan2(...way(...out(d)));
    pier(h, at(d, 21.6), out(d));
    mast(h, ...at(d, P.inner), t);
    arches(h, at(d, 22), at(d, P.inner + 0.9), 25.5, 28);
    arches(h, at(d, P.inner - 0.9), at(d, P.half + 0.1), 28.6, 33.6);
  }
  for (const d of [-90, -60, -30, 0, 30, 60, 90]) {
    const c = at(d, 17.2), [x, z] = spot(...c), t = Math.atan2(...way(...out(d))), R = 6.3, body = ring(x, z, R, 8, t - Math.PI / 8);
    shaft(h.wall, body, 0, aisle - 1.6);
    tip(h.steel, ring(x, z, R - 0.3, 8, t - Math.PI / 8), aisle - 1.6, [x, aisle + 4.2, z]);
    for (const e of Math.abs(d) === 90 ? [0] : [-45, 0, 45]) {
      const g = d + e, n = out(g), f = wall(c[0] + n[0] * R, c[1] + n[1] * R, ...n);
      windowAt(h, f, 0, 4.4, 3.2, 11.4, 2);
      gable(h, f, 0, 14.2, 3.8, 5, 1);
      railing(h.wall, shift(f, 0, -0.1), -2.5, 2.5, aisle - 1.6);
      for (const s of both) { const [u, , w] = f.at(s * 2.6, 0, 0.3); pinnacle(h.wall, u, w, 0.48, 0, 18.5, 24, t); }
    }
  }
}
/** The slim lead tower over the crossing. */
function crossing(h: Heap) {
  const [x, z] = spot(P.arm, 0), at = (r: number) => ring(x, z, r, 8, TURN);
  shaft(h.steel, at(3.7), ridge - 9, 66, true);
  for (let i = 0; i < 8; i++) {
    const t = TURN + i * Math.PI / 4, n: [number, number] = [Math.sin(t), Math.cos(t)], f = frame(x + n[0] * 3.05, z + n[1] * 3.05, n), [u, w] = at(3.35)[i];
    // The open storey: a post on each corner, and a small arch between.
    pinnacle(h.steel, u, w, 0.3, 66, 80, 86, t);
    stroke(h.steel, f, [[-1, 66], ...pointed(0, 76, 2), [1, 66]], 0.26, -0.2, 0.2, true);
    stroke(h.steel, f, [[0, 66], [0, 77]], 0.16, -0.1, 0.1, true);
    gable(h, shift(f, 0, 0.1), 0, 77.6, 2.3, 5, 0);
    for (let k = 1; k < 7; k++) { const s = k / 7.4, [p, q] = at(2.9)[i]; hook(h.steel, [p + (x - p) * s, 80 + (middle - 83) * s, q + (z - q) * s], [p - x, q - z], 0.3); }
  }
  shaft(h.steel, at(1.5), 66, 80);
  shaft(h.steel, at(3), 79, 80);
  tip(h.steel, at(2.9), 80, [x, middle - 3, z]);
  knob(h.steel, [x, middle - 2.6, z], 0.55);
  rod(h.steel, [x, middle - 3.4, z], [x, middle, z], 0.13);
}
/** A door in a deep pointed frame under a gable. */
function door(h: Heap, f: Frame, s: number, w: number, tall: number, crown: number) {
  const top = tall - rise(w);
  h.black.push([[s - w * 0.3, 0], [s + w * 0.3, 0], ...pointed(s, top, w * 0.6).slice(1).reverse()].map(([a, b]) => f.at(a, b, 0.06)));
  for (const [k, d] of [[0.68, 0.5], [0.84, 1], [1, 1.5]]) stroke(h.wall, f, [[s - w * k / 2, 0], ...pointed(s, top, w * k), [s + w * k / 2, 0]], w * 0.08, 0, d);
  gable(h, shift(f, 0, 1.2), s, tall * 0.74, w * 1.15, crown - tall * 0.74, 4);
}
/** A buttress on a front: steps that get thinner, slim bars on its face, and a point on each step. */
function buttress(h: Heap, f: Frame, s: number, half: number, steps: readonly (readonly [y: number, d: number])[], from = 0) {
  let y0 = from;
  for (const [i, [y, d]] of steps.entries()) {
    slab(h.wall, f, rect(s - half, s + half, y0, y), 0, d);
    for (const k of half > 1 ? [-0.6, 0, 0.6] : [-0.45, 0.45]) stroke(h.wall, shift(f, s + half * k, d), [[0, y0 + 1], [0, y - 2.4]], 0.2, 0, 0.22);
    gable(h, shift(f, s, d - 0.1), 0, y - 3.4, half * 2.1, 4.4, 0);
    const next = steps[i + 1]?.[1] ?? 0;
    if (d - next > 0.5 || !steps[i + 1]) for (const k of half > 1 ? [-0.55, 0.55] : [0]) { const [x, , z] = f.at(s + half * k, 0, (d + next) / 2); pinnacle(h.wall, x, z, Math.min(0.62, half * 0.5), y, y + 3.4, y + 9, Math.atan2(f.at(0, 0, 1)[0] - f.at(0, 0, 0)[0], f.at(0, 0, 1)[2] - f.at(0, 0, 0)[2]), 2); }
    y0 = y;
  }
}
/** The front of an arm: three doors, one wide window, and a tall gable. */
function armFront(h: Heap, k: 1 | -1) {
  const f = wall(P.arm, k * P.armEnd, 0, k), half = P.armHalf;
  slab(h.wall, f, rect(-half - 0.8, half + 0.8, 0, eaves), -0.6, 0);
  for (const m of both) slab(h.wall, f, rect(m > 0 ? half : -P.armAisle, m > 0 ? P.armAisle : -half, 0, aisle), -0.8, 0);
  door(h, shift(f, 0, 1.6), 0, 7, 14.5, 24);
  for (const m of both) { door(h, shift(f, 0, 1.6), m * 11.6, 4.6, 10.5, 17.5); railing(h.wall, f, m > 0 ? 9 : -15, m > 0 ? 15 : -9, aisle); }
  windowAt(h, f, 0, 23, 9.6, 21, 6);
  slab(h.wall, f, [[-half - 0.6, eaves], [half + 0.6, eaves], [0, 66.4]], -0.7, 0);
  gable(h, f, 0, eaves, half * 2 + 1.2, 21, 9);
  for (const s of [-4.4, -2.2, 0, 2.2, 4.4]) stroke(h.wall, f, [[s, eaves + 0.4], [s, 66 - Math.abs(s) * 2.9 - 1.4]], 0.2, 0, 0.5);
  knob(h.wall, f.at(0, 68, 0.4), 1);
  rod(h.wall, f.at(0, 66, 0.4), f.at(0, 69.95, 0.4), 0.18);
  railing(h.wall, shift(f, 0, 0.8), -half, half, 21);
  for (const s of [-half - 0.9, half + 0.9]) buttress(h, f, s, 1.1, [[17, 4], [33, 2.8], [48, 1.8]]);
  for (const s of [-P.armAisle, P.armAisle]) buttress(h, f, s, 1.1, [[14, 3.8], [24, 2.4]]);
}
/** The middle of the west front, between the towers: the main door, the great window, and the nave's gable. */
function westFront(h: Heap) {
  const f = wall(P.west, 0, 1, 0);
  slab(h.wall, f, rect(-7.6, 7.6, 0, eaves), -0.8, 0);
  door(h, shift(f, 0, 1.8), 0, 9.3, 17.5, 29);
  windowAt(h, f, 0, 23.5, 8, 20, 6);
  gable(h, f, 0, 40, 9.4, 13, 5);
  slab(h.wall, f, [[-7.6, eaves], [7.6, eaves], [0, ridge + 0.6]], -0.7, 0);
  railing(h.wall, shift(f, 0, 0.6), -7, 7, eaves);
  railing(h.wall, shift(f, 0, 0.9), -7, 7, LOW + 0.5);
}
/** An open spire: eight ribs, rings that lie closer to its top, and a rose of bars in each field. */
function spire(h: Heap, x: number, z: number) {
  const y0 = gallery, y1 = 149.6, r0 = 8.1, r1 = 0.75, r = (y: number) => r0 + (r1 - r0) * (y - y0) / (y1 - y0), out = h.wall;
  const corner = (i: number, y: number): V3 => { const [a, b] = ring(x, z, r(y), 8, TURN)[i % 8]; return [a, y, b]; };
  const levels = [y0];
  for (let step = 4.1; levels[levels.length - 1] + step < y1 - 1; step *= 0.955) levels.push(levels[levels.length - 1] + step);
  for (let i = 0; i < 8; i++) {
    rod(out, corner(i, y0 - 1), corner(i, y1), 0.46, 0.2);
    for (let y = y0 + 1; y < y1 - 0.6; y += 1.55) { const p = corner(i, y); hook(out, p, [p[0] - x, p[2] - z], 0.42 + 0.1 * r(y) / r0); }
    levels.forEach((y, n) => {
      const a = corner(i, y), b = corner(i + 1, y), wide = Math.hypot(b[0] - a[0], b[2] - a[2]);
      rod(out, a, b, 0.17 + 0.012 * wide);
      const up = levels[n + 1];
      if (up === undefined) return;
      const c = corner(i, up), d = corner(i + 1, up), on = (s: number, t: number): V3 => [0, 1, 2].map(q => (a[q] + (b[q] - a[q]) * s) * (1 - t) + (c[q] + (d[q] - c[q]) * s) * t) as V3;
      // Wide fields have a ring of six bars. Narrow ones have a cross.
      if (wide > 2.1) { const m = Array.from({ length: 6 }, (_, q) => on(0.5 + 0.36 * Math.cos(q * Math.PI / 3), 0.5 + 0.44 * Math.sin(q * Math.PI / 3))); m.forEach((p, q) => rod(out, p, m[(q + 1) % 6], 0.11)); rod(out, on(0, 0.5), on(0.14, 0.5), 0.1); rod(out, on(0.86, 0.5), on(1, 0.5), 0.1); }
      else { rod(out, a, on(1, 1), 0.09); rod(out, b, on(0, 1), 0.09); }
    });
  }
  // The flower on its point: a stem, and two crowns of four leaves.
  rod(out, [x, y1 - 0.4, z], [x, TOP, z], 0.42, 0.2);
  for (const [y, reach] of [[151.6, 2.1], [154.4, 1.5]]) for (let i = 0; i < 4; i++) { const t = TURN + i * Math.PI / 2, u = Math.sin(t), w = Math.cos(t); rod(out, [x, y - 0.5, z], [x + u * reach, y + 0.35, z + w * reach], 0.34, 0.44); knob(out, [x + u * reach, y + 0.5, z + w * reach], 0.72); }
  knob(out, [x, TOP - 0.7, z], 0.68);
}
/** One tower. k is 1 for the north one. */
function tower(h: Heap, k: 1 | -1) {
  const a = P.tower, b = k * P.side, [x, z] = spot(a, b), R = 9.4, CORNER = 8.6;
  const core = ring(x, z, R, 4, TURN);
  shaft(h.wall, core, 0, base, true);
  for (const [na, nb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const f = wall(a + na * R, b + nb * R, na, nb), inner = nb === -k, east = na < 0;
    // The side to the nave shows only over the nave's roof, and the one to the choir only over the aisles.
    const from = inner ? storey : east ? aisle - 2 : 0;
    if (!inner) for (const s of [-4.3, 4.3]) {
      if (!east) { if (na > 0 && s * k > 0) door(h, shift(f, 0, 1.2), s, 5, 11, 17.4); else windowAt(h, f, s, 4.4, 4.8, 12.4, 3); if (!(na > 0 && s * k > 0)) gable(h, f, s, 14.6, 5.6, 6.2, 2); }
      windowAt(h, f, s, 23.4, 4.8, 18.6, 3);
      gable(h, f, s, 39.4, 5.7, 8.4, 3);
    }
    windowAt(h, f, 0, 49.4, 6.4, 18.4, 4);
    gable(h, f, 0, 65, 7.8, 10.4, 5);
    // Upright bars fill the walls beside the great window.
    for (const s of [-6, -5, -4.1, 4.1, 5, 6]) stroke(h.wall, f, [[s, storey + 1], [s, base - 2.5]], 0.2, 0, 0.24);
    const steps = ([[LOW, 4.6], [storey, 3.4], [base, 2.2]] as const).filter(([y]) => y > from);
    for (const s of [-CORNER, CORNER]) buttress(h, f, s, 1.5, steps, from);
    if (!inner) buttress(h, f, 0, 0.8, ([[LOW, 3.2], [storey - 1.5, 2.2]] as const).filter(([y]) => y > from), from);
    for (const y of [LOW, storey, base]) if (y > from) { slab(h.wall, f, rect(-R, R, y - 0.45, y + 0.35), 0, 0.75); railing(h.wall, shift(f, 0, 0.6), -R + 1.6, R - 1.6, y + 0.35); }
  }
  // The eight-sided storey: posts, open windows, and gables that reach before the spire.
  const eight = ring(x, z, 8.1, 8, TURN);
  for (let i = 0; i < 8; i++) {
    const t = TURN + i * Math.PI / 4, n: [number, number] = [Math.sin(t), Math.cos(t)], f = frame(x + n[0] * 8.1, z + n[1] * 8.1, n), [u, w] = eight[i];
    shaft(h.wall, ring(u, w, 0.85, 4, t + Math.PI / 8), base, gallery);
    pinnacle(h.wall, u, w, 0.62, gallery, gallery + 3, gallery + 9.5, t + Math.PI / 8, 2);
    windowAt(h, f, 0, base + 1.6, 4.7, 21.4, 2, false);
    // The wall over each window, in two halves beside its arch.
    const top = base + 1.6 + 21.4, half = 3.3;
    for (const m of both) { const q: [number, number][] = [[0, top - 0.1], [m * 1.3, top - 1.6], [m * 2.4, top - 4.1], [m * half, top - 4.1], [m * half, gallery + 0.4], [0, gallery + 0.4]]; for (const g of [[q[0], q[1], q[5]], [q[1], q[2], q[3]], [q[1], q[3], q[4]], [q[1], q[4], q[5]]]) slab(h.wall, f, m > 0 ? g : [...g].reverse(), -0.4, 0.05); }
    for (const s of [-2.75, 2.75]) stroke(h.wall, f, [[s, base], [s, gallery - 3]], 0.5, -0.4, 0.2, true);
    gable(h, f, 0, top - 4.5, 6.2, 14.5, 6, true);
    railing(h.wall, f, -3, 3, gallery + 0.3);
  }
  // Four slender turrets stand on the corners, tied to the middle.
  for (const [p, q] of ring(x, z, R + 0.6, 4, TURN)) {
    const s = ring(p, q, 1.55, 8, TURN), dx = p - x, dz = q - z, l = Math.hypot(dx, dz);
    shaft(h.wall, s, base, 93);
    for (const [u, w] of ring(p, q, 1.75, 4, TURN)) { pinnacle(h.wall, u, w, 0.36, base, 88, 95, TURN, 1); rod(h.wall, [u, base + 8, w], [p, base + 9.5, q], 0.12); }
    for (let i = 0; i < 4; i++) { const t = TURN + i * Math.PI / 2, g = frame(p + Math.sin(t) * 1.6, q + Math.cos(t) * 1.6, [Math.sin(t), Math.cos(t)]); h.black.push(rect(-0.42, 0.42, base + 3, 86).map(([c, y]) => g.at(c, y, 0.04))); gable(h, g, 0, 88.5, 2.2, 7, 2); }
    tip(h.wall, ring(p, q, 1.6, 8, TURN), 93, [p, turret - 1, q]);
    for (const [u, w] of ring(p, q, 1.55, 4, TURN + Math.PI / 4)) for (let i = 1; i < 8; i++) { const t = i / 8.6; hook(h.wall, [u + (p - u) * t, 93 + (turret - 94) * t, w + (q - w) * t], [u - p, w - q], 0.36); }
    knob(h.wall, [p, turret - 1, q], 0.7);
    rod(h.wall, [p, turret - 2, q], [p, turret, q], 0.14);
    for (const y of [82, 90]) rod(h.wall, [p, y, q], [x + dx / l * 8.6, y + 2, z + dz / l * 8.6], 0.3);
  }
  spire(h, x, z);
}
/** Builds the whole cathedral over its lower storey, which comes from the map's own outline. */
export function dom(): Heap {
  const h = heap();
  nave(h); props(h); choir(h); crossing(h); armFront(h, 1); armFront(h, -1); westFront(h); tower(h, 1); tower(h, -1);
  return h;
}
