// Car lanes through the junction: in along one road, straight across, out along the far road.
// Tokyo drives on the left, so a lane keeps to its driver's left.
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

export function findLanes(cs: Crossing[], plan: Layout, surface: Surface): Lane[] {
  const out: Lane[] = [];
  const mid = (c: Crossing) => [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2];
  // How far the road runs out from p along d, by the road surface.
  const run = (x: number, z: number, dx: number, dz: number) => {
    let k = 0;
    while (k < REACH && surface.has(x + dx * (k + 1), z + dz * (k + 1))) k += 1;
    return k;
  };
  for (const s of plan.sides) {
    // The far road: the side whose outward direction most opposes this one.
    let far = null, best = OPPOSED;
    for (const t of plan.sides) {
      const d = s.ox * t.ox + s.oz * t.oz;
      if (t !== s && d < best) { best = d; far = t; }
    }
    if (!far) continue;
    const c = cs[s.i], f = cs[far.i];
    const [cx, cz] = mid(c), [fx, fz] = mid(f);
    // Drivers come in along -o; their left is (-oz, ox). Out along o', their left is (o'z, -o'x).
    const lx = -s.oz, lz = s.ox, rx = far.oz, rz = -far.ox;
    const lanes = Math.max(1, Math.min(MAX_LANES, Math.floor(c.len / 2 / LANE_W)));
    const lanesOut = Math.max(1, Math.min(MAX_LANES, Math.floor(f.len / 2 / LANE_W)));
    for (let k = 0; k < lanes; k++) {
      const off = (k + 0.5) * c.len / 2 / lanes;
      const offOut = (Math.min(k, lanesOut - 1) + 0.5) * f.len / 2 / lanesOut;
      const sx = cx + s.ox * (HALF_ZEBRA + STOP) + lx * off, sz = cz + s.oz * (HALF_ZEBRA + STOP) + lz * off;
      const din = run(sx, sz, s.ox, s.oz);
      const ex = fx + far.ox * (HALF_ZEBRA + 1) + rx * offOut, ez = fz + far.oz * (HALF_ZEBRA + 1) + rz * offOut;
      const dout = run(ex, ez, far.ox, far.oz);
      if (din < 20 || dout < 20) continue;
      const p = [sx + s.ox * din, sz + s.oz * din, sx, sz, ex, ez, ex + far.ox * dout, ez + far.oz * dout];
      const at = new Float32Array(4);
      for (let i = 1; i < 4; i++) at[i] = at[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]);
      out.push({ pts: new Float32Array(p), at, len: at[3], stop: at[1], group: s.group });
    }
  }
  return out;
}
