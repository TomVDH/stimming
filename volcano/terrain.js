// Volcano terrain: one height function in metres, at true scale.
// The mesh and the sim both read it, so bombs land on the drawn ground.
// The active cone comes from cone.bin: a shape that dev/bake.mjs wore down with water.
import { CRATER_R, EYE, GRID, plain, profile, smooth } from './land.js';
export { CRATER_R, EYE, noise3, VILLAGE } from './land.js';

async function unpack(name) {
  const at = new URL(name, import.meta.url);
  // Node has no fetch for files; the tests read it there.
  const body = at.protocol === 'file:' ? new Blob([await (await import('node:fs/promises')).readFile(at)]).stream() : (await fetch(at)).body;
  return new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
/** The cone's heights, in quarter metres above the sea-cloud level. */
export const CONE = await (async () => {
  const b = await unpack('./cone.bin');
  const { w, h } = GRID, n = w * h, out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const s = b[i] | b[i + n] << 8, x = i % w;
    out[i] = (s >> 1 ^ -(s & 1)) + (x ? out[i - 1] : 0) + (i >= w ? out[i - w] : 0) - (x && i >= w ? out[i - w - 1] : 0);
  }
  return out;
})();

/** The broken mountain's heights, as CONE, and how hot its ground is, 0 to 255, at half the grid. dev/break.mjs makes the file. */
export async function loadBroken() {
  const b = await unpack('./broken.bin'), { w, h } = GRID, n = w * h, heights = new Int16Array(n);
  let d = 0;
  for (let i = 0; i < n; i++) { const s = b[i] | b[i + n] << 8; d = (i % w ? d : 0) + (s >> 1 ^ -(s & 1)); heights[i] = CONE[i] + d; }
  return { heights, hot: b.subarray(n * 2) };
}
let ground = CONE;
/** The heights that height() reads from now on. */
export function setGround(heights) { ground = heights; }

/** The cone's mean shape, for the side that nobody sees. */
const back = r => profile(r) * smooth(5700, 4500, r);

export function height(x, z) {
  const u = (x - GRID.x0) / GRID.dx, v = (z - GRID.z0) / GRID.dx, r = Math.hypot(x, z);
  if (r > 5700 || u < 0 || v < 0 || u >= GRID.w - 1 || v >= GRID.h - 1) return plain(x, z) + (r < 5700 ? back(r) : 0);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GRID.w + i;
  const h = ((ground[k] * (1 - a) + ground[k + 1] * a) * (1 - b) + (ground[k + GRID.w] * (1 - a) + ground[k + GRID.w + 1] * a) * b) / 4;
  // Behind the ridge the file ends; the mean shape takes over.
  const e = smooth(-1500, -2100, z);
  return e ? h * (1 - e) + (plain(x, z) + back(r)) * e : h;
}
export const RIM_H = height(CRATER_R, 0);
// The eye: a person on a rise at the village's edge.
EYE[1] = height(EYE[0], EYE[2]) + 14;

// The ground normal from central differences.
export function normalAt(x, z, e = 4) {
  const hx = height(x + e, z) - height(x - e, z);
  const hz = height(x, z + e) - height(x, z - e);
  const nx = -hx, ny = 2 * e, nz = -hz;
  const l = Math.hypot(nx, ny, nz);
  return [nx / l, ny / l, nz / l];
}
