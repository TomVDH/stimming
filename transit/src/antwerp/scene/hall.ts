// The train hall: great iron arches every 12 m with a light one between, a clear roof with a raised crown, tall glass walls with round tops, and a glass front at the south end.
import { faces } from '../../shapes.ts';
import { ARCHES, DEEP, HALL, LEVELS, RIB, SOUTH_GLASS } from '../dims.ts';
import { PARTS } from './grey.ts';
import { order } from './inside.ts';

const { x0, x1, mid, wall, side, dip, crest, low, roof, crown } = HALL, FOOT = LEVELS.up.bed;
type P = [z: number, y: number];
const SIDES = [1, -1] as const;
/** Faces that show both ways: a sheet has no thickness here. */
const both = (quads: number[][][]) => [...quads, ...quads.map(q => [...q].reverse())];
/** A thin bar along the hall. */
const rod = (y: number, z: number, h: number, w: number, tone: 'red' | 'steel' = 'red', a = x0, b = x1) => PARTS.box(tone, a, b, y - h / 2, y + h / 2, z - w / 2, z + w / 2);
/** A ribbon that follows a line across the hall: from deep under it to it, and from x a to b. */
function ribbon(line: P[], deep: number, a: number, b: number) {
  // The way to the inside at each point: square to the line, towards the middle of the hall.
  const inner = line.map(([z, y], i): P => { const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], u = [q[0] - p[0], q[1] - p[1]], d = Math.hypot(...u), s = Math.sign(u[0] * 1 || 1); return [z + s * u[1] / d * deep, y - s * u[0] / d * deep]; });
  const quads: number[][][] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const c = order([line[i], line[i + 1], inner[i + 1], inner[i]]);
    quads.push(c.map(([z, y]) => [b, y, z]).reverse(), c.map(([z, y]) => [a, y, z]));
    for (const l of [line, inner]) quads.push(...both([[[a, l[i][1], l[i][0]], [b, l[i][1], l[i][0]], [b, l[i + 1][1], l[i + 1][0]], [a, l[i + 1][1], l[i + 1][0]]]]));
  }
  PARTS.add(faces(quads), 'red');
}
const under = (s: 1 | -1, l: readonly [number, number][], by = 0): P[] => l.map(([d, y]): P => [mid + s * d, y - by]);
/** The bays between the arches: x from and to. */
const BAYS = ARCHES.slice(1).map((b, i): [number, number] => [ARCHES[i], b]);
/** Builds the clear roof, the bars on it, and the crown. */
function vault() {
  for (const s of SIDES) {
    const l = under(s, roof);
    PARTS.into('pane', () => PARTS.add(faces(both(l.slice(1).map(([z, y], i) => [[x0, l[i][1], l[i][0]], [x1, l[i][1], l[i][0]], [x1, y, z], [x0, y, z]]))), 'glass'));
    // Long bars lie under the glass, and short ones run up the slope.
    PARTS.into('wire', () => {
      for (const [z, y] of l.slice(1, -1)) rod(y - 0.12, z, 0.24, 0.16);
      for (let x = x0 + 2; x < x1; x += 2) l.slice(1).forEach(([z, y], i) => { const [w, h] = l[i]; PARTS.prism('red', order([[w, h + 0.02], [z, y + 0.02], [z, y + 0.1], [w, h + 0.1]]), 'x', x - 0.04, x + 0.04); });
    });
  }
  // The crown: two clear sides, a low metal roof, and two lattice beams under it with a walk between them.
  const { half, foot, eave, ridge } = crown, [a, b] = [mid - half, mid + half];
  PARTS.into('pane', () => PARTS.add(faces(both([[[x0, foot, a], [x1, foot, a], [x1, eave, a], [x0, eave, a]], [[x0, foot, b], [x1, foot, b], [x1, eave, b], [x0, eave, b]]])), 'glass'));
  PARTS.known('zinc', faces(both([[[x0, eave, a - 0.5], [x1, eave, a - 0.5], [x1, ridge, mid], [x0, ridge, mid]], [[x0, eave, b + 0.5], [x1, eave, b + 0.5], [x1, ridge, mid], [x0, ridge, mid]]])), [{ lo: [x0, eave - 0.3, a], hi: [x1, eave + 0.4, b] }]);
  for (const z of [a, b]) { for (const y of [foot, eave]) rod(y, z, 0.35, 0.3); lattice(z, foot - 1.9, foot - 0.2, 2); }
  PARTS.box('steel', x0, x1, foot - 1.9, foot - 1.75, mid - 1.1, mid + 1.1);
}
/** A lattice beam along the hall: two long bars and a zigzag between them. */
function lattice(z: number, y0: number, y1: number, step: number) {
  rod(y0, z, 0.26, 0.4); rod(y1, z, 0.26, 0.4);
  const n = Math.round((x1 - x0) / step / 2) * 2, d = (x1 - x0) / n;
  PARTS.into('wire', () => { for (let i = 0; i < n; i++) { const [p, q] = i % 2 ? [y0, y1] : [y1, y0], a = x0 + i * d; PARTS.prism('red', [[a, p - 0.1], [a + d, q - 0.1], [a + d, q + 0.1], [a, p + 0.1]], 'z', z - 0.06, z + 0.06); } });
}
/** The height of a glass wall's round top at the share t of its bay. */
const round = (t: number) => dip + (crest - dip) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
/** Builds the two tall glass walls. Over each bay the top is round, and a small roof leads from it to the long beam of the big one. */
function sides() {
  const N = 12;
  for (const s of SIDES) {
    const z = mid + s * wall, [d, y] = roof[0], zr = mid + s * d, zo = mid + s * side;
    for (const [a, b] of BAYS) {
      const at = (k: number) => a + (b - a) * k / N, glass: number[][][] = [], tin: number[][][] = [], edge: number[][][] = [];
      for (let k = 0; k < N; k++) {
        const [p, q, u, v] = [at(k), at(k + 1), round(k / N), round((k + 1) / N)];
        glass.push([[p, low, z], [q, low, z], [q, v, z], [p, u, z]]);
        tin.push([[p, u, z], [q, v, z], [q, y, zr], [p, y, zr]]);
        // The iron edge of the round top, on both faces of the wall.
        for (const n of [0.22, -0.22]) edge.push([[p, u - 0.8, z + n], [q, v - 0.8, z + n], [q, v + 0.12, z + n], [p, u + 0.12, z + n]]);
        edge.push([[p, u - 0.8, z - 0.22], [q, v - 0.8, z - 0.22], [q, v - 0.8, z + 0.22], [p, u - 0.8, z + 0.22]]);
      }
      PARTS.into('pane', () => PARTS.add(faces(both(glass)), 'glass'));
      PARTS.add(faces(both(tin)), 'zinc');
      PARTS.add(faces(both(edge)), 'red');
      // Three strong posts, thin ones between them, and level bars. The strong bar lies where the round top starts.
      for (const t of [0.25, 0.5, 0.75]) PARTS.box('red', a + (b - a) * t - 0.14, a + (b - a) * t + 0.14, low, round(t) - 0.4, z - 0.16, z + 0.16);
      PARTS.into('wire', () => {
        for (const t of [0.125, 0.375, 0.625, 0.875]) PARTS.box('red', a + (b - a) * t - 0.05, a + (b - a) * t + 0.05, low, round(t) - 0.4, z - 0.08, z + 0.08);
        for (let h = low + 1.9; h < dip - 1; h += 1.9) PARTS.box('red', a, b, h - 0.05, h + 0.05, z - 0.08, z + 0.08);
      });
      PARTS.box('red', a, b, 20.4, 21, z - 0.2, z + 0.2);
      // The small arches at the foot of the wall.
      const n = Math.max(2, Math.round((b - a) / 2.4)), w = (b - a) / n;
      for (let k = 0; k <= n; k++) PARTS.box('red', a + k * w - 0.22, a + k * w + 0.22, FOOT, low - 1, z - 0.2, z + 0.2);
      PARTS.into('pane', () => PARTS.box('glass', a, b, LEVELS.up.platform + 0.9, low - 1, z - 0.03, z + 0.03));
    }
    for (const x of ARCHES) PARTS.box('red', x - 0.6, x + 0.6, FOOT, dip + 0.4, z - 0.45, z + 0.45);
    PARTS.box('red', x0, x1, low - 1, low + 0.3, z - 0.25, z + 0.25);
    PARTS.box('red', x0, x1, FOOT, LEVELS.up.platform + 0.9, z - 0.22, z + 0.22);
    // The low roof beside the wall, on slim columns.
    PARTS.known('zinc', faces(both([[[x0, low, z], [x1, low, z], [x1, low - 1.4, zo], [x0, low - 1.4, zo]]])), [{ lo: [x0, low - 1.6, Math.min(z, zo)], hi: [x1, low - 1.1, Math.max(z, zo)] }]);
    rod(low - 1.6, zo, 0.4, 0.4);
    for (const x of ARCHES) PARTS.box('red', x - 0.15, x + 0.15, FOOT, low - 1.4, zo - 0.15, zo + 0.15);
    // The long beam where the clear roof starts.
    lattice(mid + s * (roof[0][0] - 0.3), roof[0][1] - 2, roof[0][1] - 0.2, 1.8);
  }
}
/** Builds the great arches: a tall web between two wide flanges. A light arch hangs under the clear roof in the middle of each bay. */
function arches() {
  const top = under(1, RIB), whole: P[] = [...top, ...under(-1, RIB).reverse()];
  for (const x of ARCHES.slice(0, -1)) {
    ribbon(whole, DEEP, x - 0.08, x + 0.08);
    ribbon(whole, 0.09, x - 0.42, x + 0.42);
    ribbon(whole.map(([z, y]): P => { const u = [mid - z, 9 - y], d = Math.hypot(...u); return [z + u[0] / d * (DEEP - 0.05), y + u[1] / d * (DEEP - 0.05)]; }), 0.09, x - 0.42, x + 0.42);
    for (const s of SIDES) {
      // The arch carries the long beam, and a strut ties it to the wall's pier.
      PARTS.box('red', x - 0.2, x + 0.2, RIB[6][1] - 0.4, roof[0][1] - 2, mid + s * (roof[0][0] - 0.3) - 0.25, mid + s * (roof[0][0] - 0.3) + 0.25);
      const [a, b] = [mid + s * 26.6, mid + s * wall];
      PARTS.box('red', x - 0.15, x + 0.15, dip - 0.4, dip, Math.min(a, b), Math.max(a, b));
    }
  }
  const light: P[] = [...under(1, roof, 0.25), ...under(-1, roof, 0.25).reverse()];
  for (const [a, b] of BAYS) if (b - a > 8) ribbon(light, 0.4, (a + b) / 2 - 0.12, (a + b) / 2 + 0.12);
}
/** The height of the hall's outline at z. */
export function outlineAt(z: number): number {
  const d = Math.abs(z - mid), l: [number, number][] = [[wall, dip + 1.5], ...roof];
  if (d >= l[0][0]) return l[0][1];
  const i = l.findIndex(([v]) => v <= d);
  if (i < 0) return crown.foot;
  const [p, q] = [l[i - 1], l[i]];
  return p[1] + (q[1] - p[1]) * (p[0] - d) / (p[0] - q[0]);
}
/** Builds the south front: a grid of glass over the trains in an iron arch, a beam with a walk under it, and a small iron house on the ridge. */
function front() {
  const { foot, step } = SOUTH_GLASS, zs: number[] = [], x = x1;
  for (let d = -wall; d <= wall + 0.01; d += wall / 15) zs.push(mid + d);
  const glass = zs.slice(1).map((z, i) => [[x, foot, zs[i]], [x, foot, z], [x, outlineAt(z), z], [x, outlineAt(zs[i]), zs[i]]]);
  PARTS.into('pane', () => PARTS.add(faces(both(glass)), 'glass'));
  // The arch round the front is a wide plate, deeper than those inside.
  const line: P[] = zs.map((z): P => [z, outlineAt(z) + 0.6]);
  ribbon(line, 2.2, x - 0.3, x + 0.3);
  for (const s of SIDES) PARTS.box('red', x - 0.7, x + 0.7, FOOT, dip + 2, mid + s * wall - 0.9, mid + s * wall + 0.9);
  for (const s of SIDES) for (const d of [5.4, 10.8]) PARTS.box('red', x - 0.3, x + 0.3, foot, outlineAt(mid + d) - 1.4, mid + s * d - 0.18, mid + s * d + 0.18);
  PARTS.into('wire', () => {
    for (const z of zs.slice(1, -1)) PARTS.box('red', x - 0.08, x + 0.08, foot, outlineAt(z) - 1.4, z - 0.07, z + 0.07);
    for (let y = foot + step; y < crown.foot - 2; y += step) { const half = zs.filter(z => outlineAt(z) - 1.4 > y); if (half.length > 1) PARTS.box('red', x - 0.07, x + 0.07, y - 0.06, y + 0.06, half[0], half[half.length - 1]); }
  });
  for (const y of [foot - 1.3, foot]) PARTS.box('red', x - 0.4, x + 0.4, y - 0.2, y + 0.2, mid - wall, mid + wall);
  PARTS.into('wire', () => { const n = 44, w = 2 * wall / n; for (let i = 0; i < n; i++) { const [p, q] = i % 2 ? [foot - 1.3, foot] : [foot, foot - 1.3], a = mid - wall + i * w; PARTS.prism('red', order([[a, p - 0.08], [a + w, q - 0.08], [a + w, q + 0.08], [a, p + 0.08]]), 'x', x - 0.06, x + 0.06); } });
  // The house on the ridge closes the crown.
  const { half, foot: base, eave, ridge } = crown;
  PARTS.prism('red', [[mid - half - 0.5, base - 0.4], [mid + half + 0.5, base - 0.4], [mid + half + 0.5, eave + 0.3], [mid, ridge + 0.6], [mid - half - 0.5, eave + 0.3]], 'x', x - 0.35, x + 0.35);
  for (const s of SIDES) PARTS.box('red', x - 0.8, x + 0.8, base - 0.6, eave + 0.8, mid + s * (half + 0.3) - 0.5, mid + s * (half + 0.3) + 0.5);
  PARTS.box('red', x - 0.4, x + 0.4, ridge, ridge + 2.4, mid - 0.2, mid + 0.2);
}
/** Builds the hall. */
export function hall() { vault(); sides(); arches(); front(); }
