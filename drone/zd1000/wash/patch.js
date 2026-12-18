// The detail patch: a square of wall round the drone with fine maps.
// It moves only when the drone strays from its centre.
// A move is whole texels of every patch map, 512 to 2048: no resampling blur.
import { WALL } from './layout.js';

/**
 * @param {{ size?: number, recentre?: number, snap?: number }} [o] metres
 */
export function createPatch({ size = 10, recentre = 2, snap = size / 512 } = {}) {
  let cx = NaN, cy = NaN;
  const p = {
    x0: 0, y0: 0, size,
    /** @returns {boolean} true when the patch moved */
    follow(x, y) {
      if (Math.hypot(x - cx, y - cy) <= recentre) return false;
      cx = x; cy = y;
      p.x0 = Math.round((x - size / 2) / snap) * snap;
      p.y0 = Math.round((y - size / 2) / snap) * snap;
      return true;
    },
    /** @returns {[number, number]} */
    toUV: (x, y) => [(x - p.x0) / size, (y - p.y0) / size],
    /** @returns {[number, number]} */
    fromUV: (u, v) => [p.x0 + u * size, p.y0 + v * size],
    /** The patch in full-wall UV: u0, v0, u1, v1. */
    rect: () => [p.x0 / WALL.w, p.y0 / WALL.h, (p.x0 + size) / WALL.w, (p.y0 + size) / WALL.h]
  };
  return p;
}
