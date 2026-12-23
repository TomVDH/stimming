// The cutaway: the boxes that hide a chosen car fade out, and come back behind it.
// The steel frame stays, so the tower keeps its shape.
import { InstancedBufferAttribute } from 'three';
import { type N, T } from '../gpu.ts';
import { PALLETS } from '../park.ts';
import { APART, BAY, bayX, floorY, rowZ } from './dims.ts';
import { camera } from './world.ts';

/** The cutaway: its fade in seconds, and the opening's half size in metres. The Dev sheet (?dev) edits it. */
export const CUT = { fade: 0.9, wide: 5.6, high: 2.2 };

// How far the box on each pallet is gone, 0 to 1, on its clock.
const clock = new Float32Array(PALLETS);
/** How far the box on pallet p is gone now, 0 to 1. */
export const goneAt = (p: number) => { const u = clock[p]; return u * u * (3 - 2 * u); };

// From the side the end wall hides the rows, so no box fades.
const SIDE = 15;

/**
 * Fades the boxes by dt seconds. at holds each pallet's bay, floor and row; the pallets in ps carry the chosen cars.
 * Returns true while a box still fades.
 */
export function stepCut(dt: number, at: Float32Array, ps: number[]): boolean {
  const step = dt / Math.max(CUT.fade, 1e-3), eye = camera.position;
  const cars = ps.map(p => {
    const z = rowZ(at[3 * p + 2]), off = eye.z - z;
    return { x: bayX(at[3 * p]), y: floorY(at[3 * p + 1]), z, off, side: Math.abs(off) < SIDE ? 0 : Math.sign(off) };
  });
  let busy = false;
  for (let i = 0; i < PALLETS; i++) {
    let to = 0;
    const pz = rowZ(at[3 * i + 2]);
    if (!ps.includes(i)) for (const { x, y, z, off, side } of cars) if (side && (pz - z) * side > APART / 2) {
      // The sight line through this box meets that car's row here.
      const k = off / (eye.z - pz);
      const qx = eye.x + (bayX(at[3 * i]) - eye.x) * k, qy = eye.y + (floorY(at[3 * i + 1]) + BAY.H / 3 - eye.y) * k;
      if (Math.abs(qx - x) < CUT.wide && Math.abs(qy - y - BAY.H / 3) < CUT.high) to = 1;
    }
    const was = clock[i];
    clock[i] = to > was ? Math.min(to, was + step) : Math.max(to, was - step);
    if (clock[i] !== to) busy = true;
  }
  return busy;
}

/** One level an instance, for a mesh that can fade: 0 is solid and 1 is gone. */
export const levels = (n: number) => new InstancedBufferAttribute(new Float32Array(n), 1);

/** Lets a material fade by a level node. Grain stands for glass, so nothing needs a sort. */
export function fades(m: N, gone: N) {
  const at = T.screenCoordinate.xy.floor();
  const grain = T.fract(T.fract(T.dot(at, T.vec2(0.06711056, 0.00583715))).mul(52.9829189));
  m.maskNode = gone.lessThanEqual(0).or(grain.greaterThanEqual(gone));
  // A box that fades keeps its whole shadow.
  m.maskShadowNode = T.bool(true);
}
