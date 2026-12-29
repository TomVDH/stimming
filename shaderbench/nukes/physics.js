// The numbers of a nuclear burst in air, with no renderer: metres, seconds, kilotons, kelvin.
// Sources: Glasstone and Dolan, The Effects of Nuclear Weapons (1977), chapters 2, 3 and 7; Sedov and Taylor for the strong shock.

export const SOUND = 340, AIR = 1.2, JOULES_PER_KT = 4.184e12;

/** The fireball's largest radius. */
export const fireballRadius = kt => 55 * kt ** 0.4;

/** The time of the second, long peak of the light. */
export const peakTime = kt => 0.032 * Math.sqrt(kt);

/** The light's power as a share of its peak; tau is time over peakTime. */
export const pulse = tau => (tau <= 0 ? 0 : (2 * tau * tau) / (1 + tau ** 4));

/** The fireball t seconds after the burst: its radius, how fast that grows, and the heat of its skin. */
export function fireballAt(t, kt) {
  const R = fireballRadius(kt), tm = peakTime(kt), k = 3 * tm;
  if (t <= 0) return { radius: 0, grow: 0, temp: 0 };
  const e = Math.exp(-t / k), radius = R * Math.sqrt(1 - e);
  return { radius, grow: (R * R * e) / (2 * k * Math.max(radius, 1e-3)), temp: Math.min(8000, 12000 / Math.sqrt(1 + t / (0.84 * tm))) };
}

/**
 * The shock front of a burst. Half of the yield goes into the blast.
 * Near the burst it is Sedov and Taylor's strong shock; far off it is sound.
 */
export function shockOf(kt, { sound = SOUND, air = AIR, share = 0.5, until = 400 } = {}) {
  const k = 1.033 * ((share * kt * JOULES_PER_KT) / air) ** 0.2;
  // Where the front's speed is the square root of 2 times sound.
  const r0 = ((0.4 * k ** 2.5) / sound) ** (2 / 3);
  const speed = r => sound * Math.sqrt(1 + (r0 / r) ** 3);
  const ts = [], rs = [];
  let t = 1e-4, r = k * t ** 0.4;
  while (t < until) {
    ts.push(t); rs.push(r);
    // Midpoint steps that grow with the time.
    const dt = Math.max(1e-5, t * 0.02), mid = r + 0.5 * dt * speed(r);
    r += dt * speed(mid); t += dt;
  }
  ts.push(t); rs.push(r);
  return {
    r0, speed,
    /** The front's Mach number at a radius. */
    mach: at => speed(at) / sound,
    /** The pressure jump at a radius, as a share of the air's pressure. */
    over: at => (7 / 6) * ((speed(at) / sound) ** 2 - 1),
    /** The front's radius t seconds after the burst. */
    radius(at) {
      if (at <= ts[0]) return k * Math.max(at, 0) ** 0.4;
      if (at >= ts[ts.length - 1]) return rs[rs.length - 1] + sound * (at - ts[ts.length - 1]);
      let lo = 0, hi = ts.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m] > at) hi = m; else lo = m; }
      return rs[lo] + ((rs[hi] - rs[lo]) * (at - ts[lo])) / (ts[hi] - ts[lo]);
    },
    /** When the front reaches a radius. */
    arrival(at) {
      if (at <= rs[0]) return (Math.max(at, 0) / k) ** 2.5;
      if (at >= rs[rs.length - 1]) return ts[ts.length - 1] + (at - rs[rs.length - 1]) / sound;
      let lo = 0, hi = rs.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rs[m] > at) hi = m; else lo = m; }
      return ts[lo] + ((ts[hi] - ts[lo]) * (at - rs[lo])) / (rs[hi] - rs[lo]);
    },
  };
}

// hc / (lambda k) for red, green and blue light: 610, 550 and 465 nm.
const BANDS = [23585, 26160, 30941];
/** A black body's light in red, green and blue, each 1 at the sun's 5800 K. The GLSL twin is planck() in cloud.js. */
export const planck = T => BANDS.map(b => (T > 0 ? Math.expm1(b / 5800) / Math.expm1(Math.min(b / T, 80)) : 0));

/** How far a level sun ray stands above the ground d metres past the point where it grazes it: the height of the Earth's shadow. */
export const shadowHeight = sunDeg => (sunDeg >= 0 ? 0 : 6371000 * (1 / Math.cos((sunDeg * Math.PI) / 180) - 1));

/** Hermite ease from a to b. */
export const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The air's pressure at a height, as a share of the sea's: the standard atmosphere, two layers. */
export const pressureAt = z => (z < 11000 ? (1 - 2.25577e-5 * z) ** 5.2559 : 0.2234 * Math.exp((11000 - z) / 6341));

/**
 * The cap's radius when the cloud's top is at a height; burst is the burst's height.
 * Taylor's rule: the cloud widens by a fixed share of its climb, as it draws in air. Thin air up high lets it swell more.
 * The share, 0.2, is inside the 0.10 to 0.22 measured from tests of 1 to 29 kt: Jodoin, Krupcale and Moresco, ORNL/TM-2022/2454 (2023).
 */
export function cloudRadius(kt, burst, top) {
  const R0 = fireballRadius(kt);
  let r = R0;
  for (let i = 0; i < 12; i++) {
    const middle = Math.max(top - 0.8 * r, burst);
    r = (R0 + 0.2 * (middle - burst)) * pressureAt(middle) ** (-1 / 4.2);
  }
  return r;
}
