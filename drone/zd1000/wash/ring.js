// The full maps hold eight floors round the drone, as a ring in v.
// A map row stands for the one wall height in [base, base + h) with that v.
// The drone climbs: base steps a floor, and the freed rows take a fresh floor.
import { uniform, vec2, floor, abs } from 'three/tsl';
import { WALL, baseFor } from './layout.js';
export { ringBoxes } from './layout.js';

const H = WALL.h, F = WALL.floor, FLOORS = Math.round(H / F);

/** The ring's base height in metres, a whole number of floors. */
export const ringBase = uniform(0);
/** The base before the last step, for the renew pass. */
export const ringOld = uniform(0);

const wrap = (a, b) => a.sub(b).sub(floor(a.sub(b).div(H)).mul(H)).add(b);
/** The wall height of map row v, in metres, for a base. */
export const ringY = (v, base = ringBase) => wrap(v.mul(H), base);
/** Wall metres of a map texel. */
export const ringP = q => vec2(q.x.mul(WALL.w), ringY(q.y));
/** True for wall heights the ring holds. */
export const inRing = y => y.greaterThanEqual(ringBase).and(y.lessThan(ringBase.add(H)));
/** True where a step of base gave the row a new floor. */
export const renewed = v => abs(ringY(v).sub(ringY(v, ringOld))).greaterThan(H / 2);
/** Map v of a full-wall v, nearest to a reference v; undoes the wrap for a patch. */
export const unwrapV = (v, ref) => v.add(floor(ref.sub(v).add(0.5)));

/** Points the ring at height y; true when base stepped. */
export function followRing(y) {
  const b = baseFor(y, ringBase.value);
  if (b === ringBase.value) return false;
  ringOld.value = ringBase.value;
  ringBase.value = b;
  return true;
}

/** Centres the ring on height y with no renew. */
export function startRing(y) {
  ringBase.value = ringOld.value = (Math.floor(y / F) - FLOORS / 2) * F;
}
