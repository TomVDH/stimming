// Where the lamps of the field hang, how far each is on, and their light level at any point.
// The lamps hang on nine wires. A tube hangs in each cabin.
import { type N, T } from '../gpu.ts';
import { CABINS, CELL, cellX, cellZ, COLS, EDGE, FACE, LANE, STREET } from './dims.ts';
import { ACROSS, LAMPS, WIRES } from './sensors.ts';

/** The lamps' height, and the way from one to the next along x and z. */
export const HANG = { y: 5.7, dx: CELL, dz: 2 * LANE };
/** A cabin: its ends from its middle, half its width inside, its ceiling, and its tube's half length. */
export const ROOM = { out: FACE, in: 2.3, half: 1.62, high: 2.9, tube: 1.7 };
export const ALL = LAMPS + 2 * CABINS.length;
/** How far each lamp is on, 0 to 1. The last ones are in the cabins: out, then in. */
export const ON = new Float32Array(ALL);
const lampOn = T.uniformArray(ON, 'float');

const { abs, clamp, dot, floor, int, max, mix, round, sign, smoothstep, step, vec3 } = T;
const get = (i: N) => lampOn.element(int(i.add(0.5)));
const X0 = cellX(1), Z0 = cellZ(0), CX = cellX(COLS - 1);

/** The four lamps round p: the place of each, and how much it counts. A lamp fades out before the next one takes its place. */
export function lampsBy(p: N): { at: N; on: N }[] {
  const u = p.x.sub(X0).div(HANG.dx).toVar(), v = p.z.sub(Z0).div(HANG.dz).toVar(), i = floor(u).toVar(), j = floor(v).toVar();
  return [0, 1].flatMap(a => [0, 1].map(b => {
    const m = i.add(a).toVar(), n = j.add(b).toVar();
    const real = step(-0.5, m).mul(step(m, ACROSS - 0.5)).mul(step(-0.5, n)).mul(step(n, WIRES - 0.5));
    const near = smoothstep(0.62, 1, abs(u.sub(m))).oneMinus().mul(smoothstep(0.62, 1, abs(v.sub(n))).oneMinus());
    const on = get(clamp(n, 0, WIRES - 1).mul(ACROSS).add(clamp(m, 0, ACROSS - 1))).mul(real).mul(near).toVar();
    return { at: vec3(m.mul(HANG.dx).add(X0), HANG.y, n.mul(HANG.dz).add(Z0)).toVar(), on };
  }));
}
/** The cabin nearest to p: the nearest point of its tube, and how far it is on. */
export function cabinTube(p: N): { at: N; on: N } {
  const s = sign(p.x.add(1e-4)).toVar(), k = clamp(round(p.z.div(4 * LANE)), -1, 1).toVar(), x = s.mul(CX).toVar();
  return { at: vec3(clamp(p.x, x.sub(ROOM.tube), x.add(ROOM.tube)), ROOM.high - 0.14, k.mul(4 * LANE)).toVar(), on: get(step(0, s).mul(CABINS.length).add(k.oneMinus()).add(LAMPS)).toVar() };
}
/** 1 in the cabins. */
export const inCabin = T.Fn(([p]: N[]) => {
  const off = abs(p.x).sub(CX), z = p.z.sub(clamp(round(p.z.div(4 * LANE)), -1, 1).mul(4 * LANE));
  return step(-ROOM.in, off).mul(step(off, ROOM.out - 0.02)).mul(step(abs(z), ROOM.half + 0.02)).mul(step(p.y, ROOM.high + 0.01)).mul(step(STREET - 0.05, p.y));
});
/** 1 on the field, up to its lamps. */
export const onField = T.Fn(([p]: N[]) => step(abs(p.x), EDGE.x).mul(step(EDGE.back, p.z)).mul(step(p.z, EDGE.front + 0.05)).mul(smoothstep(HANG.y, HANG.y + 0.4, p.y).oneMinus()).mul(step(STREET - 0.05, p.y)));

/** How much of a lamp's light goes to p: the shade keeps it in a wide cone. to: the way from p to the lamp. */
export const cone = (to: N) => smoothstep(0.42, 0.85, to.y);
/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const sum = T.float(0).toVar(), room = inCabin(p).toVar();
  for (const { at, on } of lampsBy(p)) { const q = at.sub(p).toVar(); sum.addAssign(on.mul(cone(q.div(max(dot(q, q).sqrt(), 1e-3))))); }
  return mix(clamp(sum, 0, 1).mul(onField(p)), cabinTube(p).on, room);
});
