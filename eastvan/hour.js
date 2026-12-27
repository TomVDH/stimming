// The alley's hour: the real sun and moon over Vancouver on one spring day.
// Plain numbers only. sunmoon.js says where they stand; atmosphere.js says how bright the day is.
// On this day the sun sets over the inlet, and a thin moon follows it down.
import { atmosphereFor } from '../shared/atmosphere.js';
import { moonAt, sunAt } from '../shared/sunmoon.js';

const PLACE = [49.28, -123.07], MIDNIGHT = Date.parse('2027-05-08T00:00:00-07:00');

/** The named hours of the control, on the local clock. The picture was first lit at golden. */
export const STOPS = Object.freeze({ dawn: 6.1, noon: 13, golden: 19.73, dusk: 20.95, night: 22.4 });

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0 at a, 1 at b, soft at both ends. b may be the lower one. */
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const RAD = 180 / Math.PI;
// The moon's light on the ground: cool and dim, as daytime.js has it.
const MOONLIGHT = [0.09, 0.11, 0.16];

/** The state of the day at an hour, as a day driver of system.ts gives it. */
export function dayOver(hour) {
  const date = new Date(MIDNIGHT + hour * 3.6e6), s = sunAt(date, ...PLACE), m = moonAt(date, ...PLACE);
  const height = s.altitude * RAD, moonUp = ease(0, 4, m.altitude * RAD);
  const day = ease(-6, 6, height), night = ease(-1, -8, height);
  // One light casts the shadows: the sun until it sets, then the moon.
  const bySun = height > -2;
  return {
    hour, sun: s.dir, moon: m.dir, key: bySun ? s.dir : m.dir, light: bySun ? [1, 1, 1] : MOONLIGHT.map(c => c / MOONLIGHT[2]),
    level: bySun ? 1 : MOONLIGHT[2] * moonUp * ease(-3, -8, height),
    ambient: [0, 0, 0], day, night, stars: ease(-6, -13, height), lamps: ease(5, -4, height), height,
  };
}

const EXPOSE = new Map();
/** The camera's stops for a sun, against the golden hour. */
function stopsFor(d) {
  const key = d.height.toFixed(2);
  if (!EXPOSE.has(key)) {
    // The sun alone sets it. Town light has its own level.
    const e = Math.log2(atmosphereFor(d.sun, [0, -1, 0], { multi: true }).exposure);
    EXPOSE.set(key, e);
  }
  return EXPOSE.get(key);
}

/** How the picture changes with the hour. Every value is 0 or 1 at golden, so the approved look stays. */
export function lookAt(d, golden = GOLDEN) {
  // After sunset the eye opens for a while, then the night stays dark.
  const high = ease(12, 38, d.height), low = ease(0, -7, d.height);
  const ev = Math.min(5.2, stopsFor(d) - stopsFor(golden)) + 0.25 * high + 0.55 * ease(6.5, 1, d.height);
  return {
    ev, screen: 2 ** -ev,
    temp: 44 * high + 34 * low, tint: -8 * high - 5 * low,
    fill: 1 - 0.45 * high + 1.6 * low, contrast: 1 - 0.05 * low,
    windows: 1 + 2.4 * d.lamps + 1.6 * low, glow: 1 + 0.1 * d.lamps + 0.8 * low, dark: low,
  };
}
const GOLDEN = dayOver(STOPS.golden);

/** 19.5 as 19:30. */
export const clockText = hour => { const m = Math.round((((hour % 24) + 24) % 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
