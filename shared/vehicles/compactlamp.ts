// The headlamp of the compact sedan, behind its clear cover. The cover itself is a piece of the body's skin.
// u runs along the lamp from its inner end, v up, both in millimetres of the sheet. w is the depth in millimetres.
import { SphereGeometry } from 'three';
import { add, between, plate, rail, round, sheet, solid, trace, unit } from './meshwork.js';
import type { P, Tri } from './meshwork.js';

const PALE = 0xe9eded, AMBER = 0xe8861a, SHADE = 0x59646a;
/** The lamp's outline, square-on. */
export const LENS_EDGE: (P | null)[] = [[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 134], [476, 133], [501, 129], [517, 119], [525, 103], [530, 70], [534, 25], null, [534, 24], [476, 19], [386, 11], [295, 6], [159, 1], [0, 0], null, [0, 1], [46, 98]];
const line = (points: P[]) => (u: number) => { const i = points.findIndex(p => p[0] > u); return i < 0 ? points[points.length - 1][1] : i === 0 ? points[0][1] : between([points[i - 1][1], points[i][1]], (u - points[i - 1][0]) / (points[i][0] - points[i - 1][0])); };
/** The lamp's upper edge, for the gap of the bonnet above it. */
export const LENS_TOP = line([[46, 98], [114, 107], [205, 119], [295, 128], [363, 133], [431, 134], [476, 133], [501, 129], [534, 110]]);
const FOOT = line([[0, 0], [159, 1], [295, 6], [386, 11], [476, 19], [534, 24]]);

/** The parts behind the cover. at: a place in space. long: how much longer a unit of u is than one of v. */
export function headlamp(at: (u: number, v: number, w: number) => number[], long: number): Tri[] {
  const out: Tri[] = [], fit = (u: number, v: number, e = 0.5) => Math.min(LENS_TOP(u) - e, Math.max(FOOT(u) + e, v));
  const eye = unit(add(at(250, 62, 0), at(250, 62, 40), -1)), rim = trace(LENS_EDGE, 3);
  const disc = (r: number, a: number, cu = 250, cv = 62): [number, number] => { const u = cu + r * Math.cos(a) / long; return [u, fit(u, cv + r * Math.sin(a))]; };
  // The housing: walls all round, and a back.
  const heart = at(260, 62, 20);
  out.push(...sheet(rim.map(([u, v]) => [1, 14, 62].map(w => at(u, v, w))), 0xb9c0c3, i => add(heart, at(rim[i][0], rim[i][1], 20), -1), { shut: true }));
  out.push(...plate(rim, [40, 40], (u, v) => at(u, v, 61), SHADE, eye));

  // The pale strip at the inner end, then a bright hollow that runs up to the bowl.
  const slant: P[] = trace([[94, 105], [71, 77], [56, 50], [48, 25], [50, 1]], 3), arc = Array.from({ length: 13 }, (_, i) => disc(109, Math.PI * (0.76 + 0.48 * i / 12)));
  out.push(...plate([[46, 98], ...slant, [0, 0]], [30, 30], (u, v) => at(u, v, 5), PALE, eye));
  out.push(...sheet(slant.map(([u, v]) => [5, 30].map(w => at(u, v, w))), 'chrome', eye));
  out.push(...plate([...slant, ...[...arc].reverse()], [9, 14], (u, v) => at(u, v, 36 - 22 * Math.min(1, ((u - 98) / 56) ** 2 + ((v - 55) / 110) ** 2)), 'chrome', eye));

  // The bowl: a deep mirror with a pale lip. The lamp's edges cut it off above and below.
  const R = 100, turn = Array.from({ length: 64 }, (_, i) => i / 32 * Math.PI);
  out.push(...sheet(turn.map(a => [[109, 28], [109, 9], [107, 7], [103, 7], [101, 9]].map(([r, w]) => at(...disc(r, a), w))), PALE, eye, { shut: true }));
  out.push(...plate(turn.map(a => disc(101, a)), [9, 9], (u, v) => at(u, v, 9 + 48 * (1 - Math.min(1, ((u - 250) * long / R) ** 2 + ((v - 62) / R) ** 2))), 'chrome', eye));
  // The bulb stands in a tube of its own, near the outer side of the bowl.
  const tube = (r: number, w: number) => turn.filter((_, i) => i % 2 === 0).map(a => { const u = 306 + r * Math.cos(a) / long; return at(u, 74 + r * Math.sin(a), w); });
  const rings = [[25, 52], [25, 19], [23.5, 17], [21, 17], [19.5, 19], [17, 36], [10, 40], [0.5, 41]].map(([r, w]) => tube(r, w));
  const lathe = (a: number[][][], m: Tri['m']) => out.push(...sheet(a[0].map((_, i) => a.map(r => r[i])), m, eye, { shut: true }));
  lathe(rings.slice(0, 5), 'chrome'); lathe(rings.slice(4), 'bright');
  const bulb = at(306, 74, 24), cap = new SphereGeometry(0.009, 14, 10).translate(bulb[0], bulb[1], bulb[2]);
  out.push(...solid(cap, 'bright'));

  // From the bowl to the amber lamp: a bright panel with a soft hollow.
  const right = Array.from({ length: 13 }, (_, i) => disc(109, Math.PI * (0.24 - 0.48 * i / 12))), last = right[right.length - 1];
  out.push(...plate([...right, [last[0] + 2, fit(last[0] + 2, 0)], [398, fit(398, 0)], [398, fit(398, 200)], [right[0][0] + 2, fit(right[0][0] + 2, 200)]], [8, 14], (u, v) => at(u, v, 8 + 9 * Math.max(0, 1 - ((u - 372) / 24) ** 2)), 'bright', eye));
  // The amber lamp: ribs behind a pale frame.
  const amber = trace([[405, 121], [454, 121], [492, 117], [501, 110], [505, 98], [511, 48], [510, 38], [504, 33], [454, 27], [408, 23], [402, 27], [400, 35], [401, 70], [402, 114], [405, 121]], 2);
  out.push(...plate([[398, FOOT(398)], [398, LENS_TOP(398)], ...rim.filter(q => q[0] > 400)], [16, 30], (u, v) => at(u, v, 9), PALE, eye));
  out.push(...plate(amber, [5, 24], (u, v) => at(u, v, 5), AMBER, eye, 0.28));
  out.push(...rail(amber.map(([u, v]) => ({ p: at(u, v, 9), n: unit(add(at(u, v, 0), at(u, v, 9), -1)) })), round(0.006, 0.0075, 5), PALE, { shut: true }));
  return out;
}
