// One wind for the flare flame and the precipitation, from the Weather slider.
// Code red, at the top of the slider, blows a hurricane.
// The main session's blast smoke uses the same direction and speed.
import type { Vector3 } from 'three';
import { windSpeed } from '../sea/sea.ts';

// The wind's direction in world x and z.
const DX = 0.939, DZ = 0.343;

// Writes the wind in m/s at a time; k scales it. It gusts and veers a little.
export function windAt(t: number, out: Vector3, k = 1) {
  const speed = windSpeed() * (1 + 0.35 * Math.sin(t * 0.47) * Math.sin(t * 0.19 + 1.3)) * k;
  const veer = 0.22 * Math.sin(t * 0.31 + 0.8);
  return out.set((DX - DZ * veer) * speed, 0, (DZ + DX * veer) * speed);
}
