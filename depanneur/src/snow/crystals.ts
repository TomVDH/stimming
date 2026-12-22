// The sites stay on the set. Only a gust can lift a crystal.
import { SNOW, WALK } from '../measures.ts';
import { noise, out, type Snow } from './grid.ts';

export const GLINT = { amount: 2.2, size: 0.011, count: 0.8, spread: 0.1, lift: 1 };
export interface Site { x: number; y: number; z: number; cell: number }

/** Pick the tops of the car blankets and the outer strips of cornice. */
export function roofSites(sites: Site[], xyz: ArrayLike<number>, car: boolean) {
  let n = sites.length;
  const rand = () => noise(++n, 12, 5);
  // bake leaves triangles in world coordinates. Sample their upward projection.
  for (let i = 0; i < xyz.length; i += 9) {
    const x = xyz[i], y = xyz[i + 1], z = xyz[i + 2];
    const floor = car ? 1.24 : 6.5;
    if (Math.max(y, xyz[i + 4], xyz[i + 7]) < floor) continue;
    const ax = xyz[i + 3] - x, ay = xyz[i + 4] - y, az = xyz[i + 5] - z;
    const bx = xyz[i + 6] - x, by = xyz[i + 7] - y, bz = xyz[i + 8] - z;
    const area = (az * bx - ax * bz) * 0.5;
    if (area <= 0) continue;
    const count = Math.floor(area * (car ? 70 : 32) + rand());
    for (let j = 0; j < count; j++) {
      let u = rand(), v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const px = x + ax * u + bx * v, py = y + ay * u + by * v, pz = z + az * u + bz * v;
      if (py < floor || (!car && out(px, pz) < 0.04)) continue;
      sites.push({ x: px, y: py + 0.006, z: pz, cell: -1 });
    }
  }
}

/** Each patch sits on one side of a lane or beside the kerb. */
export function walkSites() {
  const { cell, x0, z0, nx } = SNOW;
  const sites: Site[] = [];
  const used = new Set<number>();
  let n = 0;
  const rand = () => noise(++n, 19, 78);
  for (const [x, z, rx, rz] of [
    [-9.5, 2.1, 1.1, 0.59], [-6.8, 0.94, 1.16, 0.4], [-4.2, 2.65, 1.15, 0.32],
    [-1.35, 2.6, 0.7, 0.49], [1.92, 0.38, 0.68, 0.42], [1.2, -2.7, 0.48, 0.96],
    [2.54, -5.3, 0.36, 1.3], [1.9, -8.4, 0.75, 1.13],
    [-2.43, 2.87, .69, .31], [.82, 2.81, .57, .36], [2.86, -.43, .34, .86],
  ]) {
    for (let j = 0; j < 100; j++) {
      const angle = rand() * Math.PI * 2, r = rand() ** 0.68;
      const i0 = Math.round((x + rx * r * Math.cos(angle) - x0) / cell);
      const j0 = Math.round((z + rz * r * Math.sin(angle) - z0) / cell);
      const k = j0 * nx + i0, px = x0 + i0 * cell, pz = z0 + j0 * cell;
      if (used.has(k) || out(px, pz) > WALK) continue;
      used.add(k);
      sites.push({ x: px, y: 0, z: pz, cell: k });
    }
  }
  return sites;
}

/** The four cells below a walk vertex must all hold fresh snow. */
export function freshHeight(s: Snow, k: number) {
  let sum = 0;
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= 1; i++) {
    const cell = k - j * s.nx - i;
    if (s.solid[cell] || s.rough[cell] || s.loose[cell] || s.h[cell] < 0.09 || Math.abs(s.h[cell] - s.full[cell]) > 0.012) return 0;
    sum += s.h[cell] + s.ground[cell];
  }
  return sum * 0.25 + 0.006;
}

/** A crystal leaves its site once per gust, then fades. */
export function crystals(snow: Snow, sites: Site[]) {
  const at = new Float32Array(sites.length * 4), last = new Float32Array(at.length);
  const facets = new Float32Array(at.length);
  const grains = sites.map((site, i) => {
    const rand = (salt: number) => noise(i, salt, 11);
    const angle = 2 * Math.PI * rand(1), tilt = 1.5 * Math.sqrt(rand(2));
    facets.set([Math.cos(angle) * tilt, 1, Math.sin(angle) * tilt, 0.65 + 0.65 * rand(3)], 4 * i);
    return { site, rank: rand(4), threshold: 0.045 + rand(5) * 1.6, life: 0.55 + 0.8 * rand(6),
      drift: 0.22 + 0.42 * rand(7), rise: 0.08 + 0.26 * rand(8), age: -1, ready: true, base: 0, strength: 1 };
  });
  return {
    at, last, facets,
    step(dt: number, wx: number, wz: number, gust: number, settings = GLINT) {
      last.set(at);
      const force = Math.min(1, Math.hypot(wx, wz) / 3) * gust * settings.lift;
      for (let i = 0; i < grains.length; i++) {
        const grain = grains[i], k = 4 * i, { site, threshold, life } = grain;
        const y = site.cell < 0 ? site.y : freshHeight(snow, site.cell);
        if (grain.rank >= settings.count || !y || !dt || !settings.lift) grain.age = -1;
        if (force < threshold * 0.55) grain.ready = true;
        if (grain.rank >= settings.count || !y) { at[k + 3] = 0; continue; }
        if (grain.age < 0) {
          at[k] = site.x; at[k + 1] = y; at[k + 2] = site.z;
          grain.strength = dt ? Math.min(1, grain.strength + dt * 2) : 1;
          at[k + 3] = grain.strength;
          if (dt > 0 && grain.ready && force >= threshold) {
            grain.ready = false;
            grain.age = 0;
            grain.base = y;
          }
        }
        if (grain.age >= 0) {
          grain.age += dt;
          const t = Math.min(1, grain.age / life);
          const carry = dt * grain.drift * (0.3 + 0.7 * t);
          at[k] += wx * carry;
          at[k + 2] += wz * carry;
          at[k + 1] = grain.base + 4 * grain.rise * t * (1 - t);
          at[k + 3] = 1 - t * t;
          if (t >= 1) { grain.age = -1; grain.strength = 0; }
        }
        // The first visible frame has no motion from the old site.
        if (!last[k + 3]) {
          last[k] = at[k]; last[k + 1] = at[k + 1]; last[k + 2] = at[k + 2];
        }
      }
    },
  };
}
