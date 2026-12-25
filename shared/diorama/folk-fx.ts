// The people's front: the ink of the silhouettes, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { body: 0.012, rim: 0.16 };
export const FOLK_FX = {
  id: 'folk', group: 'People', defaults: D,
  role: 'effect',
  takes: { key: 'folk.sun(x, y, mid)', day: 'dim(k)' },
  partners: ['blocklight', 'cutaway'],
  neutral: { rim: 0 },
  rows: [
    ['body', 'Ink', 0, 0.3, 0.002, D.body, 'How bright the figures are; 0 is black.'],
    ['rim', 'Rim', 0, 0.6, 0.01, D.rim, 'How bright the edge of each figure is.'],
  ],
  sections: [['Figures', ['body', 'rim']]],
} as const satisfies FxSpec;
