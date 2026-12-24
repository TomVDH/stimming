// Explosion's front: the knobs of explosion.ts and its kinds, and no renderer.
// The defaults are Volcano's column, the reference. Lengths are in units: a cell of the gas grid, unless the host says otherwise.
import type { FxSpec } from './fx-spec.js';

const D = {
  lobe: 21.4, depth: 0.85, fine: 0.3, micro: 0, life: 18,
  swell: 0.03, buoyancy: 8, turbulence: 60, vorticity: 1.6, cooling: 0.11, fallout: 0.006, weight: 0.4, ceiling: 0, moist: 0,
  extinction: 1.8, fade: 0, albedo: 0.55, dust: 1, nitro: 0, flame: 1, flameAt: 2.5,
  flash: 1, shock: 0,
};

export const EXPLOSION_FX = {
  id: 'explosion', group: 'Explosion', defaults: D,
  neutral: { depth: 0, fine: 0, swell: 0, turbulence: 0, vorticity: 0, flame: 0, flash: 0 },
  rows: [
    ['lobe', 'Billow size', 8, 45, 0.1, D.lobe, 'Size of the billow pattern, in units. Four lobes fill it.'],
    ['depth', 'Billow depth', 0, 1.4, 0.01, D.depth, 'How deep the creases cut into the smoke.'],
    ['fine', 'Detail', 0, 1, 0.01, D.fine, 'Small lobes on the big ones.'],
    ['micro', 'Fine detail', 0, 1, 0.01, D.micro, 'Lobes on the small lobes, for close views.'],
    ['life', 'Billow lifetime', 6, 60, 1, D.life, 'Seconds a lobe rides the gas before a new one replaces it.'],
    ['swell', 'Thermal expansion', 0, 0.12, 0.001, D.swell, 'How fast hot smoke grows as it mixes with cold air.'],
    ['buoyancy', 'Buoyancy', 0, 40, 0.1, D.buoyancy, 'Lift per unit of heat.'],
    ['turbulence', 'Turbulence', 0, 300, 1, D.turbulence, 'Strength of the drifting noise force.'],
    ['vorticity', 'Vorticity confinement', 0, 8, 0.05, D.vorticity, 'Winds small curls back up.'],
    ['cooling', 'Cooling rate', 0, 0.5, 0.005, D.cooling, 'Share of the heat lost each second.'],
    ['fallout', 'Fallout rate', 0, 0.1, 0.001, D.fallout, 'Share of the smoke that falls out each second.'],
    ['weight', 'Smoke weight', -2, 14, 0.1, D.weight, 'Pull per unit of smoke. High is water, which falls back.'],
    ['ceiling', 'Stabilisation height', 0, 80, 1, D.ceiling, 'Where the cloud stops rising and spreads, in units. 0 is no limit.'],
    ['moist', 'Humidity', 0, 1, 0.01, D.moist, 'Lifted damp air turns to rings and caps of white mist.'],
    ['extinction', 'Extinction', 0.2, 4, 0.05, D.extinction, 'How fast smoke blocks light, per unit.'],
    ['fade', 'Thin smoke fade', 0, 1, 0.01, D.fade, 'Lets thin smoke fade out softly, not break up.'],
    ['albedo', 'Albedo', 0.1, 1.2, 0.01, D.albedo, 'Low is black ash. High is white steam.'],
    ['dust', 'Dust albedo', 0, 1.5, 0.01, D.dust, 'How bright the dust from the ground is.'],
    ['nitro', 'Nitrogen dioxide', 0, 1, 0.01, D.nitro, 'Brown gas in the hot part of a nuclear cloud.'],
    ['flame', 'Flame emission', 0, 4, 0.05, D.flame, 'Light that the hot gas gives off.'],
    ['flameAt', 'Flame threshold', 0, 6, 0.05, D.flameAt, 'Heat at which the gas starts to glow.'],
    ['flash', 'Flash intensity', 0, 2, 0.05, D.flash, 'The first burst of light.'],
    ['shock', 'Shock wave', 0, 2, 0.05, D.shock, 'The pressure front and the ring of dust it lifts.'],
  ],
  sections: [
    ['Billow shape', ['lobe', 'depth', 'fine', 'micro', 'life']],
    ['Rise and spread', ['buoyancy', 'swell', 'ceiling', 'weight', 'turbulence', 'vorticity']],
    ['Smoke colour', ['albedo', 'dust', 'nitro', 'extinction']],
    ['Fire', ['flame', 'flameAt', 'flash']],
    ['Air', ['moist', 'shock']],
    ['Fade', ['cooling', 'fallout', 'fade']],
  ],
} as const satisfies FxSpec;

export type ExplosionValues = Record<keyof typeof D, number>;

/**
 * The numbers each kind changes. Every other number is the default.
 * pace: how fast its clock runs. It sets the speed and keeps the shape.
 * scale: how many metres one world metre stands for, so a huge blast has a slow shock.
 * ring: how much dust the shock lifts. ground: what it stands on.
 */
export const EXPLOSION_KINDS = {
  eruption: { label: 'Eruption', pace: 1, scale: 1, ring: 0, ground: 'land', values: {} },
  desert: { label: 'Desert', pace: 0.7, scale: 1, ring: 1, ground: 'land', values: { lobe: 17, depth: 1, fine: 0.5, micro: 0.28, life: 9, swell: 0.03, buoyancy: 26, turbulence: 12, vorticity: 1, cooling: 0.03, fallout: 0.002, ceiling: 38, fade: 0.65, albedo: 0.95, dust: 0.9, nitro: 0.9, flame: 1.6, flameAt: 2, shock: 1 } },
  ocean: { label: 'Ocean', pace: 0.5, scale: 2.6, ring: 0.5, ground: 'sea', values: { lobe: 14, depth: 0.95, fine: 0.5, micro: 0.25, life: 10, swell: 0.04, buoyancy: 26, turbulence: 10, vorticity: 1.2, cooling: 0.025, fallout: 0.001, ceiling: 40, moist: 0.5, fade: 0.65, albedo: 1, dust: 1.2, nitro: 0.35, flame: 2, flameAt: 1.8, shock: 1 } },
  underwater: { label: 'Underwater', pace: 0.8, scale: 1, ring: 0, ground: 'sea', values: { lobe: 16, depth: 0.85, fine: 0.45, micro: 0.35, life: 8, swell: 0.02, buoyancy: 9, turbulence: 30, vorticity: 1.5, cooling: 0.08, fallout: 0.006, weight: 8, fade: 0.6, albedo: 1, dust: 1.2, flame: 0, shock: 0.6 } },
} as const satisfies Record<string, { label: string; pace: number; scale: number; ring: number; ground: 'land' | 'sea'; values: Partial<ExplosionValues> }>;

export type ExplosionKind = keyof typeof EXPLOSION_KINDS;

/** All the knobs of a kind. */
export const kindValues = (kind: ExplosionKind): ExplosionValues => ({ ...D, ...EXPLOSION_KINDS[kind].values });

/** The smoke light's numbers for ash, in the keys of SMOKE_FX: Volcano's. */
export const EXPLOSION_SMOKE = { absorb: 1.6, ambient: 0.06, powder: 0.35, multi: 1, g: 0.35 } as const;
