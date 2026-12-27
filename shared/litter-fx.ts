// Leaf litter's front: the knobs of litter-tsl.ts and litter.ts, the kinds and their colours, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { curl: 0.45, bend: 0.35, ripple: 0.35, veins: 0.5, rough: 0.5, thin: 0.6, wet: 0, beads: 0.5, age: 0.45, vary: 0.7, spots: 0.4 };

export const LITTER_FX = {
  id: 'litter', group: 'Leaf litter', defaults: D,
  role: 'part',
  takes: { wet: 'values.wet', key: 'light(piece, view, key)' },
  partners: ['weather', 'daytime', 'caustics', 'wetground'],
  neutral: { curl: 0, bend: 0, ripple: 0, veins: 0, beads: 0, vary: 0, spots: 0 },
  rows: [
    ['curl', 'Curl', 0, 1, 0.01, D.curl, 'Lifts the long edges of a leaf, as it does when it dries.'],
    ['bend', 'Bend', 0, 1, 0.01, D.bend, 'Lifts the tip and the stalk of a leaf.'],
    ['ripple', 'Edge ripple', 0, 1, 0.01, D.ripple, 'Waves along the edge of a leaf.'],
    ['veins', 'Vein relief', 0, 1, 0.01, D.veins, 'How deep the veins lie, and how far the blade swells between them.'],
    ['rough', 'Roughness', 0.15, 1, 0.01, D.rough, 'Low is a waxy leaf with a clear shine; high is dull and dry.'],
    ['thin', 'Transmission', 0, 1, 0.01, D.thin, 'How much light comes through a leaf from behind.'],
    ['wet', 'Wetness', 0, 1, 0.01, D.wet, 'A film of water: darker colour and a sharp shine.'],
    ['beads', 'Water beads', 0, 1, 0.01, D.beads, 'How many drops stand on a wet leaf; they need some wetness.'],
    ['age', 'Autumn colour', 0, 1, 0.01, D.age, '0 is fresh green, 1 is dry brown.'],
    ['vary', 'Variation', 0, 1, 0.01, D.vary, 'How far the colour differs from leaf to leaf.'],
    ['spots', 'Blemishes', 0, 1, 0.01, D.spots, 'Brown spots and dry edges.'],
  ],
  units: Object.fromEntries(['curl', 'bend', 'ripple', 'veins', 'thin', 'wet', 'beads', 'age', 'vary', 'spots'].map(k => [k, [100, ' %', 0] as const])),
  sections: [['Shape', ['curl', 'bend', 'ripple']], ['Surface', ['veins', 'rough', 'thin']], ['Water', ['wet', 'beads']], ['Colour', ['age', 'vary', 'spots']]],
  backends: { webgpu: 'litter-tsl.js', webgl2: 'litter.js' },
} as const satisfies FxSpec;

export type LitterValues = { -readonly [K in keyof typeof LITTER_FX.defaults]: number };

/** The kinds, by number. */
export const LITTER_KINDS = ['Beech', 'Willow', 'Maple', 'Twig', 'Petal', 'Maple key', 'Bark chip', 'Bee'] as const;

/** Linear RGB. A leaf goes from green over turning and autumn to brown, by kind. */
export const LITTER_COLOURS = {
  green: [[0.075, 0.19, 0.026], [0.11, 0.21, 0.055], [0.07, 0.17, 0.028]],
  turning: [[0.4, 0.38, 0.04], [0.42, 0.4, 0.06], [0.56, 0.27, 0.025]],
  autumn: [[0.5, 0.2, 0.03], [0.5, 0.33, 0.05], [0.4, 0.035, 0.014]],
  brown: [[0.17, 0.072, 0.027], [0.15, 0.095, 0.045], [0.15, 0.055, 0.026]],
  spot: [0.05, 0.022, 0.011], vein: [0.52, 0.45, 0.16],
  bark: [0.14, 0.094, 0.063], moss: [0.21, 0.19, 0.14], wood: [0.46, 0.32, 0.17],
  // A bee: gold and black bands, black legs and smoky wings.
  gold: [0.44, 0.205, 0.035], jet: [0.022, 0.016, 0.012], smoke: [0.3, 0.24, 0.16],
  // Bark is red-brown inside, where it broke.
  cork: [0.23, 0.105, 0.056],
  // A maple key ripens from green to tan and brown; its wing blushes near the seed.
  keyGreen: [0.26, 0.34, 0.085], keyTan: [0.56, 0.36, 0.15], keyBrown: [0.28, 0.15, 0.062], keyBlush: [0.42, 0.1, 0.06],
  // A petal is deep pink at its base and pale at its tip.
  petalBase: [0.721, 0.114, 0.337], blush: [0.97, 0.52, 0.67], pale: [0.99, 0.74, 0.71],
} as const;

/** A dead bee on its back, head at +x; one side stands for both. */
export const LITTER_BEE = {
  /** Abdomen, thorax and head: place, half length, half width, height. */
  body: [[-0.4, 0.5, 0.27, 0.27], [0.24, 0.26, 0.24, 0.29], [0.58, 0.14, 0.19, 0.2]],
  /** Hip, knee and tip of each curled leg, then an antenna: along, across, height. */
  legs: [[[0.38, 0.05, 0.27], [0.47, 0.27, 0.45], [0.34, 0.1, 0.5]], [[0.24, 0.05, 0.29], [0.22, 0.34, 0.47], [0.12, 0.11, 0.54]], [[0.1, 0.05, 0.27], [-0.08, 0.33, 0.45], [-0.08, 0.09, 0.51]], [[0.66, 0.06, 0.16], [0.8, 0.12, 0.2], [0.92, 0.22, 0.08]]],
  /** Middle, heading and half size of the fore wing and the hind wing. */
  wings: [[-0.09, 0.58, 2.2, 0.55, 0.17], [-0.3, 0.33, 2.62, 0.4, 0.13]],
} as const;

/** A piece fits in a circle of this radius, with half the leaf's length as 1. */
export const LITTER_REACH = 1.42;

/** A hit on a bee's leg comes back with this added to its x, so shade() knows it. */
export const LITTER_LIMB = 10;
