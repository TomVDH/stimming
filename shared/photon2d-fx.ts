// Photon2D's front: the live tuning of photon2d.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { cellsPerWave: 8, average: 80, warm: 1.75, sponge: 48, exposure: 1.6, view: 0, live: 0.3, show: 0, pulse: 0, pulseLen: 3, pol: 0 };

export const PHOTON_VIEWS = ['Colour', 'Brightness', 'Heat', 'Faint light'] as const;
export const PHOTON2D_FX = {
  id: 'photon2d', role: 'effect', group: 'Photon2D', defaults: D,
  neutral: { live: 0 },
  units: { pulseLen: [1, ' waves', 1], sponge: [1, ' cells', 0], warm: [1, '\u00d7', 2], exposure: [1, '\u00d7', 2], live: [1, '\u00d7', 2] },
  rows: [
    ['cellsPerWave', 'Cells per wave', 4, 16, 0.5, D.cellsPerWave, 'Grid cells per wavelength; more cells make longer waves.'],
    ['average', 'Averaging steps', 20, 400, 5, D.average, 'Steps in the running mean of the light; more is smoother and slower.'],
    ['warm', 'Warm-up time', 0.5, 3, 0.05, D.warm, 'How many grid crossings the wave runs before the average starts.'],
    ['sponge', 'Absorbing edge', 8, 96, 1, D.sponge, 'Width of the soft edge that stops reflections.'],
    ['exposure', 'Exposure', 0.2, 6, 0.05, D.exposure, 'Brightness of the colour image.'],
    ['view', 'Picture', 0, 3, 1, D.view, 'How the light is drawn.'],
    ['live', 'Wave overlay', 0, 1.5, 0.05, D.live, 'Strength of the moving wave over the glow while it runs.'],
    ['show', 'Field view', 0, 1, 1, D.show, 'Shows the averaged glow or the moving wave.'],
    ['pulse', 'Pulsed source', 0, 1, 1, D.pulse, 'A steady beam or short pulses.'],
    ['pulseLen', 'Pulse length', 1, 12, 0.5, D.pulseLen, 'How long one pulse lasts.'],
    ['pol', 'Polarisation', 0, 1, 1, D.pol, 'The direction in which the light vibrates.'],
  ],
  sections: [
    ['Picture', ['view', 'exposure', 'show', 'live']],
    ['Source', ['pulse', 'pulseLen', 'pol']],
    ['Solver', ['cellsPerWave', 'average', 'warm', 'sponge']],
  ],
  nameTips: {
    view: ['The true colours.', 'Grey levels.', 'A heat map.', 'A brighter view of faint reflections.'],
    show: ['The averaged light.', 'The moving wave crests.'],
    pulse: ['A steady beam.', 'Short pulses.'],
    pol: ['It vibrates out of the table.', 'It vibrates in the table.'],
  },
  names: { view: PHOTON_VIEWS, show: ['Glow', 'Crests'], pulse: ['Steady', 'Pulsed'], pol: ['Upright', 'Flat'] },
} as const satisfies FxSpec;
