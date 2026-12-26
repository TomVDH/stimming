// Lines and outlines on a map, in metres: x to the right, z to the viewer. No three.js here.
export type Point = [x: number, z: number];

/** A line that gives the point and the way at each distance from its start. */
export function path(line: readonly Point[]) {
  const far = [0];
  line.slice(1).forEach((p, i) => far.push(far[i] + Math.hypot(p[0] - line[i][0], p[1] - line[i][1])));
  const long = far[far.length - 1];
  function at(s: number) {
    const i = Math.max(1, far.findIndex((d, k) => k > 0 && d >= Math.min(s, long))), a = line[i - 1], b = line[i], t = (s - far[i - 1]) / (far[i] - far[i - 1]);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, turn: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  return { long, at };
}
/** The points beside a line, off metres to its right. */
export function beside(line: readonly Point[], off: number): Point[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], u: Point = [p[0] - a[0], p[1] - a[1]], v: Point = [b[0] - p[0], b[1] - p[1]];
    const n = [u, v].filter(q => Math.hypot(...q) > 1e-6).map(q => { const d = Math.hypot(...q); return [-q[1] / d, q[0] / d]; });
    const x = n.reduce((s, q) => s + q[0], 0) / n.length, z = n.reduce((s, q) => s + q[1], 0) / n.length, k = off / Math.max(0.3, x * x + z * z);
    return [p[0] + x * k, p[1] + z * k];
  });
}
/** Cuts a line into pieces no longer than step. */
export function fine(line: readonly Point[], step: number): Point[] {
  return line.flatMap((p, i) => {
    if (!i) return [p];
    const a = line[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / step));
    return Array.from({ length: n }, (_, k): Point => [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n]);
  });
}
/** The distance along a line that lies nearest to a point, and how near it is. */
export function nearest(line: readonly Point[], [x, z]: Point) {
  let best = { s: 0, d: Infinity }, from = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], u = b[0] - a[0], v = b[1] - a[1], long = Math.hypot(u, v);
    const t = long ? Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (long * long))) : 0, d = Math.hypot(a[0] + u * t - x, a[1] + v * t - z);
    if (d < best.d) best = { s: from + t * long, d };
    from += long;
  }
  return best;
}
/** True for a point inside an outline. */
export function within([x, z]: Point, line: readonly Point[]): boolean {
  let odd = false;
  line.forEach((b, i) => {
    const a = line[(i || line.length) - 1];
    if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd;
  });
  return odd;
}
/** Where an outline is solid along the line across it at x: pairs of z, from the back to the front. */
export function spans(line: readonly Point[], x: number): [number, number][] {
  const cuts = line.flatMap((b, i) => {
    const a = line[(i || line.length) - 1];
    return a[0] > x !== b[0] > x ? [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])] : [];
  }).sort((a, b) => a - b);
  return Array.from({ length: cuts.length >> 1 }, (_, i) => [cuts[2 * i], cuts[2 * i + 1]]);
}
