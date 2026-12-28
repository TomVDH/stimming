// The bay's weather and light, shared by the toy and FX lab.
import { atmosphereFor } from './atmosphere.js';
import type { SkyBake, hazeSun, smokeSun } from './atmosphere-gl.js';
import { dayAt } from './daytime.js';
import { fxPreset } from './fx-presets.js';
import { PLACES, sunAt } from './sunmoon.js';
import { makeConditions } from './conditions.js';
import { SEA_WIND, weather } from './weather.js';

const { storm, fog } = fxPreset('albedo', 'weather');
export const BAY = {
  storm, fog,
  // The shared sea rolls this way and cannot turn, so rain and clouds go with it.
  direction: SEA_WIND,
  hour: fxPreset('albedo', 'daytime').hour, expo: 0.64, haze: 36, smoke: 0.04,
  bearing: -41, juneBearing: -12, time: 40, fogMax: 0.4, hazeKm: 0.6,
  deck: 60, eye: 1.62, turn: 8,
};
const dry = weather(BAY.storm);
const above = (x: number, floor: number) => Math.max(0, (x - floor) / (1 - floor));

/** Fog uses weather() units. The player's slider stops at BAY.fogMax. */
export function bayWeather(storm = BAY.storm, fog = BAY.fog) {
  const k = Math.max(0, Math.min(1, storm)), w = weather(k, { fog });
  return {
    ...w, cover: w.clouds, thick: w.haze / dry.haze,
    // The opening stays dry. The bay shelters the sea.
    drops: above(w.air, dry.air), dimples: above(w.rings, dry.rings),
    sea: 0.6 * k * (fog ? w.chop / weather(k).chop : 1),
  };
}

/** The bay's moment: one wind and one clock for its rain, clouds and sea. */
export const bayConditions = (storm = BAY.storm, fog = BAY.fog) => makeConditions({ storm, fog, time: BAY.time, direction: BAY.direction, air: bayWeather });

const RAD = Math.PI / 180, NIGHT = [0.006, 0.011, 0.024];
const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const june = (hour: number) => sunAt(new Date(Date.UTC(2026, 5, 21) + (hour + 7) * 3600e3), ...PLACES.vancouver as [number, number]);
const az = (v: readonly number[]) => Math.atan2(v[2], v[0]);
const rotate = (v: readonly number[], a: number) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
};
const staged = (hour: number) => dayAt(hour, { moon: 'high' });
// Both paths set at the same bearing before the camera turn.
const slant = az(staged(18).sun) - az(june(21.27).dir);
const opening = az(staged(BAY.hour).sun);
function dayOf(hour: number, summer: number) {
  if (!summer) return staged(hour);
  const s = june(hour), deg = s.altitude / RAD;
  // The moon and stars follow solar altitude on the longer day.
  return { ...staged(hour < 13.2 ? 6 + deg / 15 : 18 - deg / 15), sun: rotate(s.dir, slant) };
}

type Look = { hour: number; summer: number; expo: number; haze: number; smoke: number; bearing?: number };
type Air = Pick<ReturnType<typeof bayWeather>, 'cover' | 'thick' | 'sunK'>;
type Bake = Pick<SkyBake, 'render' | 'sunShare'>;

/** Quay axis in radians from the city's forward direction. */
export const bayAxis = (ahead: readonly number[]) => Math.atan2(ahead[0], -ahead[1]) + BAY.turn * RAD;

/** Both renderers supply their sky bake and transmission functions. */
export function makeBayLight(ahead: readonly number[], bake: Bake, haze: typeof hazeSun, smoke: typeof smokeSun) {
  const eyeKm = (BAY.deck + BAY.eye) / 1000, hazeKm = BAY.hazeKm;
  const airAt = (d: ReturnType<typeof dayOf>, turn: number) =>
    atmosphereFor(rotate(d.sun, turn), rotate(d.moon, turn), { eyeKm, multi: true });
  // Exposure holds at civil dusk. Both calendars share this limit.
  const start = bayAxis(ahead) - Math.PI / 2 - opening;
  const dusk = airAt(staged(18.4007), start + BAY.bearing * RAD).exposure;
  return (v: Look, { cover, thick, sunK }: Air) => {
    const bearing = v.bearing ?? (v.summer ? BAY.juneBearing : BAY.bearing);
    const day = dayOf(v.hour, v.summer), air = airAt(day, start + bearing * RAD);
    const sun = air.sun.dir, moon = air.moon.dir, low = -air.sun.altitude / RAD;
    const n = Math.max(day.night, clamp((low - 4) / 7));
    const E = Math.min(air.exposure, dusk), e = E * v.expo * (1 - 0.35 * cover ** 3);
    const airLayer = { haze: thick / v.haze, hazeKm, smoke: v.smoke };
    const pass = (y: number) => haze(y, airLayer.haze, hazeKm);
    const moonKey = lum(air.moonLight) > lum(air.sunLight), kd = moonKey ? moon : sun;
    const red = smoke(kd[1], v.smoke), disc = smoke(sun[1], v.smoke);
    const kc = (moonKey ? air.moonLight : air.sunLight).map((c, i) => c * pass(kd[1]) * red[i] * sunK);
    const up = Math.max(kd[1], 0) / Math.PI;
    const fog = air.ambient.map((c, i) => c * e * 0.9 + NIGHT[i] * n), grey = lum(fog);
    // The moon's share needs the new air in the bake.
    bake.render({ dir: sun, sunE: air.sunE, eyeKm, ...airLayer });
    const late = sun[1] < -0.087, dir = late ? moon : sun;
    const gain = late ? lum(air.moonLight) / Math.max(1e-9, lum(bake.sunShare(dir[1]))) : air.sunE;
    // Move the cloud shadow map toward the light.
    const lean = 2500 / Math.max(kd[1], 0.12);
    return {
      sun, moon, kd, kc, e, stars: day.stars, night: n * clamp(low / 6),
      shadeBox: [ahead[0] * 7000 + kd[0] * lean, ahead[1] * 7000 + kd[2] * lean, 26000] as const,
      lamp: Math.sqrt(Math.max(0, (E / dusk - 0.02) / 0.98)),
      sunC: air.sunLight.map((c, i) => c * e * 60 * pass(sun[1]) * disc[i]),
      key: kc.map(c => c * e / Math.PI),
      sky: air.ambient.map((c, i) => c * e + NIGHT[i] * n),
      bounce: air.ambient.map((c, i) => (kc[i] * up * (1 - 0.75 * cover ** 2) + c) * e * 0.62 + NIGHT[i] * n * 0.5),
      fog, fogLight: fog.map(c => c + (grey - c) * 0.6),
      cloud: { dir, gain: gain * e / Math.PI * sunK, night: NIGHT.map(c => c * n * 0.5), ...airLayer },
    };
  };
}
