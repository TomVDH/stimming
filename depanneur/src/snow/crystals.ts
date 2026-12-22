// The sites stay on the set. Only a gust can lift a crystal.
import { SNOW, WALK } from '../measures.ts';
import { noise, out, type Snow } from './grid.ts';

export const GLINT = { amount: 2.2, size: 0.011, count: 0.8, spread: 0.1, lift: 1 };
export interface Site { x: number; y: number; z: number; cell: number; sill?: boolean }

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
    const count = Math.floor(area * (car ? 82 : 64) + rand());
    for (let j = 0; j < count; j++) {
      let u = rand(), v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const px = x + ax * u + bx * v, py = y + ay * u + by * v, pz = z + az * u + bz * v;
      if (py < floor || (!car && (out(px, pz) < .04 || out(px, pz) > .65))) continue;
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

/** Loose powder peels away in patches along the exposed edges. */
export function crystals(snow: Snow, sites: Site[]) {
  const at = new Float32Array(sites.length * 4), last = new Float32Array(at.length);
  const facets = new Float32Array(at.length), flight = new Float32Array(sites.length);
  // Neighbours share one wind sample per metre down the block.
  const fronts = new Map<number, number>();
  const grains = sites.map((site, i) => {
    const rand = (salt: number) => noise(i, salt, 11);
    const angle = 2 * Math.PI * rand(1), tilt = 1.5 * Math.sqrt(rand(2));
    facets.set([Math.cos(angle) * tilt, 1, Math.sin(angle) * tilt, 0.65 + 0.65 * rand(3)], 4 * i);
    const high = site.cell < 0, roof = site.y > 6;
    const patch = noise(site.x * 1.4, site.z * 1.4, 71);
    return {
      site, rank: rand(4), high, lip: (roof || site.sill) && site.z > site.x,
      threshold: high ? .09 + .52 * patch + .51 * rand(5) : .045 + rand(5) * 1.6,
      life: site.sill ? .78 + .5 * rand(6) : high ? 1.72 + .96 * rand(6) : .65 + .8 * rand(6),
      drift: .18 + .25 * rand(7), rise: high ? .045 + .068 * rand(8) : .02 + .045 * rand(8),
      fall: site.sill ? .3 + .23 * rand(11) : high ? (roof ? .86 : .54) + .58 * rand(11) : 0,
      delay: 1.18 * patch + .31 * rand(9), curl: rand(10) * 2 - 1,
      age: -1, ready: true, base: 0, strength: 1, wait: 0, lift: 1,
    };
  });
  return {
    at, last, facets, flight,
    step(dt: number, wx: number, wz: number, gust: number, settings = GLINT, gustAt?: (metres: number) => number) {
      last.set(at);
      const speed = Math.hypot(wx, wz);
      const wind = Math.min(1, speed / 3) * settings.lift;
      const drag = Math.min(1, 7 / Math.max(.01, speed));
      fronts.clear();
      for (let i = 0; i < grains.length; i++) {
        const grain = grains[i], k = 4 * i, { site, threshold, life } = grain;
        const y = site.cell < 0 ? site.y : freshHeight(snow, site.cell);
        flight[i] = 0;
        if (grain.rank >= settings.count || !y || !dt || !settings.lift) {
          grain.age = -1;
          grain.ready = true;
          grain.wait = 0;
        }
        if (grain.rank >= settings.count || !y) { at[k + 3] = 0; continue; }
        let local = gust;
        if (grain.high && gustAt && wind > 0 && dt > 0) {
          const u = Math.round((site.x * wx + site.z * wz) / speed);
          local = fronts.get(u) ?? gustAt(u);
          fronts.set(u, local);
        }
        const force = wind * local;
        if (force < threshold * .55) { grain.ready = true; grain.wait = 0; }
        if (grain.age < 0) {
          at[k] = site.x; at[k + 1] = y; at[k + 2] = site.z;
          grain.strength = dt ? Math.min(1, grain.strength + dt * 2) : 1;
          at[k + 3] = grain.strength;
          const pulling = dt > 0 && grain.ready && force >= threshold;
          if (pulling) grain.wait += dt;
          if (pulling && (!grain.high || grain.wait >= grain.delay)) {
            grain.ready = false;
            grain.age = 0;
            grain.base = y;
            grain.lift = .68 + .46 * Math.min(1, force);
          }
        }
        if (grain.age >= 0) {
          grain.age += dt;
          const t = Math.min(1, grain.age / life);
          const phase = t * (10 + grain.curl * 3) + grain.curl * 4;
          const turn = Math.sin(phase);
          const carry = dt * grain.drift * drag * (.86 - .38 * t + .2 * turn);
          at[k] += wx * carry;
          // The front wall turns the wind along the ledge.
          at[k + 2] += (grain.lip ? Math.abs(wz) * .24 : wz) * carry;
          if (site.sill && grain.lip) at[k + 2] += dt * (.22 + .2 * turn);
          else if (grain.high) at[k + 2] += dt * (.16 * grain.curl + .48 * turn);
          // The eddy carries powder sideways before it sinks past the lip.
          const curl = Math.sin(Math.PI * t) * (1 + .42 * Math.cos(phase));
          at[k + 1] = grain.base + grain.rise * grain.lift * curl - grain.fall * t * t;
          // Tumbling sill powder catches the light at each turn.
          flight[i] = site.sill ? .42 + 2.6 * turn ** 8 : .84 + .16 * turn;
          at[k + 3] = 1 - t ** 3;
          if (t >= 1) {
            grain.age = -1; grain.strength = 0;
            if (grain.high) { grain.ready = true; grain.wait = 0; }
          }
        }
        // The first visible frame has no motion from the old site.
        if (!last[k + 3]) {
          last[k] = at[k]; last[k + 1] = at[k + 1]; last[k + 2] = at[k + 2];
        }
      }
    },
  };
}
