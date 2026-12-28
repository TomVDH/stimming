import { BILLOWS } from '../../shared/billows-fx.js';
import { blastAt } from '../../shared/explosion-drive.js';
import { EXPLOSION_KINDS, EXPLOSION_SMOKE, kindValues } from '../../shared/explosion-fx.js';
import { ease } from './explosion-shot.js';

// The shared director advances these shots on a fixed clock.
export const GRID = { across: 128, up: 160, width: 5040, steps: 240, pressure: 32, noise: 128, soft: 2.8, step: 1 / 60 };
const MIN_GRID = {
  ...GRID, across: 48, up: 60, pressure: 2, step: 1 / 30, noise: 64,
  previewSteps: 48, budgets: [260000, 180000, 120000],
};
export const RIM = 229;
export const OIL = {
  grid: GRID,
  kind: 'oil', origin: [0, RIM, 0], left: -1610, cover: 0.53,
  frame: oilFrame, exposure: oilExposure,
  scene: async () => (await import('./explosion-refinery.js')).makeRefinery,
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
export function oilExposure(t) { return 0.29 + 0.66 * ease(0.45, 6.8, t); }

export const RUPTURE = blastAt('rocket', 0, 1).start / EXPLOSION_KINDS.rocket.pace;
export const LAUNCH = {
  grid: GRID,
  kind: 'rocket', origin: [0, 0, 0], left: -2080, cover: 0.47,
  frame: launchFrame, exposure: launchExposure,
  scene: async () => (await import('./explosion-pad.js')).makePad,
  label: 'Launch pad', end: 22, still: 4.5, wind: 10, power: 0.89,
  marks: { Steam: 1.8, Rupture: 2.7, Fireball: 4, Wake: 13 },
  gas: {
    ...kindValues('rocket'), fine: BILLOWS.fine, micro: BILLOWS.micro, lobe: 13, life: 12,
    depth: 1.08, flame: 1.8, flameAt: 1.25, dust: 0.32, albedo: 0.41,
    turbulence: 41, vorticity: 1.7, cooling: 0.115, ceiling: 54, extinction: 2.2,
  },
  smoke: { ...EXPLOSION_SMOKE, absorb: 2, powder: 0.49, g: 0.42 },
  sun: [0.87, 0.37, 0.14], direct: [2.5, 2.04, 1.56], fill: [0.21, 0.34, 0.54],
  zenith: [0.013, 0.074, 0.22], middle: [0.1, 0.27, 0.51],
  band: [0.95, 0.86, 0.75], opposite: [0.32, 0.47, 0.68], yaw: 0.24,
};

export function launchFrame(t, aspect, fixed) {
  const pull = fixed ? 1 : ease(RUPTURE - 0.25, 7.4, t);
  const rise = fixed ? 1 : ease(5, 19, t);
  return {
    span: (2140 + 1690 * pull + 2450 * rise) * Math.max(1, 1.04 / aspect),
    height: 355, distance: 7960, x: -105 + 120 * pull + 415 * rise,
    target: 782 + 539 * pull + 1150 * rise,
  };
}

export function launchExposure(t) {
  return 0.87 - 0.65 * ease(RUPTURE, RUPTURE + 0.19, t) * (1 - ease(3.3, 8.6, t));
}

// The broken sections finish broadside. Their last bounce and slide end at rest.
export const SECTIONS = [
  { name: 'lower', x: 0, y: 520, delay: 0.06, radius: 97, half: 376, velocity: [-59, 115, -360], turn: 1, yaw: 0.16 },
  { name: 'upper', x: 0, y: 1176, delay: 0.08, radius: 114, half: 373, velocity: [299, 224, 331], turn: -3, yaw: 0.68 },
  { name: 'left', x: -142, y: 516, delay: 0.11, radius: 46, half: 426, velocity: [-442, 376, 394], turn: 3, yaw: -0.78 },
  { name: 'right', x: 142, y: 516, delay: 0.02, radius: 46, half: 426, velocity: [357, 193, -409], turn: -1, yaw: 0.96 },
];

export function sectionAt({ x, y, delay, radius, half, velocity, turn, yaw }, t) {
  const [vx, vy, vz] = velocity;
  const age = Math.max(0, t - RUPTURE - delay);
  const hit = (vy + Math.sqrt(vy * vy + 860 * (y - radius))) / 430;
  const u = Math.min(age, hit), after = age - u, slide = Math.min(1, after / 0.82);
  const travel = u + 0.31 * slide * (2 - slide);
  const bounce = Math.max(0, 218 * after - 490 * after * after);
  const tilt = turn * Math.PI / 2 * (u / hit);
  const support = half * Math.abs(Math.cos(tilt)) + radius * Math.abs(Math.sin(tilt));
  return {
    x: x + vx * travel, y: Math.max(support, y + vy * u - 215 * u * u) + bounce, z: vz * travel,
    tilt, yaw: yaw * (u / hit),
  };
}

export function directedShot(kind, minimum = false) {
  const shot = kind === 'rocket' ? LAUNCH : kind === 'oil' ? OIL : null;
  return shot && minimum ? { ...shot, grid: MIN_GRID } : shot;
}

// Count normal playback only. Slow motion deliberately draws fewer frames.
export function playbackBudget(grid) {
  if (!grid?.budgets) return;
  const { budgets } = grid;
  let level = 0, since = null, frames = 0;
  return (now, playing, seeking, rate) => {
    if (!playing || seeking || rate !== 1) {
      since = null;
      frames = 0;
    } else if (since === null) {
      since = now;
    } else {
      frames++;
      const elapsed = now - since;
      if (elapsed >= 600) {
        if (frames * 1000 < 26 * elapsed && level + 1 < budgets.length) level++;
        since = now;
        frames = 0;
      }
    }
    return playing || seeking ? budgets[level] : Infinity;
  };
}

// Wind is in m/s. The director advances its gas clock faster than wall time.
export function shotWind(shot, speed) {
  const { scale, pace } = EXPLOSION_KINDS[shot.kind];
  return speed / (scale * pace);
}

const motion = new Set(['wind', 'life', 'swell', 'buoyancy', 'turbulence', 'vorticity',
  'cooling', 'fallout', 'weight', 'ceiling', 'lid', 'boil', 'moist', 'flash', 'shock']);
export const needsReplay = key => motion.has(key);

export function tuneShot(ex, shot, values, calm) {
  const { gas, smoke } = shot;
  const pick = preset => Object.fromEntries(Object.entries(preset).map(([k, v]) => [k, values[k] ?? v]));
  ex.set({ ...pick(gas), ...(calm ? { flash: 0 } : {}) });
  ex.smoke(pick(smoke));
  // set() restores the base emission. Keep the director's glare on a paused frame.
  if (ex.age > 0) {
    const { pace, glare } = EXPLOSION_KINDS[shot.kind];
    const last = Math.max(0, ex.age - shot.grid.step * pace);
    ex.uniforms.uExK.value.y *= 1 + glare * blastAt(shot.kind, last, shot.power).flash;
  }
}

export function startShot(ex, shot, values, calm) {
  tuneShot(ex, shot, values, calm);
  ex.fire(shot.kind, { power: shot.power, at: shot.origin });
}
