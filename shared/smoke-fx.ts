// Smoke's front: a look for smLight() and smPhase() in smoke.js, and no renderer.
// The defaults are SM_FIRE.
import type { FxSpec } from './fx-spec.js';

/** The numbers the GLSL copies share. Fire's own asymmetry default is 0; the copies use 0.55. */
export const SM_FIRE = Object.freeze({ absorb: 2.0, ambient: 0.5, powder: 0.59, multi: 1.0, g: 0.55 });

export const SMOKE_FX = {
  id: 'smoke', role: 'part', partners: ['explosion'], group: 'Smoke', defaults: SM_FIRE,
  rows: [
    ['absorb', 'Absorption', 0, 4, 0.01, SM_FIRE.absorb, 'How strongly the smoke blocks light.'],
    ['ambient', 'Ambient light', 0, 1, 0.01, SM_FIRE.ambient, 'The floor of light in the shade.'],
    ['powder', 'Powder effect', 0, 1, 0.01, SM_FIRE.powder, 'Darker thin edges toward the light.'],
    ['multi', 'Multi-scatter', 0, 1, 0.01, SM_FIRE.multi, 'Light that bounces inside the smoke.'],
    ['g', 'Phase g', -0.9, 0.95, 0.01, SM_FIRE.g, 'Above 0 glows toward the light; below 0, away.'],
  ],
  sections: [['Light', ['absorb', 'ambient', 'powder', 'multi', 'g']]],
} as const satisfies FxSpec;

/** The light share through optical depth tau: smLight() on the CPU. */
export function smokeLight(tau: number, { multi, powder, ambient }: { multi: number; powder: number; ambient: number }): number {
  const base = Math.exp(-tau) + multi * 0.5 * Math.exp(-tau * 0.25);
  return Math.min(1, base * (1 - powder * Math.exp(-tau * 2)) + ambient);
}
