// The three roll cages, each with the colour it takes.
import { CAGE_COLOUR, END_Z, SIDE_X, SIDE_Z } from '../belts.ts';
import { block, mat, scene } from './world.ts';

// The three label colours: red, yellow, blue.
export const INK = [0xd8452f, 0xf2bd2c, 0x2f7fd0];

export const CAGE_SIZE = 1.35;
export const CAGE_FLOOR = 0.14;
// The cage rim stays under the belt, so parcels drop in.
const H = 0.72;

export const CAGES = [
  { x: -SIDE_X - 0.72, z: SIDE_Z[0] },
  { x: SIDE_X + 0.72, z: SIDE_Z[1] },
  { x: 0, z: END_Z + 0.75 },
];

const wire = mat(0x8b939e, 0.4, 0.8);
CAGES.forEach((c, i) => {
  const ink = mat(INK[CAGE_COLOUR[i]], 0.55);
  ink.emissive.setHex(INK[CAGE_COLOUR[i]]).multiplyScalar(0.14);
  const h = CAGE_SIZE / 2;
  // A painted floor patch, then the cage deck.
  scene.add(
    block(CAGE_SIZE + 0.34, 0.02, CAGE_SIZE + 0.34, ink, c.x, 0.01, c.z),
    block(CAGE_SIZE, 0.07, CAGE_SIZE, mat(0x30343b, 0.7, 0.4), c.x, CAGE_FLOOR - 0.04, c.z),
  );
  for (const side of [-1, 1]) {
    // The painted top rim, then the wire bars.
    scene.add(
      block(CAGE_SIZE + 0.08, 0.09, 0.08, ink, c.x, H, c.z + side * h),
      block(0.08, 0.09, CAGE_SIZE + 0.08, ink, c.x + side * h, H, c.z),
    );
    for (let k = 0; k <= 4; k++) {
      const t = -h + k * h / 2;
      scene.add(
        block(0.035, H, 0.035, wire, c.x + t, H / 2 + 0.05, c.z + side * h),
        block(0.035, H, 0.035, wire, c.x + side * h, H / 2 + 0.05, c.z + t),
      );
    }
  }
});
