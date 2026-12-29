// The roofs of the bus shelters. They are too thin for the distance field, so the rain asks for them here.
import { roofGlsl } from '../../../shared/diorama/skin.js';
import type { Roof } from '../../../shared/diorama/skin.js';
import { BAYS, SHELTER, shelterOf, SQUARE } from '../dims.ts';

const roof = (kerb: number, out: 1 | -1) => (bay: (typeof BAYS.near)[number]): Roof => {
  const [x0, x1] = shelterOf(bay, out), z = [kerb + out * SHELTER.roof, kerb + out * (SHELTER.back + 0.15)];
  return [x0 - 0.2, x1 + 0.2, Math.min(...z), Math.max(...z)];
};
/** GLSL: true for a point under the roof of a bus shelter. */
export const ROOF_GLSL = roofGlsl([...BAYS.near.map(roof(SQUARE.busOut[0], 1)), ...BAYS.far.map(roof(SQUARE.busIn[1], -1))], 2.5);
