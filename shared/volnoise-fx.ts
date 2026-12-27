// Volume noise's front: the one number volTex() takes, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { size: 64 };

export const VOLNOISE_FX = {
  id: 'volnoise', role: 'part', partners: ['clouddeck', 'billows'], group: 'Volume noise', defaults: D,
  backends: { webgpu: 'volnoise-tsl.js', webgl2: 'volnoise.js' },
  units: { size: [1, '³', 0] },
  rows: [
    ['size', 'Texture size', 32, 128, 32, D.size, 'Texels on each edge of the cube; a larger cube is finer and costs more memory.'],
  ],
  sections: [['Texture', ['size']]],
} as const satisfies FxSpec;
