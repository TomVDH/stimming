// Volcano's time of day: the colours of its sky, land, village, clouds and ash by the hour.
// The page opens at OPEN, the blue hour: that row holds the look the toy was made with.
// The sun rises behind the village and sets ahead, a little left of the cone, as in Java.
import { dayAt, dayClock } from '../shared/daytime.js';

export const OPEN = 19.3;

// One row an hour. Colours are linear light.
// top, low: the sky overhead and near the horizon. warm, pale: the glow in the west, tight and wide.
// air: the haze's colour. even: how alike the haze is all round. land, west: the sky's light on the ground, from above and from the west.
// cloud, glow: the sky's light on the clouds, and the light from under the horizon. ash: the sky's light on the column. rain: the sky's light on the drops.
// stars, lamps: 0 to 1.
const NIGHT = { top: [0.0022, 0.0036, 0.0105], low: [0.0065, 0.0085, 0.017], warm: [0, 0, 0], pale: [0.004, 0.005, 0.009], air: [0.020, 0.023, 0.034], even: 0.5, land: [0.0085, 0.011, 0.019], west: [0, 0, 0], cloud: [0.0085, 0.011, 0.020], glow: [0, 0, 0], ash: [0.022, 0.027, 0.045], rain: [0.0055, 0.0066, 0.0105], stars: 1.25, lamps: 1 };
const BLUE = { top: [0.006, 0.010, 0.030], low: [0.030, 0.042, 0.075], warm: [0.30, 0.12, 0.05], pale: [0.07, 0.07, 0.10], air: [0.16, 0.12, 0.13], even: 0, land: [0.020, 0.025, 0.040], west: [0.03, 0.018, 0.014], cloud: [0.026, 0.034, 0.062], glow: [0.014, 0.00595, 0.00315], ash: [0.085, 0.1, 0.155], rain: [0.010, 0.012, 0.019], stars: 1, lamps: 1 };
const LAST = { top: [0.026, 0.050, 0.125], low: [0.14, 0.14, 0.19], warm: [0.62, 0.24, 0.07], pale: [0.24, 0.15, 0.12], air: [0.40, 0.25, 0.20], even: 0.1, land: [0.060, 0.066, 0.092], west: [0.12, 0.055, 0.03], cloud: [0.075, 0.080, 0.115], glow: [0.13, 0.042, 0.016], ash: [0.13, 0.135, 0.175], rain: [0.022, 0.022, 0.028], stars: 0.15, lamps: 0.9 };
const GOLD = { top: [0.060, 0.125, 0.30], low: [0.32, 0.36, 0.42], warm: [0.34, 0.17, 0.05], pale: [0.20, 0.13, 0.07], air: [0.47, 0.38, 0.30], even: 0.45, land: [0.13, 0.145, 0.18], west: [0.09, 0.05, 0.025], cloud: [0.19, 0.20, 0.25], glow: [0, 0, 0], ash: [0.20, 0.215, 0.26], rain: [0.045, 0.045, 0.048], stars: 0, lamps: 0.25 };
const DAY = { top: [0.070, 0.165, 0.42], low: [0.36, 0.49, 0.62], warm: [0, 0, 0], pale: [0.02, 0.02, 0.02], air: [0.44, 0.52, 0.60], even: 1, land: [0.20, 0.24, 0.31], west: [0, 0, 0], cloud: [0.30, 0.34, 0.41], glow: [0, 0, 0], ash: [0.28, 0.31, 0.37], rain: [0.06, 0.066, 0.075], stars: 0, lamps: 0 };
// The sunrise is behind the village, so the sky ahead turns pink over the earth's blue shadow.
const DAWN = { top: [0.030, 0.056, 0.135], low: [0.19, 0.17, 0.22], warm: [0, 0, 0], pale: [0.10, 0.055, 0.06], air: [0.25, 0.21, 0.25], even: 0.7, land: [0.066, 0.072, 0.095], west: [0, 0, 0], cloud: [0.095, 0.088, 0.115], glow: [0.10, 0.045, 0.03], ash: [0.14, 0.14, 0.17], rain: [0.022, 0.022, 0.027], stars: 0.1, lamps: 0.7 };
const FIRST = { ...BLUE, warm: [0, 0, 0], pale: [0.022, 0.022, 0.034], air: [0.075, 0.075, 0.1], even: 0.7, west: [0, 0, 0], glow: [0.004, 0.003, 0.003] };
const MORNING = { ...DAY, top: [0.068, 0.15, 0.37], low: [0.35, 0.42, 0.50], air: [0.45, 0.46, 0.48], land: [0.15, 0.175, 0.22], cloud: [0.23, 0.25, 0.30], ash: [0.22, 0.24, 0.285], lamps: 0.1 };
const KEYS = [[0, NIGHT], [4.6, NIGHT], [5.3, FIRST], [5.9, DAWN], [6.9, MORNING], [9, DAY], [15.6, DAY], [17.2, GOLD], [18.15, LAST], [OPEN, BLUE], [21.2, NIGHT], [24, NIGHT]];

const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };

/** The sun at an hour: up at 6 behind the village, nearly overhead at noon, down at 18 over the twin cone. y is up. */
export function sunOver(hour) {
  const turn = Math.PI * (hour - 6) / 12;
  return unit([-0.3, Math.sin(turn), Math.cos(turn)]);
}
/** Sunlight through the air at a height: white by day, deep orange at the horizon, none under it. */
export function sunlight(y) {
  const up = ease(-0.012, 0.03, y);
  if (!up) return [0, 0, 0];
  const deg = Math.max(0, Math.asin(Math.min(1, y)) * 180 / Math.PI), mass = 1 / (Math.max(y, 0) + 0.15 * (deg + 3.885) ** -1.253);
  return [0.05, 0.115, 0.24].map(k => 2.7 * up * Math.exp(-k * Math.min(mass, 14)));
}

/** The colours at an hour. */
export function colours(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
  const [h0, a] = KEYS[i], [h1, b] = KEYS[i + 1], t = (h - h0) / (h1 - h0), out = {};
  for (const k of Object.keys(a)) out[k] = Array.isArray(a[k]) ? a[k].map((c, n) => c + (b[k][n] - c) * t) : a[k] + (b[k] - a[k]) * t;
  return out;
}

/** The day driver for makeSkyWeather(): the shared clock, with this place's sun, moon and key light. */
export function volcanoDay(hour = OPEN) {
  const clock = dayClock({ hour });
  return {
    clock,
    step: dt => clock.step(dt),
    at() {
      const h = clock.hour, d = dayAt(h), sun = sunOver(h), light = sunlight(sun[1]), level = Math.max(...light);
      // A full moon stands behind the village late at night.
      const moon = unit([-sun[0], Math.max(0.42, -sun[1]), -sun[2]]), moonlit = level > 0 ? 0 : ease(-0.45, -0.75, sun[1]);
      return { ...d, sun, moon, key: level > 0 ? sun : moon, light: level > 0 ? light.map(c => c / level) : [0.5, 0.65, 1], level: level > 0 ? level / 2.7 : 0.012 * moonlit };
    },
  };
}

// Dread: every colour leans to blood red, and the air under the horizon glows. Smoke dims a bright day.
const bloody = (v, k, add) => {
  const l0 = 0.3 * v[0] + 0.5 * v[1] + 0.2 * v[2], l = l0 / (1 + 3.2 * l0), to = [l * 1.8, l * 0.46, l * 0.2];
  // Blue leaves a bright sky first, or it turns mauve half way.
  const e = 1 + 2.2 * Math.min(1, l0 * 5), fast = [1, 1 + (e - 1) * 0.45, e];
  return v.map((c, i) => c + (to[i] - c) * 0.9 * (1 - (1 - k) ** fast[i]) + add[i] * k);
};
const LIT = { top: [0.010, 0.0008, 0.0006], low: [0.085, 0.010, 0.005], warm: [0.22, 0.03, 0.008], pale: [0.06, 0.006, 0.003], air: [0.11, 0.013, 0.007], cloud: [0.010, 0.001, 0.0006], glow: [0.030, 0.003, 0.0012] }, NONE = [0, 0, 0];
/** The colours of an hour under dread, 0 to 1. */
export function dreaded(c, k) {
  if (k <= 0) return c;
  const out = { ...c, stars: c.stars * (1 - 0.75 * k) };
  for (const n of Object.keys(c)) if (Array.isArray(c[n])) out[n] = bloody(c[n], k, LIT[n] ?? NONE);
  return out;
}

/**
 * Hands one moment to the scene's uniforms. now holds the system's signals; closed is how far a storm has shut the sky.
 * plume holds the ash column's own light. dread is how red the world has gone, 0 to 1.
 */
export function applyDay(U, now, closed, plume, dread = 0) {
  const c = dreaded(colours(now.hour), dread), sunny = [0, 1, 2].map(i => now.keyColour[i] * (1 - [0.5, 0.82, 0.93][i] * dread)), bright = ease(-0.02, 0.25, now.sun[1]), dull = 1 - 0.55 * closed * bright, sunK = (1 - 0.9 * closed) * now.keyLevel * 2.7;
  const put = (u, v, k = 1) => u.value.set(v[0] * k, v[1] * k, v[2] * k);
  put(U.uTop, c.top, dull); put(U.uLow, c.low, dull); put(U.uWarm, c.warm, 1 - closed); put(U.uPale, c.pale, 1 - 0.8 * closed);
  U.uHorizon.value.setRGB(...c.air.map(x => x * dull));
  U.uEven.value = c.even + (1 - c.even) * closed * bright;
  put(U.uLand, c.land, dull); put(U.uWest, c.west, 1 - closed);
  // The fields show their green from first light on.
  U.uDay.value = ease(-0.24, -0.02, now.sun[1]); U.uDim.value = c.stars; U.uLampK.value = c.lamps;
  put(U.uSunD, now.sun); put(U.uKeyD, now.key); put(U.uKeyC, sunny, sunK); U.uDread.value = dread;
  // The disc shows through thin air only; the storm hides it.
  const seen = now.key === now.sun ? sunK : 0;
  put(U.uDisc, sunny, seen);
  put(U.uCSky, c.cloud, dull);
  // Under the horizon the glow lights the clouds; over it the sun does.
  const w = ease(-0.05, 0.04, now.sun[1]), side = now.hour < 12 ? 1 : -1, low = [now.sun[0] * w, 0.06 + (Math.max(now.sun[1], 0.06) - 0.06) * w, side * (1 - w) + now.sun[2] * w];
  if (now.key === now.sun || now.keyLevel <= 0) put(U.uGlowD, unit(low)); else put(U.uGlowD, now.key);
  U.uCGlow.value.set(...c.glow.map((g, i) => g * (1 - 0.6 * closed) + sunny[i] * sunK * 0.24));
  put(U.uRainSky, c.rain, dull);
  put(plume.uExSky, c.ash, dull);
  put(plume.uExSun, sunny, sunK * 0.75); put(plume.uExSunD, now.key);
}
