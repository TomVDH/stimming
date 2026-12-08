// The pure physics: one yo-yo on one string. Metres, seconds, radians.
export const G = 9.81;
// The axle radius, where the string winds.
export const AXLE = 0.005;
// The disc radius that sets the moment of inertia.
export const DISC = 0.028;
// The free string length.
export const LENGTH = 0.66;
// The distance from finger to yo-yo centre when wound up.
export const GRIP = 0.075;
// Seconds for a sleeping spin to fall by 1/e, per axle.
export const TAU = { fixed: 2, bearing: 6 };
export type AxleKind = keyof typeof TAU;
// A dead yo-yo loses its spin fast.
const LIMP_TAU = 0.7;
// The speed a tug adds on top of the spin.
const TUG_LIFT = 0.15;
// Metres of string one metre of slow hand lift winds.
export const WIND = 2.2;

// A solid disc: I = m R² / 2.
export const downAccel = () => G / (1 + 0.5 * (DISC / AXLE) ** 2);
// The least spin that climbs the whole string.
export const minSpin = () => Math.sqrt(2 * downAccel() * LENGTH) / AXLE;

export type Phase = 'held' | 'down' | 'sleep' | 'limp' | 'up';
export interface Yoyo {
  phase: Phase;
  // String paid out, and its rate.
  s: number;
  v: number;
  // Spin about the axle.
  spin: number;
  // The pendulum angle from straight down, and its rate.
  swing: number;
  rate: number;
  // Seconds of the current or last sleep.
  slept: number;
  axle: AxleKind;
}

export const makeYoyo = (axle: AxleKind = 'bearing'): Yoyo =>
  ({ phase: 'held', s: 0, v: 0, spin: 0, swing: 0, rate: 0, slept: 0, axle });

export function reset(y: Yoyo) {
  Object.assign(y, makeYoyo(y.axle));
}

// A throw starts only from the hand.
export function throwDown(y: Yoyo, speed: number): boolean {
  if (y.phase !== 'held') return false;
  y.phase = 'down';
  y.v = Math.max(0.8, Math.min(3.5, speed));
  y.spin = y.v / AXLE;
  y.slept = 0;
  return true;
}

// A tug catches only a sleeper with enough spin.
export function tug(y: Yoyo): boolean {
  if (y.phase !== 'sleep' || y.spin < minSpin()) return false;
  y.phase = 'up';
  y.v = -(y.spin * AXLE + TUG_LIFT);
  return true;
}

// A slow lift winds a dead yo-yo back up.
export function wind(y: Yoyo, lift: number) {
  if (y.phase !== 'limp' || lift <= 0) return;
  y.s = Math.max(0, y.s - lift * WIND);
  if (y.s === 0) catchIt(y);
}

function catchIt(y: Yoyo) {
  y.phase = 'held';
  y.s = y.v = y.spin = 0;
}

// A sideways change of hand speed kicks the pendulum.
export function kick(y: Yoyo, dvx: number) {
  if (y.phase === 'held') return;
  y.rate -= dvx * Math.cos(y.swing) / (GRIP + y.s);
  y.rate = Math.max(-8, Math.min(8, y.rate));
}

export function step(y: Yoyo, dt: number, damp = 0.7) {
  if (y.phase === 'down') {
    y.v += downAccel() * dt;
    y.s += y.v * dt;
    y.spin = y.v / AXLE;
    if (y.s >= LENGTH) {
      y.s = LENGTH;
      y.v = 0;
      y.phase = y.spin >= minSpin() ? 'sleep' : 'limp';
    }
  } else if (y.phase === 'up') {
    y.v += downAccel() * dt;
    y.s += y.v * dt;
    y.spin = Math.abs(y.v) / AXLE;
    if (y.s <= 0) catchIt(y);
    // A climb that stalls falls again.
    else if (y.v >= 0) y.phase = 'down';
  } else if (y.phase === 'sleep') {
    y.spin *= Math.exp(-dt / TAU[y.axle]);
    y.slept += dt;
    if (y.spin < minSpin()) y.phase = 'limp';
  } else if (y.phase === 'limp') {
    y.spin *= Math.exp(-dt / LIMP_TAU);
    if (y.spin < 1) y.spin = 0;
  }
  if (y.phase === 'held') {
    const k = Math.exp(-dt * 20);
    y.swing *= k;
    y.rate = 0;
    return;
  }
  y.rate += (-(G / (GRIP + y.s)) * Math.sin(y.swing) - damp * y.rate) * dt;
  y.swing = Math.max(-1.2, Math.min(1.2, y.swing + y.rate * dt));
}

// At rest, the frame loop can stop.
export function atRest(y: Yoyo): boolean {
  const still = Math.abs(y.swing) < 0.003 && Math.abs(y.rate) < 0.01;
  if (y.phase === 'held') return Math.abs(y.swing) < 0.003;
  return y.phase === 'limp' && y.spin === 0 && still;
}
