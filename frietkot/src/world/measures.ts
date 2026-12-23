/* ---------- the shack's measures, in metres ---------- */
// The front faces +z. The service window is an opening in the front wall.
import { type Vec3 } from '../values.ts';
import { type Vec4 } from '../types.ts';
export const S: { x0: number; x1: number; z0: number; floor: number; top: number; ap: Vec4; apZ: number; lamp: Vec3; neonA: Vec3; neonB: Vec3; strip: Vec3; vent: Vec3 } = {
  x0: -2.5, x1: 2.5, z0: -2.4, floor: 0.25, top: 2.7,
  ap: [-2.0, 0.9, 1.05, 2.05],   // window x0, x1, y0, y1
  apZ: 1.2,                      // front wall plane
  lamp: [-0.55, 2.6, -0.2],      // ceiling tube, inside
  neonA: [-2.52, 2.745, 1.3], neonB: [2.52, 2.745, 1.3],
  strip: [-0.55, 2.0, 1.42],     // warm tube under the awning
  vent: [1.7, 3.6, -1.7],
};
// The seating room on the right: lower, with steamed-up windows.
// Its roof falls from the kiosk side (topL) to the far end (topR).
export const A = { x0: 2.5, x1: 6.0, z0: -1.6, z1: 1.0, top: 2.62, topL: 2.62, topR: 2.2, wins: [[2.9, 4.1], [4.4, 5.6]], wy: [0.95, 1.95] };
export const annexTop = (x: number) => A.topL + (A.topR - A.topL) * (x - A.x0) / (A.x1 - A.x0);
// The oil sits at a working height above the shack floor.
export const OIL_Y = 1.12, WELL_Z = 0.3, WELLS = [-1.45, -0.5];
