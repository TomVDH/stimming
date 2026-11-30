// @ts-check
// Where the sun and the moon stand, for a date and a place on Earth.
// It also gives the moon's phase, its lit share, its distance and its tilt.
// Plain numbers and arrays: raw WebGL2, three.js and Canvas 2D read it alike.
// It imports nothing and draws nothing. daytime.js keeps the story hours.
//
// Use:
//   const s = sunAt(new Date(), 49.28, -123.12);      // Vancouver
//   light.position.fromArray(s.dir);                  // x east, y up, z south
//   const m = moonAt(new Date(), 49.28, -123.12);
//   m.fraction;   // 0 new to 1 full          m.phase;   // 0 new, 0.25 first quarter, 0.5 full
//   m.tilt;       // the lit limb's turn from straight up, radians
//   const day = daysEvents(new Date(), 49.28, -123.12);   // sunrise, sunset, moonrise, moonset
// Angles are radians. Longitude is east-positive. Dates are JS Dates (UTC inside).
// The sun is right to about 0.01 degree, the moon to about 0.2 degree.
// Source: Meeus, Astronomical Algorithms (chapters 12, 13, 25, 47, 48), the leading terms.

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const R_EARTH_KM = 6378.14, AU_KM = 149597870.7;
const sin = (/** @type {number} */ d) => Math.sin(d * RAD), cos = (/** @type {number} */ d) => Math.cos(d * RAD);
const turn = (/** @type {number} */ a) => ((a % TAU) + TAU) % TAU;

/**
 * The Julian day of a date.
 * @param {Date} date
 * @returns {number}
 */
export const julian = date => date.getTime() / 86400000 + 2440587.5;

/** Julian centuries from J2000. @param {Date} date */
const centuries = date => (julian(date) - 2451545) / 36525;

/** The tilt of the Earth's axis, in degrees. @param {number} T */
const obliquity = T => 23.439291 - 0.0130042 * T;

/**
 * Ecliptic place to equatorial place.
 * @param {number} lon Degrees. @param {number} lat Degrees. @param {number} T
 * @returns {{ ra: number, dec: number }} Radians.
 */
function equatorial(lon, lat, T) {
  const e = obliquity(T);
  return {
    ra: turn(Math.atan2(sin(lon) * cos(e) - Math.tan(lat * RAD) * sin(e), cos(lon))),
    dec: Math.asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon)),
  };
}

/**
 * The sun's place on the ecliptic.
 * @param {Date} date
 * @returns {{ lon: number, lat: number, dist: number }} Degrees, and kilometres.
 */
export function sunEcliptic(date) {
  const T = centuries(date);
  const M = 357.52911 + 35999.05029 * T;
  const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M);
  // Aberration and nutation move the apparent place a little.
  const lon = 280.46646 + 36000.76983 * T + C - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * T);
  const ecc = 0.016708634 - 0.000042037 * T;
  const dist = 1.000001018 * (1 - ecc * ecc) / (1 + ecc * cos(M + C)) * AU_KM;
  return { lon: ((lon % 360) + 360) % 360, lat: 0, dist };
}

/**
 * The moon's place on the ecliptic. Its periods are all in here:
 * the month (D), the swing from near to far (M1), the tilt of its path (F).
 * @param {Date} date
 * @returns {{ lon: number, lat: number, dist: number }} Degrees, and kilometres.
 */
export function moonEcliptic(date) {
  const T = centuries(date);
  const L = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const M1 = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const lon = L
    + 6.288774 * sin(M1) + 1.274027 * sin(2 * D - M1) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * M1)
    - 0.185116 * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * M1) + 0.057066 * sin(2 * D - M - M1)
    + 0.053322 * sin(2 * D + M1) + 0.045758 * sin(2 * D - M) - 0.040923 * sin(M - M1) - 0.03472 * sin(D)
    - 0.030383 * sin(M + M1);
  const lat = 5.128122 * sin(F) + 0.280602 * sin(M1 + F) + 0.277693 * sin(M1 - F) + 0.173237 * sin(2 * D - F)
    + 0.055413 * sin(2 * D - M1 + F) + 0.046271 * sin(2 * D - M1 - F) + 0.032573 * sin(2 * D + F);
  const dist = 385000.56 - 20905.355 * cos(M1) - 3699.111 * cos(2 * D - M1) - 2955.968 * cos(2 * D)
    - 569.925 * cos(2 * M1) + 48.888 * cos(M) + 246.158 * cos(2 * D - 2 * M1) - 152.138 * cos(2 * D - M - M1)
    - 170.733 * cos(2 * D + M1);
  return { lon: ((lon % 360) + 360) % 360, lat, dist };
}

/**
 * @typedef {object} SkyPlace
 * @property {number} azimuth From north, clockwise through east, radians.
 * @property {number} altitude Above the horizon, radians. Negative when the body is down.
 * @property {number[]} dir A unit vector to the body: x east, y up, z south.
 * @property {number} ra Right ascension, radians.
 * @property {number} dec Declination, radians.
 * @property {number} hourAngle Radians west of the meridian.
 * @property {number} dist Kilometres from the Earth's centre.
 */

/**
 * An equatorial place, seen from a place on Earth.
 * @param {{ ra: number, dec: number }} eq
 * @param {number} dist Kilometres.
 * @param {Date} date @param {number} lat Degrees north. @param {number} lon Degrees east.
 * @returns {SkyPlace}
 */
function horizon(eq, dist, date, lat, lon) {
  const d = julian(date) - 2451545, T = d / 36525;
  // Sidereal time: how far the sky has turned.
  const lst = (280.46061837 + 360.98564736629 * d + 0.000387933 * T * T + lon) * RAD;
  const H = turn(lst - eq.ra), phi = lat * RAD;
  let altitude = Math.asin(Math.sin(phi) * Math.sin(eq.dec) + Math.cos(phi) * Math.cos(eq.dec) * Math.cos(H));
  const azimuth = turn(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(eq.dec) * Math.cos(phi)) + Math.PI);
  // A near body stands lower from the ground than from the Earth's centre.
  altitude -= Math.asin(R_EARTH_KM / dist) * Math.cos(altitude);
  const c = Math.cos(altitude);
  return { azimuth, altitude, dir: [c * Math.sin(azimuth), Math.sin(altitude), -c * Math.cos(azimuth)], ra: eq.ra, dec: eq.dec, hourAngle: H, dist };
}

/**
 * The sun, seen from a place.
 * @param {Date} date
 * @param {number} lat Degrees north.
 * @param {number} lon Degrees east; west is negative.
 * @returns {SkyPlace}
 */
export function sunAt(date, lat, lon) {
  const e = sunEcliptic(date);
  return horizon(equatorial(e.lon, e.lat, centuries(date)), e.dist, date, lat, lon);
}

/**
 * @typedef {object} MoonExtra
 * @property {number} phase The month's place: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter.
 * @property {number} fraction The lit share of the disc, 0 to 1.
 * @property {number} age Days since new moon, on a mean month of 29.53 days.
 * @property {number} tilt The lit limb's turn from straight up, radians, clockwise on the sky as seen.
 * @property {number} size The disc's radius on the sky, radians. It swells at perigee.
 */

/**
 * The moon, seen from a place.
 * @param {Date} date
 * @param {number} lat Degrees north.
 * @param {number} lon Degrees east; west is negative.
 * @returns {SkyPlace & MoonExtra}
 */
export function moonAt(date, lat, lon) {
  const T = centuries(date), m = moonEcliptic(date), s = sunEcliptic(date);
  const me = equatorial(m.lon, m.lat, T), se = equatorial(s.lon, s.lat, T);
  const at = horizon(me, m.dist, date, lat, lon);
  // The angle between the two bodies sets the lit share.
  const far = Math.acos(Math.sin(se.dec) * Math.sin(me.dec) + Math.cos(se.dec) * Math.cos(me.dec) * Math.cos(se.ra - me.ra));
  const inc = Math.atan2(s.dist * Math.sin(far), m.dist - s.dist * Math.cos(far));
  const phase = (((m.lon - s.lon) % 360) + 360) % 360 / 360;
  // The lit limb points at the sun; the place on Earth turns the whole disc.
  const limb = Math.atan2(Math.cos(se.dec) * Math.sin(se.ra - me.ra), Math.sin(se.dec) * Math.cos(me.dec) - Math.cos(se.dec) * Math.sin(me.dec) * Math.cos(se.ra - me.ra));
  const par = Math.atan2(Math.sin(at.hourAngle), Math.tan(lat * RAD) * Math.cos(me.dec) - Math.sin(me.dec) * Math.cos(at.hourAngle));
  return { ...at, phase, fraction: (1 + Math.cos(inc)) / 2, age: phase * 29.530588, tilt: limb - par, size: Math.asin(1737.4 / m.dist) };
}

/**
 * @typedef {object} DayEvents
 * @property {Date | null} sunrise @property {Date | null} sunset
 * @property {Date | null} moonrise @property {Date | null} moonset
 * @property {Date | null} dawn The sun passes 6 degrees under the horizon, on its way up.
 * @property {Date | null} dusk The same, on its way down.
 */

/**
 * The risings and settings in the 24 hours from a date.
 * A body that stays up, or stays down, gives null.
 * @param {Date} date
 * @param {number} lat Degrees north.
 * @param {number} lon Degrees east; west is negative.
 * @returns {DayEvents}
 */
export function daysEvents(date, lat, lon) {
  const t0 = date.getTime(), STEP = 600000;
  // The sun's top edge and the bent air; the moon's own size and nearness.
  const sunH = (/** @type {number} */ t) => sunAt(new Date(t), lat, lon).altitude + 0.833 * RAD;
  const civil = (/** @type {number} */ t) => sunAt(new Date(t), lat, lon).altitude + 6 * RAD;
  const moonH = (/** @type {number} */ t) => moonAt(new Date(t), lat, lon).altitude + 0.583 * RAD;
  /** @param {(t: number) => number} f @param {boolean} up */
  const cross = (f, up) => {
    let a = f(t0);
    for (let t = t0 + STEP; t <= t0 + 86400000; t += STEP) {
      const b = f(t);
      if (up ? a < 0 && b >= 0 : a >= 0 && b < 0) {
        let lo = t - STEP, hi = t;
        for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if ((f(mid) >= 0) === up) hi = mid; else lo = mid; }
        return new Date(hi);
      }
      a = b;
    }
    return null;
  };
  return { sunrise: cross(sunH, true), sunset: cross(sunH, false), moonrise: cross(moonH, true), moonset: cross(moonH, false), dawn: cross(civil, true), dusk: cross(civil, false) };
}

/**
 * Named places, as [degrees north, degrees east]. East Van is the default home.
 * @type {Readonly<Record<string, readonly [number, number]>>}
 */
export const PLACES = Object.freeze({ vancouver: [49.2827, -123.1207], brussels: [50.8503, 4.3517], equator: [0, 0] });
