// The ground: the soil with the rooms and tunnels cut out of it, the parts of it that sink, and the streets.
import type { Block } from '../../../../shared/diorama/field.js';
import { beside, fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BLOCK, ground, ROAD, sinks, soilAt, TILES } from '../dims.ts';
import type { Sinks, Soil } from '../dims.ts';
import { ROADS } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

const { x0, x1, back, front } = BLOCK, { x: XS, z: ZS } = TILES;
// The field knows a slope this much lower, so that its steps throw no shadow on it.
const UNDER = 0.25;
/** Every tile, with its soil. */
const SOIL = XS.slice(1).map((b, i) => ZS.slice(1).map((d, k) => soilAt((XS[i] + b) / 2, (ZS[k] + d) / 2)));
const y = (v: number, x: number, z: number) => v === Infinity ? ground(x, z) : v;
/** The parts of a piece that no soil beside it hides. Soil that sinks hides nothing for soil that stays. */
function bare(p: Soil, next: readonly Soil[]): [number, number][] {
  let left: [number, number][] = [[p.low, p.high]];
  for (const q of next) if (q.sinks === 'solid' || q.sinks === p.sinks) left = left.flatMap(([a, b]): [number, number][] => [[a, Math.min(b, q.low)], [Math.max(a, q.high), b]]).filter(([a, b]) => b > a && b - a > 1e-6);
  return left;
}
/** Builds the soil. Its cut sides show dark, and the walls of a room show pale. */
export function soil() {
  const quads: Record<Sinks, Partial<Record<Tone, number[][][]>>> = { solid: {}, front: {}, earth: {} }, boxes: Omit<Block, 'tone'>[] = [];
  const put = (k: Sinks, tone: Tone, q: number[][]) => { (quads[k][tone] ??= []).push(q); };
  SOIL.forEach((row, i) => row.forEach((all, k) => {
    const [a, b, c, d] = [XS[i], XS[i + 1], ZS[k], ZS[k + 1]];
    all.forEach((p, n) => {
      const over = all[n + 1], under = all[n - 1], meets = (q: Soil | undefined, at: number) => !!q && (q.low === at || q.high === at);
      if (!meets(over, p.high)) put(p.sinks, p.high === Infinity ? 'slab' : 'floor', [[a, y(p.high, a, c), c], [a, y(p.high, a, d), d], [b, y(p.high, b, d), d], [b, y(p.high, b, c), c]]);
      else if (p.sinks === 'solid') put('solid', 'bed', [[a, p.high, c], [a, p.high, d], [b, p.high, d], [b, p.high, c]]);
      if (!meets(under, p.low) || p.sinks === 'solid') put(p.sinks, 'pale', [[a, p.low, c], [b, p.low, c], [b, p.low, d], [a, p.low, d]]);
      const side = (next: readonly Soil[] | undefined, u: Point, v: Point) => {
        for (const [low, high] of bare(p, next ?? [])) {
          const mid = (low + Math.min(high, 0)) / 2, dark = p.sinks !== 'solid' || !next || next.some(q => q.low < mid && q.high > mid);
          put(p.sinks, dark ? 'soil' : 'wall', [[u[0], low, u[1]], [v[0], low, v[1]], [v[0], y(high, ...v), v[1]], [u[0], y(high, ...u), u[1]]]);
        }
      };
      side(row[k + 1], [a, d], [b, d]);
      side(row[k - 1], [b, c], [a, c]);
      side(SOIL[i + 1]?.[k], [b, d], [b, c]);
      side(SOIL[i - 1]?.[k], [a, c], [a, d]);
      if (p.sinks === 'solid') boxes.push({ lo: [a, p.low, c], hi: [b, p.high === Infinity ? Math.max(p.low + 0.3, ground((a + b) / 2, (c + d) / 2) - UNDER) : p.high, d] });
    });
  }));
  PARTS.known('soil', null, boxes);
  for (const k of ['solid', 'front', 'earth'] as const) PARTS.into(k === 'solid' ? 'big' : k, () => { for (const [tone, q] of Object.entries(quads[k])) PARTS.add(faces(q), tone as Tone); });
}
/** Lays a sheet on the ground along a line. Its parts on soil that sinks go with it. */
function sheet(tone: Tone, line: readonly Point[], half: number, up: number) {
  const way = fine(line, 3), n = Math.max(1, Math.round(half * 2 / 2.5)), rows = Array.from({ length: n + 1 }, (_, i) => beside(way, -half + 2 * half * i / n)), kinds: Record<Sinks, number[][][]> = { solid: [], front: [], earth: [] };
  const v = ([x, z]: Point) => { const p: Point = [Math.min(x1, Math.max(x0, x)), Math.min(front, Math.max(back, z))]; return [p[0], ground(...p) + up, p[1]]; };
  for (let r = 0; r < n; r++) for (let i = 0; i + 1 < way.length; i++) {
    const q = [rows[r][i], rows[r + 1][i], rows[r + 1][i + 1], rows[r][i + 1]];
    kinds[sinks((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2)].push(q.map(v));
  }
  for (const k of ['solid', 'front', 'earth'] as const) if (kinds[k].length) PARTS.into(k, () => PARTS.add(faces(kinds[k]), tone));
}
/** Lays the streets. */
export function streets() { for (const { wide, line } of ROADS) sheet('road', line, wide / 2, ROAD); }
