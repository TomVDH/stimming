// Three post's front: the knobs of three-post.ts, and no renderer.
// The defaults are Observatory's chain.
import type { FxSpec } from './fx-spec.js';

const D = { strength: 0.5, radius: 0.5, threshold: 2, dirt: 1.6, vig: 0.6, grain: 0.075, focus: 6.5, aperture: 0.006, bokeh: 0, exposure: 1.21 };

export const THREEPOST_FX = {
  id: 'post3', role: 'bundle', needs: ['flashguard'], takes: { filming: 'filmGrade().uniforms.uGrain' }, group: 'Bloom, grade and depth of field', defaults: D,
  neutral: { strength: 0, dirt: 0, vig: 0, grain: 0, aperture: 0, exposure: 1 },
  units: { focus: [1, ' m', 1], exposure: [1, '×', 2] },
  rows: [
    ['strength', 'Strength', 0, 2, 0.01, D.strength, 'How much bloom is added.'],
    ['radius', 'Radius', 0, 1, 0.01, D.radius, 'Weights the wide bloom levels against the tight ones.'],
    ['threshold', 'Threshold', 0, 6, 0.05, D.threshold, 'Light above this level blooms.'],
    ['dirt', 'Lens dirt', 0, 4, 0.05, D.dirt, 'Smudges and specks that light up where the bloom is bright.'],
    ['vig', 'Vignette', 0, 1, 0.01, D.vig, 'Darkens the corners.'],
    ['grain', 'Grain', 0, 0.3, 0.005, D.grain, 'Film grain that moves with each drawn frame.'],
    ['focus', 'Focus', 1, 40, 0.1, D.focus, 'The distance that is sharp.'],
    ['aperture', 'Aperture', 0, 0.04, 0.0005, D.aperture, 'How fast things blur off focus; 0 turns the depth of field off.'],
    ['bokeh', 'Blur kernel', 0, 1, 1, D.bokeh, 'The shape of the blur.'],
    ['exposure', 'Exposure', 0.2, 3, 0.01, D.exposure, 'Scales the light before the tone curve.'],
  ],
  sections: [['Bloom', ['strength', 'radius', 'threshold', 'dirt']], ['Depth of field', ['aperture', 'focus', 'bokeh']], ['Film grade', ['exposure', 'vig', 'grain']]],
  names: { bokeh: ['Gaussian', 'Disc'] },
  nameTips: { bokeh: ['A soft, even blur.', 'Lights open into discs.'] },
} as const satisfies FxSpec;
