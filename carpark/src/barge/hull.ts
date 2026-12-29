// The hull's own group: it tilts about z at the deck. Its parts use the places of the level hull.
import { Group } from 'three';
import { T, type N } from '../gpu.ts';
import { scene } from '../scene/world.ts';
import { FLAP, QUAY } from './dims.ts';

/** Everything that floats. */
export const hull = new Group();
scene.add(hull);

// The hull's angle: a plus tips the right end down.
const uCos = T.uniform(1), uSin = T.uniform(0);
let tan = 0;
/** Tilts the hull by a radians. */
export function tip(a: number) {
  hull.rotation.z = -a;
  uCos.value = Math.cos(a);
  uSin.value = Math.sin(a);
  tan = Math.tan(a);
}
/** A place in the world as a place in the level hull. */
export const toHull = (p: N): N => T.vec3(p.x.mul(uCos).sub(p.y.mul(uSin)), p.x.mul(uSin).add(p.y.mul(uCos)), p.z);

// The way out: the deck, then a ramp up to the quay. Its height at x.
const SLOPE = FLAP / (QUAY - FLAP), WHEELS = 1.3;
export const deckAt = (x: number) => { const far = Math.abs(x); return -Math.sign(x) * tan * Math.min(far, FLAP, Math.max(0, (QUAY - far) * SLOPE)); };
/** The height of a car's middle: its wheels stand on two points of the way. */
export const rise = (x: number) => (deckAt(x - WHEELS) + deckAt(x + WHEELS)) / 2;
/** The angle of a car at x, in the shader. */
export const lean = (x: N): N => {
  const at = (v: N) => { const far = v.abs().toVar(); return v.sign().mul(far.min(FLAP).min(T.float(QUAY).sub(far).mul(SLOPE).max(0))); };
  return at(x.add(WHEELS)).sub(at(x.sub(WHEELS))).mul(uSin).div(uCos).div(-2 * WHEELS);
};
