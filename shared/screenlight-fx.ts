// Screen light's fronts: the knobs of screenlight-tsl.ts, and no renderer.
// A toy takes bounce light (GI_FX) and reflections (SSR_FX) apart; SCREENLIGHT_FX is both, for the card.
// A row's last word names the model it belongs to.
import type { FxSpec } from './fx-spec.js';

const FILTERS = ['Off', 'Spatial', 'Temporal'], SWITCH = ['Off', 'On'];
const FILTER_TIPS = ['No filter.', 'A blur in one frame that keeps edges.', 'A filter that also uses the frames before.'];

const G = {
  shadeOn: 1, bounceOn: 1, slices: 2, steps: 8, radius: 12, spread: 2, thick: 1, back: 0, aoAmt: 1.5, giAmt: 10,
  gRadius: 2, gThick: 4, gScale: 1.5, gFalloff: 0.5, gSamples: 16, gRes: 0.5, taa: 1, denoise: 1, dnRadius: 5,
  dnLuma: 5, dnDepth: 5, dnNormal: 5,
};
export const GI_FX = {
  id: 'gi', group: 'Screen GI', defaults: G,
  neutral: { shadeOn: 0, bounceOn: 0 },
  units: { radius: [1, ' m', 1], gRadius: [1, ' m', 2], thick: [1, ' m', 2], gThick: [1, ' m', 2], dnRadius: [1, ' px', 1], gRes: [100, ' %', 0] },
  rows: [
    ['shadeOn', 'AO on', 0, 1, 1, G.shadeOn, 'Contact shade in the corners and under things.'],
    ['bounceOn', 'GI on', 0, 1, 1, G.bounceOn, 'Light that bounces off one surface onto the next.', 'ssgi'],
    ['slices', 'Slices', 1, 4, 1, G.slices, 'Directions each pixel searches; more is smoother and slower.', 'ssgi'],
    ['steps', 'Steps', 1, 32, 1, G.steps, 'Samples along each direction.', 'ssgi'],
    ['radius', 'Radius', 1, 25, 0.1, G.radius, 'How far bounce light and shade reach.', 'ssgi'],
    ['spread', 'Sample exponent', 1, 3, 0.01, G.spread, 'Keeps the samples near the pixel; higher holds near detail.', 'ssgi'],
    ['thick', 'Thickness', 0.01, 10, 0.01, G.thick, 'How deep a surface counts as solid.', 'ssgi'],
    ['back', 'Backface light', 0, 1, 0.01, G.back, 'Light that the backs of surfaces give.', 'ssgi'],
    ['aoAmt', 'AO intensity', 0, 4, 0.01, G.aoAmt, 'The strength of the contact shade.', 'ssgi'],
    ['giAmt', 'GI intensity', 0, 100, 0.1, G.giAmt, 'The strength of the bounced light.', 'ssgi'],
    ['gRadius', 'AO radius', 0.05, 4, 0.01, G.gRadius, 'How far the shade reaches.', 'gtao'],
    ['gThick', 'AO thickness', 0.01, 8, 0.01, G.gThick, 'How deep a surface counts as solid.', 'gtao'],
    ['gScale', 'AO intensity', 0, 3, 0.01, G.gScale, 'The strength of the shade.', 'gtao'],
    ['gFalloff', 'AO falloff', 0, 1, 0.01, G.gFalloff, 'How fast the shade fades with distance.', 'gtao'],
    ['gSamples', 'Samples', 4, 32, 1, G.gSamples, 'Samples for each pixel; more is smoother and slower.', 'gtao'],
    ['gRes', 'Resolution', 0.25, 1, 0.05, G.gRes, 'The shade buffer’s size against the frame.', 'gtao'],
    ['taa', 'Temporal AA', 0, 1, 1, G.taa, 'Blends frames to remove the noise.'],
    ['denoise', 'Denoise', 0, 2, 1, G.denoise, 'Filters shade and bounce before smoothing; GTAO takes the spatial filter only.'],
    ['dnRadius', 'Denoise radius', 1, 10, 0.1, G.dnRadius, 'How far the filter reaches.'],
    ['dnLuma', 'Luma weight', 0, 20, 0.1, G.dnLuma, 'Keeps edges between light and dark; higher blurs across them less.'],
    ['dnDepth', 'Depth weight', 0, 20, 0.1, G.dnDepth, 'Keeps edges between near and far things.'],
    ['dnNormal', 'Normal weight', 0, 20, 0.1, G.dnNormal, 'Keeps edges where surfaces turn.'],
  ],
  sections: [
    ['Ambient occlusion', ['shadeOn', 'aoAmt', 'gScale', 'gRadius', 'gThick', 'gFalloff', 'gSamples', 'gRes']],
    ['Global illumination', ['bounceOn', 'giAmt', 'back']],
    ['Sampling', ['slices', 'steps', 'radius', 'spread', 'thick']],
    ['Denoise', ['taa', 'denoise', 'dnRadius', 'dnLuma', 'dnDepth', 'dnNormal']],
  ],
  names: { shadeOn: SWITCH, bounceOn: SWITCH, taa: SWITCH, denoise: FILTERS },
  nameTips: { shadeOn: ['No contact shade.', 'Corners and contacts get shade.'], bounceOn: ['No bounced light.', 'Surfaces light each other.'], taa: ['The raw noise shows.', 'Frames blend.'], denoise: FILTER_TIPS },
} as const satisfies FxSpec;

const S = {
  quality: 0.5, reach: 60, rThick: 0.5, amount: 1, edge: 0.2, clamp: 10, res: 1, refine: 0, blur: 2, nonMetal: 1,
  bias: 0.5, denoise: 1, rDnRadius: 5, rDnLuma: 5, rDnDepth: 5, rDnNormal: 5,
};
export const SSR_FX = {
  id: 'ssr', group: 'Screen reflections', defaults: S,
  neutral: { amount: 0 },
  units: { rThick: [1, ' m', 3], reach: [1, ' m', 1], rDnRadius: [1, ' px', 1], res: [100, ' %', 0], edge: [100, ' %', 0] },
  rows: [
    ['quality', 'Quality', 0, 1, 0.01, S.quality, 'Steps each ray takes; 1 is the most.'],
    ['reach', 'Ray distance', 0, 200, 0.5, S.reach, 'How far a ray travels.'],
    ['rThick', 'Thickness', 0, 2, 0.001, S.rThick, 'How deep a surface counts as a hit.'],
    ['amount', 'Strength', 0, 2, 0.01, S.amount, 'The strength of the reflection.'],
    ['edge', 'Edge fade', 0, 0.5, 0.01, S.edge, 'Fades reflections near the frame edge.'],
    ['clamp', 'Clamp', 1, 50, 0.1, S.clamp, 'The brightest pixel a reflection can show.'],
    ['res', 'Resolution', 0.25, 1, 0.05, S.res, 'The reflection buffer’s size against the frame.'],
    ['refine', 'Binary refine', 0, 1, 1, S.refine, 'A search that pins each hit; sharper and slower.'],
    ['blur', 'Blur', 1, 3, 1, S.blur, 'Blur quality for rough surfaces.', 'mirror'],
    ['nonMetal', 'Dielectrics', 0, 1, 1, S.nonMetal, 'Stone, paint and wet road reflect too, not only metal.', 'mirror'],
    ['bias', 'Specular bias', 0, 1, 0.01, S.bias, 'Pulls rays toward the mirror direction, for less noise.', 'stochastic'],
    ['denoise', 'Denoise', 0, 2, 1, S.denoise, 'Filters the reflection before smoothing.'],
    ['rDnRadius', 'Reflection radius', 1, 10, 0.1, S.rDnRadius, 'How far the filter reaches.'],
    ['rDnLuma', 'Reflection luma weight', 0, 20, 0.1, S.rDnLuma, 'Keeps edges between light and dark; higher blurs across them less.'],
    ['rDnDepth', 'Reflection depth weight', 0, 20, 0.1, S.rDnDepth, 'Keeps edges between near and far things.'],
    ['rDnNormal', 'Reflection normal weight', 0, 20, 0.1, S.rDnNormal, 'Keeps edges where surfaces turn.'],
  ],
  sections: [
    ['Reflections', ['amount', 'reach', 'rThick', 'nonMetal', 'clamp', 'edge']],
    ['Quality', ['quality', 'res', 'refine', 'blur', 'bias']],
    ['Denoise', ['denoise', 'rDnRadius', 'rDnLuma', 'rDnDepth', 'rDnNormal']],
  ],
  names: { refine: SWITCH, nonMetal: SWITCH, denoise: FILTERS },
  nameTips: { refine: ['The march gives the hit.', 'A second search pins the hit.'], nonMetal: ['Only metal reflects.', 'Every surface reflects.'], denoise: FILTER_TIPS },
} as const satisfies FxSpec;

const RDN = ['rDnRadius', 'rDnLuma', 'rDnDepth', 'rDnNormal'] as const;
/** Both halves on one card. They share the denoise knob. */
export const SCREENLIGHT_FX = {
  id: 'screenlight', role: 'pass', group: 'Screen-space GI and reflections', defaults: { ...S, ...G },
  neutral: { ...GI_FX.neutral, ...SSR_FX.neutral },
  units: { ...GI_FX.units, ...SSR_FX.units },
  rows: [...GI_FX.rows, ...SSR_FX.rows.filter(r => r[0] !== 'denoise')],
  sections: [
    ...GI_FX.sections.slice(0, 3), SSR_FX.sections[0], ['Reflection quality', SSR_FX.sections[1][1]],
    ['Denoise', [...GI_FX.sections[3][1], ...RDN]],
  ],
  names: { ...SSR_FX.names, ...GI_FX.names },
  nameTips: { ...SSR_FX.nameTips, ...GI_FX.nameTips },
  // One file draws on both backends.
  backends: { webgl2: 'screenlight-tsl.js', webgpu: 'screenlight-tsl.js' },
} satisfies FxSpec;
