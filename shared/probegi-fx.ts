// Probe GI's front: the knobs of probegi.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { gain: 1, bleed: 1, bounces: 2, bias: 0.2, vis: 1 };

export const PROBEGI_FX = {
  id: 'probegi', role: 'effect', group: 'Probe GI', defaults: D,
  neutral: { gain: 0 },
  units: { bias: [1, ' m', 2], vis: [100, ' %', 0] },
  rows: [
    ['gain', 'GI intensity', 0, 4, 0.01, D.gain, 'The strength of the bounced light. 0 is direct light only.'],
    ['bleed', 'Colour bleeding', 0, 2, 0.01, D.bleed, 'How much colour a surface gives to the light it returns. 0 is grey.'],
    ['bounces', 'Bounces', 1, 4, 1, D.bounces, 'How many times light bounces. Each one costs a pass when the light changes.'],
    ['bias', 'Normal bias', 0, 1, 0.01, D.bias, 'Moves the lookup off the surface, in metres. It stops dark spots on flat walls.'],
    ['vis', 'Visibility test', 0, 1, 0.01, D.vis, 'Stops light that leaks through walls. 0 is off.'],
  ],
  sections: [['Light', ['gain', 'bleed', 'bounces']], ['Probes', ['bias', 'vis']]],
} as const satisfies FxSpec;
