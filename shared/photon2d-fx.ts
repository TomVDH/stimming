// Photon2D's front: the live tuning of photon2d.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { cellsPerWave: 8, average: 80, warm: 1.75, sponge: 48, exposure: 1.6, view: 0, live: 0.3, show: 0, pulse: 0, pulseLen: 3, pol: 0 };

export const PHOTON_VIEWS = ['Colour', 'Brightness', 'Heat', 'Faint light'] as const;
export const PHOTON2D_FX = {
  id: 'photon2d', role: 'effect', group: 'Photon2D', defaults: D,
  neutral: { live: 0 },
  units: { pulseLen: [1, ' waves', 1], sponge: [1, ' cells', 0] },
  rows: [
    ['cellsPerWave', 'Cells per wave', 4, 16, 0.5, D.cellsPerWave, 'Grid cells per wavelength. More cells make longer waves.'],
    ['average', 'Averaging steps', 20, 400, 5, D.average, 'Steps in the running mean of the light. More is smoother and slower.'],
    ['warm', 'Warm-up time', 0.5, 3, 0.05, D.warm, 'Time for the wave to cross the grid before the average.'],
    ['sponge', 'Absorbing edge', 8, 96, 1, D.sponge, 'Width of the soft edge that stops reflections, in cells.'],
    ['exposure', 'Exposure', 0.2, 6, 0.05, D.exposure, 'Brightness of the colour image.'],
    ['view', 'Picture', 0, 3, 1, D.view, 'Use the original colours, grey levels, a heat map or a brighter view of faint reflections.'],
    ['live', 'Wave overlay', 0, 1.5, 0.05, D.live, 'Strength of the moving wave over the glow while it runs.'],
    ['show', 'Field view', 0, 1, 1, D.show, '0 shows the glow. 1 shows the moving wave crests.'],
    ['pulse', 'Pulsed source', 0, 1, 1, D.pulse, '0 is a steady beam. 1 sends short pulses.'],
    ['pulseLen', 'Pulse length', 1, 12, 0.5, D.pulseLen, 'Length of a pulse in wave periods.'],
    ['pol', 'Polarisation', 0, 1, 1, D.pol, '0 vibrates upright, out of the table. 1 vibrates flat, in the table.'],
  ],
  sections: [
    ['Picture', ['view', 'exposure', 'show', 'live']],
    ['Source', ['pulse', 'pulseLen', 'pol']],
    ['Solver', ['cellsPerWave', 'average', 'warm', 'sponge']],
  ],
  names: { view: PHOTON_VIEWS, show: ['Glow', 'Crests'], pulse: ['Steady', 'Pulsed'], pol: ['Upright', 'Flat'] },
} as const satisfies FxSpec;
