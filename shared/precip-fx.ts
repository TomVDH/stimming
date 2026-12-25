// Precip's front: a drop's own values in precipfield.js, and no renderer.
// The defaults are PF_SNOW.
import type { FxSpec } from './fx-spec.js';
import { PF_SNOW } from './precipfield.js';

export const PRECIP_FX = {
  id: 'precip', group: 'World precipitation', defaults: PF_SNOW,
  role: 'effect',
  takes: { dt: 'pfMotion()(dt, wind, kind)', wind: 'pfMotion()(dt, wind, kind)', rain: 'pfRain(rain)' },
  partners: ['weather'],
  neutral: { radius: 0, radiusVar: 0 },
  rows: [
    ['fall', 'Fall speed (m/s)', 0, 12, 0.01, PF_SNOW.fall, 'How fast the drops fall.'],
    ['radius', 'Radius (m)', 0, 0.004, 0.0001, PF_SNOW.radius, 'The drop size.'],
    ['radiusVar', 'Radius variance', 0, 0.004, 0.0001, PF_SNOW.radiusVar, 'How much the drop size varies.'],
    ['flutter', 'Drift (m)', 0, 1, 0.01, PF_SNOW.flutter, 'How far a flake drifts side to side.'],
    ['rate', 'Drift rate (rad/s)', 0, 4, 0.01, PF_SNOW.rate, 'How fast a flake drifts.'],
    ['rateVar', 'Drift variance', 0, 4, 0.01, PF_SNOW.rateVar, 'How much the drift speed varies.'],
    ['lobe', 'Phase g', -0.5, 0.95, 0.01, PF_SNOW.lobe, 'Above 0, drops shine when the lamp is behind them.'],
    ['expo', 'Exposure time (s)', 0, 0.1, 0.001, PF_SNOW.expo, 'The streak: one exposure of travel.'],
  ],
  sections: [['Drops', ['radius', 'radiusVar', 'lobe']], ['Motion', ['fall', 'expo', 'flutter', 'rate', 'rateVar']]],
} as const satisfies FxSpec;
