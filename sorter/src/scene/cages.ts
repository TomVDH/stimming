// The three roll cages, each with the colour it takes.
import { Group, type MeshStandardMaterial } from 'three';
import { CAGE_COLOUR, END_Z, SIDE_X, SIDE_Z } from '../belts.ts';
import { block, mat, rod, scene } from './world.ts';
import { bake } from './merge.ts';

// The three label colours: red, yellow, blue.
export const INK = [0xd8452f, 0xf2bd2c, 0x2f7fd0];
export const INK_CSS = INK.map(c => '#' + c.toString(16).padStart(6, '0'));

export const CAGE_SIZE = 1.35;
export const CAGE_FLOOR = 0.17;
// The cage rim stays under the belt, so parcels drop in.
const H = 0.72;

export const CAGES = [
  { x: -SIDE_X - 0.72, z: SIDE_Z[0] },
  { x: SIDE_X + 0.72, z: SIDE_Z[1] },
  { x: 0, z: END_Z + 0.75 },
];

const wire = mat(0x9aa2ad, 0.36, 0.9);
const tyre = mat(0x111214, 0.8);
const deck = mat(0x3a3f47, 0.55, 0.6);
const still = new Group();
const rims: MeshStandardMaterial[] = [];
// The flash left in each cage: up is right, down is wrong.
const flash = [0, 0, 0];
CAGES.forEach((c, i) => {
  const ink = mat(INK[CAGE_COLOUR[i]], 0.42, 0.15);
  // A faint glow keeps the colour true in the dark.
  ink.emissive.setHex(INK[CAGE_COLOUR[i]]).multiplyScalar(0.16);
  rims.push(ink);
  const h = CAGE_SIZE / 2;
  still.add(block(CAGE_SIZE, 0.05, CAGE_SIZE, deck, c.x, CAGE_FLOOR - 0.03, c.z));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = c.x + sx * h, z = c.z + sz * h;
    still.add(
      rod([x, 0.12, z], [x, H, z], 0.035, wire),
      rod([x - 0.03, 0.065, z], [x + 0.03, 0.065, z], 0.065, tyre),
      block(0.09, 0.05, 0.09, wire, x, 0.13, z),
    );
  }
  for (const side of [-1, 1]) {
    // The painted top tube, then a low rail and thin bars.
    const e = side * h;
    still.add(
      rod([c.x - h - 0.03, H, c.z + e], [c.x + h + 0.03, H, c.z + e], 0.055, ink),
      rod([c.x + e, H, c.z - h - 0.03], [c.x + e, H, c.z + h + 0.03], 0.055, ink),
      rod([c.x - h, 0.42, c.z + e], [c.x + h, 0.42, c.z + e], 0.016, wire),
      rod([c.x + e, 0.42, c.z - h], [c.x + e, 0.42, c.z + h], 0.016, wire),
    );
    for (let k = 1; k < 6; k++) {
      const t = -h + k * CAGE_SIZE / 6;
      still.add(
        rod([c.x + t, 0.16, c.z + e], [c.x + t, H, c.z + e], 0.012, wire),
        rod([c.x + e, 0.16, c.z + t], [c.x + e, H, c.z + t], 0.012, wire),
      );
    }
  }
});
bake(still, scene);

export function flashCage(i: number, right: boolean) {
  flash[i] = right ? 1 : -1;
}
export function calmCages() {
  flash.fill(0);
  stepCages(0);
}
// A right parcel lights the rim; a wrong one dims it.
export function stepCages(dt: number): boolean {
  let moving = false;
  rims.forEach((m, i) => {
    const k = flash[i];
    flash[i] = Math.sign(k) * Math.max(0, Math.abs(k) - dt / 0.9);
    if (flash[i]) moving = true;
    m.emissiveIntensity = k > 0 ? 1 + 4.5 * k * k : 1 + k;
    m.color.setHex(INK[CAGE_COLOUR[i]]).multiplyScalar(k < 0 ? 1 + 0.8 * k : 1);
  });
  return moving;
}
