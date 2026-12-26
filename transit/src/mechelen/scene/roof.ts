// The roof: waves of steel along the tracks, one between each two platforms, with a clear strip over each platform.
// White arches carry it on forked feet, and a clear wall closes it on both sides.
import type { BufferGeometry } from 'three';
import { faces } from '../../shapes.ts';
import { DECK, edges, feet, middle, WAVE, waveAt } from '../dims.ts';
import type { Row } from '../dims.ts';
import { PLATFORMS } from '../map.ts';
import { bar, PARTS } from './grey.ts';

const { x0, x1, thick, light, rib, deep } = WAVE, STEP = 2.65, N = Math.round((x1 - x0) / STEP);
const xs = Array.from({ length: N + 1 }, (_, i) => x0 + (x1 - x0) * i / N), top = (x: number) => DECK.platform + waveAt(x);
type Line = (x: number) => number;
/** A sheet that follows the wave, from the line a to the line b. up lifts it, and deepness goes under it. */
function sheet(a: Line, b: Line, up: number, down: number) {
  const over: number[][][] = [], under: number[][][] = [], v = (x: number, z: Line, y: number) => [x, top(x) + y, z(x)];
  for (let i = 0; i < N; i++) {
    const [p, q] = [xs[i], xs[i + 1]];
    over.push([v(p, a, up), v(p, b, up), v(q, b, up), v(q, a, up)], [v(p, a, -down), v(p, a, up), v(q, a, up), v(q, a, -down)], [v(p, b, -down), v(q, b, -down), v(q, b, up), v(p, b, up)]);
    under.push([v(p, a, -down), v(q, a, -down), v(q, b, -down), v(p, b, -down)]);
  }
  const [s, e] = [xs[0], xs[N]];
  over.push([v(s, a, -down), v(s, b, -down), v(s, b, up), v(s, a, up)], [v(e, a, -down), v(e, a, up), v(e, b, up), v(e, b, -down)]);
  return { over: round(faces(over)), under: round(faces(under)) };
}
/** Gives the faces that follow the wave its own slope, so that it shows no flat pieces. */
function round(g: BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > 0.7) {
    const x = p.getX(i), slope = (top(x + 0.1) - top(x - 0.1)) / 0.2, d = Math.hypot(1, slope) * Math.sign(n.getY(i));
    n.setXYZ(i, -slope / d, 1 / d, 0);
  }
  return g;
}
/** The boxes of a sheet for the distance field. They lie inside it, so its own faces stay out of their shade. */
function boxes(a: Line, b: Line) {
  return xs.slice(1).map((q, i) => {
    const p = xs[i], m = (p + q) / 2, y = Math.min(top(p), top(q));
    return { lo: [p, y - thick, a(m)] as [number, number, number], hi: [q, y - 0.1, b(m)] as [number, number, number] };
  });
}
/** Builds the waves, the arches and the clear strips. */
export function waves() {
  const mids = PLATFORMS.map((row): Line => x => middle(row, x));
  mids.slice(1).forEach((next, i) => {
    const a: Line = x => mids[i](x) + light, b: Line = x => next(x) - light, { over, under } = sheet(a, b, 0, thick);
    PARTS.known('zinc', over, boxes(a, b));
    PARTS.add(under, 'wood');
  });
  mids.forEach((mid, i) => {
    // An arch stands at each edge of the clear strip. The strip hangs between them.
    for (const s of [-1, 1]) PARTS.add(sheet(x => mid(x) + s * light - rib / 2, x => mid(x) + s * light + rib / 2, 0.25, deep).over, 'white');
    PARTS.into('pane', () => PARTS.add(sheet(x => mid(x) - light, x => mid(x) + light, 0.12, 0).over, 'glass'));
    for (const x of feet()) for (const dx of [-1, 1]) for (const s of [-1, 1]) {
      const far = x + dx * 9.5;
      bar('white', [x + dx * 0.5, mid(x)], [far, mid(far) + s * light], DECK.platform + 0.4, top(far) - deep + 0.35, 0.75, 0.9);
    }
    if (i === 0 || i === mids.length - 1) wall(PLATFORMS[i], i ? 1 : -1);
  });
}
/** The clear wall on one side, with a white post every 5.3 m and two rails. It joins the roof over the outer platform. */
function wall(row: Row, s: 1 | -1) {
  const out: Line = x => { const e = edges(row, x); return s < 0 ? e.back - 0.7 : e.front + 0.7; }, mid: Line = x => middle(row, x) + s * light;
  const pane: number[][][] = [], v = (x: number, z: number, y: number) => [x, y, z], foot = DECK.top - 0.6;
  // The wall leans in at the top: it meets the roof's edge in a round shoulder.
  const at = (x: number, k: number): [number, number] => { const h = top(x) - 0.2 - foot, t = k / 5 * Math.PI / 2; return k < 0 ? [out(x), foot] : [mid(x) + (out(x) - mid(x)) * Math.cos(t), foot + h * 0.62 + h * 0.38 * Math.sin(t)]; };
  for (let i = 0; i < N; i++) for (let k = -1; k < 5; k++) {
    const [p, q] = [xs[i], xs[i + 1]], [a, b] = [at(p, k), at(p, k + 1)], [c, d] = [at(q, k), at(q, k + 1)], face = [v(p, ...a), v(p, ...b), v(q, ...d), v(q, ...c)];
    pane.push(s < 0 ? face : face.reverse());
  }
  PARTS.into('pane', () => PARTS.add(faces(pane), 'glass'));
  xs.forEach((x, i) => {
    if (i % 2) return;
    for (let k = -1; k < 5; k++) { const [a, b] = [at(x, k), at(x, k + 1)]; pole(x, a, b); }
    if (i + 2 < xs.length) for (const k of [0, 2]) { const [a, b] = [at(x, k), at(xs[i + 2], k)]; bar('white', [x, a[0]], [xs[i + 2], b[0]], a[1], b[1], 0.14, 0.14); }
  });
}
/** A white bar across the tracks' line at x, from one point of z and height to the next. */
function pole(x: number, [z0, y0]: [number, number], [z1, y1]: [number, number]) {
  const w = 0.1, u = [z1 - z0, y1 - y0], d = Math.hypot(...u), n = [-u[1] / d * w, u[0] / d * w];
  PARTS.prism('white', [[z0 - n[0], y0 - n[1]], [z1 - n[0], y1 - n[1]], [z1 + n[0], y1 + n[1]], [z0 + n[0], y0 + n[1]]], 'x', x - w, x + w);
}
