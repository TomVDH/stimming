// The compact sedan's front: the knobs of compact-tsl.ts, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { coat: 0.45, haze: 0.14, metal: 1, soft: 0.37, paneShine: 2.2, paneMetal: 0, paneSoft: 0.1, paneDark: 0.3, wear: 1, lamps: 0, brake: 0, signal: 0, reverse: 0 };
const SWITCH = ['Off', 'On'];

export const COMPACT_FX = {
  id: 'compact', group: 'Compact sedan', defaults: D,
  role: 'bundle',
  takes: { lamps: 'set({ lamps })' },
  partners: ['vehicles', 'reflectprobe', 'daytime', 'surfaces'],
  neutral: { coat: 0, metal: 0, paneShine: 0, wear: 0 },
  units: { coat: [100, ' %', 0], metal: [100, ' %', 0], paneShine: [1, '\u00d7', 2], paneMetal: [100, ' %', 0], paneDark: [100, ' %', 0], wear: [100, ' %', 0], lamps: [100, ' %', 0] },
  rows: [
    ['coat', 'Clear coat', 0, 1, 0.01, D.coat, 'How strongly the clear coat over the paint shines.'],
    ['haze', 'Coat roughness', 0, 0.6, 0.01, D.haze, 'How blurred the shine is. 0 is a new coat.'],
    ['metal', 'Metallic', 0, 1, 0.01, D.metal, 'How much metal flake the paint holds. 0 is a plain colour.'],
    ['soft', 'Flake roughness', 0.18, 0.8, 0.01, D.soft, 'How wide the light spreads in the metal flakes.'],
    ['paneShine', 'Glass reflection', 0, 5, 0.05, D.paneShine, 'How strongly the windows mirror. 1 is one face of a pane.'],
    ['paneMetal', 'Glass metallic', 0, 1, 0.01, D.paneMetal, 'Turns the windows into dark mirrors.'],
    ['paneSoft', 'Glass roughness', 0, 0.6, 0.01, D.paneSoft, 'How blurred the reflection in the windows is.'],
    ['paneDark', 'Glass opacity', 0, 1, 0.01, D.paneDark, 'How much the windows hide the cabin.'],
    ['wear', 'Wear', 0, 1, 0.01, D.wear, 'Dust, rust and oil below the car, and worn patches in the cabin.'],
    ['lamps', 'Headlamps', 0, 1, 0.01, D.lamps, 'How bright the headlamps and the tail lamps burn.'],
    ['brake', 'Stop lamps', 0, 1, 1, D.brake, 'The red lamps of the brakes.'],
    ['signal', 'Indicators', 0, 3, 1, D.signal, 'The amber lamps that blink.'],
    ['reverse', 'Reversing lamps', 0, 1, 1, D.reverse, 'The white lamps beside the number plate.'],
  ],
  sections: [['Paint', ['coat', 'haze', 'metal', 'soft']], ['Glass', ['paneShine', 'paneMetal', 'paneSoft', 'paneDark']], ['Wear', ['wear']], ['Lamps', ['lamps', 'brake', 'signal', 'reverse']]],
  names: { brake: SWITCH, signal: ['Off', 'Left', 'Right', 'Both'], reverse: SWITCH },
  nameTips: {
    brake: ['The brakes are off.', 'The car brakes.'], reverse: ['The lamps are off.', 'The car goes backwards.'],
    signal: ['No lamp blinks.', 'The left side blinks.', 'The right side blinks.', 'Both sides blink, as a warning.'],
  },
  example: { name: 'The sedan in a scene', code: `import { loadCompact } from '../shared/vehicles/compactnear.js';
import { makeCompact } from '../shared/vehicles/compact-tsl.js';
await loadCompact();
const sedan = makeCompact(TSL, GPU);
scene.add(sedan.group);
sedan.set({ lamps: 1, signal: 1 });
// Once a frame, so the indicators blink:
sedan.step(seconds);` },
  // One file draws on both backends of WebGPURenderer.
  backends: { webgpu: 'vehicles/compact-tsl.js', webgl2: 'vehicles/compact-tsl.js' },
} as const satisfies FxSpec;

export type CompactValues = { -readonly [K in keyof typeof COMPACT_FX.defaults]: number };
