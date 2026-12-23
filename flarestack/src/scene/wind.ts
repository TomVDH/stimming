// The flame and precipitation uniforms take a three-dimensional velocity.
import type { Vector3 } from 'three';
import { wind } from '../sea/sea.ts';

export function windAt(t: number, out: Vector3, k = 1) {
  const { x, z } = wind(t, k);
  return out.set(x, 0, z);
}
