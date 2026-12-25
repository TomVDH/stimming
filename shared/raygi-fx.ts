// Ray-traced GI's front: the knobs of raygi.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { gain: 1, bleed: 1, bounces: 2, rays: 2, samples: 512, soft: 1, res: 0.5 };

export const RAYGI_FX = {
  id: 'raygi', group: 'Ray-traced GI', defaults: D,
  neutral: { gain: 0 },
  units: { soft: [100, ' %', 0], res: [100, ' %', 0] },
  rows: [
    ['gain', 'GI intensity', 0, 4, 0.01, D.gain, 'The strength of the bounced light. 0 is direct light only.'],
    ['bleed', 'Colour bleeding', 0, 2, 0.01, D.bleed, 'How much colour a surface gives to the light it returns. 0 is grey.'],
    ['bounces', 'Bounces', 1, 4, 1, D.bounces, 'How many times light bounces. Each one makes every path longer.'],
    ['rays', 'Paths per pixel', 1, 8, 1, D.rays, 'New light paths in each frame. More paths cost more and clear the noise sooner.'],
    ['samples', 'Sample limit', 16, 2048, 16, D.samples, 'Paths per pixel before the picture holds still. Then it costs nothing.'],
    ['soft', 'Denoiser', 0, 2, 0.01, D.soft, 'Smooths the noise of the first frames. It fades as samples arrive. 0 is off.'],
    ['res', 'Resolution', 0.25, 1, 0.05, D.res, 'The size of the light picture against the frame. Edges stay sharp.'],
  ],
  sections: [['Light', ['gain', 'bleed', 'bounces']], ['Rays', ['rays', 'samples', 'soft', 'res']]],
} as const satisfies FxSpec;
