// The distance field of the block's big boxes, on a grid of cells. Pure: no three.js here.
/** A box as its low and high corner, and the number of its tone. */
export interface Block { lo: [number, number, number]; hi: [number, number, number]; tone: number }
export interface Field { n: [number, number, number]; lo: [number, number, number]; hi: [number, number, number]; cell: number; dist: Float32Array<ArrayBuffer>; tone: Uint8Array<ArrayBuffer> }

// Near a box a distance is exact, for this many cells. Farther out it comes from a coarse grid, and is a little short.
const BAND = 3, COARSE = 4, FAR = 30;
type Three = [number, number, number];
/** Lowers each distance in dist to that of the nearest box, as far as band metres from it. */
function stamp(blocks: readonly Block[], lo: Three, n: Three, cell: number, band: number, dist: Float32Array, tone?: Uint8Array) {
  const row = n[0], sheet = n[0] * n[1], from = [0, 0, 0], upTo = [0, 0, 0];
  for (const b of blocks) {
    for (let i = 0; i < 3; i++) {
      from[i] = Math.max(0, Math.floor((b.lo[i] - lo[i] - band) / cell));
      upTo[i] = Math.min(n[i] - 1, Math.ceil((b.hi[i] - lo[i] + band) / cell));
    }
    const [x0, y0, z0] = b.lo, [x1, y1, z1] = b.hi;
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
export function thicken({ lo, hi, tone }: Block, least: number): Block {
  const a = [...lo] as Three, b = [...hi] as Three;
  for (let i = 0; i < 3; i++) {
    const more = Math.max(0, least - (hi[i] - lo[i]));
    a[i] -= i === 1 ? more : more / 2;
    b[i] += i === 1 ? 0 : more / 2;
  }
  return { lo: a, hi: b, tone };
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
