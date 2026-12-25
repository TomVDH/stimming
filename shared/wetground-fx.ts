// Wet ground's front: the knobs of wetground.ts and the width of its blur, and no shader.
import type { FxSpec } from './fx-spec.js';

const D = { puddles: 0.5, dark: 0.5, film: 0.3, still: 0.16, rings: 1, streak: 0.3, mirror: 1 };
export const WETGROUND_FX = {
  id: 'wetground', group: 'Wet ground', defaults: D,
  role: 'part',
  takes: { wet: 'wdPool(p, wet, …), wdSoak(…, wet, …)', rain: 'wdRipple(…, rain, …)', time: 'wdRipple(p, time, …)' },
  partners: ['weather', 'precip'],
  needs: ['waters'],
  neutral: { puddles: 0, dark: 0, film: 1, mirror: 0 },
  rows: [
    ['puddles', 'Puddles', 0, 1, 0.01, D.puddles, 'How much of the ground lies under water in heavy rain.'],
    ['dark', 'Darkening', 0, 1, 0.01, D.dark, 'How much darker a wet surface is.'],
    ['film', 'Film roughness', 0.05, 1, 0.01, D.film, 'Low is a smooth film that mirrors clearly.'],
    ['still', 'Puddle roughness', 0, 0.6, 0.01, D.still, 'Low is still, clean water; high blurs the reflection in a puddle.'],
    ['rings', 'Rain rings', 0, 1, 0.01, D.rings, 'The rings that drops make in the puddles.'],
    ['streak', 'Light streaks', 0, 1, 0.01, D.streak, 'How far a light stretches towards the viewer.'],
    ['mirror', 'Mirror', 0, 2, 0.01, D.mirror, 'How bright the reflections on the ground are.'],
  ],
  units: { puddles: [100, ' %', 0], dark: [100, ' %', 0], rings: [100, ' %', 0], streak: [100, ' %', 0], mirror: [1, '×', 2] },
  sections: [['Water', ['puddles', 'still', 'rings']], ['Surface', ['dark', 'film']], ['Mirror', ['mirror', 'streak']]],
} as const satisfies FxSpec;

/** How wide a point blurs in the mirror, in metres. high is its height over the ground, and rough the ground's roughness. wdMirror() keeps to it. */
export const wdSpread = (rough: number, high: number): number => rough * rough * high;
