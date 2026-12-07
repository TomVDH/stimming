// Roof clutter spots: stair huts, water tanks and air-con units on flat roofs.
// Items line up with the roof's longest wall and keep clear of the edges.
import type { Site } from './site.ts';
import { heightOf, rand } from './heights.ts';

export const HUT = 0, TANK = 1, UNIT = 2;
export interface RoofItem {
  kind: number;
  x: number;
  z: number;
  // The roof height under the item, and the item's size in metres.
  y: number;
  w: number;
  d: number;
  h: number;
  // Turn about the vertical, in radians.
  rot: number;
}

// Clearance from the roof edge, and the roof sizes that get each kind, in metres and square metres.
const EDGE = 1.2, HUT_AREA = 120, TANK_AREA = 200;
// One air-con unit per this many square metres, at most UNITS_MAX a roof.
const UNIT_AREA = 70, UNITS_MAX = 14;
// Tries per item before it gives up.
const TRIES = 12;

// True if p lies inside the ring.
export function inside(r: [number, number][], x: number, z: number) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
// The distance from p to the ring's nearest edge.
export function edgeDist(r: [number, number][], x: number, z: number) {
  let d = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j], [bx, bz] = r[i], ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return d;
}

export function findRoofItems(site: Site, hMin: number, hMax: number): RoofItem[] {
  const u = site.unit, out: RoofItem[] = [];
  site.blds.forEach((b, bi) => {
    const ring: [number, number][] = [];
    for (let i = 1; i + 1 < b.length; i += 2) ring.push([b[i] * u, b[i + 1] * u]);
    const f = ring[0], l = ring[ring.length - 1];
    if (ring.length > 1 && f[0] === l[0] && f[1] === l[1]) ring.pop();
    if (ring.length < 3) return;
    let area = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, rot = 0, long = 0;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      area += ax * bz - bx * az;
      minX = Math.min(minX, ax); maxX = Math.max(maxX, ax); minZ = Math.min(minZ, az); maxZ = Math.max(maxZ, az);
      const len = Math.hypot(bx - ax, bz - az);
      if (len > long) { long = len; rot = Math.atan2(bx - ax, bz - az); }
    }
    area = Math.abs(area) / 2;
    if (area < 40) return;
    const y = heightOf(b, bi, u, hMin, hMax);
    let seed = bi * 13.37;
    // Drops one item at a free spot, at least `clear` metres from the edge and from other items.
    const placed: RoofItem[] = [];
    const drop = (kind: number, w: number, d: number, h: number) => {
      const clear = EDGE + Math.max(w, d) / 2;
      for (let t = 0; t < TRIES; t++) {
        const x = minX + (maxX - minX) * rand(seed += 1.7), z = minZ + (maxZ - minZ) * rand(seed += 1.7);
        if (!inside(ring, x, z) || edgeDist(ring, x, z) < clear) continue;
        if (placed.some(p => Math.hypot(p.x - x, p.z - z) < (Math.max(p.w, p.d) + Math.max(w, d)) / 2 + 0.6)) continue;
        const it = { kind, x, z, y, w, d, h, rot };
        placed.push(it);
        return;
      }
    };
    if (area > HUT_AREA) drop(HUT, 3 + rand(seed + 0.1) * 2, 3 + rand(seed + 0.2) * 2, 2.6 + rand(seed + 0.3) * 0.8);
    if (area > TANK_AREA && rand(seed + 0.4) < 0.6) { const r = 1 + rand(seed + 0.5) * 0.6; drop(TANK, 2 * r, 2 * r, 2.2 + rand(seed + 0.6)); }
    const units = Math.min(UNITS_MAX, Math.floor(area / UNIT_AREA * (0.5 + rand(seed + 0.7))));
    for (let k = 0; k < units; k++) drop(UNIT, 1.2, 0.8, 1.0);
    out.push(...placed);
  });
  return out;
}
