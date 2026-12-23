/* ---------- weather ---------- */
// Rain shows only where light falls on it: streaks in the window beam and the neon.
import { type WeatherSpec } from '../types.ts';
import { game } from '../state.ts';
import { rnd } from '../palette.ts';
import { curtainMat, curtains, DAY, HAZE0, rain, rainGeo, rainMat, shaftMat, U } from '../main.ts';
import { smooth } from '../fx/steam.ts';
export const RAIN_N = 15000;
// count, fall speed, wetness, haze, shaft density.
export const WEATHER: Record<string, WeatherSpec> = {
  dry: { n: 0, fall: 6, wet: 0, haze: 0.009, dens: 0.0022 },
  drizzle: { n: 5500, fall: 4.5, wet: 0.6, haze: 0.014, dens: 0.0035 },
  rain: { n: RAIN_N * 0.85, fall: 8.5, wet: 1, haze: 0.016, dens: 0.004 },
  fog: { n: 0, fall: 4.5, wet: 0.35, haze: 0.04, dens: 0.008 },
};
// Changing: Belgian weather that will not settle; it moves through a cycle of fronts.
export const CYCLE = ['dry', 'drizzle', 'rain', 'drizzle', 'dry', 'fog', 'drizzle'];
export const wx = { i: 0, t: 0, dur: 70, wet: 0, rain: 0, fog: 0 };

export function setWeather(k: string) {
  game.weatherKey = WEATHER[k] || k === 'shift' ? k : 'shift';
  wx.t = 0;
  wx.dur = 50 + rnd() * 70;
  applyWeather(0, true);
}
// Blend the front now passing into the next; the cobbles dry slower than they wet.
export function applyWeather(dt: number, snap: boolean) {
  let a = WEATHER[game.weatherKey], b = a, u = 0;
  if (game.weatherKey === 'shift') {
    a = WEATHER[CYCLE[wx.i]]; b = WEATHER[CYCLE[(wx.i + 1) % CYCLE.length]];
    // Fronts fade over the last half of each spell.
    u = smooth(wx.dur * 0.5, wx.dur, wx.t);
  }
  const mix = (x: number, y: number) => x + (y - x) * u;
  // Within a spell the rain swells and eases.
  const swell = game.weatherKey === 'shift' ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(game.simT * 0.09) * Math.sin(game.simT * 0.23 + 1.0)) : 1;
  const n = mix(a.n, b.n) * (0.75 + 0.25 * game.gust) * swell;
  rainGeo.instanceCount = Math.round(Math.min(RAIN_N, n));
  rain.visible = n > 1;
  const fall = mix(a.fall, b.fall);
  rainMat.uniforms.uFall.value = fall;
  // A streak is the drop's path over one 1/30 s frame, drawn a little long.
  rainMat.uniforms.uLen.value = fall / 30 * 1.6;
  rainMat.uniforms.uRainA.value = 0.7 + 0.3 * Math.min(1, n / RAIN_N);
  const wetT = mix(a.wet, b.wet);
  wx.wet = snap ? wetT : wx.wet + (wetT - wx.wet) * Math.min(1, dt / (wetT > wx.wet ? 10 : 90));
  wx.rain = n / RAIN_N;
  curtainMat.uniforms.uRainK.value = Math.min(1, wx.rain * 1.4);
  curtains.visible = wx.rain > 0.01;
  U.uWet.value = wx.wet;
  U.uRipple.value = Math.min(1, wx.rain * 2) * wx.wet;
  U.uHazeK.value = mix(a.haze, b.haze);
  // Daylight is clear: the skyline must read to its last roof.
  if (DAY) U.uHazeK.value *= 0.25;
  // Fog catches the town glow and hides the far side of the square.
  wx.fog = Math.max(0, (U.uHazeK.value - 0.016) / 0.024);
  U.uHaze.value.copy(HAZE0).multiplyScalar(1 + 0.8 * wx.fog);
  shaftMat.uniforms.uDens.value = mix(a.dens, b.dens);
}
export function stepWeather(dt: number) {
  if (game.weatherKey === 'shift') {
    wx.t += dt;
    if (wx.t > wx.dur) { wx.i = (wx.i + 1) % CYCLE.length; wx.t = 0; wx.dur = 50 + rnd() * 70; }
  }
  // Gusts come and go: the rain slants and thickens, the steam is torn sideways.
  game.gust = 1 + 0.8 * Math.max(0, Math.sin(game.simT * 0.13) * Math.sin(game.simT * 0.71 + 1.3)) + 0.2 * Math.sin(game.simT * 2.3) * Math.sin(game.simT * 0.37);
  applyWeather(dt, false);
}
