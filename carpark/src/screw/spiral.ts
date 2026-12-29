// Bands that follow the thread: ramps, edges and screw threads.
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { RISE, STEP } from './dims.ts';

/** The steps of a band in one cell. */
const FINE = 4;
/**
 * A band along the thread from cell a to cell b, with cell 0 at bay k and height 0.
 * It lies between two radii, and between two heights over the thread.
 */
export function spiral(k: number, a: number, b: number, r0: number, r1: number, low: number, high: number): BufferGeometry {
  const n = Math.ceil((b - a) * FINE), points: number[] = [], index: number[] = [];
  const at = (i: number, r: number, up: number) => { const c = a + (b - a) * i / n, t = (k + c) * STEP; points.push(r * Math.sin(t), c * RISE + up, r * Math.cos(t)); };
  // Each side has its own points, so its edges stay sharp.
  for (const [from, to] of [[[r0, high], [r1, high]], [[r1, low], [r0, low]], [[r1, high], [r1, low]], [[r0, low], [r0, high]]]) {
    const first = points.length / 3;
    for (let i = 0; i <= n; i++) { at(i, from[0], from[1]); at(i, to[0], to[1]); }
    for (let i = 0; i < n; i++) { const j = first + 2 * i; index.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  for (const i of [0, n]) {
    const j = points.length / 3;
    at(i, r0, low); at(i, r1, low); at(i, r1, high); at(i, r0, high);
    index.push(...(i ? [j, j + 2, j + 1, j, j + 3, j + 2] : [j, j + 1, j + 2, j, j + 2, j + 3]));
  }
  const g = new BufferGeometry().setIndex(index);
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  // The surface shader reads uv as a shift, and these bands have none.
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  return g;
}
