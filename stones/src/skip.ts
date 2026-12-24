// The stone's flight and the skip rule.
// Metres and seconds; the water is y = 0; forward is -z.

export const G = 9.8;
// A slower stone sinks.
export const MIN_SPEED = 2.5;
// A steeper entry sinks.
export const MAX_ENTRY = 20 * Math.PI / 180;

// keep: part of the level speed that stays after a skip.
// lift: part of the down speed that turns into up speed.
export interface Stone { keep: number; lift: number }
export const FLAT: Stone = { keep: 0.85, lift: 0.55 };
export type StoneId = 'flat' | 'round' | 'heavy';
export const STONES: Record<StoneId, Stone> = {
  flat: FLAT,
  // Few skips, each a high hop.
  round: { keep: 0.72, lift: 0.72 },
  // Low, short hops that stay close to the water.
  heavy: { keep: 0.78, lift: 0.35 },
};

// Speed in m/s, pitch up from level, heading right of forward.
export interface Throw { speed: number; pitch: number; heading: number }
export interface Flight {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  skips: number;
  sunk: boolean;
}
// n: the skip count at this touch. speed: level speed on arrival.
export interface Touch { x: number; z: number; skip: boolean; n: number; speed: number }

export function launch(t: Throw, x: number, y: number, z: number): Flight {
  const level = t.speed * Math.cos(t.pitch);
  return {
    x, y, z,
    vx: level * Math.sin(t.heading), vy: t.speed * Math.sin(t.pitch), vz: -level * Math.cos(t.heading),
    skips: 0, sunk: false,
  };
}

export const skipsOff = (level: number, down: number) => level > MIN_SPEED && Math.atan2(down, level) < MAX_ENTRY;

// Moves the stone by dt and returns each water touch on the way.
// The exact arc keeps the count the same at any frame rate.
export function step(f: Flight, stone: Stone, dt: number): Touch[] {
  const touches: Touch[] = [];
  let left = dt;
  while (!f.sunk && left > 0) {
    const hit = (f.vy + Math.sqrt(f.vy * f.vy + 2 * G * Math.max(0, f.y))) / G;
    const t = Math.min(hit, left);
    f.x += f.vx * t;
    f.z += f.vz * t;
    f.y += f.vy * t - G * t * t / 2;
    f.vy -= G * t;
    left -= t;
    if (hit > t) break;
    f.y = 0;
    const speed = Math.hypot(f.vx, f.vz), down = -f.vy;
    const skip = skipsOff(speed, down);
    if (skip) {
      f.skips++;
      f.vx *= stone.keep;
      f.vz *= stone.keep;
      f.vy = down * stone.lift;
    } else f.sunk = true;
    touches.push({ x: f.x, z: f.z, skip, n: f.skips, speed });
  }
  return touches;
}
