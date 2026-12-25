// The time of day: one hour drives the sun, the sky's light, the lamps and the exposure.
import { Color, Vector3 } from 'three';
import { dayAt, dayClock } from '../../shared/daytime.js';
import { fxValues } from '../../shared/fxrows.js';
import { DAYTIME_FX } from '../../shared/daytime-fx.js';
import { makeSkyWeather } from '../../shared/system-skyweather.js';
import { reduced } from '../../shared/stim.js';
import { carsAt, cyclistsAt, HOURS, paceAt, peopleAt } from './busy.ts';
import { chosen, opensAt } from './hour.ts';
import { renderer, TOY } from './setup.ts';
import { conditions, stepWeather } from './weather.ts';
import { lightFaces } from './scene/lamps.ts';
import { setHands } from './scene/platform.ts';
import { dimSignals } from './scene/signals.ts';
import { GLOW, tellSun, uniforms } from './scene/lit.ts';
import { lowSun } from './scene/light.ts';
import { relight } from './scene/probes.ts';
import { followSun, sunRays } from './scene/rays.ts';
import { cyclists } from './scene/cyclists.ts';
import { busyPeople, dim } from './scene/people.ts';
import { road } from './scene/traffic.ts';
import { aimKey, DARK, fill, key, LIGHT, scene } from './scene/world.ts';
import { uCut, uDark } from './scene/grey.ts';

/** Night's own knobs; the Dev sheet (?dev) edits them. lamps is their light, and expose the extra exposure. */
export const NIGHT = { lamps: 1, expose: 1.1, moon: 0.4 };
export const DAY = fxValues(DAYTIME_FX, TOY);

const clock = dayClock({ hour: opensAt(), tau: DAY.tau });
// The frame loop moves the weather's own clock, so the system only reads it.
const env = makeSkyWeather({ day: clock, weather: Object.create(conditions, { to: { value: () => {} } }) as typeof conditions });
// The shared sun rises on the left of a viewer who looks north. The block turns it, so the afternoon sun comes over the front.
const FRONT = new Vector3(-36, 47, 86).normalize(), noon = dayAt(HOURS.afternoon);
const turn = Math.atan2(FRONT.z, FRONT.x) - Math.atan2(noon.key[2], noon.key[0]), cos = Math.cos(turn), sin = Math.sin(turn);
const dir = new Vector3(), SKY = new Color().copy(fill.color), GROUND = new Color().copy(fill.groundColor), dark = new Color();
const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let t = 0;
/** Sets every light for the hour and the weather now. probes is false between two updates of the bounced light. */
export function apply(probes = true) {
  env.to(t);
  setHands(clock.hour);
  const { key: k, keyColour, keyLevel, ambient, day, night, lamps } = env.now as Required<typeof env.now>, sky = clock.at().sky;
  // A sun on the horizon would shade the whole block, so it stays a little over it.
  dir.set(k[0] * cos - k[2] * sin, Math.max(k[1], 0.17), k[0] * sin + k[2] * cos).normalize();
  aimKey(dir);
  // A low sun reads against a weaker sky.
  const low = (1 - soft(0.1, 0.44, dir.y)) * (1 - night);
  const warm = 1 + 1.3 * low;
  key.color.setRGB(keyColour[0] ** warm, keyColour[1] ** warm, keyColour[2] ** warm);
  lowSun(1 - soft(0.26, 0.36, dir.y));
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
  if (probes) relight(); else tellSun();
  // A low sun throws long shadows, and their edges widen on the way.
  uniforms.uSunWide.value = GLOW.sun * (1 + 1.2 * low) * (1 + 5 * cloud);
}
// The streets fill and empty with the hour. now is true when the change must be there at once.
function streets(how: 'now' | 'fade' | 'walk') { road.want = carsAt(clock.hour); cyclists.want = cyclistsAt(clock.hour); busyPeople(peopleAt(clock.hour), how); }
/** The day that runs by itself: the hours that pass in a minute by day. The Dev sheet (?dev) edits it. */
export const RUN = { speed: 1 };
// The bounced light follows the running day once in this many seconds.
const BOUNCE = 1;
let runs = chosen() === 'day', old = 0;
/** Lets the hours run on from now. */
export function runDay() { runs = true; }
let owes = true;
/** Eases to an hour. */
export function goTo(hour: number) {
  runs = false;
  clock.to(hour);
  if (reduced()) { clock.snap(); streets('now'); }
  owes = true;
  sunRays(false);
}
/** Sets the hour at once. The running day goes on from there. */
export function setHour(hour: number) { clock.to(hour); clock.snap(); env.to(0); apply(); streets('now'); sunRays(true); owes = false; }
/** Moves the clock on by dt seconds. live is how fast the scene itself runs, 0 to 1. True while the light still changes. */
export function stepTime(dt: number, live: number): boolean {
  const turns = stepWeather(dt);
  if (runs && !owes && live > 0 && !reduced()) {
    t += dt;
    clock.to(clock.hour + dt * live * paceAt(clock.hour, RUN.speed));
    clock.snap();
    env.to(t);
    apply((old += dt) > BOUNCE || turns);
    if (old > BOUNCE) old = 0;
    streets('walk');
    followSun();
    return true;
  }
  if (!owes && !turns) return false;
  t += dt;
  env.to(t);
  apply();
  if (!owes) return true;
  streets('fade');
  // The rays need the sun to stand still.
  if (!clock.moving) { clock.snap(); env.to(t); apply(); sunRays(true); owes = false; }
  return true;
}
