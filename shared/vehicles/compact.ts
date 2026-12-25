// The close-up body of the compact sedan of 2000. Units are metres.
// Its numbers come from the measured sheet, docs/plans/compact-sedan.mjs, and from photos.
// x runs forward, y up, z to the car's right. The code builds the right half, then its mirror.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { through } from './carbody.js';
import { LENS_EDGE, LENS_TOP, headlamp } from './compactlamp.js';
import { add, between, cross, dot, flutes, mix, pack, rail, round, sheet, smooth, solid, step, trace, unit } from './meshwork.js';
import type { Coat, P, Tri, V } from './meshwork.js';

const PALE = 0xe9eded, AMBER = 0xd8650f, SEAT = 0x8d877a, LINING = 0xa39d90;

// The outline from above at its widest height: from the middle of the nose, along the right side, to the middle of the tail.
/** A line with even curvature near these points, n steps for each. Where it ends at z = 0 it meets the other half square. */
function fair(c: P[], n = 10): number[][] {
  const L = c.length - 1, past = (end: P, next: P) => (end[1] === 0 ? [next[0], -next[1]] : add(end, add(end, next, -1)));
  const q = [past(c[0], c[1]), ...c, past(c[L], c[L - 1])], out: number[][] = [];
  for (let i = 0; i < L; i++) for (let j = i ? 1 : 0; j <= n; j++) {
    const t = j / n, w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3];
    out.push([0, 1].map(k => w.reduce((a, v, m) => a + v * q[i + m][k], 0) / 6));
  }
  return out;
}
const PLAN = fair([[2.187, 0], [2.172, 0.2], [2.148, 0.36], [2.103, 0.5], [2.038, 0.62], [1.95, 0.718], [1.84, 0.785], [1.7, 0.826], [1.55, 0.842], [1.3, 0.8475], [0.6, 0.8475], [0, 0.8475], [-0.6, 0.8475], [-1.3, 0.8475], [-1.6, 0.845], [-1.85, 0.832], [-2.02, 0.804], [-2.14, 0.752], [-2.212, 0.675], [-2.256, 0.56], [-2.285, 0.38], [-2.3, 0.18], [-2.3075, 0]]);
const LENGTHS = PLAN.reduce<number[]>((o, p, i) => { o.push(i ? o[i - 1] + Math.hypot(p[0] - PLAN[i - 1][0], p[1] - PLAN[i - 1][1]) : 0); return o; }, []);
const TOTAL = LENGTHS[LENGTHS.length - 1];
/** The outline at a length s from the nose: x, z and the way out. */
function plan(s: number) {
  const i = Math.min(PLAN.length - 2, Math.max(0, LENGTHS.findIndex(l => l > s) - 1)), k = s >= TOTAL ? PLAN.length - 2 : i;
  const a = PLAN[k], b = PLAN[k + 1], t = (s - LENGTHS[k]) / (LENGTHS[k + 1] - LENGTHS[k]);
  const way = (j: number) => { const p = PLAN[Math.max(0, j - 1)], q = PLAN[Math.min(PLAN.length - 1, j + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return j === 0 ? [1, 0] : j === PLAN.length - 1 ? [-1, 0] : [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
  const n = mix(way(k), way(k + 1), t), l = Math.hypot(n[0], n[1]);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: n[0] / l, nz: n[1] / l };
}
// Over the bumpers the body is narrower. These are its own outlines there: the front from the wing to the nose, the rear from the side to the tail.
const UPPER = [fair([[2.071, 0], [2.062, 0.2], [2.04, 0.37], [2.0, 0.52], [1.94, 0.64], [1.855, 0.73], [1.75, 0.788], [1.62, 0.823], [1.45, 0.842], [1.3, 0.8475], [1.1, 0.8475]]), fair([[-1.1, 0.8475], [-1.3, 0.8475], [-1.5, 0.845], [-1.68, 0.838], [-1.83, 0.825], [-1.95, 0.799], [-2.04, 0.752], [-2.105, 0.677], [-2.15, 0.57], [-2.179, 0.42], [-2.196, 0.22], [-2.203, 0]])];
const paces = (l: P[]) => l.reduce<number[]>((o, p, i) => { o.push(i ? o[i - 1] + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0); return o; }, []);
const STEPS = UPPER.map(paces);
/** The length along an outline where it passes x. */
const passes = (l: P[], n: P, x: number) => { const i = l.findIndex(p => p[0] <= x); return n[i - 1] + (n[i] - n[i - 1]) * (l[i - 1][0] - x) / (l[i - 1][0] - l[i][0]); };
// The two outlines part here, before the front wheel and behind the rear door.
const PART = 1.2, PARTS = [PART, -PART].map((x, i) => [passes(PLAN, LENGTHS, x), passes(UPPER[i], STEPS[i], x)]);
/** The place on the upper outline that belongs to a length along the plan. */
function upperAt(s: number) {
  const front = s < TOTAL / 2, [a, k0] = PARTS[front ? 0 : 1], list = UPPER[front ? 0 : 1], l = STEPS[front ? 0 : 1], all = l[l.length - 1];
  const want = front ? k0 * Math.min(1, s / a) : k0 + (all - k0) * Math.max(0, (s - a) / (TOTAL - a)), i = Math.min(l.length - 1, Math.max(1, l.findIndex(v => v >= want - 1e-9)));
  return mix(list[i - 1], list[i], (want - l[i - 1]) / (l[i] - l[i - 1]));
}
// How far the wall stands in from the outline at a height, on the nose, on the side and on the tail.
const NOSE = through([[0.2, 0.12], [0.235, 0.105], [0.265, 0.096], [0.31, 0.05], [0.39, 0.011], [0.46, 0], [0.52, 0.007], [0.55, 0.036], [0.568, 0.1], [0.585, 0.112], [0.63, 0.121], [0.683, 0.138], [0.72, 0.158], [0.77, 0.19]]);
const SIDE = through([[0.2, 0.047], [0.235, 0.034], [0.29, 0.021], [0.38, 0.0045], [0.5, 0], [0.66, 0.0005], [0.735, 0.0055], [0.785, 0.0145], [0.85, 0.018]]);
const TAIL = through([[0.26, 0.135], [0.287, 0.12], [0.31, 0.095], [0.35, 0.045], [0.42, 0.01], [0.5, 0], [0.575, 0.005], [0.612, 0.022], [0.632, 0.09], [0.645, 0.1], [0.72, 0.104], [0.8, 0.104], [0.93, 0.114], [0.975, 0.125], [1.003, 0.139], [1.017, 0.155], [1.04, 0.2]]);
const CREASE = through([[2.1, 0.683], [1.9, 0.7], [1.75, 0.728], [1.6, 0.742], [1.4, 0.757], [1, 0.775], [0.5, 0.79], [0.1, 0.803], [-0.3, 0.82], [-0.8, 0.832], [-1.2, 0.84], [-1.98, 0.842], [-2.3, 0.842]]);
const TOP = through([[2.06, 0.702], [2.02, 0.7], [1.94, 0.711], [1.87, 0.736], [1.8, 0.757], [1.7, 0.78], [1.5, 0.811], [1.18, 0.852], [0.95, 0.88], [0.72, 0.89], [-0.3, 0.916], [-1.22, 0.931], [-1.4, 0.985], [-1.54, 1.019], [-1.65, 1.024], [-1.8, 1.0245], [-2, 1.023], [-2.1, 1.02], [-2.165, 1.014]]);
const SHOULDER = through([[2.1, 0.09], [1.8, 0.078], [0.9, 0.073], [-1.2, 0.075], [-1.6, 0.105], [-2.2, 0.125]]);
// The rows of the wall, from the lower edge to the shoulder: heights on the nose and on the tail.
const NOSE_ROWS = [0.235, 0.265, 0.31, 0.345, 0.36, 0.385, 0.41, 0.46, 0.52, 0.55, 0.568, 0.6, 0.64, 0.683], TAIL_ROWS = [0.287, 0.31, 0.35, 0.385, 0.4, 0.425, 0.455, 0.5, 0.575, 0.612, 0.634, 0.68, 0.75, 0.842], LAST = 13, FULL = 17;
const RISE = [0, 0.4, 0.7, 0.9, 1];
const ARCH = { r: 0.352, y: 0.298, x: 1.31 };
/** The wall at a length s and a row j, which may lie between two rows. */
function wallAt(s: number, j: number) {
  const { x: x0, z: z0, nx, nz } = plan(s), up = Math.abs(x0) > PART ? upperAt(s) : [x0, z0], f = step(0.12, 0.8, nx), r = step(0.12, 0.8, -nx), e = 1 - f - r, crease = CREASE(x0), line = x0 > 0 ? 0.584 : 0.61;
  const side = [x0 < -1.6 ? 0.272 : x0 > 1.6 ? 0.24 : 0.2, 0.29, 0.32, 0.345, 0.36, 0.385, 0.41, 0.46, 0.528, line - 0.012, line, 0.66, crease - 0.05, crease];
  let y: number, d: number, k: number;
  // The step over the bumper leads from the plan to the upper outline. What is left of the inset goes straight in.
  const over = (list: (y: number) => number, y0: number, full: number) => [Math.min(1, list(y0) / full), Math.max(0, list(y0) - full)];
  if (j <= LAST) {
    const a = between(NOSE_ROWS, j), b = between(TAIL_ROWS, j), c = between(side, j);
    y = f * a + r * b + e * c;
    const [kn, dn] = over(NOSE, a, 0.111), [kt, dt] = over(TAIL, b, 0.104);
    k = x0 > 0 ? kn : kt;
    d = f * dn + r * dt + e * SIDE(c);
  } else {
    // Over the crease the wall turns in to the shoulder.
    const t = between(RISE, j - LAST), low = f * NOSE_ROWS[LAST] + r * TAIL_ROWS[LAST] + e * crease;
    // The rim takes the height of the bonnet or the boot lid at the place where it ends up.
    const far = (w: number) => 0.055 * (2 * nx * nz) ** 2 * w * w + f * (0.027 + 0.017 * w) + r * over(TAIL, 0.842 + 0.177 * w, 0.104)[1], top = TOP(up[0] - nx * (far(1) + e * SHOULDER(x0)));
    k = 1;
    // Round the front corner the wall bends over softly.
    y = low + (top - low) * mix([t], [1 - (1 - t) ** 1.8], 1 - e - r)[0];
    // Under the rear pillar the wall leans in at one slope, and the pillar goes on from it.
    const lean = step(-0.95, -1.3, x0) * step(-1.9, -1.6, x0), turn = mix([0.25 * t + 0.75 * t ** 3], [0.45 * t + 0.55 * t * t], lean)[0];
    d = far(t) + e * (SIDE(crease) + (SHOULDER(x0) - SIDE(crease)) * turn);
  }
  // A groove runs round each bumper: soft above, with a sharp lower lip. It starts behind the wheel.
  const back = x0 < -1.7, out = back ? -x0 - 1.72 : x0 - 1.74;
  if (out > 0 && y < 0.5) { const lip = back ? 0.362 + 0.03 * step(0, 0.5, out) : 0.352 + 0.012 * step(0, 0.35, out), high = (back ? 0.062 : 0.045) * step(0, 0.16, out) + 0.004; d += (back ? 0.013 : 0.008) * step(0, 0.1, out) * (back ? 1 : 1 - step(0.55, 0.85, nx)) * step(lip - 0.004, lip + 0.009, y) * (1 - step(lip + 0.009, lip + high, y)); }
  const [x, z] = mix([x0, z0], up, k);
  // The wheel arches flare.
  for (const a of [ARCH.x, -ARCH.x]) { const q = Math.hypot(x - a, y - ARCH.y); d -= e * 0.013 * Math.exp(-(((q - 0.365) / 0.05) ** 2)) * step(0.3, 0.45, y); }
  return [x - nx * d, y, Math.max(0, z - nz * d)];
}
// The net is this many times finer than the rows and columns named here.
const FINE = 2, ROWS = FULL * FINE;
/** The wall at a length s and a height y, and the way out of it. */
function wallPoint(s: number, y: number) {
  let a = 0, b = FULL;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (wallAt(s, m)[1] < y) a = m; else b = m; }
  const e = 0.004, q = wallAt(s, a), l = Math.max(0, s - e), n = unit(cross(add(wallAt(s, Math.min(FULL, a + 0.05)), wallAt(s, Math.max(0, a - 0.05)), -1), add(wallAt(s + e, a), wallAt(l, a), -1)));
  return { p: q, n: dot(n, [q[0] - Math.min(1.7, Math.max(-1.8, q[0])), 0, q[2]]) < 0 ? n.map(v => -v) : n };
}

/** The half width of the top at a place along the car. Its square is smooth, even at the round nose. */
const WIDE = (() => {
  const pts = Array.from({ length: 90 }, (_, i) => { const [x, , z] = wallAt(TOTAL * (i / 89), FULL); return [x, z * z] as [number, number]; }), out: [number, number][] = [];
  for (const p of pts) if (!out.length || out[out.length - 1][0] - p[0] > 0.004) out.push(p);
  const f = through(out);
  return (x: number) => Math.sqrt(Math.max(1e-6, f(Math.min(out[0][0], Math.max(out[out.length - 1][0], x)))));
})();
// The bonnet without its rounded front: along the middle, and along the wings.
const CROWN = through([[2.1, 0.727], [2.06, 0.736], [1.956, 0.758], [1.84, 0.78], [1.72, 0.802], [1.6, 0.822], [1.49, 0.839], [1.26, 0.869], [1.08, 0.89], [0.99, 0.9], [0.7, 0.915]]);
const WING = through([[2.1, 0.716], [2.06, 0.724], [1.95, 0.744], [1.87, 0.758], [1.78, 0.772], [1.7, 0.782], [1.5, 0.811], [1.18, 0.852], [0.95, 0.88], [0.72, 0.89]]);
const DECK = through([[-1.2, 0.99], [-1.5, 1.036], [-1.825, 1.052], [-2, 1.042], [-2.1, 1.034], [-2.17, 1.016]]);
/** The front edge of the bonnet at a distance from the middle. */
const EDGE = through(Array.from({ length: 60 }, (_, i) => wallAt(i * 0.024, FULL)).filter((q, i, l) => q[0] > 1.25 && (!i || q[2] > l[i - 1][2] + 0.0015)).map(q => [q[2], q[0]] as [number, number]));
/** The two creases of the bonnet: from the ends of the grille back to the cowl. */
const CREASES = { front: [EDGE(0.365), 0.365], back: [0.912, 0.53] };
const creaseAt = (x: number) => { const { front: [a, y], back: [b, z] } = CREASES; return y + (z - y) * (a - x) / (a - b); };
/** The height of the bonnet. A raised middle runs back between two creases that spread towards the pillars. */
function bonnetAt(x: number, z: number) {
  const flat = (u: number, w: number) => WING(u) + (CROWN(u) - WING(u)) * (1 - Math.min(1, w / WIDE(Math.min(u, 1.8))) ** 2.6), w = Math.abs(z), a = w - creaseAt(x);
  // Near the front edge the metal rolls down to the grille and the lamps. in4: the distance from that edge.
  const e = 0.004, edge = EDGE(w), in4 = Math.max(0, edge - x) / Math.hypot(1, (EDGE(w + e) - EDGE(Math.max(0, w - e))) / (2 * e)), drop = Math.max(0, flat(edge, w) - TOP(edge));
  // The middle stands 11 mm proud. It drops over a narrow band, and that drop ends just before the front edge and the cowl.
  const rise = 0.011 * step(0.01, 0.1, in4) * step(0.925, 1.02, x);
  return flat(x, w) - drop * Math.max(0, 1 - in4 / 0.2) ** 2.6 - rise * step(-0.004, 0.034, a) * step(1, 0.75, Math.min(1, w / WIDE(x)));
}
/** The height of the boot lid. */
function bootAt(x: number, z: number) {
  const low = TOP(x), t = Math.min(1, Math.abs(z) / WIDE(x));
  return low + (Math.max(low, DECK(x)) - low) * step(-2.15, -1.98, x) * (1 - t ** 2.6);
}

/** Here the rear pillar ends and the boot lid begins. */
const PILLAR = -1.555;

/** Builds a car's near parts. Each entry is a coat and its triangles, not indexed. The wheels are apart. */
export function compactBody(): [Coat, BufferGeometry][] {
  let tris: Tri[] = [];
  const quad = (a: V, b: V, c: V, d: V, m: Coat, g: number) => { tris.push({ v: [a, b, c], m, g }, { v: [a, c, d], m, g }); };
  const vert = (p: number[], u: number[] = [0, 0]): V => ({ p, n: [0, 0, 0], u });
  /** A net of points as faces. The faces look out when rows run up and columns run from nose to tail. */
  const net = (rows: V[][], m: Coat, g: number) => { for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], m, g); };
  // The slope of the bonnet and the boot lid at each of their points, and its weight.
  const slopes = new Map<string, [number[], number]>(), key3 = (p: P) => p.map(v => Math.round(v * 1e4)).join();
  /** How far along a line each of its points stands, 0 to 1. */
  const shares = (l: number[][]) => { const o = l.reduce<number[]>((q, p, i) => { q.push(i ? q[i - 1] + Math.hypot(...p.map((v, k) => v - l[i - 1][k])) : 0); return q; }, []); return o.map(v => v / o[o.length - 1]); };
  /** A patch between four edges: a and c run the same way, b and d join their ends. side: the edge that sets the spacing. */
  const patch = (a: number[][], c: number[][], b: number[][], d: number[][], side: number[][], lift: (u: number, v: number) => number = () => 0, us = shares(side), vs = shares(a)) => Array.from({ length: b.length }, (_, i) => Array.from({ length: a.length }, (_, j) => {
    const u = us[i], v = vs[j], p = mix(a[j], c[j], u).map((q, k) => q + (d[i][k] + (b[i][k] - d[i][k]) * v) - ((a[0][k] * (1 - v) + a[a.length - 1][k] * v) * (1 - u) + (c[0][k] * (1 - v) + c[c.length - 1][k] * v) * u));
    p[1] += lift(u, v);
    return vert(p);
  }));

  // The wall. Its columns stand close together at the corners and at the arches.
  const at: number[] = [];
  const sOf = (x: number) => { const i = PLAN.findIndex(p => p[0] <= x); return LENGTHS[i - 1] + (LENGTHS[i] - LENGTHS[i - 1]) * (PLAN[i - 1][0] - x) / (PLAN[i - 1][0] - PLAN[i][0]); };
  const COLS = 9 * FINE, corner = sOf(1.95), tail = sOf(-2.14);
  // Close columns follow each crease of the bonnet, so it stays crisp.
  const fold = (() => { let a = 0, b = corner; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (wallAt(m, FULL)[2] < CREASES.front[1]) a = m; else b = m; } return a; })(), close = Array.from({ length: 10 }, (_, i) => fold + 0.006 * (i - 1.5));
  at.push(...[...Array.from({ length: COLS }, (_, i) => corner * i / COLS).filter(v => close.every(c => Math.abs(c - v) > 0.007)), ...close].sort((a, b) => a - b));
  const FIRST = at.length;
  const sides = [1.95, 1.89, 1.82, 1.74, 1.67, 1.6, 1.53, 1.45, 1.36, 1.27, 1.18, 1.1, 1.02, 0.95, 0.8, 0.55, 0.28, 0, -0.3, -0.6, -0.85, -0.96, -1.03, -1.11, -1.18, -1.25, -1.35, -1.45, -1.53, -1.6, -1.67, -1.75, -1.85, -1.94, -2.02, -2.09, -2.14];
  sides.forEach((x, i) => { at.push(sOf(x)); if (i < sides.length - 1) for (let k = 1; k < FINE; k++) at.push(sOf(x + (sides[i + 1] - x) * k / FINE)); });
  for (let i = 1; i <= COLS; i++) at.push(tail + (TOTAL - tail) * i / COLS);
  const wall = at.map(s => Array.from({ length: ROWS + 1 }, (_, j) => { const p = wallAt(s, j / FINE); return vert(p, [s, p[1]]); }));
  net(wall, 'paint', 0);
  const rim = wall.map(c => c[ROWS].p), I = (x: number) => FIRST + FINE * sides.indexOf(x), cowlAt = I(0.8), beltEnd = I(-1.25);

  // The glasshouse stands on a loop: the cowl, the belt, and the foot of the rear window.
  const sample = (points: number[][], ts: number[]) => { const l = shares(points); return ts.map(t => { const k = Math.min(l.length - 1, Math.max(1, l.findIndex(v => v >= t - 1e-9))); return mix(points[k - 1], points[k], Math.min(1, (t - l[k - 1]) / (l[k] - l[k - 1]))); }); };
  // Each column of the wall runs on over the bonnet to the cowl, or over the boot lid to the rear window.
  const toFoot = shares(rim.slice(beltEnd)).map(t => t ** 1.6), fromPillar = shares(rim.slice(rim.findIndex(p => p[0] < PILLAR))).map(t => t ** 1.35), evenly = Array.from({ length: COLS + 1 }, (_, i) => i / COLS);
  const cowlLine = [...trace([[0.99, 0], [0.975, 0.25], [0.93, 0.48], [0.865, 0.66]], 8), [rim[cowlAt][0], rim[cowlAt][2]]], leave = rim.findIndex(p => p[0] < PILLAR), footLine = trace([[rim[leave][0], rim[leave][2]], [-1.635, 0.693], [-1.715, 0.6], [-1.78, 0.4], [-1.815, 0.18], [-1.825, 0]], 8);
  // The middle columns of the bonnet run beside the crease. The others share the rest of the cowl.
  const along2 = shares(cowlLine), placeAt = (z: number) => { const i = Math.max(1, cowlLine.findIndex(q => q[1] >= z)); return along2[i - 1] + (along2[i] - along2[i - 1]) * (z - cowlLine[i - 1][1]) / (cowlLine[i][1] - cowlLine[i - 1][1]); };
  const [c0, c1] = [CREASES.front[1], CREASES.back[1]], front = rim.slice(0, cowlAt + 1), far = shares(front), split = front.findIndex(q => q[2] > c0 + 0.04), t0 = placeAt(front[split - 1][2] + c1 - c0);
  const toCowl = front.map((q, i) => (i < split ? placeAt(q[2] + (c1 - c0) * Math.min(1, q[2] / (c0 - 0.012))) : t0 + (1 - t0) * (1 - (1 - (far[i] - far[split - 1]) / (1 - far[split - 1])) ** 1.7)));
  const cowl = sample(cowlLine, toCowl).map(([x, z]) => [x, bonnetAt(x, z), z]), lidFoot = sample(footLine, fromPillar).map(([x, z], i) => (i ? [x, bootAt(x, z), z] : rim[leave]));
  // The pillar stands on the wall itself. Behind it the boot lid begins.
  const foot = [...rim.slice(beltEnd, leave), ...lidFoot];
  const belt = Array.from({ length: beltEnd - cowlAt + 1 }, (_, i) => { const p = rim[cowlAt + i]; return [p[0], p[1], i === 0 ? p[2] : 0.75 + (p[2] - 0.75) * step(-0.95, -1.25, p[0])]; });
  const mid = (list: number[][], side: number[][]) => { const f = through(list.map(p => [p[0], p[1]])), a = list[0][0], b = list[list.length - 1][0]; return shares(side).map(t => { const x = a + (b - a) * t; return [x, f(x), 0]; }); };
  // The bonnet and the boot lid. Their normals come from the height itself, so a reflection runs smoothly over them.
  const lid = (from: number[][], to: number[][], first: number, height: (x: number, z: number) => number, N: number, soft: number) => {
    const net3 = from.map((a, i) => Array.from({ length: N + 1 }, (_, j) => { const t = (j / N) ** soft, x = a[0] + (to[i][0] - a[0]) * t, z = a[2] + (to[i][2] - a[2]) * t; return vert(j === 0 ? a : [x, height(x, z), z]); }));
    net(net3, 'paint', 0);
    const e = 0.004;
    const slope = ([x, , z]: P) => unit([height(x - e, z) - height(x + e, z), 2 * e, z < 1e-5 ? 0 : height(x, z - e) - height(x, z + e)]);
    net3.forEach((row, i) => row.forEach((v, j) => { slopes.set(key3(v.p), j ? [slope(v.p), Math.min(1, j / 3)] : [unit(add(slope(v.p), wallPoint(at[first + i], v.p[1] - 0.004).n).map((q, k) => (k === 2 && v.p[2] < 1e-5 ? 0 : q))), 1]); }));
  };
  lid(rim.slice(0, cowlAt + 1), cowl, 0, bonnetAt, 34, 1.9);
  lid(rim.slice(leave), lidFoot, leave, bootAt, 18, 1.5);
  // The ledge under the side windows.
  for (let i = 0; i < belt.length - 1; i++) quad(vert(rim[cowlAt + i]), vert(rim[cowlAt + i + 1]), vert(belt[i + 1]), vert(belt[i]), 'paint', 0);

  const headLine = trace([[0.212, 1.336, 0], [0.205, 1.336, 0.25], [0.175, 1.33, 0.46], [0.13, 1.318, 0.552]], 8), header = sample(headLine, toCowl), last = [-1.075, 1.306, 0.535];
  const eave = belt.map((_, i) => { const t = i / (belt.length - 1), x = header[cowlAt][0] + (last[0] - header[cowlAt][0]) * t; return [x, 1.318 + (1.306 - 1.318) * t + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.552 + (last[2] - 0.552) * t + 0.012 * Math.sin(Math.PI * t)]; });
  eave[belt.length - 1] = last;
  const tailLine = trace([last, [-1.11, 1.328, 0.45], [-1.122, 1.345, 0.25], [-1.125, 1.349, 0]], 8), rearHead = sample(tailLine, toFoot), NF = cowlAt, NR = rearHead.length - 1;
  const base = [...cowl, ...belt.slice(1), ...foot.slice(1)], head = [...header, ...eave.slice(1), ...rearHead.slice(1)], UP = 6 * FINE;
  const house = base.map((b, i) => Array.from({ length: UP + 1 }, (_, j) => { const t = j / UP, p = mix(b, head[i], t), bulge = 0.012 * Math.sin(Math.PI * t); const q = [...p]; if (i <= NF) q[0] += bulge; else if (i >= base.length - NR - 1) q[0] -= bulge * 0.7; else q[2] += bulge; if (b[2] === 0) q[2] = 0; return vert(q); }));
  const part = (i: number) => (i < NF ? 1 : i >= base.length - 1 - NR ? 3 : 2);
  for (let i = 0; i < house.length - 1; i++) net([house[i], house[i + 1]], 'paint', part(i));
  const roof = patch(sample(headLine, evenly), sample(tailLine, evenly).reverse(), eave, mid([[0.212, 1.336], [0.05, 1.366], [-0.15, 1.383], [-0.45, 1.391], [-0.8, 1.384], [-1.125, 1.349]], eave), eave, (u, v) => 0.028 * (1 - (2 * v - 1) ** 2) * v ** 2 * Math.min(1, 6 * u, 6 * (1 - u)));
  net(roof, 'paint', 4);

  tris = tris.filter(({ v: [a, b, c] }) => Math.hypot(...cross(add(b.p, a.p, -1), add(c.p, a.p, -1))) > 1e-9);
  // Every face looks away from a line through the middle of the car.
  for (const t of tris) {
    const [a, b, c] = t.v.map(v => v.p), m = add(add(a, b), c).map(v => v / 3), out = [m[0] - Math.min(1.7, Math.max(-1.8, m[0])), m[1] - 0.6, m[2]];
    if (dot(cross(add(b, a, -1), add(c, a, -1)), out) < 0) t.v = [t.v[2], t.v[1], t.v[0]];
  }
  smooth(tris, 0.45, true, p => p[0] < -1.15 && p[0] > -1.72 && p[2] > 0.57);
  // The middle of the nose and of the tail has faces on one side only, so its normals come from the profile.
  const profile = new Map<string, number[]>();
  for (const [c, way] of [[0, 1], [wall.length - 1, -1]]) wall[c].forEach((v, j) => { if (j === ROWS) return; const a = wallAt(at[c], Math.max(0, j / FINE - 0.5)), b = wallAt(at[c], Math.min(FULL, j / FINE + 0.5)); profile.set(key3(v.p), unit([way * (b[1] - a[1]), way * (a[0] - b[0]), 0])); });
  for (const t of tris) if (t.g === 0) for (const v of t.v) { const n = v.p[2] < 1e-5 ? profile.get(key3(v.p)) : null; if (n && dot(n, v.n) > 0.5) v.n = n; }
  for (const t of tris) if (t.g === 0) for (const v of t.v) { const own = slopes.get(key3(v.p)); if (own && v.n[1] > 0.2) v.n = unit(mix(v.n, own[0], own[1] * Math.max(step(-1.68, -1.8, v.p[0]), v.p[0] > 0 ? 1 : 0, step(0.6, 0.52, v.p[2])))); }

  // Cuts the faces along an outline. Faces inside take a new coat; null takes them away.
  type Flat = (v: V) => number[];
  const xy: Flat = v => [v.p[0], v.p[1]], zy: Flat = v => [v.p[2], v.p[1]], sy: Flat = v => v.u;
  const inside = (q: P, o: P[]) => { let odd = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][1] > q[1] !== o[j][1] > q[1] && q[0] < (o[j][0] - o[i][0]) * (q[1] - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) odd = !odd; return odd; };
  const lerp = (a: V, b: V, t: number): V => ({ p: mix(a.p, b.p, t), n: unit(mix(a.n, b.n, t)), u: mix(a.u, b.u, t) });
  function cut(outline: P[], flat: Flat, pick: (t: Tri) => boolean, coat: Coat | null, sink = 0, way: P = [0, 0, 0]): Tri[] {
    const xs = outline.map(q => q[0]), ys = outline.map(q => q[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], out: Tri[] = [], taken: Tri[] = [];
    for (const t of tris) {
      const q = t.v.map(flat);
      if (!pick(t) || q.every(p => p[0] < box[0]) || q.every(p => p[0] > box[1]) || q.every(p => p[1] < box[2]) || q.every(p => p[1] > box[3])) { out.push(t); continue; }
      let parts: [V, V, V][] = [t.v];
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length], dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy);
        if (long < 1e-7) continue;
        const next: [V, V, V][] = [];
        for (const f of parts) {
          const e = f.map(flat), h = e.map(p => (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / long), along = e.map(p => (dx * (p[0] - a[0]) + dy * (p[1] - a[1])) / long);
          // The segment has to pass through the face.
          const hits: number[] = [];
          for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; if (h[k] > 1e-7 !== h[m] > 1e-7) hits.push(along[k] + (along[m] - along[k]) * h[k] / (h[k] - h[m])); }
          if (hits.length < 2 || Math.max(...hits) < 1e-7 || Math.min(...hits) > long - 1e-7 || Math.max(...h) < 1e-6 || Math.min(...h) > -1e-6) { next.push(f); continue; }
          const up: V[] = [], down: V[] = [];
          for (let k = 0; k < 3; k++) {
            const m = (k + 1) % 3;
            if (h[k] >= -1e-7) up.push(f[k]);
            if (h[k] <= 1e-7) down.push(f[k]);
            if (h[k] > 1e-7 && h[m] < -1e-7 || h[k] < -1e-7 && h[m] > 1e-7) { const w = lerp(f[k], f[m], h[k] / (h[k] - h[m])); up.push(w); down.push(w); }
          }
          for (const s of [up, down]) for (let k = 1; k < s.length - 1; k++) next.push([s[0], s[k], s[k + 1]]);
        }
        parts = next;
      }
      for (const f of parts) {
        const e = f.map(flat), into = inside([(e[0][0] + e[1][0] + e[2][0]) / 3, (e[0][1] + e[1][1] + e[2][1]) / 3], outline);
        if (!into) out.push({ ...t, v: f }); else if (coat !== null) { const n = { v: sink ? f.map(v => ({ ...v, p: add(v.p, way, sink) })) as [V, V, V] : f, m: coat, g: t.g }; out.push(n); taken.push(n); }
      }
    }
    tris = out;
    return taken;
  }
  /** The skin at a place: seen from the side, from the front or from the rear. */
  type View = 'side' | 'front' | 'rear';
  const AXIS = { side: [0, 1, 2, 1], front: [2, 1, 0, 1], rear: [2, 1, 0, -1] } as const;
  let skin: Tri[] = [];
  // Each view sorts the skin into small squares, so a look-up tests few faces.
  const CELL = 0.05, sorted = new WeakMap<Tri[], Partial<Record<View, Map<number, Tri[]>>>>(), square = (a: number, b: number) => Math.floor(a / CELL) * 1000 + Math.floor(b / CELL);
  const cells = (view: View) => {
    const all = sorted.get(skin) ?? sorted.set(skin, {}).get(skin)!, [i, j] = AXIS[view];
    if (all[view]) return all[view];
    const map = all[view] = new Map<number, Tri[]>();
    for (const t of skin) {
      const a = t.v.map(v => v.p[i]), b = t.v.map(v => v.p[j]), low = (l: number[]) => Math.floor((Math.min(...l) - 1e-4) / CELL), top = (l: number[]) => Math.floor((Math.max(...l) + 1e-4) / CELL);
      for (let x = low(a); x <= top(a); x++) for (let y = low(b); y <= top(b); y++) (map.get(x * 1000 + y) ?? map.set(x * 1000 + y, []).get(x * 1000 + y)!).push(t);
    }
    return map;
  };
  function on(view: View, a: number, b: number): { p: number[]; n: number[] } | null {
    const [i, j, k, s] = AXIS[view];
    let best: { p: number[]; n: number[] } | null = null;
    for (const { v: [p, q, r] } of cells(view).get(square(a, b)) ?? []) {
      const d = (q.p[j] - r.p[j]) * (p.p[i] - r.p[i]) + (r.p[i] - q.p[i]) * (p.p[j] - r.p[j]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((q.p[j] - r.p[j]) * (a - r.p[i]) + (r.p[i] - q.p[i]) * (b - r.p[j])) / d, w = ((r.p[j] - p.p[j]) * (a - r.p[i]) + (p.p[i] - r.p[i]) * (b - r.p[j])) / d;
      if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue;
      const depth = u * p.p[k] + w * q.p[k] + (1 - u - w) * r.p[k];
      if (!best || depth * s > best.p[k] * s) { const at3 = [0, 0, 0]; at3[i] = a; at3[j] = b; at3[k] = depth; best = { p: at3, n: unit(add(add(p.n.map(v => v * u), q.n, w), r.n, 1 - u - w)) }; }
    }
    return best;
  }
  const extra: Tri[] = [];
  /** The skin at a place on either side of the car. */
  const skinAt = (view: View, z: number, y: number) => { const h = on(view, Math.abs(z), y) ?? { p: [0, y, z], n: [1, 0, 0] }, s = z < 0 ? -1 : 1; return { p: [h.p[0], h.p[1], h.p[2] * s], n: [h.n[0], h.n[1], h.n[2] * s] }; };
  /** Marks the faces that a step adds as whole: they get no mirror image. */
  const whole7 = (f: () => void) => { const n = extra.length; f(); for (let i = n; i < extra.length; i++) extra[i].g = 7; };
  const face = (a: number[], b: number[], c: number[], d: number[], m: Coat, list = extra, n?: number[][]) => { const f = unit(cross(add(b, a, -1), add(c, a, -1))), N = n ?? [f, f, f, f], v = (p: number[], k: number): V => ({ p, n: N[k], u: [0, 0] }); list.push({ v: [v(a, 0), v(b, 1), v(c, 2)], m, g: 9 }, { v: [v(a, 0), v(c, 2), v(d, 3)], m, g: 9 }); };
  /** A thin line that lies on the skin. */
  function ribbon(view: View, path: P[], width: number, coat: Coat, { off = 0.0015, list = extra, shut = false } = {}) {
    const pts: { l: number[]; r: number[]; n: number[] }[] = [], fine = 0.035;
    // Short steps keep the line on a curved skin.
    path = path.flatMap((q, i) => { const b = path[i + 1] ?? (shut ? path[0] : null); if (!b) return [q]; const m = Math.max(1, Math.ceil(Math.hypot(b[0] - q[0], b[1] - q[1]) / fine)); return Array.from({ length: m }, (_, j) => mix(q, b, j / m)); });
    path.forEach((q, i) => {
      const a = path[shut ? (i - 1 + path.length) % path.length : Math.max(0, i - 1)], b = path[shut ? (i + 1) % path.length : Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ox = -(b[1] - a[1]) / l * width / 2, oy = (b[0] - a[0]) / l * width / 2;
      const m = on(view, q[0], q[1]), L = on(view, q[0] + ox, q[1] + oy) ?? m, R = on(view, q[0] - ox, q[1] - oy) ?? m;
      if (m && L && R) pts.push({ l: add(L.p, L.n, off), r: add(R.p, R.n, off), n: m.n });
    });
    if (shut && pts.length) pts.push(pts[0]);
    const put = (a: number[], b: number[], c: number[], d: number[], n: number[], m: number[]) => (dot(cross(add(b, a, -1), add(c, a, -1)), n) > 0 ? face(a, b, c, d, coat, list, [n, n, m, m]) : face(d, c, b, a, coat, list, [m, m, n, n]));
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; put(p.l, p.r, q.r, q.l, p.n, q.n); }
  }
  /** The points of a path on the skin, for a bar that lies on it. */
  const along = (view: View, path: P[], off = 0) => path.flatMap(q => { const h = on(view, q[0], q[1]); return h ? [{ p: add(h.p, h.n, off), n: h.n }] : []; });
  /** Even steps along a straight or bent line. */
  const steps = (points: P[], far: number) => points.flatMap((q, i) => { const b = points[i + 1]; if (!b) return [[...q]]; const m = Math.max(1, Math.ceil(Math.hypot(b[0] - q[0], b[1] - q[1]) / far)); return Array.from({ length: m }, (_, j) => mix(q, b, j / m)); });
  const FRONT = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] > 1.6) && t.v[0].n[0] > 0.12, REAR = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] < -1.7) && t.v[0].n[0] < -0.12, FLANK = (t: Tri) => t.g === 0 && t.v[0].n[2] > 0.4;
  const HOUSE = (g: number) => (t: Tri) => t.g === g;
  skin = tris;

  // The arches: a hole, a lip that turns in, and a dark well.
  for (const x of [ARCH.x, -ARCH.x]) {
    const n = 40, ring = (r: number) => [[x + r, x > 0 ? 0.242 : 0.2], ...Array.from({ length: n - 1 }, (_, i) => { const a = Math.PI * i / (n - 2); return [x + r * Math.cos(a), ARCH.y + r * Math.sin(a)]; }), [x - r, x > 0 ? 0.2 : 0.245]];
    const hole = [[x + ARCH.r, -1], ...ring(ARCH.r).slice(1, -1), [x - ARCH.r, -1]], edge = ring(ARCH.r).map(q => on('side', q[0], q[1])?.p ?? [q[0], q[1], 0.82]);
    cut(hole, xy, t => t.g === 0 && t.v[0].n[2] > 0.2 && t.v.every(v => Math.abs(v.p[0] - x) < 0.7), null);
    for (let i = 0; i < n; i++) {
      const [a, b] = [edge[i], edge[i + 1]], deep = (p: number[], z: number, r = 1) => [x + (p[0] - x) * r, ARCH.y + (p[1] - ARCH.y) * r, z];
      face(a, b, deep(b, b[2] - 0.012, 0.99), deep(a, a[2] - 0.012, 0.99), 'paint');
      face(deep(a, a[2] - 0.012, 0.99), deep(b, b[2] - 0.012, 0.99), deep(b, b[2] - 0.03, 0.985), deep(a, a[2] - 0.03, 0.985), 'dark');
      face(deep(a, a[2] - 0.03, 0.985), deep(b, b[2] - 0.03, 0.985), deep(b, 0.5, 0.985), deep(a, 0.5, 0.985), 'dark');
      face(deep(a, 0.5, 0.985), deep(b, 0.5, 0.985), [x, 0.2, 0.5], [x, 0.2, 0.5], 'dark');
    }
  }
  skin = tris;

  // The side glass in its dark frame, the windscreen and the rear window.
  const frame = trace([[0.715, 0.886], [0.45, 1.115], [0.2, 1.255], [0, 1.303], [-0.3, 1.325], [-0.6, 1.325], [-0.82, 1.306], [-0.97, 1.258], [-1.12, 1.152], [-1.205, 1.05], [-1.232, 0.99], [-1.222, 0.934], null, [-0.3, 0.92], [0.715, 0.886]], 4);
  cut(frame, xy, HOUSE(2), 'dark');
  const panes = [
    [[0.63, 0.908], [0.43, 1.085], [0.2, 1.218], [0.02, 1.272], [-0.28, 1.296], null, [-0.28, 1.296], [-0.205, 0.93], null, [-0.205, 0.93], [0.63, 0.908]],
    [[-0.405, 1.298], [-0.6, 1.298], [-0.8, 1.28], [-0.965, 1.225], null, [-0.965, 1.225], [-0.965, 0.945], null, [-0.965, 0.945], [-0.36, 0.934], null, [-0.36, 0.934], [-0.405, 1.298]],
    [[-0.995, 1.208], [-1.1, 1.13], [-1.17, 1.04], [-1.19, 0.99], [-1.182, 0.953], null, [-1.182, 0.953], [-0.995, 0.946], null, [-0.995, 0.946], [-0.995, 1.208]],
  ].map(p => trace(p, 4));
  for (const p of panes) cut(p, xy, HOUSE(2), 'glass');
  const both = (p: (P | null)[], n = 5) => { const half = trace(p, n); return [...half, ...[...half].reverse().map(([z, y]) => [-z - 1e-4, y])]; };
  cut(both([[0, 1.333], [0.3, 1.33], [0.45, 1.32], [0.505, 1.295], [0.58, 1.15], [0.7, 0.93], null, [0.7, 0.9], [0, 0.88]]), zy, HOUSE(1), 'dark');
  cut(both([[0, 1.312], [0.3, 1.309], [0.43, 1.3], [0.468, 1.28], [0.54, 1.14], [0.645, 0.945], null, [0.645, 0.935], [0.4, 0.935], [0, 0.94]]), zy, HOUSE(1), 'glass');
  cut(both([[0, 1.338], [0.3, 1.335], [0.44, 1.325], [0.505, 1.295], [0.58, 1.2], [0.637, 1.105], [0.655, 1.066], [0.642, 1.048], null, [0.6, 1.042], [0, 1.035]]), zy, HOUSE(3), 'dark');
  cut(both([[0, 1.32], [0.3, 1.317], [0.425, 1.308], [0.48, 1.28], [0.553, 1.19], [0.607, 1.1], [0.619, 1.074], [0.608, 1.064], null, [0.58, 1.062], [0, 1.066]]), zy, HOUSE(3), 'glass');
  // The same pillars seen from inside.
  const size = ({ v: [a, b, c] }: Tri) => Math.hypot(...cross(add(b.p, a.p, -1), add(c.p, a.p, -1))) / 2;
  for (const t of tris.filter(q => q.g >= 1 && q.g <= 3 && q.m !== 'glass' && size(q) > 2e-6)) extra.push({ v: [2, 1, 0].map(k => ({ ...t.v[k], p: add(t.v[k].p, t.v[k].n, -0.02), n: t.v[k].n.map(v => -v) })) as [V, V, V], m: 0x3a3a37, g: 9 });
  const thin = roof.filter((_, i) => i % (3 * FINE) === 0 || i === roof.length - 1).map(q => [0, 3 * FINE, 6 * FINE, COLS].map(j => add(q[j].p, [0, -0.03, 0])));
  for (let i = 0; i < thin.length - 1; i++) for (let j = 0; j < 3; j++) { const [a, b, c, d] = [thin[i][j], thin[i + 1][j], thin[i + 1][j + 1], thin[i][j + 1]], n = [0, -1, 0]; if (cross(add(b, a, -1), add(c, a, -1))[1] < 0) face(a, b, c, d, LINING, extra, [n, n, n, n]); else face(d, c, b, a, LINING, extra, [n, n, n, n]); }

  // Lengths along the wall for places read from the front, from the rear or from the side.
  const seek = (test: (p: number[]) => number, y: number, from: number, to: number) => { let a = from, b = to; const f = (s: number) => test(wallPoint(s, y).p); for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
  const fromFront = (z: number, y: number) => seek(p => p[2] - z, y, 0, sOf(1.72)), fromRear = (z: number, y: number) => seek(p => z - p[2], y, sOf(-1.85), TOTAL), fromSide = (x: number, y: number) => seek(p => x - p[0], y, 0, TOTAL);

  // The headlamp, traced square-on in millimetres from its inner end.
  const s0 = fromFront(0.347, 0.6), s1 = fromSide(1.7, 0.62), lampAt = ([u, v]: P) => [s0 + (s1 - s0) * u / 534, 0.566 + v * 0.00092];
  const shape = (p: (P | null)[], n = 4) => trace(p, n).map(lampAt), LAMP = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] > 1.5 && v.p[0] < 2.12) && t.v[0].u[0] > 0;
  const grow = (o: number[][], w: number) => o.map((q, i) => { const a = o[(i - 1 + o.length) % o.length], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * w, q[1] + (b[0] - a[0]) / l * w]; });
  const rimOf = shape(LENS_EDGE);
  cut(grow(rimOf, 0.0035), sy, LAMP, 'dark');
  // The clear cover stands 4 mm proud of the body, and its edge is round.
  for (const t of cut(rimOf, sy, LAMP, 'clear')) for (const [k, v] of t.v.entries()) t.v[k] = { ...v, p: add(v.p, v.n, 0.004) };
  const rimIn = grow(rimOf, -0.0035).map(([a, b]) => wallPoint(a, b)), rimOut = rimOf.map(([a, b]) => wallPoint(a, b));
  extra.push(...sheet(rimOut.map((q, i) => [add(q.p, q.n, -0.001), add(q.p, q.n, 0.0025), add(mix(q.p, rimIn[i].p, 0.35), q.n, 0.0042), add(rimIn[i].p, rimIn[i].n, 0.0043)]), 'frost', i => rimOut[i].n, { shut: true }));
  const memo = new Map<string, { p: number[]; n: number[] }>(), spot = (u: number, v: number) => { const k = `${u.toFixed(2)},${v.toFixed(2)}`, [s, y] = lampAt([u, v]); return memo.get(k) ?? memo.set(k, wallPoint(s, y)).get(k)!; };
  extra.push(...headlamp((u, v, w) => { const q = spot(u, v); return add(q.p, q.n, -w / 1000); }, (s1 - s0) / 534 / 0.00092));

  // The grille, the bumper's openings and its amber lamps. The openings lie deeper than the skin.
  const NOSEFACE = (t: Tri) => FRONT(t) && t.v.every(v => v.p[2] < 0.76), BACK: P = [-1, 0, 0];
  const opening = (view: View, o: P[], pick: (t: Tri) => boolean, coat: Coat, deep: number, wallCoat: Coat | null, way: P) => {
    const pts = o.map(q => on(view, Math.abs(q[0]), q[1])?.p.map((v, k) => (k === 2 ? q[0] : v)) ?? null);
    cut(o, zy, pick, coat, deep, way);
    if (wallCoat === null) return;
    for (let i = 0; i < o.length; i++) { const a = pts[i], b = pts[(i + 1) % o.length]; if (!a || !b || a[2] < -1e-3 && b[2] < -1e-3) continue; const A = add(a, way, deep), B = add(b, way, deep), mid3 = mix(a, b, 0.5), centre = [mid3[0], o.reduce((s, q) => s + q[1], 0) / o.length, 0.1]; if (dot(cross(add(b, a, -1), add(A, a, -1)), add(centre, mid3, -1)) > 0) face(a, b, B, A, wallCoat); else face(A, B, b, a, wallCoat); }
  };
  const inner = both([[0, 0.655], [0.3, 0.655], null, [0.3, 0.655], [0.286, 0.605], [0.27, 0.575], [0.252, 0.564], null, [0.252, 0.564], [0, 0.563]], 4);
  opening('front', inner, NOSEFACE, 'dark', 0.035, 'dark', BACK);
  // A diamond mesh fills the grille. Each wire is a flat strip between two edges of the opening.
  const nose3 = (z: number, y: number, back = 0) => { const h = skinAt('front', z, y); return [h.p[0] - back, y, z]; };
  for (const slope of [0.5, -0.5]) for (let c = 0.4; c < 0.82; c += 0.0095) {
    const hits = inner.flatMap((q, i) => { const b = inner[(i + 1) % inner.length], f = (w: P) => w[1] - c - slope * w[0], a0 = f(q), b0 = f(b); return a0 > 0 !== b0 > 0 ? [mix(q, b, a0 / (a0 - b0))] : []; });
    if (hits.length < 2) continue;
    const [a, b] = hits[0][0] < hits[1][0] ? hits : [hits[1], hits[0]], w = 0.0011, back = slope > 0 ? 0.018 : 0.0185;
    for (let i = 0; i < 3; i++) { const [p, q] = [mix(a, b, i / 3), mix(a, b, (i + 1) / 3)], n = [1, 0, 0]; whole7(() => face(nose3(p[0], p[1] - w, back), nose3(p[0], p[1] + w, back), nose3(q[0], q[1] + w, back), nose3(q[0], q[1] - w, back), 0x2b2e31, extra, [n, n, n, n])); }
  }
  opening('front', both([[0, 0.416], [0.71, 0.424], null, [0.71, 0.424], [0.684, 0.378], null, [0.684, 0.378], [0.36, 0.363], [0, 0.361]], 2), NOSEFACE, 'dark', 0.035, 'paint', BACK);
  const flash = cut(trace([[0.362, 0.413], [0.55, 0.417], [0.704, 0.4225], null, [0.704, 0.4225], [0.681, 0.3795], null, [0.681, 0.3795], [0.55, 0.371], [0.362, 0.3655], null, [0.362, 0.3655], [0.362, 0.413]], 2), zy, t => t.m === 'dark' && NOSEFACE(t), AMBER, -0.03, BACK);
  // Ribs run across the amber lamp. A dark line parts it in two.
  tris = tris.filter(t => !flash.includes(t));
  tris.push(...flutes(flash, v => v.p[1], 0.0085, 0.17, () => [0, 1, 0]));
  opening('front', both([[0, 0.335], [0.5, 0.336], null, [0.5, 0.336], [0.46, 0.295], [0.42, 0.278], null, [0.42, 0.278], [0, 0.274]]), NOSEFACE, 'dark', 0.05, 'paint', BACK);

  // The tail lamps run from the plate, over the edge of the boot lid, round the corner to the side.
  const R = (z: number, y: number) => [fromRear(z, y), y], Q = (x: number, y: number) => [fromSide(x, y), y];
  const LAMPR = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] < -1.75) && t.v[0].u[0] > 0;
  const upper = [R(0.322, 0.8725), R(0.35, 0.8735), R(0.375, 0.879), R(0.405, 0.8905), R(0.44, 0.904), R(0.475, 0.9172), R(0.51, 0.9267), R(0.55, 0.9305), R(0.6, 0.931), R(0.66, 0.931), Q(-2.062, 0.93), Q(-2.03, 0.921), Q(-2.0, 0.894), Q(-1.977, 0.848), Q(-1.957, 0.782)];
  const lowerEdge = [Q(-1.945, 0.735), Q(-1.952, 0.716), Q(-1.975, 0.71)], red = [...trace(upper, 4), R(0.309, 0.782)], white = [Q(-1.957, 0.782), ...trace(lowerEdge, 4), R(0.7, 0.71), R(0.298, 0.71), R(0.309, 0.782)];
  const whole = [...trace(upper, 4), ...trace(lowerEdge, 4), R(0.7, 0.71), R(0.298, 0.71)];
  cut(grow(whole, -0.005), sy, LAMPR, 'dark');
  // Each lamp is a cover over a ribbed back. The red part glows; the lower part is clear.
  const sunk = (list: Tri[], m: Coat, deep: number): Tri[] => list.map(t => ({ v: t.v.map(v => ({ ...v, p: add(v.p, v.n, -deep) })) as [V, V, V], m, g: 9 })), sideways = (n: P) => unit(cross([0, 1, 0], n));
  extra.push(...flutes(flutes(sunk(cut(red, sy, LAMPR, 'ruby'), 'tail', 0.016), v => v.u[0], 0.009, 0.14, sideways), v => v.u[1], 0.02, 0.05, () => [0, 1, 0]));
  extra.push(...flutes(flutes(sunk(cut(white, sy, LAMPR, 'frost'), PALE, 0.012), v => v.u[1], 0.0065, 0.18, () => [0, 1, 0]), v => v.u[0], 0.03, 0.08, sideways));
  const edge3 = whole.map(([a, b]) => wallPoint(a, b)), middle = wallPoint((fromRear(0.31, 0.8) + fromSide(-1.95, 0.8)) / 2, 0.8).p;
  extra.push(...sheet(edge3.map(q => [0, 0.017].map(w => add(q.p, q.n, -w))), 0x4a0f0d, i => add(middle, edge3[i].p, -1), { shut: true }));
  // The number plate stands in a recess of the boot lid.
  const bay = both([[0, 0.872], [0.284, 0.872], null, [0.284, 0.872], [0.298, 0.866], [0.301, 0.85], [0.293, 0.76], [0.283, 0.69], [0.268, 0.666], [0.238, 0.656], null, [0.238, 0.656], [0, 0.655]], 5);
  opening('rear', bay, t => REAR(t) && t.v.every(v => v.p[2] < 0.42), 'paint', 0.034, null, [1, 0, 0]);
  // Its roof is square. Its sides and its floor slope in softly.
  extra.push(...sheet(bay.map(([z, y]) => { const h = skinAt('rear', z, y).p, soft = step(0.872, 0.8, y); return [[0, 0], [0.12, 0.1], [0.4, 0.5], [0.8, 0.9], [1.15, 1]].map(([a, b]) => { const c = 1 - 0.075 * a; return [h[0] + 0.034 * b, 0.77 + (y - 0.77) * (1 - 0.2 * a * soft), z * c]; }); }), 'paint', i => add([-2.1, 0.77, 0], [-2.2, bay[i][1], bay[i][0]], -1), { shut: true, g: 7 }));

  // Door gaps, the fuel flap and the lines of the bumpers.
  const GAP = 0.0052, ink = (view: View, p: (P | null)[], w = GAP, list = extra) => ribbon(view, trace(p, 6), w, 'dark', { list });
  ink('side', [[0.735, 0.88], [0.77, 0.8], [0.798, 0.66], [0.8, 0.45], [0.785, 0.35], [0.76, 0.278]]);
  ink('side', [[-0.28, 0.913], [-0.262, 0.78], [-0.246, 0.62], [-0.246, 0.4], [-0.26, 0.278]]);
  ink('side', [[-1.205, 0.928], [-1.235, 0.83], [-1.235, 0.74], [-1.21, 0.685], [-1.1, 0.632], [-0.975, 0.51], [-0.93, 0.38], [-0.925, 0.278]]);
  ink('side', [[1.69, 0.584], [1.6, 0.586], [1.51, 0.592]], 0.004); ink('side', [[-1.5, 0.602], [-1.54, 0.612], [-1.8, 0.611], [-1.96, 0.614]], 0.004);
  ink('side', [[-1.985, 0.704], [-1.985, 0.62]], 0.004);
  // The bonnet ends just over the grille and along the top of the lamp. There the gap turns up between bonnet and wing.
  const seam = trace([[0, 0.683], [fromFront(0.2, 0.681), 0.681], [fromFront(0.31, 0.675), 0.675], ...[60, 110, 180, 250, 320, 362].map(u => lampAt([u, LENS_TOP(u) + 5]))], 5).map(([s, y]) => wallPoint(s, y));
  extra.push(...rail(seam, [[-0.0028, 0.0012], [0.0028, 0.0012]], 'dark'));
  const [su, sv] = lampAt([362, LENS_TOP(362) + 5]), rise = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return wallPoint(su + 0.05 * t ** 2.2, sv + (wallAt(su + 0.05, FULL - 0.05)[1] - sv) * (1 - (1 - t) ** 1.6)); }), turnIn = rise[rise.length - 1].p;
  extra.push(...rail(rise, [[-0.0026, 0.0012], [0.0026, 0.0012]], 'dark'));
  ink('rear', [[0.585, 0.64], [0.6, 0.7]], 0.005); ink('rear', [[0.6, 0.71], [0.632, 0.931]], 0.007); ink('rear', [[0, 0.639], [0.3, 0.639], [0.6, 0.64], [0.74, 0.638]], 0.006);
  // From the tail lamp the gap of the boot lid climbs to the edge, then runs forward.
  const gapEnd = fromRear(0.64, 0.95), crest = wallAt(gapEnd, FULL - 0.02)[1], climb = Array.from({ length: 13 }, (_, i) => { const y = 0.928 + (crest - 0.928) * i / 12; return wallPoint(fromRear(0.632, 0.93) + (gapEnd - fromRear(0.632, 0.93)) * (i / 12) ** 2, y); }), bend = climb[climb.length - 1].p;
  extra.push(...rail(climb, [[-0.0026, 0.0012], [0.0026, 0.0012]], 'dark'));
  // Along the top, the gaps of the bonnet and of the boot lid follow the wings.
  const over = (points: P[], w: number) => { const top = tris.filter(t => (t.g === 0 || t.g === 4) && t.v[0].n[1] > 0.15), y = (x: number, z: number) => { let best = 0; for (const { v: [p, q, r] } of top) { const d = (q.p[2] - r.p[2]) * (p.p[0] - r.p[0]) + (r.p[0] - q.p[0]) * (p.p[2] - r.p[2]); if (Math.abs(d) < 1e-12) continue; const a = ((q.p[2] - r.p[2]) * (x - r.p[0]) + (r.p[0] - q.p[0]) * (z - r.p[2])) / d, b = ((r.p[2] - p.p[2]) * (x - r.p[0]) + (p.p[0] - r.p[0]) * (z - r.p[2])) / d; if (a >= -1e-4 && b >= -1e-4 && a + b <= 1.0001) best = Math.max(best, a * p.p[1] + b * q.p[1] + (1 - a - b) * r.p[1]); } return best; };
    const pts = trace(points, 8).map(([x, z]) => [[x, y(x, z - w / 2) + 0.001, z - w / 2], [x, y(x, z + w / 2) + 0.001, z + w / 2]]).filter(q => q[0][1] > 0.1 && q[1][1] > 0.1); for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [d, c] = pts[i + 1], n = [0, 1, 0]; if (cross(add(b, a, -1), add(c, a, -1))[1] > 0) face(a, b, c, d, 'dark', extra, [n, n, n, n]); else face(d, c, b, a, 'dark', extra, [n, n, n, n]); } };
  over(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [turnIn[0] + (0.84 - turnIn[0]) * u, turnIn[2] + (0.715 - turnIn[2]) * (1 - (1 - u) ** 2)]; }).reverse(), 0.005);
  // The gutters of the roof.
  over([[0.1, 0.515], [-0.3, 0.525], [-0.7, 0.52], [-1.04, 0.5]], 0.009);
  over(Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [-1.63 + (bend[0] + 1.63) * u, 0.667 + (bend[2] - 0.667) * u ** 2.2]; }), 0.005);

  // The bright line round the side glass, the rub strips, and the bar of the grille.
  extra.push(...rail(along('side', frame, 0.001), round(0.011, 0.005), 'bright', { shut: true }));
  for (const [a, b] of [[0.932, 0.806], [0.787, -0.238], [-0.254, -0.932]]) {
    ribbon('side', [[a + 0.003, 0.507], [b - 0.003, 0.507]], 0.05, 'dark', { off: 0.001 });
    const bar = along('side', steps([[a, 0.508], [a - 0.004, 0.508], [a - 0.012, 0.508], [b + 0.012, 0.508], [b + 0.004, 0.508], [b, 0.508]], 0.09)), last = bar.length - 1;
    extra.push(...rail(bar, [[-0.021, 0], [-0.0205, 0.006], [-0.017, 0.0105], [-0.009, 0.0125], [0.009, 0.0125], [0.017, 0.0105], [0.0205, 0.006], [0.021, 0]], 'paint', { size: i => [0.7, 0.92, 1][Math.min(i, last - i, 2)] }));
  }
  // The frame of the grille and its middle bar are as thick as each other. The bar meets the frame at both ends.
  const mid2 = both([[0, 0.6615], [0.309, 0.6615], null, [0.309, 0.6615], [0.294, 0.6075], [0.277, 0.5725], [0.256, 0.558], null, [0.256, 0.558], [0, 0.5565]], 4), front3 = (z: number, y: number, off: number) => { const h = skinAt('front', z, y); return { p: add(h.p, h.n, off), n: h.n }; };
  extra.push(...rail(mid2.map(([z, y]) => front3(z, y, 0.001)), round(0.0135, 0.008, 8), 'bright', { shut: true, g: 7 }));
  extra.push(...rail(Array.from({ length: 17 }, (_, i) => front3(0.294 * (i / 8 - 1), 0.609, -0.008)), round(0.0135, 0.008, 8), 'bright', { g: 7 }));
  // A plain round boss: a raised ring round a dished face.
  const hub3 = front3(0, 0.609, 0).p, boss = [[0.034, -0.012], [0.034, 0.004], [0.032, 0.0065], [0.0295, 0.0065], [0.0275, 0.004], [0.018, 0.0055], [0.001, 0.0065]];
  extra.push(...sheet(Array.from({ length: 32 }, (_, i) => boss.map(([r, x]) => [hub3[0] + x, 0.609 + r * Math.sin(i / 16 * Math.PI), r * Math.cos(i / 16 * Math.PI)])), 'bright', [1, 0, 0], { shut: true, g: 7 }));
  // The washer jets on the bonnet.
  extra.push(...solid(new SphereGeometry(0.009, 10, 6).scale(1.3, 0.7, 1).translate(1.09, 0.9135, 0.26), 'dark'));
  // The door handles: a paddle across an oval hollow.
  for (const [x, y] of [[-0.1, 0.765], [-1.07, 0.783]]) {
    const oval = Array.from({ length: 36 }, (_, i) => { const a = i / 18 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [x + 0.076 * Math.sign(c) * Math.abs(c) ** 0.72, y + 0.034 * Math.sign(s) * Math.abs(s) ** 0.72]; });
    const lip = oval.map(q => on('side', q[0], q[1])!), heart = on('side', x, y)!;
    extra.push(...rail(lip, [[-0.0016, 0.0006], [0.0016, 0.0006]], 'dark', { shut: true }));
    extra.push(...sheet(lip.map(q => [[1, 0], [0.96, 0.007], [0.88, 0.013], [0.6, 0.019], [0.02, 0.021]].map(([k, d]) => add(add(heart.p, add(q.p, heart.p, -1), k), heart.n, -d))), 'paint', [0, 0, 1], { shut: true }));
    cut(oval, xy, FLANK, null);
    const paddle = Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return { p: add(add(heart.p, [0.07 * t, 0.011, 0]), heart.n, -0.004 + 0.012 * (1 - t ** 4)), n: heart.n }; });
    extra.push(...rail(paddle, [[-0.0155, -0.006], [-0.015, 0.001], [-0.011, 0.005], [0, 0.0065], [0.011, 0.005], [0.015, 0.001], [0.0155, -0.006]], 'paint'));
  }
  // A mud flap behind each wheel.
  for (const [x, top] of [[ARCH.x - 0.362, 0.33], [-ARCH.x - 0.366, 0.36]]) for (const s of [1, -1]) extra.push(...sheet([[0.655, 0], [0.665, 0.006], [0.8, 0.006], [0.822, 0.002], [0.826, -0.006]].map(([z, a]) => [top, 0.27, 0.2, 0.13].map((y, k) => [x - 0.012 * k ** 1.3 + s * (a + 0.003), y, z - 0.004 * k])), 'dark', [s, 0, 0]));
  // The dark sills between the wheels.
  cut([[0.953, 0.19], [0.953, 0.274], [-0.945, 0.27], [-0.945, 0.19]], xy, FLANK, 'dark');

  // Mirrors: a shell that grows out of a dark foot in the corner of the window. Its back is flat, for the glass.
  const shell = [[0.735, 0.02, 0.013, 0.55, 0.928], [0.765, 0.026, 0.017, 0.535, 0.938], [0.79, 0.042, 0.032, 0.517, 0.955], [0.815, 0.062, 0.05, 0.498, 0.974], [0.85, 0.076, 0.06, 0.487, 0.985], [0.89, 0.08, 0.063, 0.483, 0.988], [0.93, 0.076, 0.061, 0.48, 0.988], [0.962, 0.062, 0.053, 0.475, 0.987], [0.98, 0.04, 0.038, 0.47, 0.986], [0.987, 0.004, 0.004, 0.465, 0.986]];
  const half2 = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  extra.push(...sheet(Array.from({ length: 28 }, (_, i) => shell.map(([z, a, b, x, y]) => { const t = i / 14 * Math.PI; return [x + a * Math.max(-0.5, half2(Math.cos(t), 0.85)), y + b * half2(Math.sin(t), 0.75), z]; })), 'paint', i => [Math.cos(i / 14 * Math.PI), Math.sin(i / 14 * Math.PI), 0], { shut: true }));
  const eyeOf = (r: number, x: number) => Array.from({ length: 28 }, (_, i) => { const t = i / 14 * Math.PI; return [x, 0.987 + 0.051 * r * half2(Math.sin(t), 0.6), 0.888 + 0.074 * r * half2(Math.cos(t), 0.6)]; });
  extra.push(...sheet(eyeOf(1, 0.4405).map((q, i) => [eyeOf(1.08, 0.4425)[i], q]), 'dark', [-1, 0, 0], { shut: true }), ...sheet(eyeOf(1, 0.4402).map((q, i) => [q, eyeOf(0.02, 0.4402)[i]]), 'chrome', [-1, 0, 0], { shut: true }));
  cut([[0.68, 0.9], [0.49, 0.9], [0.478, 1.07]], xy, HOUSE(2), 'dark');

  // The cabin: a tub, a dash, doors, seats and a shelf.
  const boxes: [number, number, number, number, number, number, Coat][] = [[1.9, 0.02, 1.4, -0.3, 0.42, 0, 'dark'], [0.42, 0.02, 1.24, -1.42, 0.92, 0, 0x4b4841], [1.6, 0.43, 0.03, -0.13, 0.66, 0.71, LINING], [0.62, 0.035, 0.05, 0.12, 0.76, 0.68, 0x4b4841], [0.62, 0.035, 0.05, -0.72, 0.76, 0.68, 0x4b4841], [0.6, 0.2, 0.2, 0.1, 0.5, 0, 0x4b4841]];
  for (const [a, b, c, x, y, z, m] of boxes) extra.push(...solid(new BoxGeometry(a, b, c).translate(x, y, z), m, z === 0));
  /** An outline in the side view, given a width and soft edges. */
  const block = (points: (P | null)[], z: number, w: number, m: Coat, soft = 0.035, holes: P[][] = []) => {
    const outline = new Shape(trace(points, 4).map(([x, y]) => new Vector2(x, y)));
    for (const h of holes) outline.holes.push(new Shape(trace(h, 4).map(([x, y]) => new Vector2(x, y))));
    const g = new ExtrudeGeometry(outline, { depth: w - 2 * soft, bevelEnabled: true, bevelThickness: soft, bevelSize: soft * 0.6, bevelOffset: -soft * 0.6, bevelSegments: 3 });
    return smooth(solid(g.translate(0, 0, z - w / 2 + soft), m, z === 0), 0.6);
  };
  extra.push(...block([[0.86, 0.6], [0.86, 0.885], [0.74, 0.915], [0.6, 0.905], [0.5, 0.85], [0.46, 0.76], [0.52, 0.62]], 0, 1.32, 0x4b4841, 0.03));
  extra.push(...block([[0.62, 0.88], [0.56, 0.93], [0.47, 0.935], [0.43, 0.9], [0.46, 0.84]], -0.36, 0.36, 0x4b4841, 0.04).map(t => ({ ...t, g: 7 })));
  extra.push(...block([[0.32, 0.56], [0.33, 0.66], [0.2, 0.71], [-0.02, 0.68], [-0.14, 0.7], [-0.17, 0.56]], 0.36, 0.5, SEAT), ...block([[-0.09, 0.62], [-0.1, 0.76], [-0.17, 0.95], [-0.215, 1.09], [-0.26, 1.11], [-0.305, 1.08], [-0.29, 0.9], [-0.23, 0.62]], 0.36, 0.48, SEAT, 0.05));
  extra.push(...block([[-0.21, 1.14], [-0.2, 1.2], [-0.215, 1.255], [-0.26, 1.265], [-0.295, 1.22], [-0.285, 1.14]], 0.36, 0.27, SEAT, 0.035));
  for (const z of [0.31, 0.41]) extra.push(...solid(new CylinderGeometry(0.006, 0.006, 0.1, 8).rotateZ(0.15).translate(-0.25, 1.12, z), 'steel'));
  extra.push(...block([[-0.46, 0.56], [-0.48, 0.67], [-0.62, 0.7], [-0.86, 0.68], [-0.95, 0.58]], 0, 1.3, SEAT), ...block([[-0.84, 0.64], [-0.96, 0.9], [-1.04, 1.03], [-1.1, 1.05], [-1.15, 1.02], [-1.12, 0.85], [-0.98, 0.6]], 0, 1.3, SEAT, 0.05), ...block([[-1.06, 1.03], [-1.07, 1.1], [-1.11, 1.125], [-1.155, 1.1], [-1.15, 1.03]], 0.36, 0.25, SEAT, 0.03));
  // The driver sits on the left. The wipers rest to one side. So these parts have no mirror image.
  const wheelAt = (g: BufferGeometry) => solid(g.rotateY(Math.PI / 2).rotateZ(0.4).translate(0.37, 0.935, -0.36), 'dark', true);
  const single: Tri[] = [...wheelAt(new TorusGeometry(0.182, 0.0145, 12, 48)), ...wheelAt(new CylinderGeometry(0.055, 0.065, 0.045, 24).rotateX(Math.PI / 2)), ...wheelAt(new BoxGeometry(0.35, 0.034, 0.016)), ...wheelAt(new BoxGeometry(0.03, 0.16, 0.014).translate(0, -0.09, 0)), ...solid(new BoxGeometry(0.02, 0.055, 0.23).rotateZ(-0.2).translate(0.115, 1.245, 0), 'dark', true), ...solid(new BoxGeometry(0.002, 0.045, 0.215).rotateZ(-0.2).translate(0.104, 1.243, 0), 'chrome', true)];
  // The end of the exhaust: a tube with a dark inside.
  const pipe = [[0.024, -2.0], [0.024, -2.212], [0.0225, -2.215], [0.0205, -2.212], [0.0205, -2.1]], tubeOf = (l: number[][], m: Coat, s: number) => single.push(...sheet(Array.from({ length: 28 }, (_, i) => l.map(([r, x]) => [x, 0.25 + r * Math.sin(i / 14 * Math.PI), 0.386 + r * Math.cos(i / 14 * Math.PI)])), m, i => [0, s * Math.sin(i / 14 * Math.PI), s * Math.cos(i / 14 * Math.PI)], { shut: true, g: 7 }));
  tubeOf(pipe.slice(0, 3), 'steel', 1); tubeOf(pipe.slice(2), 'dark', -1);
  const half = tris;
  // A wiper: a blade on the glass, and an arm that holds its middle.
  const wiper = (a: P, b: P, foot: P) => {
    const spot3 = (q: P, off: number) => { const h = skinAt('front', q[0], q[1]); return { p: add(h.p, h.n, off), n: h.n }; }, mid3 = mix(a, b, 0.5);
    single.push(...rail(Array.from({ length: 13 }, (_, i) => { const t = i / 12, q = mix(a, b, t); return spot3([q[0], q[1] + 0.008 * Math.sin(Math.PI * t)], 0.006); }), [[-0.004, -0.005], [-0.004, 0.004], [0.004, 0.004], [0.004, -0.005]], 'dark', { g: 7 }));
    single.push(...rail(Array.from({ length: 9 }, (_, i) => spot3(mix(foot, mid3, i / 8), 0.006 + 0.014 * Math.sin(Math.PI * (0.2 + 0.7 * i / 8)))), round(0.013, 0.007, 5), 'dark', { g: 7, size: i => 1 - 0.45 * i / 8 }));
  };
  skin = half.filter(t => t.g === 1);
  wiper([0.62, 0.945], [0.06, 0.95], [0.02, 0.925]); wiper([-0.02, 0.945], [-0.56, 0.95], [-0.6, 0.925]);
  // The fuel flap is on the left only: it goes in after the mirror image.
  skin = half.filter(FLANK);
  const flap: Tri[] = [];
  ribbon('side', trace([[-1.43, 0.87], [-1.55, 0.87], [-1.582, 0.84], [-1.586, 0.74], [-1.565, 0.71], [-1.46, 0.708], [-1.425, 0.735], [-1.41, 0.84], [-1.43, 0.87]], 5), 0.0045, 'dark', { list: flap, shut: true });
  // Plates and the floor.
  single.push(...solid(new BoxGeometry(0.008, 0.152, 0.305).translate(2.19, 0.43, 0), 'plate', true), ...solid(new BoxGeometry(0.008, 0.152, 0.305).translate(-2.181, 0.768, 0), 'plate', true), ...solid(new BoxGeometry(3.7, 0.02, 1).translate(-0.05, 0.28, 0), 'dark', true));

  // The mirror image, then one geometry for each coat.
  const flip = (t: Tri): Tri => ({ ...t, v: [2, 1, 0].map(k => { const { p, n, u } = t.v[k]; return { p: [p[0], p[1], -p[2]], n: [n[0], n[1], -n[2]], u }; }) as [V, V, V] });
  const right = [...tris, ...extra.filter(t => t.g !== 7)], all = [...right, ...right.map(flip), ...extra.filter(t => t.g === 7), ...single, ...flap.map(flip)];
  return pack(all);
}
