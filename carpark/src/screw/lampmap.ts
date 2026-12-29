// Where the screw's lamps hang, how far each is on, and their light level at any point.
// Each cell has a tube along its middle, and the tubes turn with the tower.
// One more tube runs round the tower at the nut, and stands still.
import { type N, T } from '../gpu.ts';
import { CELLS, COIL, HEAD, HOLE, PIT, RING, RISE, SINK, STEP } from './dims.ts';
import { LAMPS } from './sensors.ts';

/** A cell's tube: its ends from the middle, and its height over the floor. */
export const TUBE = { from: 7.7, to: 11.7, high: 2.04 };
/** The nut's tube: its radius and its height. */
export const COLLAR = { r: HOLE - 0.12, y: -0.55 };
/** The tube round the foot of the thread. */
export const BASE = { r: 3.3, y: PIT + 0.75 };
/** How far each tube is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
const lampOn = T.uniformArray(ON, 'float');
/** The tower's place in cells, and how far the nut's tube and the foot's tube are on. */
export const place = T.uniform(0), collar = T.uniform(0), foot = T.uniform(0);

const { abs, atan, clamp, cos, dot, floor, int, length, max, mod, round, sign, sin, smoothstep, step, vec2, vec3 } = T;
/** The bay at p, and the number of the coil that it stands on. Even coils belong to ramp 0. */
export function coilAt(p: N) {
  const a = atan(p.x, p.z).div(STEP).toVar();
  return { a, c: floor(p.y.add(SINK).div(RISE).sub(a).sub(RING / 4).div(RING / 2)).toVar() };
}
/** The place on coil c at bay a, in cells of its ramp. */
export const cellAt = (a: N, c: N) => place.add(a).add(RING / 4).add(c.mul(RING / 2));
/** The nearest cell to q, the one beside it, and how much that one counts. It counts in full on the border. */
export function cellsBy(q: N) {
  const n = round(q).toVar(), off = q.sub(n).toVar();
  return { n, beside: n.add(sign(off)).toVar(), share: smoothstep(0, 0.5, abs(off)).toVar() };
}
/** How far the lamp of cell n on coil c is on. Past the ends of a ramp there is none. */
export const lampAt = (c: N, n: N) => lampOn.element(int(clamp(n, 0, CELLS - 1).add(mod(c.add(200), 2).mul(CELLS)).add(0.5))).mul(step(-0.5, n)).mul(step(n, CELLS - 0.5));
/** The floor of cell n, and its way out in x and z. q is the place at bay a. */
export const floorOf = (n: N) => n.sub(place).mul(RISE);
export const wayOf = (a: N, q: N, n: N) => { const t = a.add(n).sub(q).mul(STEP).toVar(); return vec2(sin(t), cos(t)); };
/** The height of p over coil c. */
export const over = (p: N, a: N, c: N) => p.y.sub(a.add(RING / 4).add(c.mul(RING / 2)).mul(RISE));
/** How much a coil lights a point that lies this high over it. Two coils meet at the same level on their border. */
export const reaches = (high: N) => smoothstep(COIL / 2, COIL, abs(high.sub(COIL / 2))).oneMinus();
/** The cell lamps do not reach the core. */
export const band = (p: N) => smoothstep(4.5, 7.2, length(p.xz));
/** From p to the nearest point of the tube of cell n. */
export const toTube = (p: N, way: N, n: N) => {
  const t = clamp(dot(p.xz, way), TUBE.from, TUBE.to).toVar();
  return vec3(way.x.mul(t).sub(p.x), floorOf(n).add(TUBE.high).sub(p.y), way.y.mul(t).sub(p.z));
};
// From p to the nearest point of a round tube.
const toRound = (p: N, { r, y }: typeof COLLAR) => {
  const k = T.float(r).div(max(length(p.xz), 0.01)).sub(1);
  return vec3(p.x.mul(k), T.float(y).sub(p.y), p.z.mul(k));
};
/** From p to the nearest point of the nut's tube, and of the foot's tube. */
export const toCollar = (p: N) => toRound(p, COLLAR), toFoot = (p: N) => toRound(p, BASE);

/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const { a, c } = coilAt(p), high = over(p, a, c).toVar();
  const at = (coil: N, up: N) => { const { n, beside, share } = cellsBy(cellAt(a, coil)); return max(lampAt(coil, n), lampAt(coil, beside).mul(share)).mul(reaches(up)); };
  const to = step(COIL / 2, high).mul(2).sub(1).toVar();
  const cells = max(at(c, high), at(c.add(to), high.sub(to.mul(COIL)))).mul(band(p));
  const nut = smoothstep(1, 6, length(toCollar(p))).oneMinus().mul(collar), base = smoothstep(1, 11, length(toFoot(p))).oneMinus().mul(foot);
  return max(cells, max(nut, base));
});
/** 1 in the pit and on the tower. */
export const inside = T.Fn(([p]: N[]) => smoothstep(HOLE + 0.02, HOLE + 0.08, length(p.xz)).oneMinus().mul(step(PIT - 0.05, p.y)).mul(step(p.y, HEAD)));
