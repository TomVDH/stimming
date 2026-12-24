// Lines and bends in a chain, for lanes and tracks. Pure: no three.js here.
/** A line (r 0) or a bend: its start on the path, the point and heading there, and its length. turn is 1 to the right, -1 to the left. */
export interface Seg { s: number; x: number; z: number; dx: number; dz: number; long: number; r: number; turn: 1 | -1 }
/** Lengths in metres. */
export interface Chain { x: number; z: number; long: number; segs: Seg[] }
export interface Pose { x: number; z: number; dx: number; dz: number }
/** The point and heading at d metres on a line or a bend. */
function along(g: Seg, d: number, out: Pose): Pose {
  // The right of a heading (dx, dz) is (-dz, dx).
  const a = g.r ? d / g.r : 0, sin = Math.sin(a), cos = Math.cos(a), rx = -g.dz * g.turn, rz = g.dx * g.turn;
  const on = g.r ? g.r * sin : d, off = g.r * (1 - cos);
  out.dx = g.dx * cos + rx * sin;
  out.dz = g.dz * cos + rz * sin;
  out.x = g.x + g.dx * on + rx * off;
  out.z = g.z + g.dz * on + rz * off;
  return out;
}
/** The point and heading at s metres along a chain. It runs on past both ends. */
export function poseOn({ segs }: Chain, s: number, out: Pose): Pose {
  let i = segs.length - 1;
  while (i && segs[i].s > s) i--;
  return along(segs[i], s - segs[i].s, out);
}
/** Draws a chain piece by piece. */
export function pen(x: number, z: number, dx: number, dz: number) {
  const segs: Seg[] = [], at = { x, z, dx, dz, s: 0 };
  function add(long: number, r: number, turn: 1 | -1) {
    if (long < 1e-6) return;
    const g = { ...at, long, r, turn }, p = along(g, long, { x: 0, z: 0, dx: 1, dz: 0 });
    segs.push(g);
    Object.assign(at, p, { s: at.s + long });
  }
  return {
    at, segs,
    /** Goes straight on to this x or z, and returns the length there. */
    to: (v: number) => { add((v - (at.dx ? at.x : at.z)) * (at.dx + at.dz), 0, 1); return at.s; },
    bend: (turn: 1 | -1, r: number, a = Math.PI / 2) => add(r * a, r, turn),
    /** The bends of a path add up to right angles, so its heading ends on an axis. */
    square() { at.dx = Math.round(at.dx); at.dz = Math.round(at.dz); },
    chain: (): Chain => ({ x: segs[0].x, z: segs[0].z, long: at.s, segs }),
  };
}
export type Pen = ReturnType<typeof pen>;
