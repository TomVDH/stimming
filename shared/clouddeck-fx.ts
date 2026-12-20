// The cloud deck's front: its knobs, and no renderer.
// clouddeck-tsl.ts draws it, on WebGPU and on three's WebGL2 backend.
import type { FxSpec } from './fx-spec.js';

const D = { cover: 0.3, base: 1.4, top: 3.6, dens: 9, pattern: 1, high: 0.3, sheet: 7 };

export const CLOUDDECK_FX = {
  id: 'clouddeck', group: 'Cloud deck', defaults: D,
  neutral: { cover: 0, high: 0 },
  rows: [
    ['cover', 'Cloud cover', 0, 1, 0.01, D.cover, 'How much of the sky the low clouds fill: 0 is clear, 1 is overcast.'],
    ['base', 'Cloud base, km', 0.3, 4, 0.05, D.base, 'The height of the flat undersides.'],
    ['top', 'Cloud top, km', 0.8, 8, 0.05, D.top, 'The tallest a cloud can stand. Scattered cloud reaches about half of it.'],
    ['dens', 'Density', 1, 30, 0.5, D.dens, 'Light lost per km of cloud. Low is thin and hazy, high is solid and white.'],
    ['pattern', 'Pattern', 0, 40, 1, D.pattern, 'Another stretch of the same sky.'],
    ['high', 'High cloud', 0, 1, 0.01, D.high, 'How much of the sky the thin high sheet fills. It turns red from below after sunset.'],
    ['sheet', 'High cloud height, km', 5, 12, 0.1, D.sheet, 'A higher sheet keeps the sun longer after sunset.'],
  ],
  sections: [['Low cloud', ['cover', 'base', 'top', 'dens', 'pattern']], ['High cloud', ['high', 'sheet']]],
  // One file draws on both backends.
  backends: { webgl2: 'clouddeck-tsl.js', webgpu: 'clouddeck-tsl.js' },
} as const satisfies FxSpec;

/** The deck's values by key. */
export type DeckValues = Record<keyof typeof D, number>;
