// Pollen film's front: the knobs of pollen-tsl.ts and pollen.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { cover: 0.5, patch: 0.35, grain: 0.004, opacity: 0.8, carry: 0.35, heal: 0.18 };

export const POLLEN_FX = {
  id: 'pollen', group: 'Pollen film', defaults: D,
  role: 'part',
  takes: { dt: 'carry(was, flow, gather, torn, dt)' },
  partners: ['waters', 'litter', 'caustics'],
  neutral: { cover: 0 },
  rows: [
    ['cover', 'Cover', 0, 1, 0.01, D.cover, 'How much of the water lies under the film.'],
    ['patch', 'Patch size', 0.05, 1, 0.01, D.patch, 'The size of the patches, in units of the scene.'],
    ['grain', 'Grain size', 0.001, 0.03, 0.001, D.grain, 'The size of the specks, in units of the scene.'],
    ['opacity', 'Opacity', 0, 1, 0.01, D.opacity, 'How much a speck hides the water under it.'],
    ['carry', 'Flow', 0, 2, 0.01, D.carry, 'How far moving water carries the film.'],
    ['heal', 'Recovery', 0.02, 1, 0.01, D.heal, 'How fast the film closes a hole and drifts back, per second.'],
  ],
  units: { cover: [100, ' %', 0], opacity: [100, ' %', 0], patch: [1, '', 2], grain: [1, '', 3], carry: [1, '×', 2], heal: [1, ' /s', 2] },
  sections: [['Film', ['cover', 'patch', 'grain', 'opacity']], ['Motion', ['carry', 'heal']]],
  backends: { webgpu: 'pollen-tsl.js', webgl2: 'pollen.js' },
} as const satisfies FxSpec;

export type PollenValues = { -readonly [K in keyof typeof POLLEN_FX.defaults]: number };

/** Linear RGB: a speck in shade and a speck in light. */
export const POLLEN_COLOURS = { dark: [0.46, 0.33, 0.06], light: [0.82, 0.66, 0.2] } as const;
