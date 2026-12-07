// Car lanes through the junction: in along one road, straight across, out along the far road.
// A lane keeps to its driver's left in Tokyo, and to the right where side is -1.
import type { Surface } from '../city/surface.ts';
import type { Crossing, Layout } from '../crowd/junction.ts';

export interface Lane {
  // Flat x, z pairs: far end, stop line, far side of the junction, exit end.
  pts: Float32Array;
  // Distance along the lane at each point.
  at: Float32Array;
  len: number;
  // Distance to the stop line.
  stop: number;
  // The signal group of the road the lane comes in on.
  group: 0 | 1;
}

// Metres: zebra half width, stop line past it, the most road a lane takes, lane width.
const HALF_ZEBRA = 2.25, STOP = 1.5, REACH = 180, LANE_W = 3.2, MAX_LANES = 3;
// Roads meet head on when their outward directions point this far apart.
const OPPOSED = -0.8;
// A road with no head-on partner pairs with one this far apart, about 100 degrees or more.
const BENT = -0.2;

// side: 1 where traffic keeps left, -1 where it keeps right.
export function findLanes(cs: Crossing[], plan: Layout, surface: Surface, side = 1): Lane[] {
  const out: Lane[] = [];
  const mid = (c: Crossing) => [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2];
  // How far the road runs out from p along d, by the road surface.
  const run = (x: number, z: number, dx: number, dz: number) => {
    let k = 0;
    while (k < REACH && surface.has(x + dx * (k + 1), z + dz * (k + 1))) k += 1;
    return k;
  };
  // The lanes in over zebra c along -o and out over zebra f along fo.
  const through = (c: Crossing, f: Crossing, [ox, oz]: [number, number], [fox, foz]: [number, number], group: 0 | 1) => {
    const lanes: Lane[] = [];
    const [cx, cz] = mid(c), [fx, fz] = mid(f);
    // Drivers come in along -o; their left is (-oz, ox). Out along fo, their left is (foz, -fox).
    const lx = -oz * side, lz = ox * side, rx = foz * side, rz = -fox * side;
    const n = Math.max(1, Math.min(MAX_LANES, Math.floor(c.len / 2 / LANE_W)));
    const nOut = Math.max(1, Math.min(MAX_LANES, Math.floor(f.len / 2 / LANE_W)));
    for (let k = 0; k < n; k++) {
      const off = (k + 0.5) * c.len / 2 / n;
      const offOut = (Math.min(k, nOut - 1) + 0.5) * f.len / 2 / nOut;
      const sx = cx + ox * (HALF_ZEBRA + STOP) + lx * off, sz = cz + oz * (HALF_ZEBRA + STOP) + lz * off;
      const din = run(sx, sz, ox, oz);
      const ex = fx + fox * (HALF_ZEBRA + 1) + rx * offOut, ez = fz + foz * (HALF_ZEBRA + 1) + rz * offOut;
      const dout = run(ex, ez, fox, foz);
      if (din < 20 || dout < 20) continue;
      const p = [sx + ox * din, sz + oz * din, sx, sz, ex, ez, ex + fox * dout, ez + foz * dout];
      const at = new Float32Array(4);
      for (let i = 1; i < 4; i++) at[i] = at[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]);
      lanes.push({ pts: new Float32Array(p), at, len: at[3], stop: at[1], group });
    }
    return lanes;
  };
  // A zebra's own normal, turned to point away from the centre.
  const normal = (k: Crossing, ox: number, oz: number): [number, number] => {
    const nx = -k.dz, nz = k.dx;
    return nx * ox + nz * oz < 0 ? [-nx, -nz] : [nx, nz];
  };
  // The heading from the centre fails where the centre lies off the road; the zebras' normals then lead.
  const heads = [plan.sides.map(s => [s.ox, s.oz] as [number, number]), plan.sides.map(s => normal(cs[s.i], s.ox, s.oz))];
  plan.sides.forEach((s, si) => {
    // Straight across first; a bent junction then takes its most opposed arm that fits a lane.
    for (const [o, limit] of [[heads[0], OPPOSED], [heads[1], OPPOSED], [heads[0], BENT]] as const) {
      // The far roads: the sides whose outward directions oppose this one, most opposed first.
      const fars = o.map((t, ti) => ({ ti, d: o[si][0] * t[0] + o[si][1] * t[1] })).filter(f => f.ti !== si && f.d < limit).sort((a, b) => a.d - b.d);
      for (const { ti } of fars) {
        const lanes = through(cs[s.i], cs[plan.sides[ti].i], o[si], o[ti], s.group);
        if (!lanes.length) continue;
        out.push(...lanes);
        return;
      }
    }
  });
  return out;
}
