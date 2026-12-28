// The train hall: iron arches every 12 m, a round roof with a raised crown, tall glass walls with round tops, and a glass front at the south end.
import { faces } from '../../shapes.ts';
import { ARCHES, HALL, LEVELS } from '../dims.ts';
import { PARTS } from './grey.ts';

const { x0, x1, mid, wall, side, dip, crest, low, roof, crown } = HALL, FOOT = LEVELS.up.bed;
type P = [z: number, y: number];
/** Faces that show both ways: a sheet has no thickness here. */
const both = (quads: number[][][]) => [...quads, ...quads.map(q => [...q].reverse())];
/** The outer line of an arch on the side s, from its foot to the crown's foot. */
const line = (s: 1 | -1): P[] => [[wall, FOOT], [wall, dip], ...roof].map(([d, y]): P => [mid + s * d, y]);
/** Builds the roof on both sides: metal at the crown and at the edge, and a clear part between them. */
function vault() {
  for (const s of [1, -1] as const) {
    const l = roof.map(([d, y]): P => [mid + s * d, y]);
    l.slice(1).forEach(([z, y], i) => {
      const [w, h] = l[i], clear = i > 0 && i < 4, sheet = faces(both([[[x0, h, w], [x1, h, w], [x1, y, z], [x0, y, z]]]));
      if (clear) PARTS.into('pane', () => PARTS.add(sheet, 'glass'));
      else PARTS.known('zinc', sheet, [{ lo: [x0, Math.min(h, y) - 0.6, Math.min(w, z)], hi: [x1, Math.min(h, y) - 0.05, Math.max(w, z)] }]);
    });
  }
  // The crown: two glass sides and a low metal roof.
  const { half, foot, eave, ridge } = crown, [a, b] = [mid - half, mid + half];
  PARTS.into('pane', () => PARTS.add(faces(both([[[x0, foot, a], [x1, foot, a], [x1, eave, a], [x0, eave, a]], [[x0, foot, b], [x1, foot, b], [x1, eave, b], [x0, eave, b]]])), 'glass'));
  PARTS.known('zinc', faces(both([[[x0, eave, a - 0.4], [x1, eave, a - 0.4], [x1, ridge, mid], [x0, ridge, mid]], [[x0, eave, b + 0.4], [x1, eave, b + 0.4], [x1, ridge, mid], [x0, ridge, mid]]])), [{ lo: [x0, eave - 0.3, a], hi: [x1, eave + 0.4, b] }]);
  for (const z of [a, b]) for (const y of [foot, eave]) PARTS.box('red', x0, x1, y - 0.2, y + 0.2, z - 0.2, z + 0.2);
}
/** The height of a glass wall's round top at the share t of its bay. */
const round = (t: number) => dip + (crest - dip) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
/** Builds the two tall glass walls. Over each bay the top is round, and a small roof leads from it to the big one. */
function sides() {
  const N = 10;
  for (const s of [1, -1] as const) {
    const z = mid + s * wall, [d, y] = roof[0], zr = mid + s * d;
    ARCHES.slice(1).forEach((b, i) => {
      const a = ARCHES[i], at = (k: number) => a + (b - a) * k / N, glass: number[][][] = [], tin: number[][][] = [], frame: number[][][] = [];
      for (let k = 0; k < N; k++) {
        const [p, q, u, v] = [at(k), at(k + 1), round(k / N), round((k + 1) / N)];
        glass.push([[p, low, z], [q, low, z], [q, v, z], [p, u, z]]);
        tin.push([[p, u, z], [q, v, z], [q, y, zr], [p, y, zr]]);
        // The iron edge of the round top.
        frame.push([[p, u - 0.7, z + s * 0.15], [q, v - 0.7, z + s * 0.15], [q, v + 0.1, z + s * 0.15], [p, u + 0.1, z + s * 0.15]]);
      }
      PARTS.into('pane', () => PARTS.add(faces(both(glass)), 'glass'));
      PARTS.add(faces(both(tin)), 'zinc');
      PARTS.add(faces(both(frame)), 'red');
      for (const t of [0.25, 0.5, 0.75]) PARTS.box('red', a + (b - a) * t - 0.1, a + (b - a) * t + 0.1, low, round(t), z - 0.1, z + 0.1);
    });
    // The low roof beside the wall, over the outer platform.
    const zo = mid + s * side;
    PARTS.known('zinc', faces(both([[[x0, low, z], [x1, low, z], [x1, low - 1.4, zo], [x0, low - 1.4, zo]]])), [{ lo: [x0, low - 1.6, Math.min(z, zo)], hi: [x1, low - 1.1, Math.max(z, zo)] }]);
    for (const h of [low, 15.5]) PARTS.box('red', x0, x1, h - 0.25, h + 0.25, z - 0.2, z + 0.2);
    PARTS.box('red', x0, x1, low - 1.8, low - 1.4, zo - 0.2, zo + 0.2);
    for (const x of ARCHES) PARTS.box('red', x - 0.15, x + 0.15, FOOT, low - 1.4, zo - 0.15, zo + 0.15);
  }
}
/** Builds the arches: one ring of iron each, deeper at the foot. */
function arches() {
  for (const [i, x] of ARCHES.entries()) {
    const out = [...line(1), ...line(-1).reverse()].map(([z, y]): P => [z, y - 0.12]), deep = 1.6;
    // The inner line lies further in, towards a point over the tracks.
    const inner = out.map(([z, y]): P => { const u = mid - z, v = 12 - y, d = Math.hypot(u, v); return y <= FOOT ? [z + Math.sign(u) * deep * 0.6, y] : [z + u / d * deep, y + v / d * deep]; });
    const half = i ? 0.22 : 0.1;
    // One piece for each side of the ring: a ring in one outline would close over the hall.
    for (let k = 0; k + 1 < out.length; k++) PARTS.prism('red', order([out[k], out[k + 1], inner[k + 1], inner[k]]), 'x', x - half, x + half);
  }
}
/** Turns an outline so that its faces look out. */
function order(l: P[]): P[] {
  const a = l.reduce((s, [z, y], i) => { const [w, h] = l[(i + 1) % l.length]; return s + z * h - w * y; }, 0);
  return a > 0 ? l : l.reverse();
}
/** Builds the south front: clear sheet over the trains, with upright bars and two beams. */
function front() {
  const outline: P[] = [...line(1).slice(1), ...line(-1).slice(1).reverse()], foot = 11, top = (z: number) => { const d = Math.abs(z - mid), l: [number, number][] = [[wall, dip], ...roof], i = l.findIndex(([v]) => v <= d); if (i <= 0) return i < 0 ? crown.foot : dip; const [p, q] = [l[i - 1], l[i]]; return p[1] + (q[1] - p[1]) * (p[0] - d) / (p[0] - q[0]); };
  const zs = [...new Set(outline.map(p => p[0]))].sort((a, b) => a - b), glass: number[][][] = [];
  zs.slice(1).forEach((z, i) => glass.push([[x1, foot, zs[i]], [x1, foot, z], [x1, top(z), z], [x1, top(zs[i]), zs[i]]]));
  PARTS.into('pane', () => PARTS.add(faces(both(glass)), 'glass'));
  for (let z = mid - 30; z <= mid + 30; z += 5) PARTS.box('red', x1 - 0.12, x1 + 0.12, foot, top(z) - 0.4, z - 0.12, z + 0.12);
  for (const y of [foot, 18]) PARTS.box('red', x1 - 0.25, x1 + 0.25, y - 0.4, y + 0.4, mid - wall, mid + wall);
}
/** Builds the hall. */
export function hall() { vault(); sides(); arches(); front(); }
