// Where the barge's lamps hang, how far each is on, and their light level at any point.
// Each bay has one tube a level, over both rows. One long tube lights the double bottom.
// The places here are those of the level hull.
import { type N, T } from '../gpu.ts';
import { BACK, BAY, BAYS, BOTTOM, CUT, FLOOR, HALF, LEVELS, levelY, ROOF } from './dims.ts';
import { toHull } from './hull.ts';
import { LAMPS } from './sensors.ts';

/** A bay's tube: its ends in z, and its height over the floor. */
export const TUBE = { from: -7.1, to: -1.6, high: BAY.H - 0.24 };
/** The tube of the double bottom: its half length, its height and its place in z. */
export const BILGE = { half: 22, y: FLOOR - 0.3, z: 0.4 };
/** How far each tube is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
const lampOn = T.uniformArray(ON, 'float');
/** How far the tube of the double bottom is on. */
export const bilge = T.uniform(0);

const { abs, clamp, float, floor, int, max, round, sign, smoothstep, step, vec3 } = T;
/** How far the lamp of bay b on level l is on. */
export const lampAt = (b: N, l: N) => lampOn.element(int(clamp(l, 0, LEVELS - 1).mul(BAYS).add(clamp(b, 0, BAYS - 1)).add(0.5))).mul(step(-0.5, b)).mul(step(b, BAYS - 0.5)).mul(step(-0.5, l)).mul(step(l, LEVELS - 0.5));
/** The four lamps nearest to q, and how much each counts. Two lamps count the same on their border. */
export function lampsBy(q: N): { b: N; l: N; k: N }[] {
  const at = q.x.div(BAY.L).add((BAYS - 1) / 2).toVar(), n = round(at).toVar(), off = at.sub(n).toVar();
  const l = floor(q.y.sub(levelY(0)).div(BAY.H)).toVar(), high = q.y.sub(l.mul(BAY.H)).sub(levelY(0)).toVar();
  const way = step(BAY.H / 2, high).mul(2).sub(1).toVar();
  const reaches = (h: N) => smoothstep(BAY.H / 2, BAY.H, abs(h.sub(BAY.H / 2))).oneMinus();
  const own = reaches(high).toVar(), next = reaches(high.sub(way.mul(BAY.H))).toVar(), side = smoothstep(0, 0.5, abs(off)).toVar();
  const beside = n.add(sign(off)).toVar(), over = l.add(way).toVar();
  return [{ b: n, l, k: own }, { b: beside, l, k: own.mul(side) }, { b: n, l: over, k: next }, { b: beside, l: over, k: next.mul(side) }];
}
/** From q to the nearest point of the tube of bay b on level l. */
export const toTube = (q: N, b: N, l: N) => vec3(b.sub((BAYS - 1) / 2).mul(BAY.L).sub(q.x), l.mul(BAY.H).add(levelY(0) + TUBE.high).sub(q.y), clamp(q.z, TUBE.from, TUBE.to).sub(q.z));
/** From q to the nearest point of the double bottom's tube. */
export const toBilge = (q: N) => vec3(clamp(q.x, -BILGE.half, BILGE.half).sub(q.x), float(BILGE.y).sub(q.y), float(BILGE.z).sub(q.z));

/** The lamps' level at p in the world, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const q = toHull(p).toVar();
  let most: N = smoothstep(0.5, 7, toBilge(q).length()).oneMinus().mul(bilge).mul(step(q.y, FLOOR - 0.1));
  for (const { b, l, k } of lampsBy(q)) most = max(most, lampAt(b, l).mul(k).mul(step(FLOOR - 0.1, q.y)));
  return most;
});
/** 1 inside the hull, in hull places. The face of the cut is outside. */
export const within = (q: N) => step(abs(q.x), HALF - 0.05).mul(step(BACK - 0.02, q.z)).mul(smoothstep(CUT - 0.06, CUT - 0.01, q.z).oneMinus()).mul(step(BOTTOM + 0.05, q.y)).mul(step(q.y, ROOF + 0.02));
export const inside = T.Fn(([p]: N[]) => within(toHull(p).toVar()));
