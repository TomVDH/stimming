import { BILLOWS } from '../../shared/billows-fx.js';
import { blastAt } from '../../shared/explosion-drive.js';
import { EXPLOSION_KINDS, EXPLOSION_SMOKE, kindValues } from '../../shared/explosion-fx.js';
import { ease } from './explosion-shot.js';

// Reserve more of the simulation box for the leeward side of the tank.
export const GRID = { across: 128, up: 160, width: 5040, steps: 240, pressure: 32, noise: 128, soft: 2.8, step: 1 / 60 };
export const RIM = 229;
export const OIL = {
  label: 'Oil tank', end: 28, still: 8, wind: 14, power: 0.87,
  marks: { Ignition: 0.5, Roll: 3, Plume: 8, Drift: 20 },
  gas: {
    ...kindValues('oil'), fine: BILLOWS.fine, micro: BILLOWS.micro, life: 12, lobe: 14, depth: 1.05,
    albedo: 0.45, flame: 2.6, flameAt: 0.85, extinction: 1.85, ceiling: 70,
    turbulence: 34, vorticity: 1.75, cooling: 0.105, buoyancy: 16, swell: 0.038,
  },
  smoke: { ...EXPLOSION_SMOKE, absorb: 2.15, ambient: 0.04, powder: 0.46 },
  sun: [-0.82, 0.19, -0.54], direct: [2.55, 1.43, 0.86], fill: [0.18, 0.27, 0.44],
  zenith: [0.022, 0.052, 0.14], middle: [0.14, 0.24, 0.39],
  band: [1.65, 0.64, 0.28], opposite: [0.25, 0.27, 0.38], yaw: -0.24,
};

export function oilFrame(t, aspect, fixed) {
  const pull = fixed ? 1 : ease(0, 14, t);
  const high = fixed ? 1 : ease(12, 24, t);
  const span = 2280 + 3550 * pull + 890 * high;
  return {
    span: span * Math.max(1, 1.04 / aspect), height: 972, distance: 8900,
    target: 772 + 1310 * pull + 600 * high, x: 620 * pull + 320 * high,
  };
}

// Meter for the fireball, then open up as the soot covers it.
export const oilExposure = t => 0.29 + 0.66 * ease(0.45, 6.8, t);

// Wind is in m/s. The director advances its gas clock faster than wall time.
export function oilWind(speed) {
  const { scale, pace } = EXPLOSION_KINDS.oil;
  return speed / (scale * pace);
}

const motion = new Set(['wind', 'life', 'swell', 'buoyancy', 'turbulence', 'vorticity',
  'cooling', 'fallout', 'weight', 'ceiling', 'lid', 'boil', 'moist', 'flash', 'shock']);
export const rebuildOil = key => motion.has(key);

export function tuneOil(ex, values, calm) {
  const { gas, smoke } = OIL;
  const pick = preset => Object.fromEntries(Object.entries(preset).map(([k, v]) => [k, values[k] ?? v]));
  ex.set({ ...pick(gas), ...(calm ? { flash: 0 } : {}) });
  ex.smoke(pick(smoke));
  // set() restores the base emission. Keep the director's glare on a paused frame.
  if (ex.age > 0) {
    const { pace, glare } = EXPLOSION_KINDS.oil;
    const last = Math.max(0, ex.age - GRID.step * pace);
    ex.uniforms.uExK.value.y *= 1 + glare * blastAt('oil', last, OIL.power).flash;
  }
}

export function startOil(ex, values, calm) {
  tuneOil(ex, values, calm);
  ex.fire('oil', { power: OIL.power, at: [0, RIM, 0] });
}
