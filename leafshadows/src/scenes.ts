// Leaf shadows scenes: one light set-up each, on the shared time of day.
// The sun's colour and the sky fill come from shared/daytime.js at the scene's hour.
// The night scene swaps the sun for a street lamp on a pole that sways in the wind.
import { dayAt, dayClock } from '../../shared/daytime.js';
import { goboSun } from '../../shared/gobo.js';

// az, el: the light's angle off the wall's normal and its height, in degrees.
// size: the light's disc against the sun's. tint: the wall's paint.
export type Scene = { id: string; label: string; hour: number; az: number; el: number; size: number; tint: number[]; lamp: number };
export const SCENES: Scene[] = [
  { id: 'afternoon', label: 'Afternoon', hour: 16, az: 58, el: 28, size: 1, tint: [1, 1, 1], lamp: 0 },
  // A bedroom wall: low sun from the east window, pale paint.
  { id: 'morning', label: 'Bedroom, morning', hour: 8, az: -52, el: 14, size: 1, tint: [1.22, 1.3, 1.42], lamp: 0 },
  // A cafe wall at noon: the sun stands high and the dapples run tall.
  { id: 'noon', label: 'Cafe, noon', hour: 12.5, az: 18, el: 58, size: 1, tint: [1.12, 1.08, 1.0], lamp: 0 },
  // A studio at dusk: the last sun, low and orange, on grey render.
  { id: 'dusk', label: 'Studio, dusk', hour: 19, az: 70, el: 6, size: 1, tint: [1.05, 1.1, 1.18], lamp: 0 },
  // An alley at night: a sodium lamp on a wooden pole, its head about 0.3 m wide.
  { id: 'night', label: 'Street lamp, night', hour: 23, az: -34, el: 38, size: 5, tint: [0.95, 1.0, 1.08], lamp: 1 },
];

// The afternoon's look is the toy's own: colours scale from the afternoon hour.
const SUN_C = [3.1, 1.86, 0.88], SKY_C = [0.15, 0.2, 0.33], BOUNCE = [0.085, 0.055, 0.03];
const REF = dayAt(16);
// The sodium lamp: deep orange; the night sky fill is a faint blue.
const LAMP_C = [3.3, 1.55, 0.34], NIGHT_SKY = [0.006, 0.009, 0.02], LAMP_BOUNCE = [0.02, 0.012, 0.004];

export function makeLight(start: Scene) {
  const clock = dayClock({ hour: start.hour, tau: 0.9, wrap: false });
  const cur = { az: start.az, el: start.el, size: start.size, lamp: start.lamp, tint: start.tint.slice() };
  let aim = start, swayPh = 0, swayA = 0;
  const ease = (a: number, b: number, k: number) => a + (b - a) * k;
  return {
    get scene() { return aim; },
    set(s: Scene) { aim = s; clock.to(s.hour); },
    // Steps the ease and the pole's sway; true while the light still moves.
    step(dt: number, wind: number, calm: boolean) {
      const k = 1 - Math.exp(-dt / 0.9);
      cur.az = ease(cur.az, aim.az, k); cur.el = ease(cur.el, aim.el, k);
      cur.size = ease(cur.size, aim.size, k); cur.lamp = ease(cur.lamp, aim.lamp, k);
      cur.tint = cur.tint.map((v, i) => ease(v, aim.tint[i], k));
      clock.step(dt);
      // The pole sways with the wind; calm keeps it still.
      swayPh += dt * 1.15;
      swayA = ease(swayA, calm ? 0 : Math.min(1.5, wind), 1 - Math.exp(-dt / 1.5));
      const moving = Math.abs(cur.az - aim.az) + Math.abs(cur.el - aim.el) + Math.abs(cur.lamp - aim.lamp) > 0.01 || clock.moving;
      return moving || (cur.lamp > 0.01 && swayA > 0.01);
    },
    // The light for a frame: the sun or lamp, its colours, and the sway's lean.
    frame() {
      const d = dayAt(clock.hour), L = cur.lamp;
      const sunK = d.light.map((c, i) => c * d.level / (REF.light[i] * REF.level));
      const skyK = d.ambient.map((c, i) => c / REF.ambient[i]);
      const mix = (a: number[], b: number[]) => a.map((v, i) => v * (1 - L) + b[i] * L);
      const sunC = mix(SUN_C.map((c, i) => c * sunK[i]), LAMP_C);
      const skyC = mix(SKY_C.map((c, i) => c * skyK[i]), NIGHT_SKY);
      const bounce = mix(BOUNCE.map((c, i) => c * sunK[i]), LAMP_BOUNCE);
      // The lamp head swings about a degree and a half in a strong wind.
      const sw = L * swayA * (0.65 * Math.sin(swayPh) + 0.35 * Math.sin(swayPh * 2.3 + 1));
      const base = goboSun(cur.az, cur.el, cur.size);
      const sun = goboSun(cur.az + 1.5 * sw, cur.el + 0.5 * sw, cur.size);
      // A layer at distance d moves by d times the lean.
      const lean = [sun.dir[0] / sun.dir[2] - base.dir[0] / base.dir[2], sun.dir[1] / sun.dir[2] - base.dir[1] / base.dir[2]];
      // Darker scenes open up a little, as an eye adjusts.
      const lit = Math.max(...sunC) / 3.1;
      const expo = 0.66 * (1 + 0.5 * (1 - Math.min(1, lit)));
      // The lamp's pool on the wall: its centre, its radius and its weight.
      const pool = [0.55, 0.6, 0.85, L];
      return { sun, sunC, skyC, bounce, lean, tint: cur.tint, expo, pool };
    },
  };
}
