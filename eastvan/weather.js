// The alley's weather: four named skies, and how this place reads the storm and the fog.
// Plain numbers only. conditions.js holds the wind, the clock and the wet ground.
import { makeConditions } from '../shared/conditions.js';
import { weather } from '../shared/weather.js';

/** The named skies of the control: the storm and the fog of the shared Weather. */
export const SKIES = Object.freeze({ clear: { storm: 0, fog: 0 }, clouds: { storm: 0.28, fog: 0 }, fog: { storm: 0.035, fog: 0.7 }, rain: { storm: 0.85, fog: 0.12 } });

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** The air over the alley. Cloud comes first and rain after it; a clear sky holds no cloud at all. */
export function airOver(storm, fog) {
  const w = weather(storm, { fog }), rain = ease(0.42, 1, storm);
  return {
    ...w, air: rain, rings: rain, clouds: ease(0, 0.05, storm) * (0.14 + 0.78 * ease(0, 0.62, storm)), high: 0.55 * ease(0, 0.2, storm) * (1 - ease(0.45, 0.8, storm)),
    // Houses and trees hold back half of the wind.
    wind: w.wind * 0.5,
    // Low air per km, on top of the clear day's.
    murk: 0.20 * rain + 0.05 * fog,
  };
}

/** The scene's one state of weather. */
export const makeWeather = (sky, air = airOver) => makeConditions({ ...(SKIES[sky] ?? SKIES.clear), air });

/** The inlet's fog in the shared Fog's own values. The march starts past the houses, so the lane stays clear. */
export const inletFog = (fog, haze = { banks: 0, cover: 0.55, bankTop: 24 }, moving = false) => {
  // Under a clear sky only the haze is there. Fog takes its place as it thickens.
  const k = Math.min(1, fog / 0.2), at = (a, b) => a + (b - a) * k;
  return {
    puff: 0.005 * fog * fog, drift: 0, curtain: 0, bank: 0.011 * fog * fog + 0.0011 * haze.banks, cover: at(haze.cover, 0.55 + 0.4 * fog), size: 4,
    near: at(haze.banks > 0 ? 700 : 1500, 1500), far: 5200, steps: moving ? 12 : 16, tail: 15000, tailSteps: moving ? 6 : 8,
    low: at(haze.bankTop, 24 + 36 * fog), swell: 0.3, swellSize: 420, part: 0, aloft: 0,
  };
};

/** How the weather changes the picture, on top of the hour. height is the sun's, in degrees: a dark evening brings the lamps on early. Every value is 0 or 1 under a clear sky. */
export function weatherLook(air, day, height = 90) {
  const some = ease(0, 0.4, air.clouds), grey = ease(0.5, 0.92, air.clouds);
  // Bright cloud lights the shade by itself, so the picture takes less fill and less exposure.
  return { ev: day * (0.45 * grey - 0.85 * some), fill: 1 - 0.5 * some, temp: day * ease(34, 8, height) * (20 * some - 30 * grey), sat: 1 - 0.12 * grey, disc: 1 - ease(0.45, 0.8, air.clouds), contrast: 1 - 0.04 * grey, dark: (0.5 * air.air + 0.15 * grey) * ease(24, 9, height) };
}
