// One wind for the flare flame and the precipitation, from the Weather slider.
// The main session's blast smoke uses the same direction and speed.
import type { Vector3 } from 'three';
import { seaWeather } from '../sea/sea.ts';

// The wind's direction in world x and z.
const DX = 0.939, DZ = 0.343;
// A hash of one whole number, 0 to 1.
const hash = (n: number) => { let h = Math.imul(n | 0, 374761393) + 668265263; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Writes the wind in m/s at a time; k scales it. It gusts and veers a little.
export function windAt(t: number, out: Vector3, k = 1) {
  const speed = (4 + 16 * seaWeather()) * (1 + 0.35 * Math.sin(t * 0.47) * Math.sin(t * 0.19 + 1.3)) * k;
  const veer = 0.22 * Math.sin(t * 0.31 + 0.8);
  return out.set((DX - DZ * veer) * speed, 0, (DZ + DX * veer) * speed);
}

// Extreme weather blows the flare out; the pilot relights it some seconds later.
// Returns 0 when the flame is out, 1 when it burns, and above 1 as it relights.
const SLOT = 11;
export function flareLit(t: number) {
  const w = seaWeather();
  if (w < 0.8) return 1;
  const slot = Math.floor(t / SLOT), at = t - slot * SLOT;
  // At full storm, seven slots in ten hold a blow-out.
  if (hash(slot) >= (w - 0.8) * 3.5) return 1;
  const start = 1.5, dark = 3 + 4.5 * hash(slot + 9173), end = start + dark;
  if (at < start) return 1;
  // A gust kills the flame in under half a second.
  if (at < end) return Math.max(0, 1 - (at - start) / 0.4);
  // The relight is a hard whoomp that settles.
  const up = at - end;
  return Math.min(1, up / 0.2) * (1 + 0.7 * Math.exp(-up * 1.6));
}
