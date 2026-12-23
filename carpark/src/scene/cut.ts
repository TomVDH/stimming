// The cutaway: the boxes that hide the chosen car fade out, and come back behind it.
// The steel frame stays, so the tower keeps its shape.
import { InstancedBufferAttribute, type Material } from 'three';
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
 * Fades the boxes by dt seconds. at holds each pallet's bay, floor and row; pallet p carries the chosen car, or p is -1.
 * Returns true while a box still fades.
 */
export function stepCut(dt: number, at: Float32Array, p: number): boolean {
  const step = dt / Math.max(CUT.fade, 1e-3), eye = camera.position;
  const x = p < 0 ? 0 : bayX(at[3 * p]), y = p < 0 ? 0 : floorY(at[3 * p + 1]), z = p < 0 ? 0 : rowZ(at[3 * p + 2]);
  const off = p < 0 ? 0 : eye.z - z, side = Math.abs(off) < SIDE ? 0 : Math.sign(off);
  let busy = false;
  for (let i = 0; i < PALLETS; i++) {
    let to = 0;
    const pz = rowZ(at[3 * i + 2]);
    if (side && i !== p && (pz - z) * side > APART / 2) {
      // The sight line through this box meets the chosen car's row here.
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

/** Lets a material fade by its geometry's gone attribute. Grain stands for glass, so nothing needs a sort. */
export function fades<T extends Material>(m: T): T {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = 'attribute float gone;\nvarying float vGone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGone = gone;');
    s.fragmentShader = 'varying float vGone;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif ( vGone > 0.0 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) < vGone ) discard;');
  };
  m.customProgramCacheKey = () => `cut ${key}`;
  return m;
}
