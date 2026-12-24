// The light by the hour: the moon or the sun, the sky, and the indoor lamps' colour.
import { Color } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { T } from '../gpu.ts';
import { fill, key, rim } from './world.ts';

/** The light's levels; the Dev sheet (?dev) edits them. */
export const LIGHT = { hour: 23, key: 4, fill: 1.4, lamp: 3.6, bounce: 0.22, fade: 0.5 };
export const WARM = new Color(0xffecd2);
/** How much of the indoor light the lamps give, by the hour. */
export const share = T.uniform(0);
/** How far the car lamps are on at this hour, 0 to 1. */
export const night = () => share.value as number;
/** The strips' light, and the light that the walls and the pallets send back. */
export const strip = new Color(0), bounce = new Color(0);

let show: (full: number) => void = () => {};
/** The garage's tubes take their full level here. */
export const onLight = (fn: (full: number) => void) => { show = fn; setLight(); };

/** Sets every light from the hour and the levels. */
export function setLight() {
  const d = dayAt(LIGHT.hour, { moon: 'high' });
  key.color.setRGB(d.light[0], d.light[1], d.light[2]);
  key.intensity = LIGHT.key * d.level;
  fill.intensity = LIGHT.fill * (0.12 + 0.88 * d.day);
  rim.intensity = 0.5 * (0.2 + 0.8 * d.day);
  strip.copy(WARM).multiplyScalar(LIGHT.lamp * d.lamps);
  bounce.copy(WARM).multiplyScalar(LIGHT.bounce * d.lamps);
  share.value = d.lamps;
  show(5 * d.lamps * Math.min(1, LIGHT.lamp));
}
setLight();
