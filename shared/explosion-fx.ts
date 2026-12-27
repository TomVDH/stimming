// Explosion's front: the knobs of explosion.ts and its kinds, and no renderer.
// The defaults are Volcano's column, the reference. Lengths are in units: a cell of the gas grid, unless the host says otherwise.
import type { FxSpec } from './fx-spec.js';
import { BILLOWS, BILLOWS_FX } from './billows-fx.js';

const D = {
  ...BILLOWS,
  swell: 0.03, buoyancy: 8, turbulence: 60, vorticity: 1.6, cooling: 0.11, fallout: 0.006, weight: 0.4, ceiling: 0, lid: 1, boil: 0, moist: 0,
  extinction: 1.8, albedo: 0.55, dust: 1, nitro: 0, flame: 1, flameAt: 2.5, tongue: 0,
  flash: 1, shock: 0,
};

export const EXPLOSION_FX = {
  id: 'explosion', role: 'bundle', takes: { key: 'sunDir', keyColour: 'sun', ambient: 'sky', wind: 'wind' }, partners: ['fluid3d', 'billows', 'smoke'], group: 'Explosion', defaults: D,
  neutral: { depth: 0, fine: 0, swell: 0, turbulence: 0, vorticity: 0, flame: 0, flash: 0 },
  units: { ...BILLOWS_FX.units, ceiling: [1, ' units', 0], cooling: [1, ' /s', 3], fallout: [1, ' /s', 3] },
  rows: [
    ...BILLOWS_FX.rows,
    ['swell', 'Thermal expansion', 0, 0.12, 0.001, D.swell, 'How fast hot smoke grows as it mixes with cold air.'],
    ['buoyancy', 'Buoyancy', 0, 40, 0.1, D.buoyancy, 'Lift per unit of heat.'],
    ['turbulence', 'Turbulence', 0, 300, 1, D.turbulence, 'Strength of the drifting noise force.'],
    ['vorticity', 'Vorticity confinement', 0, 8, 0.05, D.vorticity, 'Winds small curls back up.'],
    ['cooling', 'Cooling rate', 0, 0.5, 0.005, D.cooling, 'Share of the heat lost each second.'],
    ['fallout', 'Fallout rate', 0, 0.1, 0.001, D.fallout, 'Share of the smoke that falls out each second.'],
    ['weight', 'Smoke weight', -2, 14, 0.1, D.weight, 'Pull per unit of smoke. High is water, which falls back.'],
    ['ceiling', 'Stabilisation height', 0, 80, 1, D.ceiling, 'Where the cloud stops rising and spreads. 0 is no limit.'],
    ['lid', 'Stabilisation strength', 0, 1, 0.01, D.lid, 'How hard the rise stops there. Low lets the top go on climbing.'],
    ['boil', 'Latent heat', 0, 1.5, 0.01, D.boil, 'Heat that freezing water gives off in the cap. It pushes up new towers.'],
    ['moist', 'Humidity', 0, 1, 0.01, D.moist, 'Lifted damp air turns to rings and caps of white mist.'],
    ['extinction', 'Extinction', 0.2, 4, 0.05, D.extinction, 'How fast smoke blocks light, per unit.'],
    ['albedo', 'Albedo', 0.1, 1.2, 0.01, D.albedo, 'Low is black ash. High is white steam.'],
    ['dust', 'Dust albedo', 0, 1.5, 0.01, D.dust, 'How bright the dust from the ground is.'],
    ['nitro', 'Nitrogen dioxide', 0, 1, 0.01, D.nitro, 'Brown gas in the hot part of a nuclear cloud.'],
    ['flame', 'Flame emission', 0, 4, 0.05, D.flame, 'Light that the hot gas gives off.'],
    ['flameAt', 'Flame threshold', 0, 6, 0.05, D.flameAt, 'Heat at which the gas starts to glow.'],
    ['tongue', 'Flame detail', 0, 1, 0.01, D.tongue, 'Breaks the fire into bright sheets with soot between.'],
    ['flash', 'Flash intensity', 0, 2, 0.05, D.flash, 'The first burst of light.'],
    ['shock', 'Shock wave', 0, 2, 0.05, D.shock, 'The pressure front and the ring of dust it lifts.'],
  ],
  sections: [
    ['Billow shape', ['lobe', 'depth', 'fine', 'micro', 'life']],
    ['Rise and spread', ['buoyancy', 'swell', 'ceiling', 'lid', 'boil', 'weight', 'turbulence', 'vorticity']],
    ['Smoke colour', ['albedo', 'dust', 'nitro', 'extinction']],
    ['Fire', ['flame', 'flameAt', 'tongue', 'flash']],
    ['Air', ['moist', 'shock']],
    ['Fade', ['cooling', 'fallout', 'fade']],
  ],
  backends: { webgl2: 'explosion.js', webgpu: 'explosion-tsl.js' },
} as const satisfies FxSpec;

export type ExplosionValues = Record<keyof typeof D, number>;

/** The flash's colour: a nuclear one is white before it is orange. */
const WHITE = [1, 0.84, 0.62] as const, ORANGE = [1, 0.56, 0.24] as const;
type KindSpec = {
  label: string; pace: number; scale: number; ring: number; glare: number; ground: 'land' | 'sea';
  smoke: readonly [number, number, number]; flash: readonly [number, number, number];
  /** The ground's dust, where it is not brown. */
  dirt?: readonly [number, number, number];
  /** A third pigment, for paint: the heat channel carries it, and nothing burns. */
  third?: readonly [number, number, number];
  /** Dust with no air round it: half the pull, the top speed and the thickness. */
  fan?: readonly [number, number, number];
  /** Time stops at this age, for this many seconds. */
  stop?: readonly [number, number];
  values: Partial<ExplosionValues>;
};

/**
 * The numbers each kind changes. Every other number is the default.
 * pace: how fast its clock runs. It sets the speed and keeps the shape.
 * scale: how many metres one world metre stands for, so a huge blast has a slow shock.
 * A small one has a scale under 1, so its shock is gone in a moment.
 * ring: how much dust the shock lifts. ground: what it stands on.
 * glare: how much brighter the fire is during the flash.
 * smoke: the smoke's colour as OKLCH. flash: the flash's colour.
 */
export const EXPLOSION_KINDS = {
  eruption: { label: 'Eruption', pace: 1, scale: 1, ring: 0, glare: 0, ground: 'land', smoke: [0.8, 0.03, 50], flash: ORANGE, values: { lobe: 17, depth: 1, fine: 0.5, micro: 0.32, life: 11, swell: 0.045, buoyancy: 15, turbulence: 40, vorticity: 1.8, cooling: 0.07, fallout: 0.003, ceiling: 60, moist: 0.12, fade: 0.5, albedo: 0.62, flame: 1.9, flameAt: 1, tongue: 1 } },
  // Krakatoa's kind: the column passes the clouds and spreads. A world metre stands for 2.7, so the usual box is some 13 km tall.
  giant: { label: 'Giant eruption', pace: 0.6, scale: 2.7, ring: 0, glare: 0, ground: 'land', smoke: [0.8, 0.03, 50], flash: ORANGE, values: { lobe: 13, depth: 1.08, fine: 0.55, micro: 0.36, life: 12, swell: 0.045, buoyancy: 26, turbulence: 90, vorticity: 2, cooling: 0.03, fallout: 0.002, ceiling: 26, lid: 0.6, moist: 0.15, fade: 0.4, flame: 1.7, flameAt: 1.3, tongue: 0.6 } },
  desert: { label: 'Nuclear, desert', pace: 0.7, scale: 1, ring: 1, glare: 7, ground: 'land', smoke: [0.83, 0.014, 78], flash: WHITE, values: { lobe: 17, depth: 1, fine: 0.5, micro: 0.28, life: 9, swell: 0.03, buoyancy: 26, turbulence: 12, vorticity: 1, cooling: 0.03, fallout: 0.002, ceiling: 34, lid: 0.25, boil: 0.65, fade: 0.65, albedo: 0.95, dust: 0.9, nitro: 0.9, flame: 1.8, flameAt: 2, tongue: 0.25, shock: 1 } },
  ocean: { label: 'Nuclear, ocean', pace: 0.3, scale: 2.6, ring: 0.5, glare: 7, ground: 'sea', smoke: [0.88, 0.008, 220], flash: WHITE, values: { lobe: 14, depth: 0.95, fine: 0.5, micro: 0.25, life: 10, swell: 0.045, buoyancy: 19, turbulence: 10, vorticity: 1.2, cooling: 0.03, fallout: 0, ceiling: 43, lid: 0.2, boil: 0.65, moist: 0.5, fade: 0.65, albedo: 1, dust: 1.2, nitro: 0.35, flame: 2, flameAt: 1.8, tongue: 0.25, shock: 1 } },
  underwater: { label: 'Nuclear, underwater', pace: 0.8, scale: 1, ring: 0, glare: 0, ground: 'sea', smoke: [0.88, 0.008, 220], flash: WHITE, values: { lobe: 16, depth: 0.85, fine: 0.45, micro: 0.35, life: 8, swell: 0.02, buoyancy: 9, turbulence: 30, vorticity: 1.5, cooling: 0.08, fallout: 0.006, weight: 8, fade: 0.6, albedo: 1, dust: 1.2, flame: 0, shock: 0.6 } },
  fertilizer: { label: 'Fertilizer', pace: 1.2, scale: 0.16, ring: 1, glare: 0, ground: 'land', smoke: [0.56, 0.105, 38], flash: ORANGE, values: { lobe: 16, depth: 1, fine: 0.5, micro: 0.3, life: 9, swell: 0.045, buoyancy: 20, turbulence: 14, vorticity: 1, cooling: 0.035, fallout: 0.003, ceiling: 42, lid: 0.2, fade: 0.6, albedo: 1, dust: 1.05, moist: 0.06, flame: 1.7, flameAt: 1.7, tongue: 1, shock: 1.2 } },
  bomb: { label: 'Conventional bomb', pace: 2.2, scale: 0.033, ring: 0.6, glare: 1.2, ground: 'land', smoke: [0.46, 0.016, 62], flash: ORANGE, values: { lobe: 13, depth: 1.1, fine: 0.55, micro: 0.35, life: 7, swell: 0.12, buoyancy: 20, turbulence: 26, vorticity: 1.6, cooling: 0.08, fallout: 0.012, weight: 1.4, ceiling: 44, lid: 0.4, fade: 0.8, albedo: 0.75, dust: 0.75, flame: 1.7, flameAt: 2.6, tongue: 1, shock: 0.8 } },
  oil: { label: 'Oil tank', pace: 1.5, scale: 0.08, ring: 0.2, glare: 1.2, ground: 'land', smoke: [0.47, 0.016, 58], flash: ORANGE, values: { lobe: 15, depth: 1, fine: 0.55, micro: 0.32, life: 8, swell: 0.05, buoyancy: 19, turbulence: 22, vorticity: 1.4, cooling: 0.075, fallout: 0.002, ceiling: 48, fade: 0.5, extinction: 2, albedo: 0.6, dust: 0.6, flame: 1.6, flameAt: 0.55, tongue: 1, shock: 0.3 } },
  gas: { label: 'Gas tank', pace: 1.5, scale: 0.09, ring: 0.4, glare: 1, ground: 'land', smoke: [0.42, 0.012, 60], flash: ORANGE, values: { lobe: 15, depth: 0.95, fine: 0.5, micro: 0.3, life: 8, swell: 0.035, buoyancy: 25, turbulence: 16, vorticity: 1, cooling: 0.06, fallout: 0.02, ceiling: 40, fade: 0.8, extinction: 1.3, albedo: 0.7, dust: 0.8, flame: 1.35, flameAt: 0.9, tongue: 1, shock: 0.4 } },
  fuelair: { label: 'Fuel-air', pace: 1.3, scale: 0.075, ring: 1, glare: 0.6, ground: 'land', smoke: [0.46, 0.02, 60], flash: ORANGE, values: { lobe: 15, depth: 0.95, fine: 0.5, micro: 0.3, life: 8, swell: 0.03, buoyancy: 24, turbulence: 16, vorticity: 1, cooling: 0.11, fallout: 0.006, ceiling: 36, fade: 0.85, albedo: 0.85, dust: 0.85, flame: 1.15, flameAt: 1.2, tongue: 1, shock: 1 } },
  quarry: { label: 'Quarry blast', pace: 1.15, scale: 0.045, ring: 0, glare: 0, ground: 'land', smoke: [0.76, 0.03, 82], dirt: [0.66, 0.048, 72], flash: ORANGE, values: { lobe: 12, depth: 1.05, fine: 0.55, micro: 0.42, life: 7, swell: 0.012, buoyancy: 3, turbulence: 36, vorticity: 1.6, cooling: 0.3, fallout: 0.022, weight: 6, fade: 0.75, albedo: 0.95, dust: 1, flame: 0, flash: 0.5, shock: 0.2 } },
  fireworks: { label: 'Fireworks depot', pace: 1, scale: 0.075, ring: 0.3, glare: 0.4, ground: 'land', smoke: [0.86, 0.008, 250], dirt: [0.8, 0.012, 250], flash: ORANGE, values: { lobe: 14, depth: 1, fine: 0.5, micro: 0.32, life: 8, swell: 0.035, buoyancy: 15, turbulence: 26, vorticity: 1.5, cooling: 0.16, fallout: 0.006, ceiling: 44, fade: 0.7, albedo: 0.95, dust: 0.95, flame: 1.5, flameAt: 1.6, tongue: 1, shock: 0.3 } },
  grain: { label: 'Grain silo', pace: 1.1, scale: 0.052, ring: 0.3, glare: 0.4, ground: 'land', smoke: [0.7, 0.062, 82], dirt: [0.74, 0.06, 84], flash: ORANGE, values: { lobe: 13, depth: 1, fine: 0.5, micro: 0.34, life: 8, swell: 0.035, buoyancy: 17, turbulence: 24, vorticity: 1.4, cooling: 0.17, fallout: 0.012, ceiling: 46, fade: 0.8, albedo: 0.9, dust: 0.95, flame: 1.7, flameAt: 1.1, tongue: 1, shock: 0.5 } },
  rocket: { label: 'Rocket on the pad', pace: 1.1, scale: 0.075, ring: 0.5, glare: 0.5, ground: 'land', smoke: [0.62, 0.022, 62], dirt: [0.93, 0.006, 240], flash: ORANGE, values: { lobe: 15, depth: 1, fine: 0.5, micro: 0.32, life: 8, swell: 0.045, buoyancy: 20, turbulence: 20, vorticity: 1.2, cooling: 0.085, fallout: 0.006, ceiling: 44, fade: 0.7, albedo: 0.85, dust: 1.1, flame: 1.7, flameAt: 0.9, tongue: 1, shock: 0.6 } },
  meteor: { label: 'Meteor airburst', pace: 1, scale: 1.6, ring: 0.9, glare: 3, ground: 'land', smoke: [0.8, 0.014, 70], flash: WHITE, values: { lobe: 9, depth: 0.95, fine: 0.5, micro: 0.35, life: 10, swell: 0.006, buoyancy: 2.5, turbulence: 14, vorticity: 1.6, cooling: 0.09, fallout: 0.004, weight: 0, fade: 0.8, albedo: 0.95, dust: 1, flame: 2, flameAt: 1.6, tongue: 0.4, shock: 1.1 } },
  asteroid: { label: 'Asteroid impact', pace: 0.8, scale: 9, ring: 1, glare: 2, ground: 'land', smoke: [0.42, 0.03, 48], dirt: [0.46, 0.04, 52], flash: WHITE, fan: [2.4, 210, 1.1], values: { lobe: 14, depth: 1.05, fine: 0.55, micro: 0.36, life: 9, swell: 0.02, buoyancy: 16, turbulence: 26, vorticity: 1.4, cooling: 0.06, fallout: 0.004, weight: 6, ceiling: 46, fade: 0.6, albedo: 0.85, dust: 0.85, flame: 2, flameAt: 1.4, tongue: 1, shock: 1.1 } },
  moon: { label: 'Moon blast', pace: 1, scale: 0.27, ring: 0, glare: 0, ground: 'land', smoke: [0.66, 0.006, 80], flash: WHITE, dirt: [0.66, 0.006, 80], fan: [3, 250, 0.11], values: { depth: 0, fine: 0, micro: 0, flame: 0, shock: 0 } },
  implosion: { label: 'Implosion', pace: 1.2, scale: 0.05, ring: 1, glare: 1, ground: 'land', smoke: [0.5, 0.012, 260], flash: [0.72, 0.84, 1], values: { lobe: 13, depth: 1.05, fine: 0.55, micro: 0.35, life: 7, swell: 0.02, buoyancy: 14, turbulence: 20, vorticity: 1.6, cooling: 0.3, fallout: 0.012, weight: 0.4, ceiling: 34, fade: 0.8, albedo: 0.8, dust: 0.85, flame: 1.8, flameAt: 1.5, tongue: 1, shock: 1.2 } },
  paint: { label: 'Paint bomb', pace: 1, scale: 0.004, ring: 0, glare: 0, ground: 'land', smoke: [0.62, 0.25, 8], dirt: [0.86, 0.17, 92], third: [0.6, 0.16, 235], flash: WHITE, values: { lobe: 13, depth: 1.15, fine: 0.55, micro: 0.35, life: 9, swell: 0, buoyancy: 0, turbulence: 26, vorticity: 2, cooling: 0.006, fallout: 0.006, weight: 1.4, fade: 0.35, extinction: 2.6, albedo: 1.05, dust: 1.05, flame: 0, flash: 0, shock: 0 } },
  frozen: { label: 'Frozen blast', pace: 1.2, scale: 0.045, ring: 0.5, glare: 0.6, ground: 'land', smoke: [0.42, 0.014, 60], flash: ORANGE, stop: [2.1, 14], values: { lobe: 14, depth: 1.05, fine: 0.55, micro: 0.36, life: 9, swell: 0.035, buoyancy: 20, turbulence: 22, vorticity: 1.4, cooling: 0.11, fallout: 0.01, ceiling: 38, fade: 0.7, albedo: 0.7, dust: 0.8, flame: 1.7, flameAt: 0.9, tongue: 1, shock: 0.6 } },
} as const satisfies Record<string, KindSpec>;

export type ExplosionKind = keyof typeof EXPLOSION_KINDS;

/** 1 is a kind before its match with the test papers. 2 is the match. */
export type ExplosionVersion = 1 | 2;
/** The kinds with a version 1, and what differs there. Underwater differs in its column, in blastAt(). */
export const EXPLOSION_V1: Partial<Record<ExplosionKind, { pace?: number; values: Partial<ExplosionValues> }>> = {
  desert: { values: { lid: 0.3, boil: 0.5 } },
  ocean: { pace: 0.5, values: { cooling: 0.035, fallout: 0.001, ceiling: 33, boil: 0.6 } },
  underwater: { values: {} },
  fertilizer: { values: { swell: 0.03, buoyancy: 25, cooling: 0.055, ceiling: 38, lid: 1, flameAt: 1.5 } },
  bomb: { values: { swell: 0.02, buoyancy: 13, cooling: 0.35, fallout: 0.02, weight: 0.8, ceiling: 32, lid: 1, flameAt: 1.6 } },
};
/** How fast a kind's clock runs, in version 2 unless told. */
export const paceOf = (kind: ExplosionKind, version: ExplosionVersion = 2): number => (version === 1 && EXPLOSION_V1[kind]?.pace) || EXPLOSION_KINDS[kind].pace;

/** All the knobs of a kind, in version 2 unless told. */
export const kindValues = (kind: ExplosionKind, version: ExplosionVersion = 2): ExplosionValues => ({ ...D, ...EXPLOSION_KINDS[kind].values, ...(version === 1 ? EXPLOSION_V1[kind]?.values : null) });

/** The smoke light's numbers for ash, in the keys of SMOKE_FX: Volcano's. */
export const EXPLOSION_SMOKE = { absorb: 1.6, ambient: 0.06, powder: 0.35, multi: 1, g: 0.35 } as const;
