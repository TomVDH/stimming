// The headlamp of the compact sedan, behind its clear cover. The cover itself is a piece of the body's skin.
// u runs along the lamp from its inner end, v up, both in millimetres of the sheet. w is the depth in millimetres.
import { add, between, plate, rail, round, sheet, trace, unit } from './meshwork.js';
import type { P, Tri } from './meshwork.js';

const PALE = 0xe9eded, GLOW = 0xff8a10;
/** The lamp's outline, square-on. */
export const LENS_EDGE: (P | null)[] = [[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 133.5], [468, 131], [493, 123.5], [510, 110], [520, 91], [527, 64], [534, 25], null, [534, 24], [476, 19], [386, 11], [295, 6], [159, 1], [0, 0], null, [0, 1], [46, 98]];
/** Reads a line at a place. */
export const line = (points: readonly P[]) => (u: number) => { const i = points.findIndex(p => p[0] > u); return i < 0 ? points[points.length - 1][1] : i === 0 ? points[0][1] : between([points[i - 1][1], points[i][1]], (u - points[i - 1][0]) / (points[i][0] - points[i - 1][0])); };
/** The lamp's upper edge, for the gap of the bonnet above it. */
export const LENS_TOP = line(trace([[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 134], [476, 133], [501, 129], [534, 110]], 6));
/** The lamp's lower edge. */
export const FOOT = line(trace([[0, 0], [159, 1], [295, 6], [386, 11], [476, 19], [534, 24]], 6));

/** The parts behind the cover. at: a place in space. long: how much longer a unit of u is than one of v. */
export function headlamp(at: (u: number, v: number, w: number) => number[], long: number): Tri[] {
  const out: Tri[] = [], fit = (u: number, v: number, e = 0.5) => Math.min(LENS_TOP(u) - e, Math.max(FOOT(u) + e, v));
  const eye = unit(add(at(250, 62, 0), at(250, 62, 40), -1)), rim = trace(LENS_EDGE, 3);
  // A coarse chart of the lens tells which u stands at a place seen from straight ahead.
  const US = Array.from({ length: 19 }, (_, i) => 100 + i * 17.5), VS = [0, 35, 70, 105, 140], chart = US.map(u => VS.map(v => at(u, Math.min(LENS_TOP(u), v), 0)));
  const HUB = at(250, 62, 0), HEIGHT = (at(250, 100, 0)[1] - at(250, 30, 0)[1]) / 70;
  /** A point of a circle round the axis of the lamp, seen from straight ahead. The lamp's edges cut it off. */
  const disc = (r: number, a: number): [number, number] => {
    const z = HUB[2] + r * 0.772e-3 * Math.cos(a), high = 62 + r * 0.772e-3 * Math.sin(a) / HEIGHT, k = Math.min(3.999, Math.max(0, high / 35)), row = Math.floor(k), zs = chart.map(c => between([c[row][2], c[row + 1][2]], k - row));
    const i = Math.min(US.length - 2, Math.max(0, zs.findIndex(q => q > z) - 1)), u = US[i] + 17.5 * (z - zs[i]) / (zs[i + 1] - zs[i]);
    return [u, fit(u, high)];
  };
  // The housing: silver walls all round.
  const heart = at(260, 62, 20), rows = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);
  out.push(...sheet(rim.map(([u, v]) => [1, 9, 17].map(w => at(u, v, w))), 'bright', i => add(heart, at(rim[i][0], rim[i][1], 20), -1), { shut: true }));
  /** A smooth dish between two upright curves. deep: its depth at a share of the way across and up. */
  const dish = (a: P[], b: P[], n: number, m: Tri['m'], deep: (t: number, h: number) => number) => out.push(...sheet(a.map((p, i) => rows(n).map(t => { const u = p[0] + (b[i][0] - p[0]) * t, v = p[1] + (b[i][1] - p[1]) * t; return at(u, v, deep(t, i / (a.length - 1))); })), m, eye));
  /** The same number of points on a curve, evenly from its foot to its top. */
  const even = (l: P[], n: number): P[] => { const up = l[0][1] > l[l.length - 1][1] ? [...l].reverse() : l; return rows(n).map(t => { const j = t * (up.length - 1), i = Math.min(up.length - 2, Math.floor(j)); return [0, 1].map(k => up[i][k] + (up[i + 1][k] - up[i][k]) * (j - i)); }); };

  // The pale strip at the inner end. Its free edge rolls over into the inner dish.
  const slant = even(trace([[106, 105], [74, 84], [57, 58], [50, 28], [49, 1]], 6), 16), arc = Array.from({ length: 13 }, (_, i) => disc(114, Math.PI * (0.76 + 0.48 * i / 12)));
  out.push(...plate([[46, 98], ...[...slant].reverse(), [0, 0]], [30, 30], (u, v) => at(u, v, 5), 'beam', eye));
  out.push(...sheet(slant.map(([u, v]) => [[0, 5], [1.2, 5.6], [2, 7.5], [2.4, 13]].map(([x, w]) => at(u + x, v, w))), 'beam', eye));
  dish(slant.map(([u, v]) => [u + 2.4, v]), even(arc, 16), 14, 'beam', (t, h) => 13 + (24 * Math.sin(Math.PI * t ** 0.8) + 5 * t) * (0.5 + 0.5 * (1 - (2 * h - 1) ** 2)));

  // The bowl: a deep mirror with a wide rolled lip. The lamp's edges cut it off above and below.
  const turn = Array.from({ length: 64 }, (_, i) => i / 32 * Math.PI);
  out.push(...sheet(turn.map(a => [[114, 30], [114, 11], [113, 8.2], [110.5, 6.8], [106, 6.6], [102, 7.4], [99, 9.6], [97.5, 13]].map(([r, w]) => at(...disc(r, a), w))), 'beam', eye, { shut: true }));
  // The mirror points straight ahead. It is deepest on its axis, and its walls run forward to the lip.
  const lip = turn.map(a => at(...disc(97.5, a), 13)), AHEAD: P = [1, 0, 0], end = HUB[0] - 0.132;
  const mirror = (z: number, y: number) => end + (z * z + y * y) / 0.096;
  // The wall flows into the mirror in one curve, so no hard line crosses the bowl.
  out.push(...sheet(lip.map(q => [1, 0.992, 0.975, 0.95, 0.915, 0.87, 0.81, 0.73, 0.6, 0.45, 0.28, 0.06].map(t => {
    const y = (q[1] - HUB[1]) * t, z = (q[2] - HUB[2]) * t, wall = Math.max(0, (t - 0.72) / 0.28) ** 3.2;
    return [mirror(z, y) + (q[0] - mirror(q[2] - HUB[2], q[1] - HUB[1])) * wall, HUB[1] + y, HUB[2] + z];
  })), 'beam', AHEAD, { shut: true }));
  // The bulb stands on the axis in a silver collar, and points straight ahead.
  const lathe = (l: P[], m: Tri['m']) => out.push(...sheet(turn.filter((_, i) => i % 2 === 0).map(a => l.map(([r, x]) => [end + x / 1000, HUB[1] + r / 1000 * Math.sin(a), HUB[2] + r / 1000 * Math.cos(a)])), m, AHEAD, { shut: true }));
  lathe([[25, 2], [24.4, 30], [23.4, 32.5], [22, 33.5], [20.6, 32.5], [19.6, 30], [16, 14], [9, 8], [0.4, 8]], 'beam');
  lathe([[7.5, 8], [7.5, 28], [6.7, 33], [4.4, 36], [0.4, 37]], 'bright');

  // From the bowl to the amber lamp: a silver panel that sinks and rises again.
  const right = Array.from({ length: 13 }, (_, i) => disc(114, Math.PI * (0.24 - 0.48 * i / 12))), post = [[398, FOOT(398) + 0.5], [398, LENS_TOP(398) - 0.5]];
  dish(even(right, 12), even(post, 12), 12, 'beam', (t, h) => 9 + 15 * Math.sin(Math.PI * t ** 0.65) * (0.6 + 0.4 * (1 - (2 * h - 1) ** 2)));
  // The amber lamp sits in a pale frame. Its cover is smooth. Behind it, one part has wide ribs and the other fine prisms.
  const outer = unit(add(at(462, 70, 0), at(462, 70, 40), -1));
  const amber = trace([[407, 124], [452, 123.5], [480, 118.5], [496, 109], [506, 93], [513, 70], [518, 46], [517, 35], [510, 29], [454, 22], [406, 18], [401, 21], [399, 29], [399, 70], [400, 118], [407, 124]], 3), SPLIT = 444;
  // The frame is open in the middle, for the parking light.
  const area = (l: P[]) => l.reduce((t, a, i) => { const b = l[(i + 1) % l.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0), edge: P[] = [[398, FOOT(398)], [398, LENS_TOP(398)], ...rim.filter(q => q[0] > 400)], open = amber.slice(0, -1), hole = area(open) * area(edge) > 0 ? [open[0], ...open.slice(1).reverse()] : open;
  const near = edge.reduce((k, q, i) => (Math.hypot(q[0] - hole[0][0], q[1] - hole[0][1]) < Math.hypot(edge[k][0] - hole[0][0], edge[k][1] - hole[0][1]) ? i : k), 0);
  out.push(...plate([...edge.slice(0, near + 1), ...hole, hole[0], ...edge.slice(near)], [16, 30], (u, v) => at(u, v, 9), PALE, outer));
  // The parking light: a small bulb in a round hollow behind the amber cover.
  const PARK = [454, 73], hollow = (u: number, v: number) => 24 * Math.max(0, 1 - ((u - PARK[0]) * long / 37) ** 2 - ((v - PARK[1]) / 37) ** 2) ** 1.5;
  const glass = turn.filter((_, i) => i % 4 === 0).map(a => [[0.3, 8], [3.6, 9], [6.4, 12], [7.4, 16.5], [6.4, 21], [4.4, 25], [4.4, 33]].map(([r, w]) => at(PARK[0] + r * Math.cos(a) / long, PARK[1] + r * Math.sin(a), w)));
  out.push(...sheet(glass, 0xffc36a, outer, { shut: true }));
  const half = (s: number): P[] => amber.flatMap((q, i) => { const b = amber[(i + 1) % amber.length], a = [q].filter(p => (p[0] - SPLIT) * s >= 0); return (q[0] - SPLIT) * (b[0] - SPLIT) < 0 ? [...a, [SPLIT, q[1] + (b[1] - q[1]) * (SPLIT - q[0]) / (b[0] - q[0])]] : a; });
  // A plain orange back closes the hair-thin gaps between the ribs.
  out.push(...plate(amber, [10, 10], (u, v) => at(u, v, 8.6 + hollow(u, v)), GLOW, outer));
  out.push(...plate(half(-1), [10, 9], (u, v) => at(u, v, 7.6 + hollow(u, v)), GLOW, outer, 0.2), ...plate(half(1), [3.6, 9], (u, v) => at(u, v, 7.6 + hollow(u, v)), GLOW, outer, 0.42));
  out.push(...plate(amber, [8, 10], (u, v) => at(u, v, 4.6), 'amber', outer));
  out.push(...rail(amber.map(([u, v]) => ({ p: at(u, v, 9), n: unit(add(at(u, v, 0), at(u, v, 9), -1)) })), round(0.0022, 0.0042, 5), PALE, { shut: true }));
  // A bright line runs round the lamp, just inside the edge of the cover.
  out.push(...rail(rim.map(([u, v]) => { const x = u + (260 - u) * 0.009, y = v + (62 - v) * 0.06; return { p: at(x, y, 7), n: unit(add(at(x, y, 0), at(x, y, 9), -1)) }; }), round(0.0042, 0.004, 4), 'bright', { shut: true }));
  return out;
}
