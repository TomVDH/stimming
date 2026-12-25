// The gobo's front: the knobs of gobo.js, and no renderer.
// The defaults are Leaf shadows' own.
import type { FxSpec } from './fx-spec.js';

const D = { cover: 1, kind: 0, soft: 1, depth: 1, size: 1, az: 58, el: 28, breeze: 0.35, sway: 0, taps: 1 };

export const GOBO_FX = {
  id: 'gobo', role: 'part', takes: { sun: 'goboSun(az, el)' }, group: 'Gobo', defaults: D,
  neutral: { depth: 0, breeze: 0 },
  units: { size: [1, '×', 2], az: [1, '°', 1], el: [1, '°', 1], taps: [100, ' %', 0] },
  rows: [
    ['cover', 'Leaf cover', 0.3, 1.6, 0.01, D.cover, 'How much of the crown holds leaves.'],
    ['kind', 'Leaf type', 0, 6, 1, D.kind, 'The leaf\u2019s shape and how it stands on the twig.'],
    ['soft', 'Penumbra', 0.2, 3, 0.01, D.soft, 'How far the leaves stand from the wall; far is softer.'],
    ['depth', 'Depth', 0, 1, 0.01, D.depth, 'How much light a leaf or a stick stops.'],
    ['size', 'Sun angular size', 0.25, 4, 0.01, D.size, 'The sun\u2019s disc against the real one; a big sun blurs more.'],
    ['az', 'Sun azimuth', 0, 80, 0.5, D.az, 'The sun\u2019s angle to the left of the wall\u2019s normal.'],
    ['el', 'Sun elevation', 5, 80, 0.5, D.el, 'The sun\u2019s height; a low sun stretches each dapple.'],
    ['breeze', 'Wind', 0, 1, 0.01, D.breeze, 'Moves the branches, each on its own spring.'],
    ['sway', 'Lamp sway', 0, 1, 0.01, D.sway, 'Swings the light, as a street lamp on a pole.'],
    ['taps', 'Blur taps', 0.25, 1, 0.05, D.taps, 'The share of the blur\u2019s samples; fewer is faster.'],
  ],
  sections: [['Shadow', ['depth', 'cover', 'kind', 'soft', 'taps']], ['Sun', ['az', 'el', 'size']], ['Wind', ['breeze', 'sway']]],
  // The order of LEAF_KINDS in gobo.js.
  names: { kind: ['Default', 'Oak', 'Maple', 'Birch', 'Palm', 'Fern', 'Blossom'] },
  nameTips: { kind: ['A plain leaf.', 'Broad leaves with lobes.', 'Wide leaves in pairs, on stalks.', 'Small leaves, close together.', 'Long fronds from one crown.', 'Fronds of small leaflets.', 'Small round blossoms.'] },
} as const satisfies FxSpec;
