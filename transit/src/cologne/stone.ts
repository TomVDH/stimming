// Gothic parts as flat faces: walls, bars, pointed windows, gables, pinnacles and arches that prop a wall. Pure: no three.js here.
// y is the height. A frame stands on a wall: s runs along it, d out of it. Every face shows its front to the outside.
export type V3 = [x: number, y: number, z: number];
export type Quad = V3[];
/** The stones: walls, lead roofs, and the dark glass. */
export type Stone = 'wall' | 'steel' | 'black' | 'pale';
export type Heap = Record<Stone, Quad[]>;
export const heap = (): Heap => ({ wall: [], steel: [], black: [], pale: [] });
/** A roof's face, turned so that its front shows to the sky. */
export function skyward(q: Quad): Quad {
  const [a, b, c] = q, up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  return up < 0 ? [...q].reverse() : q;
}
/** The triangles in a heap. */
export const count = (h: Heap) => Object.values(h).flat().reduce((n, q) => n + q.length - 2, 0);

/** A frame on a wall. at gives the point s along, y up and d out. */
export interface Frame { at: (s: number, y: number, d: number) => V3 }
/** The frame of a wall whose middle is x, z and whose outside looks along n. */
export function frame(x: number, z: number, n: readonly [number, number], up = 0): Frame {
  const l = Math.hypot(n[0], n[1]), a = n[0] / l, b = n[1] / l;
  return { at: (s, y, d) => [x + b * s + a * d, y + up, z - a * s + b * d] };
}
/** The same frame, moved along and out. */
export const shift = (f: Frame, s0: number, d0 = 0): Frame => ({ at: (s, y, d) => f.at(s + s0, y, d + d0) });

type P2 = [s: number, y: number];
/** A flat shape without dents that stands out of a wall from d0 to d1. Its points run against the clock. It has no back. */
export function slab(out: Quad[], f: Frame, line: readonly P2[], d0: number, d1: number) {
  out.push(line.map(([s, y]) => f.at(s, y, d1)));
  line.forEach((a, i) => { const b = line[(i + 1) % line.length]; out.push([f.at(...a, d1), f.at(...a, d0), f.at(...b, d0), f.at(...b, d1)]); });
}
export const rect = (s0: number, s1: number, y0: number, y1: number): P2[] => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
/** A bar along a line on a wall, w wide. */
export function stroke(out: Quad[], f: Frame, line: readonly P2[], w: number, d0: number, d1: number, open = false) {
  line.slice(1).forEach((b, i) => {
    const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l * w / 2, v = (b[1] - a[1]) / l * w / 2;
    const p: P2 = [a[0] + v, a[1] - u], q: P2 = [b[0] + v, b[1] - u], r: P2 = [b[0] - v, b[1] + u], s: P2 = [a[0] - v, a[1] + u];
    out.push([p, q, r, s].map(k => f.at(...k, d1)), [f.at(...p, d1), f.at(...p, d0), f.at(...q, d0), f.at(...q, d1)], [f.at(...r, d1), f.at(...r, d0), f.at(...s, d0), f.at(...s, d1)]);
    // Open work shows its back too.
    if (open) out.push([s, r, q, p].map(k => f.at(...k, d0)));
  });
}
/** A free bar between two points, with four sides. Its half widths are r0 and r1. */
export function rod(out: Quad[], a: V3, b: V3, r0: number, r1 = r0) {
  const d = b.map((v, i) => v - a[i]), flat = Math.hypot(d[0], d[2]), long = Math.hypot(...d), u = flat > 1e-3 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0];
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]].map(k => k / long);
  const ring = (p: V3, r: number) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([m, n]) => p.map((k, i) => k + (u[i] * m + v[i] * n) * r) as V3), p = ring(a, r0), q = ring(b, r1);
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; out.push([p[i], p[k], q[k], q[i]]); }
}
/** The corners of a regular shape round x, z. r reaches to a side. They run so that a wall over them shows outside. */
export const ring = (x: number, z: number, r: number, n: number, turn = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const t = turn + (i + 0.5) * Math.PI * 2 / n, k = r / Math.cos(Math.PI / n); return [x + Math.sin(t) * k, z + Math.cos(t) * k]; });
/** Walls over a ring of corners, from y0 to y1, with a lid when lid is true. */
export function shaft(out: Quad[], line: readonly [number, number][], y0: number, y1: number, lid = false) {
  line.forEach(([x, z], i) => { const [u, w] = line[(i + 1) % line.length]; out.push([[x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z]]); });
  if (lid) out.push(line.map(([x, z]): V3 => [x, y1, z]));
}
/** A point over a ring of corners. */
export function tip(out: Quad[], line: readonly [number, number][], y0: number, top: V3) {
  line.forEach(([x, z], i) => { const [u, w] = line[(i + 1) % line.length]; out.push([[x, y0, z], [u, y0, w], top]); });
}
/** A small knob: two pyramids on one square. */
export function knob(out: Quad[], [x, y, z]: V3, r: number) {
  const l = ring(x, z, r * 0.7, 4, Math.PI / 4);
  l.forEach(([a, b], i) => { const [c, d] = l[(i + 1) % 4]; out.push([[a, y, b], [c, y, d], [x, y + r, z]], [[c, y, d], [a, y, b], [x, y - r, z]]); });
}
/** A pinnacle: a square shaft, a point and a knob. hooks puts that many leaves on each edge of the point. */
export function pinnacle(out: Quad[], x: number, z: number, half: number, y0: number, y1: number, y2: number, turn = 0, hooks = 0) {
  const l = ring(x, z, half, 4, turn);
  shaft(out, l, y0, y1);
  const cap = ring(x, z, half * 1.18, 4, turn);
  tip(out, cap, y1, [x, y2, z]);
  out.push([...cap].reverse().map(([a, b]): V3 => [a, y1, b]));
  knob(out, [x, y2 - half * 0.2, z], half * 0.62);
  for (const [a, b] of hooks ? cap : []) for (let i = 1; i <= hooks; i++) { const t = i / (hooks + 1); hook(out, [a + (x - a) * t, y1 + (y2 - y1) * t, b + (z - b) * t], [a - x, b - z], half * 0.36); }
}
/** A leaf that bends out of an edge: three faces. */
export function hook(out: Quad[], [x, y, z]: V3, way: readonly [number, number], r: number) {
  const l = Math.hypot(...way), a = way[0] / l, b = way[1] / l, p: V3 = [x - b * r * 0.5, y - r * 0.5, z + a * r * 0.5], q: V3 = [x + b * r * 0.5, y - r * 0.5, z - a * r * 0.5], t: V3 = [x + a * r * 1.5, y + r * 0.55, z + b * r * 1.5], h: V3 = [x, y + r * 0.6, z];
  out.push([p, t, h], [t, q, h], [q, t, p]);
}
/** The line of a pointed arch, from the left foot over the point to the right foot. n is the steps of each half. */
export function pointed(s: number, y: number, w: number, n = 4): P2[] {
  const half = Array.from({ length: n + 1 }, (_, i): P2 => { const t = Math.PI / 3 * i / n; return [w - w * Math.cos(t) - w / 2, w * Math.sin(t)]; });
  return [...half, ...half.slice(0, -1).reverse().map(([a, b]): P2 => [-a, b])].map(([a, b]) => [s + a, y + b]);
}
/** The height of a pointed arch over its feet. */
export const rise = (w: number) => w * Math.sin(Math.PI / 3);
/** A tall window with a pointed head: a frame, upright bars, small arches and a ring in its head. glass closes it. */
export function windowAt(h: Heap, f: Frame, s: number, y: number, w: number, tall: number, lights: number, glass = true) {
  const top = y + tall - rise(w), arch = pointed(s, top, w), out = h.wall, wide = w / lights, r = w * (lights > 2 ? 0.2 : 0.17);
  if (glass) h.black.push([[s - w / 2, y] as P2, [s + w / 2, y] as P2, ...arch.slice(1).reverse()].map(p => f.at(...p, 0.06)));
  stroke(out, f, [[s - w / 2, y], ...arch, [s + w / 2, y]], 0.42, glass ? 0 : -0.35, 0.42, !glass);
  stroke(out, f, [[s - w / 2 - 0.2, y], [s + w / 2 + 0.2, y]], 0.45, 0, 0.6);
  for (let i = 1; i < lights; i++) stroke(out, f, [[s - w / 2 + wide * i, y], [s - w / 2 + wide * i, top + wide * 0.4]], lights > 2 && i * 2 !== lights ? 0.17 : 0.26, glass ? 0 : -0.15, 0.26, !glass);
  for (let i = 0; i < lights; i++) { const a = s - w / 2 + wide * i; stroke(out, f, [[a, top], [a + wide / 2, top + wide * 0.85], [a + wide, top]], 0.18, glass ? 0 : -0.12, 0.24, !glass); }
  stroke(out, f, Array.from({ length: 7 }, (_, i): P2 => [s + Math.cos(i * Math.PI / 3) * r, top + w * 0.44 + Math.sin(i * Math.PI / 3) * r]), 0.2, glass ? 0 : -0.12, 0.26, !glass);
}
/** A steep gable that stands before a wall, over a window or a door, with a flower on its point. open leaves out its field. */
export function gable(h: Heap, f: Frame, s: number, y: number, w: number, tall: number, hooks = 3, open = false) {
  const out = h.wall, a: P2 = [s - w / 2, y], b: P2 = [s + w / 2, y], c: P2 = [s, y + tall];
  if (!open) slab(out, f, [a, b, c], 0.1, 0.36);
  stroke(out, f, [a, c, b], 0.34, open ? 0.1 : 0.3, 0.68, open);
  if (!open && w > 4) stroke(out, f, Array.from({ length: 7 }, (_, i): P2 => [s + Math.cos(i * Math.PI / 3) * w * 0.13, y + tall * 0.27 + Math.sin(i * Math.PI / 3) * w * 0.13]), 0.16, 0.3, 0.52);
  const top = f.at(s, y + tall + w * 0.06, 0.45);
  knob(out, top, 0.2 + w * 0.045);
  rod(out, f.at(s, y + tall - 0.3, 0.45), [top[0], top[1] + 0.5 + w * 0.06, top[2]], 0.1);
  const u = f.at(1, 0, 0), v = f.at(0, 0, 0), side: [number, number] = [u[0] - v[0], u[2] - v[2]];
  for (const k of [-1, 1]) for (let i = 1; i <= hooks; i++) { const t = i / (hooks + 1); hook(out, f.at(s + k * w / 2 * (1 - t) + k * 0.12, y + tall * t + 0.15, 0.45), [side[0] * k, side[1] * k], 0.24 + w * 0.012); }
}
/** An arch that props a wall: from the pier p at y0 up to the wall q at y1. Its top runs straight, and its underside bends. */
export function flyer(out: Quad[], p: readonly [number, number], q: readonly [number, number], y0: number, y1: number, deep: number, thick = 0.7) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), f = frame(p[0], p[1], [-(q[1] - p[1]) / long, (q[0] - p[0]) / long]), N = 6, t = thick / 2;
  const top = (s: number) => y0 + (y1 - y0) * s / long, low = (s: number) => { const k = s / long; return y0 - deep + (y1 - 0.75 - y0 + deep) * Math.sin(k * Math.PI / 2) ** 0.8; };
  for (let i = 0; i < N; i++) {
    const a = long * i / N, b = long * (i + 1) / N, la = Math.min(low(a), top(a) - 0.6), lb = Math.min(low(b), top(b) - 0.6);
    out.push([f.at(a, la, t), f.at(b, lb, t), f.at(b, top(b), t), f.at(a, top(a), t)], [f.at(b, lb, -t), f.at(a, la, -t), f.at(a, top(a), -t), f.at(b, top(b), -t)], [f.at(a, la, -t), f.at(b, lb, -t), f.at(b, lb, t), f.at(a, la, t)]);
  }
  out.push([f.at(0, top(0), t + 0.12), f.at(long, top(long), t + 0.12), f.at(long, top(long), -t - 0.12), f.at(0, top(0), -t - 0.12)]);
}
/** A railing on a wall's top: a rail and small posts. */
export function railing(out: Quad[], f: Frame, s0: number, s1: number, y: number, step = 1.3) {
  stroke(out, f, [[s0, y + 1.05], [s1, y + 1.05]], 0.24, -0.12, 0.14, true);
  const n = Math.max(1, Math.round((s1 - s0) / step));
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; stroke(out, f, [[s, y], [s, y + 1]], 0.2, -0.08, 0.1, true); }
}
