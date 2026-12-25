// The roofs of the bus shelters. They are too thin for the distance field, so the rain asks for them here.
import { BAYS, SHELTER, shelterOf, SQUARE } from '../dims.ts';

const roof = (kerb: number, out: 1 | -1) => (bay: (typeof BAYS.near)[number]) => {
  const [x0, x1] = shelterOf(bay, out), z = [kerb + out * SHELTER.roof, kerb + out * (SHELTER.back + 0.15)];
  return [x0 - 0.2, x1 + 0.2, Math.min(...z), Math.max(...z)];
};
const ROOFS = [...BAYS.near.map(roof(SQUARE.busOut[0], 1)), ...BAYS.far.map(roof(SQUARE.busIn[1], -1))];
/** GLSL: true for a point under the roof of a bus shelter. */
export const ROOF_GLSL = /* glsl */`
const vec4 ROOFS[${ROOFS.length}] = vec4[](${ROOFS.map(r => `vec4(${r.map(v => v.toFixed(2)).join(', ')})`).join(', ')});
bool roofed(vec3 p) {
  if (p.y > 2.5) return false;
  for (int i = 0; i < ${ROOFS.length}; i++) if (p.x > ROOFS[i].x && p.x < ROOFS[i].y && p.z > ROOFS[i].z && p.z < ROOFS[i].w) return true;
  return false;
}
`;
