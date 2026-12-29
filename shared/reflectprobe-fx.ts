// Reflection probe's front: the knobs of reflectprobe-tsl.ts, and no renderer.
import type { FxSpec } from './fx-spec.js';

const D = { amount: 1, reach: 60, box: 1, faces: 1 };

export const REFLECTPROBE_FX = {
  id: 'reflectprobe', group: 'Reflection probe', defaults: D,
  role: 'effect',
  partners: ['screenlight', 'daytime', 'surfaces', 'vehicles'],
  neutral: { amount: 0 },
  units: { amount: [100, ' %', 0], reach: [1, ' m', 0] },
  rows: [
    ['amount', 'Strength', 0, 1, 0.01, D.amount, 'How much of the captured scene shows. At 0 only the sky reflects.'],
    ['reach', 'Capture distance', 10, 200, 1, D.reach, 'Things farther away than this do not reflect.'],
    ['box', 'Box projection', 0, 1, 1, D.box, 'Puts near walls and ground at their true place in the reflection.'],
    ['faces', 'Faces per frame', 1, 6, 1, D.faces, 'Parts of the capture drawn in one frame; 6 is quickest and costs most.'],
  ],
  sections: [['Reflection', ['amount', 'box']], ['Capture', ['reach', 'faces']]],
  names: { box: ['Off', 'On'] },
  nameTips: { box: ['The scene counts as far away.', 'The scene counts as a box round the probe.'] },
  example: { name: 'A car that mirrors its street', code: `import { makeReflectionProbe } from '../shared/reflectprobe-tsl.js';
const probe = makeReflectionProbe(TSL, GPU, renderer);
probe.see(...walls, ...lights);
scene.add(probe.sky(skyMaterial));
probe.dress(carMaterials, (way, level) => TSL.pmremTexture(skyPicture, way, level));
await probe.ready(scene);
probe.ask(car.position, { lo: [-30, -1, -4], hi: [30, 40, 4] });
// Once a frame, after the frame:
probe.step(scene);` },
  // One file draws on both backends.
  backends: { webgpu: 'reflectprobe-tsl.js', webgl2: 'reflectprobe-tsl.js' },
} as const satisfies FxSpec;

export type ReflectProbeValues = { -readonly [K in keyof typeof REFLECTPROBE_FX.defaults]: number };

/**
 * How far a ray goes to the wall of a box, from a point inside it.
 * The shader does the same sum. All numbers are metres in the box's own axes.
 */
export function boxExit(from: readonly number[], way: readonly number[], lo: readonly number[], hi: readonly number[]): number {
  return Math.max(0, Math.min(...way.map((d, i) => (Math.abs(d) < 1e-5 ? Infinity : ((d > 0 ? hi[i] : lo[i]) - from[i]) / d))));
}
