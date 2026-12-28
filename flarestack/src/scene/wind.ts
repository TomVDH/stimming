// The wind now, with its gusts, as the three-dimensional velocity that the flame and the drops take.
// Every caller reads one clock, so a gust tips the rain and the flames together.
import type { Vector3 } from 'three';
import { wx } from '../sea/sea.ts';

export function gust(out: Vector3, k = 1) {
  const { x, z } = wx.wind(k);
  return out.set(x, 0, z);
}
