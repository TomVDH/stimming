// The close-up body of the compact sedan of 2000. Units are metres.
// Its numbers come from the measured sheet, docs/plans/compact-sedan.mjs, and from photos.
// The smooth skin comes from compactskin.ts. This file cuts the parts into it.
// x runs forward, y up, z to the car's right. The code builds the right half, then its mirror.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, ShapeUtils, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { compactSkin } from './compactskin.js';
import { FOOT, LENS_EDGE, LENS_TOP, headlamp, line } from './compactlamp.js';
import { RED, clip, tailRim, taillamp } from './compacttail.js';
import { add, cross, dot, fair, mix, pack, plate, rail, round, sheet, smooth, solid, step, trace, unit } from './meshwork.js';
import type { Coat, P, Tri, V } from './meshwork.js';

const AMBER = 0xff7a1c, AMBER_EDGE = 0xd2560f, SEAT = 0x8d877a, LINING = 0xa39d90;

/** How much the side windows bow out: the height of the bow is a quarter of this times the window's height squared. */
const BOW = 0.48;
const ARCH = { r: 0.352, y: 0.298, x: 1.31 };
/** A flat view of the skin: the two axes of its page, and the way that it looks from. wall unrolls the sides instead: length along the edge, height. */
type View = 'screen' | 'side' | 'front' | 'rear' | 'top' | 'hood' | 'boot' | 'wall';
const HOOD = unit([0.5, 0.86, 0]), BOOT = unit([-0.72, 0.7, 0]);
// The page of the windscreen faces both the glass and the pillar beside it.
const LOOK = unit([0.47, 0.7, 0.53]), UPWARD = [-0.55, 0.37, -0.175], TALLWAY = unit(add(UPWARD, LOOK, -dot(UPWARD, LOOK))), WIDEWAY = cross(LOOK, TALLWAY);
const PAGE: Record<Exclude<View, 'wall'>, [P, P, P]> = { screen: [WIDEWAY, TALLWAY, LOOK], side: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], front: [[0, 0, 1], [0, 1, 0], [1, 0, 0]], rear: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], top: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], hood: [[0, 0, 1], [-HOOD[1], HOOD[0], 0], HOOD], boot: [[0, 0, 1], [BOOT[1], -BOOT[0], 0], BOOT] };
/** The place of a corner on the page of a view, and its height over the page. */
const page = (view: View, v: V) => (view === 'wall' ? v.u : PAGE[view].map(a => dot(a, v.p)));

/** The edge of the skin from above, in even steps, with its corners eased. So a place on a corner keeps an even scale. */
function eased(points: P[], n = 200, soft = 0.075): number[][] {
  const fine = trace(points, 12), far = fine.reduce<number[]>((o, q, i) => { o.push(i ? o[i - 1] + Math.hypot(q[0] - fine[i - 1][0], q[1] - fine[i - 1][1]) : 0); return o; }, []), all = far[far.length - 1], step3 = all / n;
  let j = 1;
  const even = Array.from({ length: n + 1 }, (_, i) => { const w = step3 * i; while (j < far.length - 1 && far[j] < w) j++; return mix(fine[j - 1], fine[j], Math.min(1, (w - far[j - 1]) / (far[j] - far[j - 1]))); });
  // Past both ends the line runs on as its own mirror image.
  const at = (i: number) => (i < 0 ? [even[-i][0], -even[-i][1]] : i > n ? [even[2 * n - i][0], -even[2 * n - i][1]] : even[i]), reach = Math.ceil(2.5 * soft / step3);
  return even.map((_, i) => { let sum = 0, x = 0, z = 0; for (let k = -reach; k <= reach; k++) { const w = Math.exp(-0.5 * (k * step3 / soft) ** 2), q = at(i + k); sum += w; x += q[0] * w; z += q[1] * w; } return [x / sum, z / sum]; });
}

/** Builds a car's near parts. Each entry is a coat and its triangles, not indexed. The wheels are apart. */
export function compactBody(): [Coat, BufferGeometry][] {
  // The smooth skin. u holds each corner's length along the edge of the skin, its height, and how far out it stands there.
  const { p: spots, n: ways, f: faces, edge } = compactSkin(), round2 = eased(edge.map(i => [spots[i][0], spots[i][2]])), far = round2.reduce<number[]>((o, q, i) => { o.push(i ? o[i - 1] + Math.hypot(q[0] - round2[i - 1][0], q[1] - round2[i - 1][1]) : 0); return o; }, []), TOTAL = far[far.length - 1];
  const unroll = ([x, y, z]: P) => {
    let best = Infinity, s = 0, out = 0;
    // Along the doors the edge is straight, so one piece of it is enough.
    const door = Math.abs(x) < 1.2 ? Math.max(1, round2.findIndex(q => q[0] <= x)) : 0;
    for (let i = door || 1; i < (door ? door + 1 : round2.length); i++) {
      const [ax, az] = round2[i - 1], dx = round2[i][0] - ax, dz = round2[i][1] - az, l = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l / l)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) { best = d; s = far[i - 1] + l * t; out = d * Math.sign(-(x - ax) * dz + (z - az) * dx) * -1; }
    }
    // The middle line of the car is the end of the edge.
    return [Math.abs(z) < 1e-6 ? (x > 0 ? 0 : TOTAL) : s, y, out];
  };
  const corners = spots.map((p, i): V => ({ p, n: Math.abs(p[2]) < 1e-6 ? unit([ways[i][0], ways[i][1], 0]) : ways[i], u: p[2] < -1e-6 ? [0, 0, 0] : unroll(p) }));
  // Groups: 1 round the windscreen, 2 round the side glass, 3 round the rear window, 4 the roof, 0 the rest.
  const group = (at: [number, number] | null) => { if (!at) return 0; const [i, k] = at; return i < 7 || i > 15 || k > 7 ? 0 : k > 4 ? 2 : i < 10 ? 1 : i > 13 ? 3 : 4; };
  let tris: Tri[] = faces.flatMap(({ v: [a, b, c, d], at }): Tri[] => [[a, b, c], [a, c, d]].map(t => ({ v: t.map(i => corners[i]) as [V, V, V], m: 'paint', g: group(at) })));

  // Cuts the faces along an outline. Faces inside take a new coat; null takes them away.
  type Flat = (v: V) => number[];
  const xy: Flat = v => [v.p[0], v.p[1]], zy: Flat = v => [v.p[2], v.p[1]], sy: Flat = v => v.u, flatOn = (view: View): Flat => v => page(view, v);
  const inside = (q: P, o: P[]) => { let odd = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][1] > q[1] !== o[j][1] > q[1] && q[0] < (o[j][0] - o[i][0]) * (q[1] - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) odd = !odd; return odd; };
  const lerp = (a: V, b: V, t: number): V => ({ p: mix(a.p, b.p, t), n: unit(mix(a.n, b.n, t)), u: mix(a.u, b.u, t) });
  function cut(outline: P[], flat: Flat, pick: (t: Tri) => boolean, coat: Coat | null, sink = 0, way: P = [0, 0, 0]): Tri[] {
    const xs = outline.map(q => q[0]), ys = outline.map(q => q[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], out: Tri[] = [], taken: Tri[] = [];
    for (const t of tris) {
      if (!pick(t)) { out.push(t); continue; }
      const q = t.v.map(flat);
      if (q.every(p => p[0] < box[0]) || q.every(p => p[0] > box[1]) || q.every(p => p[1] < box[2]) || q.every(p => p[1] > box[3])) { out.push(t); continue; }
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
  /** Cuts the faces along many parallel lines in one pass: where the page's first number is one of edges. from and to limit the second number. */
  function slice(edges: number[], flat: Flat, pick: (t: Tri) => boolean, from: number, to: number) {
    tris = tris.flatMap(t => {
      if (!pick(t)) return [t];
      const q = t.v.map(flat), a = Math.min(q[0][0], q[1][0], q[2][0]), b = Math.max(q[0][0], q[1][0], q[2][0]);
      if (b <= edges[0] || a >= edges[edges.length - 1] || q.every(p => p[1] < from) || q.every(p => p[1] > to)) return [t];
      let parts: [V, V, V][] = [t.v];
      for (const edge of edges) {
        if (edge <= a + 1e-7 || edge >= b - 1e-7) continue;
        parts = parts.flatMap(f => {
          const h = f.map(v => flat(v)[0] - edge);
          if (Math.max(...h) < 1e-6 || Math.min(...h) > -1e-6) return [f];
          const up: V[] = [], down: V[] = [];
          for (let k = 0; k < 3; k++) {
            const m = (k + 1) % 3;
            if (h[k] >= -1e-7) up.push(f[k]);
            if (h[k] <= 1e-7) down.push(f[k]);
            if (h[k] > 1e-7 && h[m] < -1e-7 || h[k] < -1e-7 && h[m] > 1e-7) { const w = lerp(f[k], f[m], h[k] / (h[k] - h[m])); up.push(w); down.push(w); }
          }
          return [up, down].flatMap(l => Array.from({ length: Math.max(0, l.length - 2) }, (_, k): [V, V, V] => [l[0], l[k + 1], l[k + 2]]));
        });
      }
      return parts.length > 1 ? parts.map(v => ({ ...t, v })) : [t];
    });
  }
  /** The skin at a place on the page of a view. */
  let skin: Tri[] = [], bare: Tri[] = [];
  /** A face with its corners already laid on a page. */
  interface Laid { t: Tri; q: number[][] }
  // Each view sorts the skin into small squares, so a look-up tests few faces.
  const CELL = 0.05, sorted = new WeakMap<Tri[], Partial<Record<View, Map<number, Laid[]>>>>(), square = (a: number, b: number) => Math.floor(a / CELL) * 1000 + Math.floor(b / CELL);
  const cells = (view: View, list: Tri[]) => {
    const all = sorted.get(list) ?? sorted.set(list, {}).get(list)!;
    if (all[view]) return all[view];
    const map = all[view] = new Map<number, Laid[]>();
    for (const t of list) {
      if (view === 'wall' && t.g) continue;
      const q = t.v.map(v => page(view, v)), a = q.map(v => v[0]), b = q.map(v => v[1]), low = (l: number[]) => Math.floor((Math.min(...l) - 1e-4) / CELL), top = (l: number[]) => Math.floor((Math.max(...l) + 1e-4) / CELL);
      for (let x = low(a); x <= top(a); x++) for (let y = low(b); y <= top(b); y++) (map.get(x * 1000 + y) ?? map.set(x * 1000 + y, []).get(x * 1000 + y)!).push({ t, q });
    }
    return map;
  };
  function on(view: View, a: number, b: number, list = view === 'wall' ? bare : skin): { p: number[]; n: number[] } | null {
    let best: { p: number[]; n: number[] } | null = null, high = -Infinity;
    for (const { t: { v: [p, q, r] }, q: [P0, Q0, R0] } of cells(view, list).get(square(a, b)) ?? []) {
      const d = (Q0[1] - R0[1]) * (P0[0] - R0[0]) + (R0[0] - Q0[0]) * (P0[1] - R0[1]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((Q0[1] - R0[1]) * (a - R0[0]) + (R0[0] - Q0[0]) * (b - R0[1])) / d, w = ((R0[1] - P0[1]) * (a - R0[0]) + (P0[0] - R0[0]) * (b - R0[1])) / d;
      if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue;
      const depth = u * P0[2] + w * Q0[2] + (1 - u - w) * R0[2];
      if (depth <= high) continue;
      const blend = (k: 'p' | 'n') => add(add(p[k].map(v => v * u), q[k], w), r[k], 1 - u - w);
      high = depth;
      best = { p: blend('p'), n: unit(blend('n')) };
    }
    return best;
  }
  /** The wall at a length along the edge and a height. */
  const wallPoint = (s: number, y: number) => { for (let i = 0; i < 40; i++) { const h = on('wall', Math.min(TOTAL - 1e-4, Math.max(1e-4, s)), y - i * 0.002); if (h) return h; } throw new Error(`no skin at ${s}, ${y}`); };
  /** The length along the edge where it passes x. */
  const sOf = (x: number) => { const i = round2.findIndex(p => p[0] <= x); return far[i - 1] + (far[i] - far[i - 1]) * (round2[i - 1][0] - x) / (round2[i - 1][0] - round2[i][0]); };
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
  const HOUSE = (g: number) => (t: Tri) => { const [x, , z] = add(add(t.v[0].n, t.v[1].n), t.v[2].n), p = t.v[0].p; return p[1] > 0.86 && (g === 2 ? z > 0.75 && p[0] < 1.05 && p[0] > -1.6 : x < -0.05 && p[0] > -1.9 && p[0] < -0.9); };
  skin = tris;

  // The wheel arches flare, and a groove runs round each bumper: soft above, with a sharp lower lip.
  const lipOf = (s: number) => { const x = wallLine(s); return x < 0 ? 0.362 + 0.03 * step(1.72, 2.22, -x) : 0.352 + 0.012 * step(1.74, 2.09, x); };
  function wallLine(s: number) { const i = Math.min(far.length - 1, Math.max(1, far.findIndex(v => v >= s))); return round2[i - 1][0] + (round2[i][0] - round2[i - 1][0]) * (s - far[i - 1]) / (far[i] - far[i - 1]); }
  const lipView: Flat = v => [v.u[0], v.p[1] - lipOf(v.u[0])], LOW = (t: Tri) => t.g === 0 && t.v.every(v => v.p[1] < 0.55);
  // More rows of faces stand at the lip, so it stays sharp.
  const crossways = (flat: Flat): Flat => v => { const q = flat(v); return [q[1], q[0]]; };
  for (const [a, b] of [[-0.001, sOf(1.73)], [sOf(-1.71), TOTAL + 0.001]]) slice([-0.005, 0, 0.0045, 0.0095, 0.02, 0.033, 0.048, 0.066], crossways(lipView), LOW, a, b);
  // The raised middle of the hood runs on down the nose: the panel of the grille stands proud between the lamps, with a soft fold at each side.
  // Its fold lies under the ridge of the hood, so the two read as one.
  const panelEdge = (y: number) => 0.334 + 0.29 * (Math.min(0.8, y) - 0.58), panelView: Flat = v => [v.p[2] - panelEdge(v.p[1]), v.p[1]], NEARNOSE = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] > 1.74);
  slice(Array.from({ length: 9 }, (_, k) => -0.04 + k * 0.0065), panelView, NEARNOSE, 0.548, 0.79);
  slice([0.553, 0.557, 0.561, 0.567], crossways(zy), NEARNOSE, -0.01, 0.35);
  // Short columns of faces where the rear groove fades out, so its end is soft.
  slice(Array.from({ length: 9 }, (_, k) => sOf(-1.69 - k * 0.03)), lipView, LOW, -0.005, 0.066);
  // Rings of small faces round each arch carry its flare.
  for (const x of [ARCH.x, -ARCH.x]) slice([0.348, 0.363, 0.382, 0.408, 0.445, 0.485], v => [Math.hypot(v.p[0] - x, v.p[1] - ARCH.y), 0], t => t.g === 0 && t.v.every(v => Math.abs(v.p[0] - x) < 0.6 && v.p[1] > ARCH.y - 0.02 && v.p[1] < 0.9 && v.n[2] > 0.3), -1, 1);
  /** How far the skin stands in at a place. */
  const inset = (p: P, out: P) => {
    let d = 0;
    if (p[0] > 1.74 && p[1] > 0.55) d -= 0.0085 * (1 - step(-0.04, 0.012, p[2] - panelEdge(p[1]))) * step(0.556, 0.566, p[1]) * step(1.76, 2.02, p[0]);
    if (p[1] < 0.5 && (p[0] > 1.7 || p[0] < -1.68)) { const s = unroll(p)[0], x = wallLine(s), back = x < 0, o = back ? -x - 1.72 : x - 1.74, h = p[1] - lipOf(s); if (o > 0) d += (back ? 0.013 * step(0, 0.2, o) : 0.008 * step(0, 0.1, o)) * (back ? 1 : 1 - step(0.55, 0.85, out[0])) * step(-0.004, 0.009, h) * (1 - step(0.009, (back ? 0.062 : 0.045) * step(0, 0.16, o) + 0.004, h)); }
    for (const a of [ARCH.x, -ARCH.x]) { const q = Math.hypot(p[0] - a, p[1] - ARCH.y); if (q < 0.6) d -= step(0.6, 0.95, out[2]) * 0.011 * Math.exp(-(((q - 0.365) / 0.05) ** 2)) * step(0.3, 0.45, p[1]); }
    return d;
  };
  const moved = new Map<V, V>(), press = (v: V): V => {
    if (moved.has(v)) return moved.get(v)!;
    const near = v.p[0] > 1.74 && v.p[1] > 0.548 && v.p[2] < 0.42 || v.p[1] < 0.52 && (v.p[0] > 1.7 || v.p[0] < -1.68) || Math.abs(Math.abs(v.p[0]) - ARCH.x) < 0.6 && v.p[1] < 0.9;
    let w = v;
    if (near) { const a = unit(cross(v.n, [0, 1, 0])), b = cross(a, v.n), e = 0.0015, slope = (t: P) => (inset(add(v.p, t, e), v.n) - inset(add(v.p, t, -e), v.n)) / 2 / e; w = { ...v, p: add(v.p, v.n, -inset(v.p, v.n)), n: unit(add(add(v.n, a, slope(a)), b, slope(b))) }; }
    moved.set(v, w);
    return w;
  };
  // The windscreen stands forward of the side window, with a painted pillar between them. Both are measured on three photos.
  const doorLine = line(trace([[-0.15, 1338], [0.01, 1324], [0.135, 1290], [0.26, 1222], [0.4, 1135], [0.54, 1035], [0.655, 941], [0.722, 885], [0.8, 818]], 5)), above = (p: P) => p[1] - doorLine(p[0]) / 1000, GLASS: P = [0.55, 0.835, 0];
  const PILLAR = (t: Tri) => t.v.every(v => v.p[0] > -0.1 && v.p[0] < 0.95 && v.p[1] > 0.84);
  slice([-0.004, 0.007, 0.018, 0.034, 0.062, 0.095, 0.135], v => [above(v.p), v.p[0]], PILLAR, 0.03, 0.81);
  const forward = (p: P) => { const h = above(p); return h < -0.004 || p[0] < 0.04 || p[0] > 0.8 || p[1] < 0.86 ? 0 : 0.0235 * step(-0.003, 0.03, h) * (1 - step(0.055, 0.135, h)) * step(0.05, 0.28, p[0]) * (1 - step(0.68, 0.8, p[0])); };
  const lean = new Map<V, V>(), stand = (v: V): V => {
    if (lean.has(v)) return lean.get(v)!;
    let w = v;
    if (forward(v.p) > 0) {
      const a = unit(cross(v.n, [0, 1, 0])), b = cross(a, v.n), e = 0.0015, to = (t: P) => { const f = add(v.p, t, e), k = add(v.p, t, -e); return add(add(f, GLASS, forward(f)), add(k, GLASS, forward(k)), -1); };
      const n = unit(cross(to(a), to(b)));
      w = { ...v, p: add(v.p, GLASS, forward(v.p)), n: dot(n, v.n) < 0 ? n.map(q => -q) : n };
    }
    lean.set(v, w);
    return w;
  };
  tris = tris.map(t => ({ ...t, v: t.v.map(stand) as [V, V, V] }));
  tris = tris.map(t => (t.g ? t : { ...t, v: t.v.map(press) as [V, V, V] }));
  // The side windows bow out between the belt and the roof.
  const roofLine = line([[-1.268, 1022], [-1.241, 1081], [-1.177, 1151], [-1.097, 1221], [-0.99, 1285], [-0.885, 1319], [-0.76, 1336], [-0.568, 1343], [-0.33, 1343], [-0.147, 1338]]), belt = line([[-1.268, 946], [-0.76, 933], [-0.2835, 917], [0.15, 902], [0.722, 885]]);
  // The top of the front door stands further out than the skin has it: measured on two photos, in millimetres. A painted pillar as wide as that step turns in to the windscreen.
  const outAt = line(trace([[-0.2, 0], [-0.05, 3], [0.05, 10], [0.15, 25], [0.25, 36], [0.4, 40], [0.5, 38], [0.6, 28], [0.68, 14], [0.722, 5]], 4)), EDGE = 0.036;
  slice([-0.02, -0.002, 0.002, 0.01, 0.018, 0.027, EDGE], v => [above(v.p), v.p[0]], PILLAR, -0.2, 0.722);
  const swell = (x: number, y: number) => {
    if (x < -1.268 || x > 0.722) return 0;
    const low = belt(x) / 1000, top = (x < -0.147 ? roofLine(x) : doorLine(x)) / 1000, out = x < -0.2 ? 0 : outAt(x) / 1000 * (1 - step(0.65, 0.715, x));
    return y < low || y > top + EDGE ? 0 : y > top ? out * (1 - step(0, EDGE, y - top)) : BOW * (y - low) * (top - y) + out * (y - low) / (top - low);
  };
  const bowed = new Map<V, V>(), bow = (v: V): V => {
    if (v.n[2] < 0.05 || !swell(v.p[0], v.p[1])) return v;
    if (!bowed.has(v)) { const [x, y, z] = v.p, e = 0.001, s = swell(x, y); bowed.set(v, { ...v, p: [x, y, z + s], n: unit(add(v.n, [(swell(x + e, y) - swell(x - e, y)) / 2 / e, (swell(x, y + e) - swell(x, y - e)) / 2 / e, 0], -v.n[2])) }); }
    return bowed.get(v)!;
  };
  tris = tris.map(t => ({ ...t, v: t.v.map(bow) as [V, V, V] }));
  skin = bare = tris;

  // The arches: a hole, a lip that turns in, and a dark well.
  const wells: number[][][] = [];
  for (const x of [ARCH.x, -ARCH.x]) {
    const n = 56, ring = (r: number) => [[x + r, x > 0 ? 0.242 : 0.2], ...Array.from({ length: n - 1 }, (_, i) => { const a = Math.PI * i / (n - 2); return [x + r * Math.cos(a), ARCH.y + r * Math.sin(a)]; }), [x - r, x > 0 ? 0.2 : 0.245]];
    const hole = [[x + ARCH.r, -1], ...ring(ARCH.r).slice(1, -1), [x - ARCH.r, -1]], edge = ring(ARCH.r).map(q => on('side', q[0], q[1])?.p ?? [q[0], q[1], 0.82]);
    cut(hole, xy, t => t.g === 0 && t.v[0].n[2] > 0.2 && t.v.every(v => Math.abs(v.p[0] - x) < 0.7), null);
    // Below the axle the well runs straight down. Above it, the well is round.
    const deep = (p: number[], z: number, r: number) => [x + (p[0] - x) * r, p[1] < ARCH.y ? p[1] : ARCH.y + (p[1] - ARCH.y) * r, z];
    // The metal rolls over in a small curve and ends in a narrow flange.
    const lip = edge.map(p => [[0.0009, 1.004], [0.0003, 1], [0.0013, 0.9965], [0.0036, 0.9935], [0.0075, 0.9915], [0.02, 0.9905]].map(([d, r]) => deep(p, p[2] - d, r)));
    // The black sill runs up to the wheel, so the lip is black beside it.
    const low = (i: number) => edge[i][1] < 0.29 && (edge[i][0] - x) * x < 0, inward = (i: number) => [x - edge[i][0], Math.min(0, ARCH.y - edge[i][1]), 0.001];
    for (const t of sheet(lip, 'paint', inward)) extra.push(low(0) && t.v.every(v => v.p[1] < 0.31 && (v.p[0] - x) * x < 0) || low(n) && t.v.every(v => v.p[1] < 0.31 && (v.p[0] - x) * x < 0) ? { ...t, m: 'dark' } : t);
    // A plastic liner starts behind the flange. It is wider than the arch, and curves in to a wall behind the wheel.
    const liner = edge.map(p => [[p[2] - 0.02, 0.9905], [p[2] - 0.024, 1.004], [p[2] - 0.034, 1.022], [p[2] - 0.06, 1.034], [0.68, 1.036], [0.6, 1.026], [0.545, 0.99], [0.515, 0.92], [0.505, 0.8], [0.5, 0.45]].map(([z, r]) => deep(p, z, r)));
    extra.push(...sheet(liner, 'dark', inward));
    wells.push([edge[0], ...liner[0], ...[...liner[n]].reverse(), edge[n]]);
    extra.push(...sheet(edge.map(p => [deep(p, 0.5, 0.45), [x, Math.min(p[1], ARCH.y), 0.5]]), 'dark', [0, 0, 1]));
  }
  {
    // A floor closes the car from below. Its rim follows the foot of the body and goes in round each wheel well.
    const rim: number[][] = [], place = [...wells];
    const footAt = (at: number) => {
      let low = 0.1, high = low;
      while (!on('wall', at, high) && high < 0.5) { low = high; high += 0.01; }
      for (let i = 0; i < 7; i++) { const half = (low + high) / 2; if (on('wall', at, half)) high = half; else low = half; }
      return wallPoint(at, high).p;
    };
    for (let k = 0; k <= 140; k++) {
      const at = Math.min(TOTAL - 1e-4, Math.max(1e-4, TOTAL * k / 140)), p = footAt(at), by = Math.abs(Math.abs(p[0]) - ARCH.x);
      if (by > ARCH.r + 0.004) { if (place.length && p[0] < place[0][0][0]) rim.push(...place.shift()!); rim.push(k % 140 ? p : [p[0], p[1], 0]); }
    }
    const down = [0, -1, 0], corner = (i: number): V => ({ p: rim[i], n: down, u: [0, 0] });
    for (const [a, b, c] of ShapeUtils.triangulateShape(rim.map(p => new Vector2(p[0], p[2])), [])) { const v = [corner(a), corner(b), corner(c)] as [V, V, V]; extra.push({ v: cross(add(v[1].p, v[0].p, -1), add(v[2].p, v[0].p, -1))[1] < 0 ? v : [v[2], v[1], v[0]], m: 'dark', g: 9 }); }
  }
  skin = tris;

  // The side glass in its dark frame, the windscreen and the rear window.
  // Their outlines are measured on five photos through the cameras.
  const frame = trace([[-0.2915, 0.917], [-0.76, 0.933], [-1.19, 0.944], [-1.232, 0.949], [-1.259, 0.976], [-1.268, 1.022], [-1.241, 1.081], [-1.177, 1.151], [-1.097, 1.221], [-0.99, 1.285], [-0.885, 1.319], [-0.76, 1.336], [-0.568, 1.343], [-0.33, 1.343], [-0.147, 1.338], [0.01, 1.324], [0.135, 1.288], [0.26, 1.222], [0.4, 1.135], [0.54, 1.035], [0.655, 0.941], [0.722, 0.885], null, [0.722, 0.885], [0.15, 0.902], [-0.2835, 0.917]], 4);
  cut(frame, xy, HOUSE(2), 'dark');
  // A painted corner carries the mirror. The middle pillar wears two black strips.
  cut(trace([[0.697, 0.898], [0.513, 0.905], null, [0.513, 0.905], [0.493, 1.036], null, [0.493, 1.036], [0.55, 0.998], [0.6, 0.962], [0.66, 0.92], [0.697, 0.898]], 3), xy, HOUSE(2), 'paint');
  for (const p of [[[-0.306, 1.322], [-0.347, 1.323], [-0.279, 0.9195], [-0.216, 0.9185]], [[-0.355, 1.323], [-0.411, 1.322], [-0.37, 0.9225], [-0.287, 0.92]]]) cut(p, xy, HOUSE(2), 0x1f2123);
  const panes = [
    [[0.478, 1.0525], [0.388, 1.117], [0.249, 1.203], [0.127, 1.268], [0.007, 1.302], [-0.15, 1.317], [-0.297, 1.322], null, [-0.297, 1.322], [-0.208, 0.927], null, [-0.208, 0.927], [0.497, 0.913], null, [0.497, 0.913], [0.478, 1.0525]],
    [[-0.42, 1.323], [-0.7, 1.32], [-0.885, 1.3], [-0.99, 1.265], [-1.024, 1.2465], null, [-1.024, 1.2465], [-1.009, 0.95], null, [-1.009, 0.95], [-0.379, 0.931], null, [-0.379, 0.931], [-0.42, 1.323]],
    [[-1.068, 1.211], [-1.152, 1.139], [-1.204, 1.077], [-1.224, 1.022], [-1.217, 0.956], null, [-1.217, 0.956], [-1.034, 0.951], null, [-1.034, 0.951], [-1.068, 1.211]],
  ].map(p => trace(p, 4));
  const doorGlass: Tri[] = [];
  for (const p of panes) {
    // The glass sits 8 mm deep in its rubber.
    const lip = p.flatMap(([x, y]) => on('side', x, y) ?? []), mid = lip.reduce((o, q) => add(o, q.p, 1 / lip.length), [0, 0, 0]);
    doorGlass.push(...cut(p, xy, HOUSE(2), 'glass'));
    extra.push(...sheet(lip.map(q => [q.p, add(q.p, q.n, -0.0085)]), 'dark', i => add(mid, lip[i].p, -1), { shut: true }));
  }
  {
    // One even surface through all the side glass, so its mirror image has no waves.
    const flat7 = fair(doorGlass.flatMap(t => t.v.map(v => [v.p[0], v.p[1] - 1.1, v.p[2]])), [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [0, 3], [4, 0]]), at = (x: number, y: number) => flat7(x, y - 1.1), e = 0.002;
    for (const t of doorGlass) t.v = t.v.map(({ p: [x, y], u }) => ({ p: [x, y, at(x, y) - 0.008], n: unit([(at(x - e, y) - at(x + e, y)) / 2 / e, (at(x, y - e) - at(x, y + e)) / 2 / e, 1]), u })) as [V, V, V];
  }
  const both = (p: (P | null)[], n = 5) => { const half = trace(p, n); return [...half, ...[...half].reverse().map(([z, y]) => [-z - 1e-4, y])]; };
  /** Half an outline, closed a little past the middle line of the car. */
  const closed = (l: number[][]) => [...l.map(([z, b]) => [z, b]), [-0.03, l[l.length - 1][1]], [-0.03, l[0][1]]];
  // The windscreen is laid flat on a page that faces both the glass and the pillar, so its edge is one even line all round.
  const flatten = (p: P): P => [dot(p, WIDEWAY), dot(p, TALLWAY)];
  const SCREEN = (t: Tri) => t.v.every(v => v.p[0] > -0.02 && v.p[0] < 1.15 && v.p[1] > 0.86 && above(v.p) > 0.006) && dot(add(add(t.v[0].n, t.v[1].n), t.v[2].n), LOOK) > 0.6;
  // The outer edge of its rubber: along the roof, down the pillar 36 mm above the door, and along the hood.
  const roofSide = [[0, 1.347], [0.1, 1.347], [0.2, 1.3465], [0.3, 1.344], [0.36, 1.341], [0.4, 1.338], [0.45, 1.332], [0.485, 1.325]].map(([z, y]) => on('front', z, y)!.p), pillarSide = Array.from({ length: 12 }, (_, k) => 0.205 + k * 0.048).map(x => on('side', x, doorLine(x) / 1000 + 0.036)!.p), hoodSide = [[0.685, 0.8995], [0.6, 0.9015], [0.5, 0.9055], [0.37, 0.911], [0.25, 0.9135], [0.12, 0.915], [0, 0.915]].map(([z, y]) => on('front', z, y)!.p);
  const rough = [...roofSide, ...pillarSide, ...hoodSide].map(flatten), far7 = rough.reduce<number[]>((l, p, k) => [...l, k ? l[k - 1] + Math.hypot(p[0] - rough[k - 1][0], p[1] - rough[k - 1][1]) : 0], []), N7 = 150;
  // Even steps, then many small averages, round the corners.
  let rubber = Array.from({ length: N7 + 1 }, (_, k): P => { const at = far7[far7.length - 1] * k / N7, next = far7.findIndex(v => v >= at), h = next < 0 ? far7.length - 1 : Math.max(1, next); return mix(rough[h - 1], rough[h], (at - far7[h - 1]) / (far7[h] - far7[h - 1])); });
  for (let k = 0; k < 6; k++) rubber = rubber.map((p, h) => (h === 0 || h === N7 ? p : mix(p, mix(rubber[h - 1], rubber[h + 1], 0.5), 0.5)));
  /** The same line further in. It runs on a little past the middle of the car. */
  const inwards = (by: number) => {
    const l = rubber.map((p, k) => { const a = rubber[Math.max(0, k - 1)], b = rubber[Math.min(N7, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / d * by, p[1] - (b[0] - a[0]) / d * by]; }), past = flatten([0, 0, -0.03]);
    return [add(l[0], past), ...l, add(l[N7], past)];
  };
  const page7: Flat = v => [...flatten(v.p)], turned7 = Math.sign(inwards(0).reduce((sum, a, k, l) => { const b = l[(k + 1) % l.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0));
  // Behind the hood lies a black trough for the wipers. The glass starts above it.
  const hoodLine = hoodSide.map(flatten).sort((a, b) => a[0] - b[0]), hoodAt = (a: number) => { const i = Math.min(hoodLine.length - 1, Math.max(1, hoodLine.findIndex(q => q[0] >= a) < 0 ? hoodLine.length - 1 : hoodLine.findIndex(q => q[0] >= a))), [p, q] = [hoodLine[i - 1], hoodLine[i]]; return p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]); };
  const over = (l: number[][], by: number) => l.map(([a, b]) => [a, Math.max(b, hoodAt(a) + by)]);
  // A thin rubber seal, then a black border under the glass, then the clear part.
  cut(inwards(0), page7, SCREEN, 'dark');
  cut(over(inwards(-turned7 * 0.008), 0.042), page7, SCREEN, 'frit');
  cut(over(inwards(-turned7 * 0.026), 0.062), page7, SCREEN, 'glass');
  {
    // The windscreen is one even surface. It lies lower than the metal round it, and lowest behind the hood.
    const ring8 = inwards(0), pane7 = tris.filter(t => (t.m === 'dark' || t.m === 'frit' || t.m === 'glass') && SCREEN(t) && inside(page7({ ...t.v[0], p: mix(mix(t.v[0].p, t.v[1].p, 0.5), t.v[2].p, 1 / 3) }), ring8));
    const MID: P = [0.6, 1.13, 0], SLOPE: P = [-0.881, 0.473, 0], FACE: P = [0.473, 0.881, 0], lay = (p: P): P => { const q = add(p, MID, -1); return [q[2], dot(q, SLOPE), dot(q, FACE)]; };
    const even = fair(pane7.flatMap(t => t.v.map(v => lay(v.p))), [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [2, 0], [2, 1], [2, 2], [2, 3], [4, 0], [4, 1], [4, 2], [6, 0], [6, 1]]);
    const deep7 = (u: number, v: number) => even(u, v) - 0.0035 - 0.012 * Math.max(0, (0.1 - v) / 0.52) ** 3, raise = (u: number, v: number): P => add(add(add(MID, SLOPE, v), FACE, deep7(u, v)), [0, 0, 1], u), e = 0.002;
    const low7 = (v: V): V => { const [a, b] = lay(v.p); return { ...v, p: raise(a, b) as number[], n: unit(cross(add(raise(a, b + e), raise(a, b - e), -1), add(raise(a + e, b), raise(a - e, b), -1))) }; };
    // A dark lip closes the step.
    const rim7 = ring8.flatMap(([a, b]) => { const h = on('screen', a, b); return h ? [[h.p, low7({ p: h.p, n: h.n, u: [0, 0] }).p]] : []; });
    extra.push(...sheet(rim7, 'dark', i => add([0.6, 1.13, 0], rim7[i][0], -1)));
    // A black shelf runs from the foot of the glass to the dash, so no eye gets into the engine bay.
    const foot8 = rim7.filter(([a]) => a[1] < 0.94).map(([, b]) => [add(b, [0, -0.004, 0]), [0.8, 0.868, b[2] * 0.93], [0.66, 0.878, b[2] * 0.9]]);
    extra.push(...sheet(foot8, 'dark', [0, 1, 0]));
    for (const t of pane7) t.v = t.v.map(low7) as [V, V, V];
  }
  // The rear window ends on the flat of the boot lid, so its outline is laid on a slanted page.
  const onPage = (view: View, p: P) => page(view, { p: [...p], n: [], u: [] }).slice(0, 2), rearPane = (l: P[]) => closed(trace(l, 4).map(([x, z]) => onPage('boot', on('top', x, z)!.p)));
  cut(rearPane([[-1.078, 0], [-1.075, 0.16], [-1.066, 0.31], [-1.052, 0.42], [-1.052, 0.46], [-1.066, 0.495], [-1.092, 0.522], [-1.14, 0.556], [-1.232, 0.593], [-1.355, 0.631], [-1.475, 0.66], [-1.56, 0.675], [-1.625, 0.675], [-1.686, 0.66], [-1.732, 0.622], [-1.765, 0.55], [-1.788, 0.44], [-1.803, 0.28], [-1.811, 0.12], [-1.813, 0]]), flatOn('boot'), HOUSE(3), 'dark');
  cut(rearPane([[-1.091, 0], [-1.088, 0.16], [-1.079, 0.3], [-1.067, 0.4], [-1.068, 0.443], [-1.081, 0.475], [-1.106, 0.504], [-1.152, 0.539], [-1.24, 0.577], [-1.36, 0.615], [-1.478, 0.645], [-1.56, 0.66], [-1.618, 0.66], [-1.672, 0.646], [-1.715, 0.608], [-1.748, 0.54], [-1.772, 0.43], [-1.788, 0.275], [-1.796, 0.12], [-1.798, 0]]), flatOn('boot'), HOUSE(3), 'frit');
  cut(rearPane([[-1.108, 0], [-1.105, 0.15], [-1.097, 0.28], [-1.087, 0.38], [-1.09, 0.42], [-1.104, 0.452], [-1.13, 0.482], [-1.172, 0.513], [-1.252, 0.55], [-1.367, 0.588], [-1.48, 0.618], [-1.555, 0.633], [-1.605, 0.634], [-1.652, 0.621], [-1.692, 0.583], [-1.724, 0.518], [-1.748, 0.41], [-1.764, 0.26], [-1.772, 0.12], [-1.774, 0]]), flatOn('boot'), HOUSE(3), 'glass');
  // The same pillars seen from inside.
  const size = ({ v: [a, b, c] }: Tri) => Math.hypot(...cross(add(b.p, a.p, -1), add(c.p, a.p, -1))) / 2;
  for (const t of tris.filter(q => q.g >= 1 && q.g <= 3 && q.m !== 'glass' && (size(q) > 2e-6 || q.g === 1 && q.m !== 'paint'))) extra.push({ v: [2, 1, 0].map(k => ({ ...t.v[k], p: add(t.v[k].p, t.v[k].n, -0.02), n: t.v[k].n.map(v => -v) })) as [V, V, V], m: t.g === 1 && (t.m !== 'paint' || t.v.some(v => v.p[1] < 0.99)) ? 'dark' : LINING, g: 9 });
  const ceiling: Tri[] = [];
  const thin = Array.from({ length: 11 }, (_, i) => [0, 0.16, 0.32, 0.44, 0.52, 0.575].map(z => { const x = 0.19 - 1.25 * i / 10, w = Math.min(z, 0.575 - 0.09 * Math.max(0, x / 0.19) - 0.05 * step(-0.9, -1.06, x)); return [x, (on('top', x, w)?.p[1] ?? 1.33) - 0.024, w]; }));
  for (let i = 0; i < thin.length - 1; i++) for (let j = 0; j < 5; j++) { const [a, b, c, d] = [thin[i][j], thin[i + 1][j], thin[i + 1][j + 1], thin[i][j + 1]], n = [0, -1, 0]; if (Math.hypot(...cross(add(b, a, -1), add(c, a, -1))) < 1e-9) continue; if (cross(add(b, a, -1), add(c, a, -1))[1] < 0) face(a, b, c, d, LINING, ceiling, [n, n, n, n]); else face(d, c, b, a, LINING, ceiling, [n, n, n, n]); }

  // Lengths along the wall for places read from the front, from the rear or from the side.
  const seek = (test: (p: number[]) => number, y: number, from: number, to: number) => { let a = from, b = to; const f = (s: number) => test(wallPoint(s, y).p); for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
  const fromFront = (z: number, y: number) => seek(p => p[2] - z, y, 0, sOf(1.72)), fromRear = (z: number, y: number) => seek(p => z - p[2], y, sOf(-1.85), TOTAL), fromSide = (x: number, y: number) => seek(p => x - p[0], y, 0, TOTAL);

  // The headlamp, traced square-on in millimetres from its inner end.
  // Its edges are measured on two photos: how high the lens stands at each place along it.
  const TALL = 0.00097, s0 = fromFront(0.335, 0.6), s1 = fromSide(1.7285, 0.62), HIGH = [[0, 0.6755], [46, 0.6755], [114, 0.685], [205, 0.696], [295, 0.7035], [363, 0.7075], [431, 0.707], [476, 0.702], [501, 0.6965], [517, 0.6885], [534, 0.664]];
  const highAt = line(trace(HIGH.map(([u, y]) => [u, y * 1000]), 6)), high = (u: number) => highAt(u) / 1000;
  const lampAt = ([u, v]: P) => { const low = 0.579 + 0.003 * u / 534, foot = FOOT(u), k = (v - foot) / (LENS_TOP(u) - foot); return [s0 + (s1 - s0) * u / 534 - 0.034 * Math.min(1.1, Math.max(0, v / 98)) * Math.max(0, 1 - u / 200) ** 2, low + k * (high(u) - low)]; };
  const shape = (p: (P | null)[], n = 4) => trace(p, n).map(lampAt), LAMP = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] > 1.5 && v.p[0] < 2.12) && t.g === 0;
  const grow = (o: number[][], w: number) => o.map((q, i) => { const a = o[(i - 1 + o.length) % o.length], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * w, q[1] + (b[0] - a[0]) / l * w]; });
  const rimOf = shape(LENS_EDGE);
  cut(grow(rimOf, 0.0035), sy, LAMP, 'dark');
  // The clear cover stands 4 mm proud of the body, and its edge is round.
  for (const t of cut(rimOf, sy, LAMP, 'clear')) for (const [k, v] of t.v.entries()) t.v[k] = { ...v, p: add(v.p, v.n, 0.004) };
  const rimIn = grow(rimOf, -0.0035).map(([a, b]) => wallPoint(a, b)), rimOut = rimOf.map(([a, b]) => wallPoint(a, b));
  extra.push(...sheet(rimOut.map((q, i) => [add(q.p, q.n, -0.001), add(q.p, q.n, 0.0025), add(mix(q.p, rimIn[i].p, 0.35), q.n, 0.0042), add(rimIn[i].p, rimIn[i].n, 0.0043)]), 'frost', i => rimOut[i].n, { shut: true }));
  const memo = new Map<string, { p: number[]; n: number[] }>(), spot = (u: number, v: number) => { const k = `${u.toFixed(2)},${v.toFixed(2)}`, [s, y] = lampAt([u, v]); return memo.get(k) ?? memo.set(k, wallPoint(s, y)).get(k)!; };
  extra.push(...headlamp((u, v, w) => { const q = spot(u, v); return add(q.p, q.n, -w / 1000); }, (s1 - s0) / 534 / TALL));

  // The nose. Its outlines are measured on two photos through the cameras. Each lists half a loop: places from the middle, and heights.
  const NOSEFACE = (t: Tri) => FRONT(t) && t.v.every(v => v.p[2] < 0.76), OUT: P = [1, 0, 0];
  /** A sheet of whole rings: ring i of the list lies at every point of a loop. */
  const rings = (count: number, at: (i: number) => number[][], m: Coat, toward: P | ((i: number) => P) = OUT) => extra.push(...sheet(Array.from({ length: count }, (_, i) => at(i)), m, toward, { shut: true, g: 7 }));
  const plane = (o: P[], x: (z: number, y: number) => number, m: Coat, cell: P = [60, 40]) => whole7(() => extra.push(...plate(o.map(([z, y]) => [z * 1000, y * 1000]), cell, (u, v) => [x(u / 1000, v / 1000), v / 1000, u / 1000], m, OUT)));
  /** A mouth in the bumper: the paint rolls in from one loop to a smaller one, then dark walls lead to a dark back. */
  const mouth = (big: (P | null)[], small: (P | null)[], deep: number, back: number) => {
    const o = both(big, 4), i2 = both(small, 4), lip = o.map(([z, y]) => skinAt('front', z, y).p), x1 = i2.map(([z, y]) => skinAt('front', z, y).p[0] - deep);
    cut(o, zy, NOSEFACE, null);
    rings(o.length, i => [[0, 0], [0.1, 0.03], [0.24, 0.13], [0.5, 0.42], [1, 1]].map(([a, d]) => [lip[i][0] + (x1[i] - lip[i][0]) * d, lip[i][1] + (i2[i][1] - lip[i][1]) * a, lip[i][2] + (i2[i][0] - lip[i][2]) * a]), 'paint');
    rings(o.length, i => [0, back - deep].map(d => [x1[i] - d, i2[i][1], i2[i][0]]), 'dark', i => [0, 0.5 * (i2[0][1] + small[small.length - 1]![1]) - i2[i][1], -0.2 * i2[i][0]]);
    plane(i2, (z, y) => skinAt('front', z, y).p[0] - back, 'dark');
  };
  mouth([[0, 0.4405], [0.2, 0.4385], [0.35, 0.4345], [0.5, 0.4345], [0.662, 0.435], [0.674, 0.4325], [0.6755, 0.425], [0.6675, 0.383], [0.66, 0.3675], [0.648, 0.3645], [0.5, 0.3635], [0.338, 0.363], [0.138, 0.3575], [0, 0.3555]],
    [[0, 0.434], [0.2, 0.4325], [0.35, 0.429], [0.5, 0.429], [0.658, 0.4295], [0.667, 0.4275], [0.6685, 0.4235], [0.661, 0.3845], [0.654, 0.3725], [0.645, 0.3705], [0.5, 0.3695], [0.338, 0.3685], [0.138, 0.3625], [0, 0.3605]], 0.01, 0.055);
  mouth([[0, 0.345], [0.138, 0.3465], [0.4, 0.3485], [0.542, 0.3455], [0.557, 0.3425], [0.559, 0.3355], [0.538, 0.311], [0.508, 0.288], [0.468, 0.271], [0.4, 0.2665], [0.2, 0.266], [0, 0.2655]],
    [[0, 0.339], [0.138, 0.3405], [0.4, 0.343], [0.478, 0.3425], [0.487, 0.3405], [0.487, 0.336], [0.47, 0.322], [0.447, 0.307], [0.42, 0.2965], [0.38, 0.292], [0.2, 0.2895], [0, 0.2885]], 0.034, 0.09);
  // The amber lamps fill the ends of the slot. Each has a ribbed inner part, and an outer part with fine lines.
  const amberAt = (deep: number) => (u: number, v: number) => { const h = on('front', u / 1000, v / 1000)!; return add(h.p, [-deep, 0, 0]); };
  const lampIn: P[] = [[352, 423.5], [504, 424], [504, 374.5], [352, 374]], lampOut: P[] = [[507, 424], [664, 425.5], [651, 375.5], [507, 374.5]], turned = (put: (u: number, v: number) => number[]) => (u: number, v: number) => put(v, u);
  extra.push(...plate(lampIn, [6.5, 25], amberAt(0.016), AMBER, OUT, 0.17), ...plate(lampOut.map(([u, v]) => [v, u]), [6.2, 40], turned(amberAt(0.016)), AMBER, OUT, 0.1));
  for (const o of [lampIn, lampOut]) {
    const mid = [0, 1].map(k => o.reduce((a, q) => a + q[k], 0) / 4), side = o.flatMap((q, i) => { const b = o[(i + 1) % 4]; return Array.from({ length: 6 }, (_, j) => mix(q, b, j / 6)); });
    extra.push(...plate(o, [40, 25], amberAt(0.007), 'amber', OUT));
    extra.push(...sheet(side.map(([u, v]) => [amberAt(0.022)(u, v), amberAt(0.0075)(u, v), amberAt(0.0062)(u + (mid[0] - u) * 0.012, v + (mid[1] - v) * 0.05)]), AMBER_EDGE, i => [0.2, side[i][1] - mid[1], side[i][0] - mid[0]], { shut: true }));
  }

  // The grille stands in a painted panel. A flat chrome band frames it, with wide curves at its lower corners.
  const grilleX = (z: number, y: number) => skinAt('front', z, 0.615).p[0] - 0.23 * (y - 0.615), G = (q: P, off: number) => [grilleX(q[0], q[1]) + off, q[1], q[0]];
  const wide = (l: P[]): P[] => l.map(([z, y]) => [z * 1.055, 0.671 - (0.666 - y) * 1.135]);
  const bandOut = both(wide([[0, 0.666], [0.15, 0.666], [0.27, 0.6645], [0.309, 0.663], [0.317, 0.6605], [0.32, 0.654], [0.3185, 0.641], [0.312, 0.62], [0.302, 0.603], [0.287, 0.588], [0.264, 0.577], [0.23, 0.5725], [0.13, 0.571], [0, 0.57]]), 4);
  const bandIn = both(wide([[0, 0.6565], [0.148, 0.6565], [0.264, 0.6545], [0.291, 0.653], [0.2985, 0.651], [0.301, 0.647], [0.2995, 0.637], [0.294, 0.6215], [0.285, 0.6075], [0.272, 0.5955], [0.253, 0.587], [0.225, 0.5835], [0.128, 0.582], [0, 0.581]]), 4);
  cut(bandOut.map((q, i) => mix(q, bandIn[i], 0.4)), zy, NOSEFACE, null);
  rings(bandOut.length, i => [[0, -0.012], [0, 0.0022], [0.1, 0.0038], [0.3, 0.0048], [0.7, 0.0048], [0.9, 0.0038], [1, 0.002], [1, -0.013]].map(([t, x]) => G(mix(bandOut[i], bandIn[i], t), x)), 'bright');
  // Behind the band a grey bezel slopes in to a black mesh. A grey spine carries the middle bar.
  const MID = 0.6185, room = bandIn.map(([z, y]) => [z * 0.93, MID + (y - MID) * 0.76]), BEZEL: Coat = 'dark';
  rings(room.length, i => [[0, -0.011], [0.12, -0.0125], [1, -0.024], [1, -0.05]].map(([t, x]) => G(mix(bandIn[i], room[i], t), x)), BEZEL);
  plane(room, (z, y) => grilleX(z, y) - 0.05, 'tyre');
  const spine = Array.from({ length: 25 }, (_, i) => (i / 12 - 1) * 0.277);
  whole7(() => extra.push(...sheet(spine.map(z => [[0.0115, -0.027], [0.0095, -0.0175], [0.005, -0.015], [-0.005, -0.015], [-0.0095, -0.0175], [-0.0115, -0.027]].map(([y, x]) => G([z, MID + y], x))), BEZEL, OUT)));
  for (const slope of [0.58, -0.58]) for (const [low, top] of [[MID + 0.0115, 0.668], [0.568, MID - 0.0115]]) for (let c = 0.38; c < 0.86; c += 0.0078) {
    // Each wire runs between two edges of the room, inside its own window.
    const hits = room.flatMap((q, i) => { const b = room[(i + 1) % room.length], f = (w: P) => w[1] - c - slope * w[0], a0 = f(q), b0 = f(b); return a0 > 0 !== b0 > 0 ? [mix(q, b, a0 / (a0 - b0))[0]] : []; });
    if (hits.length < 2) continue;
    const at = [(low - c) / slope, (top - c) / slope].sort((x, y) => x - y), z0 = Math.max(Math.min(...hits), at[0]), z1 = Math.min(Math.max(...hits), at[1]), w = 0.0009, back = slope > 0 ? -0.027 : -0.0274, line = (z: number, o: number) => G([z, c + slope * z + o], back);
    if (z1 - z0 > 0.002) whole7(() => face(line(z0, -w), line(z0, w), line(z1, w), line(z1, -w), 0x66696b, extra, [OUT, OUT, OUT, OUT].map(v => [...v])));
  }
  // The middle bar ends short of the band, with round tips. The badge stands in its centre.
  const half7 = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.265, 0.277, 0.2805, 0.2825, 0.284], barZ = [...half7.slice(1).reverse().map(z => -z), ...half7];
  whole7(() => extra.push(...rail(barZ.map(z => ({ p: G([z, MID], -0.0135), n: [0.975, 0.22, 0] })), round(0.0112, 0.0095, 8), 'bright', { size: i => Math.sqrt(Math.max(0.05, 1 - Math.max(0, (Math.abs(barZ[i]) - 0.2785) / 0.0055) ** 2)) })));
  const rounded = (a: number, r: number) => { const c = Math.cos(a), s2 = Math.sin(a); return [r * 0.0372 * Math.sign(c) * Math.abs(c) ** 0.74, MID + r * 0.0355 * Math.sign(s2) * Math.abs(s2) ** 0.74]; };
  rings(48, i => [[1, -0.02], [1, 0.0045], [0.985, 0.0062], [0.94, 0.007], [0.89, 0.0062], [0.87, 0.004]].map(([r, x]) => G(rounded(i / 24 * Math.PI, r), x)), 'bright');
  rings(48, i => [[0.875, 0.003], [0.6, 0.0035], [0.3, 0.0038], [0.01, 0.004]].map(([r, x]) => G(rounded(i / 24 * Math.PI, r), x)), 0x35322f);
  // The letter of the badge: two tapered legs with a short bar, raised from the grey face.
  const leg: P[] = [[0.036, 0.94], [0.15, 0.94], [0.2, 0.76], [0.345, 0.26], [0.43, 0.06], [0.485, -0.2], [0.535, -0.88], [0.45, -0.88], [0.07, 0.12]];
  const letter = [...leg, ...[...leg].reverse().map(([a, b]): P => [-a, b]), [-0.046, 0.26], [0.046, 0.26]].map(([a, b]) => [a * 37.2, b * 35.5]), inkAt = (x: number) => (u: number, v: number) => G([u / 1000, MID + v / 1000], x);
  whole7(() => {
    extra.push(...plate(letter, [80, 80], inkAt(0.0062), 'bright', OUT));
    for (const [i, q] of letter.entries()) { const b = letter[(i + 1) % letter.length], n = unit([0, q[0] - b[0], b[1] - q[1]]), s2 = inkAt(0.0062), s3 = inkAt(0.003); if (Math.hypot(b[0] - q[0], b[1] - q[1]) > 0.1) face(s2(q[0], q[1]), s2(b[0], b[1]), s3(b[0], b[1]), s3(q[0], q[1]), 'bright', extra, [n, n, n, n]); }
  });

  // The badge on the boot lid is open: the paint shows between the ring and the letter.
  whole7(() => {
    const REARWARD = [-1, 0.1, 0], R = (z: number, y: number, x: number) => { const h = skinAt('rear', z, 0.93 + y); return add(h.p, h.n, x); }, size = 0.75;
    extra.push(...sheet(Array.from({ length: 48 }, (_, i) => [[1, -0.001], [1, 0.0028], [0.98, 0.0042], [0.93, 0.005], [0.88, 0.0042], [0.86, 0.0026], [0.86, -0.001]].map(([r, x]) => { const [z, y] = rounded(i / 24 * Math.PI, r * size); return R(z, (y - MID) * 1.08, x); })), 'bright', REARWARD, { shut: true }));
    const at = (x: number) => ([u, v]: P) => R(u * size / 1000, v * size * 1.08 / 1000, x);
    extra.push(...plate(letter, [80, 80], (u, v) => at(0.0038)([u, v]), 'bright', REARWARD));
    for (const [i, q] of letter.entries()) { const b = letter[(i + 1) % letter.length], n = unit([0, q[0] - b[0], b[1] - q[1]]); if (Math.hypot(b[0] - q[0], b[1] - q[1]) > 0.1) face(at(0.0038)(b), at(0.0038)(q), at(-0.001)(q), at(-0.001)(b), 'bright', extra, [n, n, n, n]); }
  });

  // The tail lamps run from the plate, over the edge of the boot lid, round the corner to the side.
  const LAMPR = (t: Tri) => t.g === 0 && t.v.every(v => v.p[0] < -1.75);
  // The seam is straight on the unrolled wall, so a cut along it is exact.
  const foot2 = fromRear(0.577, 0.71), slope2 = (fromRear(0.6065, 0.93) - foot2) / 0.22, seamAt2 = (y: number) => foot2 + (y - 0.71) * slope2;
  const rim2 = tailRim(), whole = rim2.map(([u, v]) => [seamAt2(v / 1000) + u / 1000, v / 1000]);
  // A black seal frames the lamp: wide along the top, thin round the end and below.
  const seal = whole.map((q, i) => { const a = whole[(i - 1 + whole.length) % whole.length], b = whole[(i + 1) % whole.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 0.0018 + 0.0052 * step(0.77, 0.85, q[1]); return [q[0] + (b[1] - a[1]) / l * w, q[1] - (b[0] - a[0]) / l * w]; });
  cut(seal, sy, LAMPR, 'dark');
  // The seam of the boot lid parts the lamp in two. Each half has a smooth cover, 3 mm proud, over a ribbed back.
  const lampView: Flat = v => [(v.u[0] - seamAt2(v.p[1])) * 1000, v.p[1] * 1000];
  const spots2 = new Map<string, { p: number[]; n: number[] }>(), lampOn = (u: number, v: number) => { const k = `${u.toFixed(2)},${v.toFixed(2)}`; return spots2.get(k) ?? spots2.set(k, wallPoint(seamAt2(v / 1000) + u / 1000, v / 1000)).get(k)!; };
  for (const side of [-1, 1] as const) { const half = clip(rim2, 0, 1.6 * side, side); for (const [o, m] of [[clip(half, 1, RED, 1), 'ruby'], [clip(half, 1, RED, -1), 'frost']] as const) for (const t of cut(o as number[][], lampView, LAMPR, m)) for (const [k, v] of t.v.entries()) t.v[k] = { ...v, p: add(v.p, v.n, 0.003) }; }
  extra.push(...taillamp(rim2, (u, v, w) => { const q = lampOn(u, v); return add(q.p, q.n, -w / 1000); }, (u, v) => lampOn(u, v).n));
  // The number plate stands in a recess of the boot lid.
  const bay = both([[0, 0.872], [0.284, 0.872], null, [0.284, 0.872], [0.298, 0.866], [0.301, 0.85], [0.293, 0.76], [0.283, 0.69], [0.268, 0.666], [0.238, 0.656], null, [0.238, 0.656], [0, 0.655]], 5);
  // The lid hangs over the recess. A black strip lies in its shadow, over the plate.
  const BAY = (t: Tri) => REAR(t) && t.v.every(v => v.p[2] < 0.42), STRIP = 0.85;
  cut(bay.map(([z, y]) => [z, Math.min(y, STRIP)]), zy, BAY, 'paint', 0.034, [1, 0, 0]);
  cut(bay.map(([z, y]) => [z, Math.max(y, STRIP)]), zy, BAY, 'dark', 0.034, [1, 0, 0]);
  // Its roof is square. Its sides and its floor slope in softly.
  extra.push(...sheet(bay.map(([z, y]) => { const h = skinAt('rear', z, y).p, soft = step(0.872, 0.8, y); return [[-0.03, 0.012], [0, 0], [0.12, 0.1], [0.4, 0.5], [0.8, 0.9], [1.15, 1]].map(([a, b]) => { const c = 1 - 0.075 * a; return [h[0] + 0.034 * b, 0.77 + (y - 0.77) * (1 - 0.2 * a * soft), z * c]; }); }), 'paint', i => [-0.15, 0.77 - bay[i][1], -bay[i][0]], { shut: true, g: 7 }));

  // Door gaps and the lines of the bumpers. Both edges of a seam roll down softly into a shallow groove of paint. Only its narrow foot is dark.
  /** One side of a seam, for a seam 1 wide: across, down, and the lean of the surface as a part of a right angle. */
  const ROLL = [[0, 0, 0], [0.15, 0.035, 0.26], [0.27, 0.13, 0.5], [0.36, 0.28, 0.68], [0.41, 0.42, 0.78]];
  /** fade: the length over which a free end runs out, at the start and at the end of the line. */
  function gap(view: View, line: P[], pick: (t: Tri) => boolean, { w = 0.0054, fade = [0, 0] } = {}) {
    const path = steps(line, 0.03).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-5), L = path.length - 1;
    const long = path.reduce<number[]>((o, q, i) => { o.push(i ? o[i - 1] + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0); return o; }, []);
    const width = long.map(l => w * Math.max(0.12, (fade[0] ? step(0, fade[0], l) : 1) * (fade[1] ? step(0, fade[1], long[L] - l) : 1)));
    // The width is true on the skin, so a slanted page gets a narrower line.
    const spot = (q: P) => on(view, q[0], q[1]), lines = [1, -1].map(s => path.map((q, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(L, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], h = spot(q), k = h && spot([q[0] + o[0] * 0.002, q[1] + o[1] * 0.002]), size = h && k ? Math.min(3, Math.max(1, Math.hypot(...add(k.p, h.p, -1)) / 0.002)) : 1;
      return [q[0] + o[0] * s * width[i] / 2 / size, q[1] + o[1] * s * width[i] / 2 / size];
    }));
    // At the middle line of the car both halves of a seam meet without a gap.
    const middle = (h: { p: number[]; n: number[] } | null) => (h && h.p[2] < 0.0006 ? { p: [h.p[0], h.p[1], 0], n: unit([h.n[0], h.n[1], 0]) } : h), rims = lines.map(l => l.map(q => middle(spot(q))));
    for (const l of lines) for (const [i, j] of [[0, 1], [L, L - 1]]) if ((spot(l[i])?.p[2] ?? 1) < 0.0006) l[i] = mix(l[i], l[j], -0.05);
    // Only the faces near the line take part.
    const xs = path.map(q => q[0]), ys = path.map(q => q[1]), low = [Math.min(...xs) - 0.02, Math.min(...ys) - 0.02], top = [Math.max(...xs) + 0.02, Math.max(...ys) + 0.02], mine: Tri[] = [], rest: Tri[] = [];
    for (const t of tris) { const q = t.m === 'paint' && pick(t) ? t.v.map(flatOn(view)) : null; (q && [0, 1].every(k => q.some(p => p[k] > low[k]) && q.some(p => p[k] < top[k])) ? mine : rest).push(t); }
    tris = mine;
    for (let i = 0; i < L; i++) cut([lines[0][i], lines[0][i + 1], lines[1][i + 1], lines[1][i]], flatOn(view), () => true, null);
    tris = rest.concat(tris);
    const rows = rims.map((r, s) => r.map((h, i) => {
      const o = rims[1 - s][i];
      if (!h || !o) return null;
      const c = unit(add(add(o.p, h.p, -1), h.n, -dot(add(o.p, h.p, -1), h.n)));
      return ROLL.map(([x, y, a]) => ({ p: add(add(h.p, c, x * width[i]), h.n, -y * width[i]), n: unit(add(h.n.map(v => v * Math.cos(a * Math.PI / 2)), c, Math.sin(a * Math.PI / 2))) }));
    }));
    type Spot = { p: number[]; n: number[] };
    const put = (q: Spot[], m: Coat, n: number[][]) => { const f = cross(add(q[1].p, q[0].p, -1), add(q[2].p, q[0].p, -1)), o = dot(f, q[0].n) > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]; face(q[o[0]].p, q[o[1]].p, q[o[2]].p, q[o[3]].p, m, extra, o.map(k => n[k])); };
    // Little sky reaches the foot of a seam, so it mirrors the ground.
    const under = [0, 1, 2, 3].map(() => [0, -1, 0]), foot = ROLL.length - 1;
    for (let i = 0; i < L; i++) {
      for (const r of rows) { const a = r[i], b = r[i + 1]; if (a && b) for (let k = 0; k < foot; k++) { const q = [a[k], b[k], b[k + 1], a[k + 1]]; put(q, 'paint', q.map(v => v.n)); } }
      const [a, b, c, d] = [rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]], n = rims[0][i]?.n;
      if (a && b && c && d && n) put([a, b, c, d].map(q => ({ p: q[foot].p, n })), 'dark', under);
    }
  }
  const DOOR = (t: Tri) => t.v[0].n[2] > 0.25 && t.v[0].p[2] > 0.6;
  gap('side', trace([[0.727, 0.886], [0.738, 0.866], [0.77, 0.79], [0.798, 0.66], [0.8, 0.45], [0.785, 0.35], [0.76, 0.275]], 5), DOOR);
  // The wing ends at the pillar: a short seam from the corner of the door to the corner of the windscreen.
  gap('side', [[0.728, 0.8885], [0.7345, 0.903], [0.741, 0.917]], t => t.v[0].p[2] > 0.6, { w: 0.0038 });
  gap('side', trace([[-0.283, 0.918], [-0.262, 0.78], [-0.246, 0.62], [-0.246, 0.4], [-0.26, 0.271]], 5), DOOR);
  gap('side', trace([[-1.212, 0.934], [-1.235, 0.83], [-1.235, 0.74], [-1.21, 0.685], [-1.1, 0.632], [-0.975, 0.51], [-0.93, 0.38], [-0.925, 0.27]], 5), DOOR);
  const seamAt = (points: P[]) => points.map(([x, y]) => [sOf(x), y]);
  gap('wall', trace(seamAt([[1.7, 0.586], [1.6, 0.59], [1.51, 0.598]]), 3), DOOR, { w: 0.0046 });
  gap('wall', [...trace(seamAt([[-1.5, 0.617], [-1.56, 0.632], [-1.8, 0.634], [-2.02, 0.636]]), 3), [fromRear(0.6, 0.64), 0.638], [TOTAL - 0.0003, 0.64]], t => t.v[0].p[0] < -1.4, { w: 0.0046 });
  // The painted panel of the grille meets the bumper in a seam that turns up to each lamp.
  const panelSeam = trace([[0.0003, 0.5585], [fromFront(0.1, 0.5587), 0.5587], [fromFront(0.2, 0.5595), 0.5595], [fromFront(0.275, 0.5615), 0.5615], [fromFront(0.306, 0.565), 0.565], [fromFront(0.324, 0.5705), 0.5705], [fromFront(0.333, 0.578), 0.578]], 4);
  gap('wall', panelSeam, t => t.v[0].p[0] > 1.9, { w: 0.0046 });
  // This seam lies in a hollow, so a black strip fills it.
  ribbon('wall', [[0, 0.5585], ...panelSeam.slice(1)], 0.0027, 'tyre', { off: 0.0006 });
  // The hood ends just over the grille and along the top of the lamp. There the gap turns up between hood and wing, and sweeps back to the windscreen.
  const hoodOf = (p: P) => onPage('hood', p);
  const lip = trace([[0, 0.683], [fromFront(0.2, 0.682), 0.682], [fromFront(0.31, 0.68), 0.68], ...[60, 110, 180, 250, 320, 372].map(u => lampAt([u, LENS_TOP(u) + 6]))], 4).map(([s, y]) => wallPoint(s, y).p), last2 = lip[lip.length - 1];
  const sweep = Array.from({ length: 16 }, (_, i) => { const u = ((i + 1) / 16) ** 1.25, x = last2[0] + (0.85 - last2[0]) * u, z = last2[2] + (0.712 - last2[2]) * (1 - (1 - u) ** 2); return on('top', x, z)!.p; });
  gap('hood', trace([...lip.filter((_, i) => i % 2 === 0 || i === lip.length - 1).map(hoodOf), null, hoodOf(last2), ...sweep.map(hoodOf)], 2), t => t.v[0].p[0] > 0.7 && t.v[0].n[1] > 0.1, { fade: [0, 0.22] });
  // The rear wing ends in a short seam under the outer corner of the lamp.
  gap('wall', [[sOf(-1.955), 0.7], [sOf(-1.953), 0.641]], t => t.v[0].p[0] < -1.8, { w: 0.0042 });
  // The gap of the boot lid runs up beside the plate, past the lamps, over the edge and forward to the rear window.
  const bootOf = (p: P) => onPage('boot', p), up = [[0.57, 0.656], [0.577, 0.708]].map(([z, y]) => on('rear', z, y)!.p), over2 = [...[[0.606, 0.9265], [0.6095, 0.95], [0.613, 0.975]].map(([z, y]) => on('rear', z, y)!.p), ...[[-2.083, 0.62], [-2.02, 0.628], [-1.95, 0.6365], [-1.86, 0.647], [-1.8, 0.65], [-1.75, 0.642], [-1.722, 0.626]].map(([x, z]) => on('top', x, z)!.p)];
  gap('boot', up.map(bootOf), REAR, { fade: [0.03, 0] }); gap('boot', trace(over2.map(bootOf), 4), t => t.v[0].p[0] < -1.5);
  // The sunroof: a glass panel in the front half of the roof, tilted up at its rear edge.
  const ROOF = trace([[0.008, 0], [0.004, 0.17], [-0.007, 0.3], [-0.023, 0.352], [-0.06, 0.376], [-0.13, 0.381], [-0.31, 0.381], [-0.382, 0.374], [-0.412, 0.345], [-0.419, 0.28], [-0.421, 0.14], [-0.421, 0]], 4), roofAt = (px: number, z: number, up = 0) => { const h = on('top', px, Math.abs(z))!; return [px, h.p[1] + up, z]; };
  const hole7 = [[ROOF[0][0], -0.03], ...ROOF.map(([a, b]) => [a, b]), [ROOF[ROOF.length - 1][0], -0.03]];
  cut(hole7, flatOn('top'), t => t.v.every(v => v.p[1] > 1.2), null);
  {
    // The lining has the same hole, so daylight comes in through the tinted panel.
    const outer7 = tris;
    tris = ceiling;
    cut(hole7, flatOn('top'), () => true, null);
    extra.push(...tris);
    tris = outer7;
  }
  const pane7 = [...ROOF, ...ROOF.slice(1, -1).reverse().map(([a, b]) => [a, -b])], middle7 = [-0.207, 0], shrink = (by: number) => pane7.map(([a, b]) => { const l = Math.hypot(a - middle7[0], b); return [middle7[0] + (a - middle7[0]) * (1 - by / l), b * (1 - by / l)]; });
  const UP: P = [0, 1, 0], lift = (px: number) => 0.0375 * Math.max(0, (0.004 - px) / 0.425), panel = shrink(0.0055), away = (l: number[][]) => (i: number) => [l[i][0] - middle7[0], 0, l[i][1]];
  whole7(() => {
    // A black gutter lies in the hole.
    extra.push(...sheet(pane7.map(([a, b], i) => [roofAt(a, b), roofAt(a, b, -0.004), [...roofAt(panel[i][0], panel[i][1], -0.028)]]), 'dark', i => away(pane7)(i).map(v => -v), { shut: true, g: 7 }));
    // The panel is 5 mm thick, with a round edge and a rubber seal under it.
    const top = shrink(0.0075);
    for (const t of plate(top.map(([a, b]) => [a * 1000, b * 1000]), [45, 45], (u, v) => roofAt(u / 1000, v / 1000, 0.0012 + lift(u / 1000)), 'roof', UP)) extra.push({ ...t, g: 7 });
    extra.push(...sheet(top.map((q, i) => [roofAt(q[0], q[1], 0.0012 + lift(q[0])), roofAt(panel[i][0], panel[i][1], -0.0006 + lift(q[0])), roofAt(panel[i][0], panel[i][1], -0.012 + lift(q[0])), roofAt(q[0] * 0.97 + middle7[0] * 0.03, q[1] * 0.97, -0.014 + lift(q[0]))]), 'dark', away(panel), { shut: true, g: 7 }));
  });
  // The gutters of the roof.
  ribbon('top', trace([[0.137, 0.484], [0.09, 0.481], [0, 0.465], [-0.13, 0.45], [-0.3, 0.441], [-0.7, 0.44], [-0.88, 0.436], [-1.048, 0.432]], 6), 0.0085, 'dark');

  // The bright line round the side glass, the rub strips, and the bar of the grille.
  // Two strips meet in a point at the front corner. Each runs a little past it, so no gap shows.
  const tip7 = frame.reduce((best, p, i) => (p[0] > frame[best][0] ? i : best), 0), past7 = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return add(b, add(b, a, -1), 0.003 / l); };
  extra.push(...rail(along('side', [...frame.slice(0, tip7 + 1), past7(frame[tip7 - 1], frame[tip7])], 0.001), round(0.0105, 0.0055), 'bright', { size: i => (i > tip7 ? 0.35 : 1) }), ...rail(along('side', [past7(frame[tip7 + 1], frame[tip7]), ...frame.slice(tip7)], 0.0006), round(0.0105, 0.0055), 'bright', { size: i => (i ? 1 : 0.35) }));
  for (const [a, b] of [[0.928, 0.806], [0.787, -0.238], [-0.254, -0.932]]) {
    ribbon('side', [[a + 0.003, 0.514], [b - 0.003, 0.514]], 0.05, 'dark', { off: 0.001 });
    const bar = along('side', steps([[a, 0.515], [a - 0.004, 0.515], [a - 0.012, 0.515], [b + 0.012, 0.515], [b + 0.004, 0.515], [b, 0.515]], 0.09)), last = bar.length - 1;
    extra.push(...rail(bar, [[-0.021, 0], [-0.0205, 0.006], [-0.017, 0.0105], [-0.009, 0.0125], [0.009, 0.0125], [0.017, 0.0105], [0.0205, 0.006], [0.021, 0]], 'paint', { size: i => [0.7, 0.92, 1][Math.min(i, last - i, 2)] }));
  }
  // The washer jets on the bonnet.
  extra.push(...solid(new SphereGeometry(0.009, 10, 6).scale(1.3, 0.7, 1).translate(1.09, 0.9135, 0.26), 'dark'));
  // The door handles: a paddle across an oval hollow.
  for (const [x, y] of [[-0.098, 0.777], [-1.066, 0.798]]) {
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

  const half2 = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  // Mirrors: a deep, square cap with round corners. Its back is open for the glass.
  {
    // The outline of the back, from the outer end round over the top: across, then height.
    const key7: P[] = [[1.006, 0.98], [1.002, 1.012], [0.985, 1.034], [0.95, 1.045], [0.9, 1.05], [0.855, 1.05], [0.828, 1.041], [0.808, 1.018], [0.79, 0.985], [0.775, 0.952], [0.784, 0.933], [0.82, 0.924], [0.88, 0.922], [0.94, 0.923], [0.98, 0.93], [0.999, 0.95]], M = key7.length, R = 4;
    const ring7 = Array.from({ length: M * R }, (_, i) => { const k = Math.floor(i / R), t = i % R / R, [a, b, c, d] = [-1, 0, 1, 2].map(o => key7[(k + o + M) % M]); return [0, 1].map(e => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)); });
    const heart = [0.897, 0.985], apex = [0.878, 0.978];
    /** A ring of the mirror: its size against the back, and how far it lies ahead of the back. The back turns to the driver a little. */
    const hoop7 = (size: number, ahead: number, slide = 0) => ring7.map(([z, y]) => { const a = heart[0] + (z - heart[0]) * size, b = heart[1] + (y - heart[1]) * size; return [0.47 + ahead - 0.14 * (a - heart[0]), b + (apex[1] - heart[1]) * slide, a + (apex[0] - heart[0]) * slide]; });
    const net = (rings: number[][][], m: Coat, toward: (i: number, j: number) => P) => extra.push(...sheet(ring7.map((_, i) => rings.map(r => r[i])), m, toward, { shut: true }));
    const outward = (i: number): P => [0.2, ring7[i][1] - heart[1], ring7[i][0] - heart[0]];
    const cap = [1, 0.998, 0.992, 0.98, 0.96, 0.925, 0.88, 0.81, 0.72, 0.6, 0.45, 0.3, 0.15, 0.05, 0].map(k => { const f = (1 - k ** 3.2) ** 0.42; return hoop7(k, 0.098 * f, f); });
    net([hoop7(0.955, 0.0005), hoop7(0.97, -0.0022), hoop7(0.99, -0.0015), ...cap], 'paint', outward);
    net([hoop7(0.955, 0.0005), hoop7(0.945, 0.007), hoop7(0.925, 0.0075)], 'dark', () => [-1, 0, 0]);
    // The glass is one gentle dome, so its mirror image is clean.
    extra.push(...sheet(ring7.map((_, i) => [hoop7(0.925, 0.0072)[i], hoop7(0, 0.0072)[i]]), 'chrome', () => [-1, 0, 0], { shut: true }).map((t): Tri => ({ ...t, v: t.v.map(v => ({ ...v, n: unit([-1, (v.p[1] - heart[1]) * 0.5, (v.p[2] - heart[0]) * 0.5 - 0.14]) })) as [V, V, V] })));
    // A short black neck joins it to a low painted foot on the corner of the window.
    const out7 = on('side', 0.54, 0.95)!.p[2], neck = ([[-0.004, 0.05, 0.034, 0.545, 0.946], [0.003, 0.0485, 0.033, 0.545, 0.946], [0.0075, 0.045, 0.031, 0.544, 0.946], [0.0095, 0.04, 0.027, 0.543, 0.947], [0.0095, 0.02, 0.012, 0.543, 0.947]] as const).map(([o, a, b, x, y]) => Array.from({ length: 28 }, (_, i) => { const t = i / 14 * Math.PI, px = x + a * half2(Math.cos(t), 0.85), py = y + b * half2(Math.sin(t), 0.85); return [px, py, on('side', px, py)!.p[2] + o]; }));
    const tube7 = (rings: number[][][], m: Coat) => extra.push(...sheet(Array.from({ length: 28 }, (_, i) => rings.map(r => r[i])), m, i => [Math.cos(i / 14 * Math.PI), Math.sin(i / 14 * Math.PI), 0], { shut: true }));
    tube7(neck, 'paint');
    tube7([[-0.004, 0.034, 0.023], [0.02, 0.032, 0.0215], [0.12, 0.028, 0.019]].map(([o, a, b]) => Array.from({ length: 28 }, (_, i) => { const t = i / 14 * Math.PI; return [0.538 + a * half2(Math.cos(t), 0.85), 0.949 + b * half2(Math.sin(t), 0.85), out7 + o]; })), 'dark');
  }

  // The cabin: a tub, a dash, doors, seats and a shelf.
  const boxes: [number, number, number, number, number, number, Coat][] = [[1.9, 0.02, 1.4, -0.3, 0.42, 0, 'dark'], [0.62, 0.02, 1.24, -1.5, 0.93, 0, 0x4b4841], [1.6, 0.43, 0.03, -0.13, 0.66, 0.71, LINING], [0.62, 0.035, 0.05, 0.12, 0.76, 0.68, 0x4b4841], [0.62, 0.035, 0.05, -0.72, 0.76, 0.68, 0x4b4841], [0.6, 0.2, 0.2, 0.1, 0.5, 0, 0x4b4841]];
  for (const [a, b, c, x, y, z, m] of boxes) extra.push(...solid(new BoxGeometry(a, b, c).translate(x, y, z), m, z === 0));
  // A black wall under the rear window hides the inside of the boot.
  extra.push(...sheet(Array.from({ length: 9 }, (_, i) => { const z = i * 0.08; return [[-1.79, on('top', -1.79, z)!.p[1] - 0.012, z], [-1.79, 0.5, z]]; }), 'dark', [1, 0, 0]));
  /** An outline in the side view, given a width and soft edges. */
  const block = (points: (P | null)[], z: number, w: number, m: Coat, soft = 0.035, holes: P[][] = []) => {
    const outline = new Shape(trace(points, 4).map(([x, y]) => new Vector2(x, y)));
    for (const h of holes) outline.holes.push(new Shape(trace(h, 4).map(([x, y]) => new Vector2(x, y))));
    const g = new ExtrudeGeometry(outline, { depth: w - 2 * soft, bevelEnabled: true, bevelThickness: soft, bevelSize: soft * 0.6, bevelOffset: -soft * 0.6, bevelSegments: 3 });
    return smooth(solid(g.translate(0, 0, z - w / 2 + soft), m, z === 0), 0.6);
  };
  extra.push(...block([[0.86, 0.6], [0.86, 0.845], [0.76, 0.88], [0.6, 0.895], [0.5, 0.85], [0.46, 0.76], [0.52, 0.62]], 0, 1.32, 0x4b4841, 0.03));
  extra.push(...block([[0.62, 0.88], [0.56, 0.93], [0.47, 0.935], [0.43, 0.9], [0.46, 0.84]], -0.36, 0.36, 0x4b4841, 0.04).map(t => ({ ...t, g: 7 })));
  extra.push(...block([[0.32, 0.56], [0.33, 0.66], [0.2, 0.71], [-0.02, 0.68], [-0.14, 0.7], [-0.17, 0.56]], 0.36, 0.5, SEAT), ...block([[-0.09, 0.62], [-0.1, 0.76], [-0.17, 0.95], [-0.215, 1.09], [-0.26, 1.11], [-0.305, 1.08], [-0.29, 0.9], [-0.23, 0.62]], 0.36, 0.48, SEAT, 0.05));
  extra.push(...block([[-0.21, 1.14], [-0.2, 1.2], [-0.215, 1.255], [-0.26, 1.265], [-0.295, 1.22], [-0.285, 1.14]], 0.36, 0.27, SEAT, 0.035));
  for (const z of [0.31, 0.41]) extra.push(...solid(new CylinderGeometry(0.006, 0.006, 0.1, 8).rotateZ(0.15).translate(-0.25, 1.12, z), 'steel'));
  extra.push(...block([[-0.46, 0.56], [-0.48, 0.67], [-0.62, 0.7], [-0.86, 0.68], [-0.95, 0.58]], 0, 1.3, SEAT), ...block([[-0.84, 0.64], [-0.96, 0.9], [-1.04, 1.03], [-1.1, 1.05], [-1.15, 1.02], [-1.12, 0.85], [-0.98, 0.6]], 0, 1.3, SEAT, 0.05), ...block([[-1.06, 1.03], [-1.07, 1.1], [-1.11, 1.125], [-1.155, 1.1], [-1.15, 1.03]], 0.36, 0.25, SEAT, 0.03));
  // The driver sits on the left. The wipers rest to one side. So these parts have no mirror image.
  const wheelAt = (g: BufferGeometry) => solid(g.rotateY(Math.PI / 2).rotateZ(0.4).translate(0.37, 0.935, -0.36), 'dark', true);
  const single: Tri[] = [...wheelAt(new TorusGeometry(0.182, 0.0145, 12, 48)), ...wheelAt(new CylinderGeometry(0.055, 0.065, 0.045, 24).rotateX(Math.PI / 2)), ...wheelAt(new BoxGeometry(0.35, 0.034, 0.016)), ...wheelAt(new BoxGeometry(0.03, 0.16, 0.014).translate(0, -0.09, 0)), ...solid(new BoxGeometry(0.02, 0.055, 0.23).rotateZ(-0.2).translate(0.115, 1.245, 0), 'dark', true), ...solid(new BoxGeometry(0.002, 0.045, 0.215).rotateZ(-0.2).translate(0.104, 1.243, 0), 'chrome', true)];
  // The exhaust: a flat oval box across the car, and a thin pipe that ends under a notch of the bumper.
  const OLD = 0x4a4642, PIPE = 0x65605a, tubePath = trace([[-1.8, 0.27, 0.3], [-1.85, 0.268, 0.365], [-1.93, 0.262, 0.388], [-2.05, 0.256, 0.39], [-2.17, 0.254, 0.39], [-2.268, 0.254, 0.39]], 4);
  const hoop = (c: P, way3: P, r: number) => { const a = unit(cross(way3, [0, 1, 0])), b = cross(a, way3); return Array.from({ length: 24 }, (_, k) => { const t = k / 12 * Math.PI; return add(add(c, a, r * Math.cos(t)), b, r * Math.sin(t)); }); };
  const rings3 = tubePath.map((c, k) => hoop(c, unit(add(tubePath[Math.min(tubePath.length - 1, k + 1)], tubePath[Math.max(0, k - 1)], -1)), 0.0215)), last3 = tubePath[tubePath.length - 1], BACK3: P = [-1, 0, 0];
  const around3 = (list: number[][][], m: Coat, toward: (k: number, h: number) => P) => single.push(...sheet(Array.from({ length: 24 }, (_, k) => list.map(l => l[k])), m, toward, { shut: true, g: 7 }));
  around3(rings3, PIPE, (k, h) => add(rings3[h][k], tubePath[h], -1));
  // The rim of the pipe is round, and its inside is black with soot.
  around3([[0, 0.0215], [0.002, 0.0208], [0.0026, 0.0197], [0.002, 0.0188], [0, 0.0184]].map(([x, r]) => hoop(add(last3, BACK3, x), BACK3, r)), 'steel', () => BACK3);
  around3([[0, 0.0184], [-0.09, 0.0184], [-0.09, 0.0002]].map(([x, r]) => hoop(add(last3, BACK3, x), BACK3, r)), 'dark', (k, h) => (h ? BACK3 : add(last3, hoop(last3, BACK3, 1)[k], -1)));
  const box3 = [[-0.262, 0.02], [-0.258, 0.75], [-0.246, 0.93], [-0.225, 1], [0.225, 1], [0.246, 0.93], [0.258, 0.75], [0.262, 0.02]].map(([z, k]) => Array.from({ length: 24 }, (_, h) => { const t = h / 12 * Math.PI; return [-1.76 + 0.115 * k * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.75, 0.278 + 0.062 * k * Math.sin(t), 0.06 + z]; }));
  around3(box3, OLD, (k, h) => [Math.cos(k / 12 * Math.PI), Math.sin(k / 12 * Math.PI), h < 2 ? -1 : h > 5 ? 1 : 0]);
  const half = tris;
  // A wiper: a blade on the glass, and an arm that holds its middle.
  const wiper = (a: P, b: P, foot: P) => {
    const spot3 = (q: P, off: number) => { const h = skinAt('front', q[0], q[1]); return { p: add(h.p, h.n, off), n: h.n }; }, mid3 = mix(a, b, 0.5);
    single.push(...rail(Array.from({ length: 13 }, (_, i) => { const t = i / 12, q = mix(a, b, t); return spot3([q[0], q[1] + 0.008 * Math.sin(Math.PI * t)], 0.006); }), [[-0.004, -0.005], [-0.004, 0.004], [0.004, 0.004], [0.004, -0.005]], 'dark', { g: 7 }));
    single.push(...rail(Array.from({ length: 9 }, (_, i) => spot3(mix(foot, mid3, i / 8), 0.006 + 0.014 * Math.sin(Math.PI * (0.2 + 0.7 * i / 8)))), round(0.013, 0.007, 5), 'dark', { g: 7, size: i => 1 - 0.45 * i / 8 }));
  };
  skin = half.filter(t => t.g === 1);
  wiper([0.66, 0.93], [0.06, 0.936], [0.0, 0.912]); wiper([-0.02, 0.932], [-0.6, 0.938], [-0.64, 0.914]);
  // The fuel flap is on the left only: it goes in after the mirror image.
  skin = half.filter(FLANK);
  const flap: Tri[] = [];
  ribbon('side', trace([[-1.42, 0.888], [-1.548, 0.889], [-1.578, 0.86], [-1.584, 0.762], [-1.56, 0.733], [-1.45, 0.731], [-1.418, 0.758], [-1.405, 0.86], [-1.42, 0.888]], 5), 0.0022, 'dark', { list: flap, shut: true });
  // Plates and the floor.
  single.push(...solid(new BoxGeometry(0.008, 0.152, 0.305).translate(2.19, 0.43, 0), 'plate', true), ...solid(new BoxGeometry(0.008, 0.152, 0.305).translate(-2.181, 0.768, 0), 'plate', true), ...solid(new BoxGeometry(3.7, 0.02, 1).translate(-0.05, 0.28, 0), 'dark', true));

  // The mirror image, then one geometry for each coat.
  const flip = (t: Tri): Tri => ({ ...t, v: [2, 1, 0].map(k => { const { p, n, u } = t.v[k]; return { p: [p[0], p[1], -p[2]], n: [n[0], n[1], -n[2]], u }; }) as [V, V, V] });
  // A round notch in the edge of the rear bumper clears the pipe. It is on the right only, so it goes in after the mirror image.
  skin = bare;
  const notch = Array.from({ length: 17 }, (_, k) => { const t = k / 16 * Math.PI; return [0.39 + 0.043 * Math.cos(t), 0.286 + 0.036 * Math.sin(t)]; }), brim = notch.flatMap(([z, y]) => on('rear', z, y) ?? []);
  single.push(...sheet(brim.map(q => [q.p, add(q.p, [0.004, 0, 0]), add(q.p, [0.03, 0, 0])]), 'dark', k => [0, 0.27 - brim[k].p[1], 0.39 - brim[k].p[2]], { g: 7 }));
  const right = [...tris, ...extra.filter(t => t.g !== 7)];
  tris = [...right, ...right.map(flip)];
  cut([[0.347, 0.1], [0.433, 0.1], ...notch], zy, t => t.m === 'paint' && t.v.every(v => v.p[0] < -2.02 && v.p[1] < 0.42 && v.p[2] > 0.2), null);
  return pack([...tris, ...extra.filter(t => t.g === 7), ...single, ...flap.map(flip)]);
}
