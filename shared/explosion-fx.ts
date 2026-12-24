// Explosion's front: the knobs of explosion.ts and its kinds, and no renderer.
// The defaults are Volcano's column, the reference. Lengths are in cells of the gas grid.
import type { FxSpec } from './fx-spec.js';

const D = {
  lobe: 21.4, depth: 0.85, fine: 0.3, life: 18,
  swell: 0.03, buoyancy: 8, turbulence: 60, vorticity: 1.6, cooling: 0.11, fallout: 0.006, ceiling: 0,
  extinction: 1.8, fade: 0, albedo: 0.55, flame: 1, flameAt: 2.5,
};

export const EXPLOSION_FX = {
  id: 'explosion', group: 'Explosion', defaults: D,
  neutral: { depth: 0, fine: 0, swell: 0, turbulence: 0, vorticity: 0, flame: 0 },
  rows: [
    ['lobe', 'Billow size', 8, 45, 0.1, D.lobe, 'Size of the billow pattern, in grid cells. Four lobes fill it.'],
    ['depth', 'Billow depth', 0, 1.4, 0.01, D.depth, 'How deep the creases cut into the smoke.'],
    ['fine', 'Detail', 0, 1, 0.01, D.fine, 'Small lobes on the big ones.'],
    ['life', 'Billow lifetime', 6, 60, 1, D.life, 'Seconds a lobe rides the gas before a new one replaces it.'],
    ['swell', 'Thermal expansion', 0, 0.12, 0.001, D.swell, 'How fast hot smoke grows as it mixes with cold air.'],
    ['buoyancy', 'Buoyancy', 0, 40, 0.1, D.buoyancy, 'Lift per unit of heat.'],
    ['turbulence', 'Turbulence', 0, 300, 1, D.turbulence, 'Strength of the drifting noise force.'],
    ['vorticity', 'Vorticity confinement', 0, 8, 0.05, D.vorticity, 'Winds small curls back up.'],
    ['cooling', 'Cooling rate', 0, 0.5, 0.005, D.cooling, 'Share of the heat lost each second.'],
    ['fallout', 'Fallout rate', 0, 0.1, 0.001, D.fallout, 'Share of the smoke that falls out each second.'],
    ['ceiling', 'Stabilisation height', 0, 80, 1, D.ceiling, 'Where the cloud stops rising and spreads, in grid cells. 0 is no limit.'],
    ['extinction', 'Extinction', 0.2, 4, 0.05, D.extinction, 'How fast smoke blocks light, per grid cell.'],
    ['fade', 'Thin smoke fade', 0, 1, 0.01, D.fade, 'Lets thin smoke fade out softly, not break up.'],
    ['albedo', 'Albedo', 0.1, 1, 0.01, D.albedo, 'Low is black ash. High is white steam.'],
    ['flame', 'Flame emission', 0, 4, 0.05, D.flame, 'Light that the hot gas gives off.'],
    ['flameAt', 'Flame threshold', 0, 6, 0.05, D.flameAt, 'Heat at which the gas starts to glow.'],
  ],
  sections: [
    ['Billows', ['lobe', 'depth', 'fine', 'life']],
    ['Gas', ['swell', 'buoyancy', 'turbulence', 'vorticity', 'cooling', 'fallout', 'ceiling']],
    ['Light', ['extinction', 'fade', 'albedo', 'flame', 'flameAt']],
  ],
} as const satisfies FxSpec;

export type ExplosionValues = Record<keyof typeof D, number>;

/** The numbers each kind changes. Every other number is the default. pace is how fast its clock runs: it sets the speed and keeps the shape. */
export const EXPLOSION_KINDS = {
  eruption: { label: 'Eruption', pace: 1, values: {} },
  nuclear: { label: 'Nuclear', pace: 0.7, values: { lobe: 19, depth: 0.8, fine: 0.35, life: 9, swell: 0.03, buoyancy: 26, turbulence: 12, vorticity: 1, cooling: 0.03, fallout: 0.002, ceiling: 38, fade: 0.9, albedo: 0.85, flame: 1.6, flameAt: 2 } },
} as const satisfies Record<string, { label: string; pace: number; values: Partial<ExplosionValues> }>;

export type ExplosionKind = keyof typeof EXPLOSION_KINDS;

/** All the knobs of a kind. */
export const kindValues = (kind: ExplosionKind): ExplosionValues => ({ ...D, ...EXPLOSION_KINDS[kind].values });

/** The smoke light's numbers for ash, in the keys of SMOKE_FX: Volcano's. */
export const EXPLOSION_SMOKE = { absorb: 1.6, ambient: 0.06, powder: 0.35, multi: 1, g: 0.35 } as const;
