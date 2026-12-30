// The distance field of a diorama's big boxes, on a grid of cells. Pure: no three.js here.
/** A box as its low and high corner, and the number of its tone. turn is its angle round the upright line through its middle, in radians, from x to z. */
export interface Block { lo: [number, number, number]; hi: [number, number, number]; tone: number; turn?: number }
export interface Field { n: [number, number, number]; lo: [number, number, number]; hi: [number, number, number]; cell: number; dist: Float32Array<ArrayBuffer>; tone: Uint8Array<ArrayBuffer> }

// Near a box a distance is exact, for this many cells. Farther out it comes from a coarse grid, and is a little short.
const BAND = 3, COARSE = 4, FAR = 30;
type Three = [number, number, number];
/** Lowers each distance in dist to that of the nearest box, as far as band metres from it. */
function stamp(blocks: readonly Block[], lo: Three, n: Three, cell: number, band: number, dist: Float32Array, tone?: Uint8Array) {
  const row = n[0], sheet = n[0] * n[1], from = [0, 0, 0], upTo = [0, 0, 0];
  for (const b of blocks) {
    const [x0, y0, z0] = b.lo, [x1, y1, z1] = b.hi, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, cos = Math.cos(b.turn ?? 0), sin = Math.sin(b.turn ?? 0);
    // A turned box covers more cells than its own sides.
    const wide = Math.abs(cos) * (x1 - x0) / 2 + Math.abs(sin) * (z1 - z0) / 2, deep = Math.abs(sin) * (x1 - x0) / 2 + Math.abs(cos) * (z1 - z0) / 2;
    const low = [mx - wide, y0, mz - deep], high = [mx + wide, y1, mz + deep];
    for (let i = 0; i < 3; i++) {
      from[i] = Math.max(0, Math.floor((low[i] - lo[i] - band) / cell));
      upTo[i] = Math.min(n[i] - 1, Math.ceil((high[i] - lo[i] + band) / cell));
    }
    if (b.turn) {
      const a = (x1 - x0) / 2, c = (z1 - z0) / 2;
      for (let k = from[2]; k <= upTo[2]; k++) for (let j = from[1]; j <= upTo[1]; j++) {
        const oz = lo[2] + (k + 0.5) * cell - mz, y = lo[1] + (j + 0.5) * cell, dy = Math.max(y0 - y, y - y1);
        for (let i = from[0], at = i + row * j + sheet * k; i <= upTo[0]; i++, at++) {
          const ox = lo[0] + (i + 0.5) * cell - mx, dx = Math.abs(ox * cos + oz * sin) - a, dz = Math.abs(oz * cos - ox * sin) - c, most = Math.max(dx, dy, dz);
          const d = most <= 0 ? most : Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0));
          if (d < dist[at]) { dist[at] = d; if (tone) tone[at] = b.tone; }
        }
      }
      continue;
    }
    for (let k = from[2]; k <= upTo[2]; k++) {
      const z = lo[2] + (k + 0.5) * cell, dz = Math.max(z0 - z, z - z1);
      for (let j = from[1]; j <= upTo[1]; j++) {
        const y = lo[1] + (j + 0.5) * cell, dy = Math.max(y0 - y, y - y1), most = Math.max(dy, dz), out = Math.max(dy, 0) ** 2 + Math.max(dz, 0) ** 2;
        for (let i = from[0], at = i + row * j + sheet * k; i <= upTo[0]; i++, at++) {
          const x = lo[0] + (i + 0.5) * cell, dx = Math.max(x0 - x, x - x1), in3 = dx > most ? dx : most;
          const d = in3 <= 0 ? in3 : Math.sqrt(out + (dx > 0 ? dx * dx : 0));
          if (d < dist[at]) { dist[at] = d; if (tone) tone[at] = b.tone; }
        }
      }
    }
  }
}
/** Makes a thin box least metres thick, or a ray slips through between two cells. A slab grows down, a wall to both sides. */
export function thicken({ lo, hi, tone, turn }: Block, least: number): Block {
  const a = [...lo] as Three, b = [...hi] as Three;
  for (let i = 0; i < 3; i++) {
    const more = Math.max(0, least - (hi[i] - lo[i]));
    a[i] -= i === 1 ? more : more / 2;
    b[i] += i === 1 ? 0 : more / 2;
  }
  return { lo: a, hi: b, tone, ...(turn ? { turn } : null) };
}
/** The distance from each cell's middle to the nearest box, below 0 inside. tone holds the nearest box's tone. */
export function makeField(blocks: readonly Block[], lo: Three, size: Three, cell: number): Field {
  const n = size.map(v => Math.ceil(v / cell / COARSE) * COARSE) as Three, [nx, ny, nz] = n;
  const hi = lo.map((v, i) => v + n[i] * cell) as Three, few = n.map(v => v / COARSE) as Three;
  const far = new Float32Array(few[0] * few[1] * few[2]).fill(FAR), dist = new Float32Array(nx * ny * nz), tone = new Uint8Array(nx * ny * nz);
  stamp(blocks, lo, few, cell * COARSE, FAR, far);
  // A fine cell lies at most this far from the middle of its coarse one.
  const short = cell * (COARSE - 1) / 2 * Math.sqrt(3), least = BAND * cell;
  for (let k = 0, at = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, at++) dist[at] = Math.max(least, far[(i >> 2) + few[0] * ((j >> 2) + few[1] * (k >> 2))] - short);
  stamp(blocks, lo, n, cell, least, dist, tone);
  return { n, lo, hi, cell, dist, tone };
}
/** The boxes that fill an outline in x and z, from y0 to y1. They lie along its longest side.
 * An outline with corners of 90 degrees fills well. fill is their area against the outline's own: far from 1 means a poor fit. */
export function boxesIn(line: readonly (readonly [number, number])[], y0: number, y1: number, tone = 0): { blocks: Block[]; fill: number } {
  const sides = line.map((p, i) => { const q = line[(i + 1) % line.length]; return [q[0] - p[0], q[1] - p[1]]; }), [lx, lz] = sides.reduce((a, b) => Math.hypot(...b) > Math.hypot(...a) ? b : a);
  const turn = Math.atan2(lz, lx), c = Math.cos(turn), s = Math.sin(turn), flat = line.map(([x, z]) => [x * c + z * s, z * c - x * s]);
  const cuts = (k: 0 | 1) => flat.map(p => p[k]).sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.3);
  const area = (q: number[][]) => Math.abs(q.reduce((sum, a, i) => { const b = q[(i + 1) % q.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const inside = (u: number, v: number) => flat.reduce((odd, b, i) => { const a = flat[(i || flat.length) - 1]; return a[1] > v !== b[1] > v && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
  const us = cuts(0), vs = cuts(1), blocks: Block[] = [];
  let sum = 0;
  for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < us.length; i++) {
    const v = (vs[j] + vs[j + 1]) / 2, from = us[i];
    if (!inside((us[i] + us[i + 1]) / 2, v)) continue;
    while (i + 2 < us.length && inside((us[i + 1] + us[i + 2]) / 2, v)) i++;
    const a = (us[i + 1] - from) / 2, b = (vs[j + 1] - vs[j]) / 2, u = from + a, x = u * c - v * s, z = u * s + v * c;
    sum += 4 * a * b;
    blocks.push({ lo: [x - a, y0, z - b], hi: [x + a, y1, z + b], tone, turn });
  }
  return { blocks, fill: sum / area(flat) };
}
