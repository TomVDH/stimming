// Bare cast concrete, for the building and the street.
import { Color } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { T } from '../gpu.ts';
import { concrete, matt, skin } from './steel.ts';

/** The concrete's look; the Dev sheet (?dev) edits it. */
export const CONCRETE = { light: 1, wear: 0.35, relief: 1 };
const GREY = new Color(0x8a8780);
const uWear = T.uniform(CONCRETE.wear);
export const cast = new MeshStandardNodeMaterial({ color: GREY });
// Bare concrete is duller than the painted kind.
// The relief is a number in the shared surface, so a new one builds the shader again.
const pour = () => { skin(cast, matt(concrete(0.72, CONCRETE.relief, uWear))).needsUpdate = true; };
pour();

export function setConcrete(k: keyof typeof CONCRETE, v: number) {
  CONCRETE[k] = v;
  uWear.value = CONCRETE.wear;
  cast.color.copy(GREY).multiplyScalar(CONCRETE.light);
  if (k === 'relief') pour();
}
