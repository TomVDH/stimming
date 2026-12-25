// The time of day: one hour drives the sun, the sky's light, the lamps and the exposure.
import { Color, Vector3 } from 'three';
import { dayAt, dayClock } from '../../shared/daytime.js';
import { fxValues } from '../../shared/fxrows.js';
import { DAYTIME_FX } from '../../shared/daytime-fx.js';
import { makeSkyWeather } from '../../shared/system-skyweather.js';
import { reduced } from '../../shared/stim.js';
import { renderer, TOY } from './setup.ts';
import { conditions, stepWeather } from './weather.ts';
import { lightFaces } from './scene/lamps.ts';
import { dimSignals } from './scene/signals.ts';
import { GLOW, relight, sunRays, uniforms } from './scene/light.ts';
import { dim } from './scene/people.ts';
import { aimKey, DARK, fill, key, LIGHT, scene } from './scene/world.ts';
import { uCut, uDark } from './scene/grey.ts';

/** The hours that the Settings offer. The afternoon has the light that the hub was built in. */
export const HOURS = { dawn: 7.1, noon: 12.5, afternoon: 16.13, golden: 17.05, dusk: 19.6, night: 23 } as const;
export type Hour = keyof typeof HOURS;
/** Night's own knobs; the Dev sheet (?dev) edits them. lamps is their light, and expose the extra exposure. */
export const NIGHT = { lamps: 1, expose: 1.1, moon: 0.4 };
export const DAY = fxValues(DAYTIME_FX, TOY);

let first: Hour = 'afternoon';
try { const v = localStorage.getItem(`stimming.${TOY}.hour`); if (v && v in HOURS) first = v as Hour; } catch { /* storage is off */ }
export const chosen = () => first;
const clock = dayClock({ hour: HOURS[first], tau: DAY.tau });
// The frame loop moves the weather's own clock, so the system only reads it.
const env = makeSkyWeather({ day: clock, weather: Object.create(conditions, { to: { value: () => {} } }) as typeof conditions });
// The shared sun rises on the left of a viewer who looks north. The block turns it, so the afternoon sun comes over the front.
const FRONT = new Vector3(-36, 47, 86).normalize(), noon = dayAt(HOURS.afternoon);
const turn = Math.atan2(FRONT.z, FRONT.x) - Math.atan2(noon.key[2], noon.key[0]), cos = Math.cos(turn), sin = Math.sin(turn);
const dir = new Vector3(), SKY = new Color().copy(fill.color), GROUND = new Color().copy(fill.groundColor), dark = new Color();
const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let t = 0;
/** Sets every light for the hour and the weather now. */
export function apply() {
  env.to(t);
  const { key: k, keyColour, keyLevel, ambient, day, night, lamps } = env.now as Required<typeof env.now>, sky = clock.at().sky;
  // A sun on the horizon would shade the whole block, so it stays a little over it.
  dir.set(k[0] * cos - k[2] * sin, Math.max(k[1], 0.17), k[0] * sin + k[2] * cos).normalize();
  aimKey(dir);
  // A low sun reads against a weaker sky.
  const low = (1 - soft(0.1, 0.44, dir.y)) * (1 - night);
  const warm = 1 + 1.3 * low;
  key.color.setRGB(keyColour[0] ** warm, keyColour[1] ** warm, keyColour[2] ** warm);
  key.intensity = LIGHT.key * keyLevel * (1 - (1 - NIGHT.moon) * night) * (1 + 1.3 * low);
  fill.intensity = LIGHT.fill * (1 - 0.4 * low);
  // The sky's fill follows the zenith. The dusk's band adds a little warmth, and the night keeps a trace of blue.
  const full = noon.ambient, trace = [0.012, 0.018, 0.032], share = (i: number) => Math.min(1, ambient[i] / full[i] + trace[i] + 0.07 * sky.band[i] * (1 - day));
  fill.color.setRGB(SKY.r * share(0), SKY.g * share(1), SKY.b * share(2));
  fill.groundColor.setRGB(GROUND.r * share(0), GROUND.g * share(1), GROUND.b * share(2));
  // Rain clouds hold the sun back and turn the sky's light grey.
  const cloud = soft(0.17, 0.62, env.now.cover ?? 0), grey = (c: Color, k: number) => { const l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; c.lerp(dark.setRGB(l * 0.94, l, l * 1.07), k); };
  // At night the town's own glow on the clouds takes the moon's place.
  key.intensity *= 1 - (0.9 - 0.6 * night) * cloud;
  grey(key.color, 0.6 * cloud);
  grey(fill.color, 0.8 * cloud);
  fill.intensity *= 1 - 0.15 * cloud;
  const on = soft(0.45, 0.8, lamps + 0.35 * cloud) * NIGHT.lamps;
  uniforms.uLampK.value = on;
  lightFaces(on);
  renderer.toneMappingExposure = 1 + NIGHT.expose * night;
  uCut.value = (0.12 + 0.88 * day) / renderer.toneMappingExposure;
  dimSignals(1 / renderer.toneMappingExposure);
  // The dark round the block goes down with the light.
  dark.copy(DARK).multiplyScalar(0.35 + 0.65 * Math.sqrt(day));
  (scene.background as Color).copy(dark);
  uDark.value.copyLinearToSRGB(dark);
  dim(0.3 + 0.7 * day);
  relight();
  // A low sun throws long shadows, and their edges widen on the way.
  uniforms.uSunWide.value = GLOW.sun * (1 + 1.2 * low) * (1 + 5 * cloud);
}
let owes = true;
/** Eases to an hour. */
export function goTo(hour: number) {
  clock.to(hour);
  if (reduced()) clock.snap();
  owes = true;
  sunRays(false);
}
/** Sets the hour at once. */
export function setHour(hour: number) { clock.to(hour); clock.snap(); env.to(0); apply(); sunRays(true); owes = false; }
/** Moves the clock on by dt seconds. True while the light still changes. */
export function stepTime(dt: number): boolean {
  const turns = stepWeather(dt);
  if (!owes && !turns) return false;
  t += dt;
  env.to(t);
  apply();
  if (!owes) return true;
  // The rays need the sun to stand still.
  if (!clock.moving) { clock.snap(); env.to(t); apply(); sunRays(true); owes = false; }
  return true;
}
