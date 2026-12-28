// Precip's front: a drop's own values in precipfield.js, and no renderer.
// The defaults are PF_SNOW.
import type { FxSpec } from './fx-spec.js';

/** Snow: Whiteout's flakes. The keys are PfPreset's, in precipfield.js. */
export const PF_SNOW = Object.freeze({ fall: 1.1, radius: 0.0018, radiusVar: 0.0016, flutter: 0.35, rate: 1.3, rateVar: 2.1, lobe: 0.55, expo: 1 / 60 });

export const PRECIP_FX = {
  id: 'precip', group: 'World precipitation', defaults: PF_SNOW,
  role: 'effect',
  backends: { webgpu: 'precipfield-tsl.js', webgl2: 'precipfield.js' },
  takes: { dt: 'pfMotion()(dt, wind, kind)', wind: 'pfMotion()(dt, wind, kind)', rain: 'pfRain(rain)' },
  partners: ['weather'],
  neutral: { radius: 0, radiusVar: 0 },
  units: { fall: [1, ' m/s', 2], radius: [1000, ' mm', 2], radiusVar: [1000, ' mm', 2], flutter: [1, ' m', 2], rate: [1, ' rad/s', 2], rateVar: [1, ' rad/s', 2], expo: [1000, ' ms', 0] },
  rows: [
    ['fall', 'Fall speed', 0, 12, 0.01, PF_SNOW.fall, 'How fast the drops fall.'],
    ['radius', 'Drop radius', 0, 0.004, 0.0001, PF_SNOW.radius, 'The size of a drop or a flake.'],
    ['radiusVar', 'Radius variance', 0, 0.004, 0.0001, PF_SNOW.radiusVar, 'How much the size varies from drop to drop.'],
    ['flutter', 'Drift width', 0, 1, 0.01, PF_SNOW.flutter, 'How far a flake drifts side to side.'],
    ['rate', 'Drift rate', 0, 4, 0.01, PF_SNOW.rate, 'How fast a flake drifts.'],
    ['rateVar', 'Drift variance', 0, 4, 0.01, PF_SNOW.rateVar, 'How much the drift speed varies.'],
    ['lobe', 'Phase g', -0.5, 0.95, 0.01, PF_SNOW.lobe, 'Above 0, drops shine when the lamp is behind them.'],
    ['expo', 'Exposure time', 0, 0.1, 0.001, PF_SNOW.expo, 'The length of the streak: how far a drop falls in one exposure.'],
  ],
  sections: [['Drops', ['radius', 'radiusVar', 'lobe']], ['Motion', ['fall', 'expo', 'flutter', 'rate', 'rateVar']]],
} as const satisfies FxSpec;
