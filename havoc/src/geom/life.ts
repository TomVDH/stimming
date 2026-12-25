// Creature models: soft toy bodies in separate parts, so the view can pose them.
// Every part has its pivot at the origin. A creature faces +z and stands on y = 0.
import { chamferBox, cylinder } from './prims.ts';
import { merge, linearRGB } from './structure.ts';
import type { MergeItem } from './structure.ts';
import type { Vec3 } from '../sim/structures.ts';

const box = (w: number, h: number, d: number, x: number, y: number, z: number, key: string, b = 0.1): MergeItem => ({ g: chamferBox(w, h, d, b), at: [x, y, z], rgb: linearRGB(key), partId: 0 });
const cyl = (r: number, h: number, x: number, y: number, z: number, key: string): MergeItem => ({ g: cylinder(r, h, 10), at: [x, y, z], rgb: linearRGB(key), partId: 0 });

// Where the cow's parts hang from the body, in metres.
export const COW_RIG: { back: number; neck: Vec3; tail: Vec3; legs: Vec3[] } = {
  back: 1.5,
  neck: [0, 1.32, 0.86],
  tail: [0, 1.38, -0.98],
  // Front left, front right, back left, back right.
  legs: [[-0.27, 0.78, 0.66], [0.27, 0.78, 0.66], [-0.27, 0.78, -0.68], [0.27, 0.78, -0.68]],
};

const HOOF = 0.12;

// The patches sit just proud of the coat, on both flanks and the back.
export function cowGeometry() {
  const hip = COW_RIG.legs[0][1];
  return {
    body: merge([
      box(0.92, 0.82, 1.96, 0, 1.09, 0, 'cowWhite', 0.26),
      box(0.95, 0.5, 0.66, 0, 1.24, 0.34, 'cowPatch', 0.2),
      box(0.95, 0.46, 0.46, 0, 1.2, -0.66, 'cowPatch', 0.18),
      cyl(0.17, 0.16, 0, 0.66, -0.42, 'cowNose'),
    ]),
    head: merge([
      box(0.4, 0.44, 0.52, 0, 0.12, 0.1, 'cowWhite', 0.12),
      box(0.44, 0.46, 0.5, 0, 0.26, 0.42, 'cowWhite', 0.14),
      box(0.46, 0.2, 0.32, 0, 0.41, 0.36, 'cowPatch', 0.08),
      box(0.34, 0.26, 0.24, 0, 0.17, 0.72, 'cowNose', 0.1),
      box(0.24, 0.09, 0.14, -0.31, 0.42, 0.28, 'cowPatch', 0.04),
      box(0.24, 0.09, 0.14, 0.31, 0.42, 0.28, 'cowPatch', 0.04),
      box(0.07, 0.18, 0.07, -0.14, 0.56, 0.3, 'wallCream', 0.03),
      box(0.07, 0.18, 0.07, 0.14, 0.56, 0.3, 'wallCream', 0.03),
    ]),
    leg: merge([
      box(0.22, hip - HOOF + 0.1, 0.24, 0, (HOOF - hip + 0.1) / 2, 0, 'cowWhite', 0.07),
      box(0.24, HOOF, 0.26, 0, HOOF / 2 - hip, 0, 'cowPatch', 0.04),
    ]),
    tail: merge([
      box(0.07, 0.62, 0.07, 0, -0.31, 0, 'cowWhite', 0.03),
      box(0.13, 0.2, 0.13, 0, -0.68, 0, 'cowPatch', 0.05),
    ]),
  };
}
