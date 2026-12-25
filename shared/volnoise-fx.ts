// Volume noise's front: the one number volTex() takes, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { size: 64 };

export const VOLNOISE_FX = {
  id: 'volnoise', role: 'part', partners: ['clouddeck', 'billows'], group: 'Volume noise', defaults: D,
  units: { size: [1, '³', 0] },
  rows: [
    ['size', 'Texture size', 32, 128, 32, D.size, 'Texels on each edge of the cube. 64 costs about 1 MB, 96 about 3.5 MB.'],
  ],
  sections: [['Texture', ['size']]],
} as const satisfies FxSpec;
