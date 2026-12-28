// Fog's fronts: the knobs of fogvolume.js and fogvolume-tsl.ts, and no renderer.
// Banks lie on water, as Wind farm's. Rushing fog streams past the eye. FOG_FX is all of it, for the card.
import type { FxSpec } from './fx-spec.js';

/** Rushing fog's defaults: Whiteout's storm at a mid wind. Keys are the Dev rows' keys. */
export const RUSH = {
  puff: 0.015, drift: 0.3, driftH: 0.5, driftRun: 0.6, curtain: 0, bank: 0, cover: 0.6, gust: 4.5,
  size: 1, near: 0.3, far: 42, tail: 170, steps: 34, tailSteps: 10,
};

/**
 * The fog's bodies, in the WebGPU twin alone (fogvolume-tsl.ts): RUSH_FOG has no such uniforms.
 * part: how far the fog parts into drifts, 0 to 1. body: the size of a drift, in metres.
 * low: the height over which the fog thins, in metres. At 0 for part and low, the twin is RUSH_FOG.
 * The next four change that height; they need a low above 0.
 * swell: how far the top rises and sinks. swellSize: metres from one rise to the next.
 * lift: how far a gust raises the top and the ground drift. aloft: the share that does not thin.
 */
export const BODY = { part: 0, body: 6, low: 0, swell: 0, swellSize: 24, lift: 0, aloft: 0 };

const B = { density: 1, top: 320, marchSteps: 16, sun: 1, flash: 0 };
/** The fog banks: FOG_VOLUME with fvSea(). */
export const FOGBANKS_FX = {
  id: 'fogbanks', group: 'Fog banks', defaults: B,
  neutral: { density: 0 },
  units: { top: [1, ' m', 0] },
  rows: [
    ['density', 'Density', 0, 4, 0.01, B.density, 'How thick the banks are; 1 is their own density.'],
    ['top', 'Fog top', 20, 600, 1, B.top, 'The height where the fog ends.'],
    ['marchSteps', 'Steps', 2, 16, 1, B.marchSteps, 'Samples along each ray; fewer is faster and grainier.'],
    ['sun', 'Sun in-scatter', 0, 4, 0.01, B.sun, 'The sun\u2019s glow in the fog.'],
    ['flash', 'Flash', 0, 1, 0.01, B.flash, 'Lightning inside the fog.'],
  ],
  sections: [['Banks', ['density', 'top', 'marchSteps']], ['Bank light', ['sun', 'flash']]],
} as const satisfies FxSpec;

/** Rushing fog: RUSH_FOG. The defaults are Whiteout's. */
export const RUSHFOG_FX = {
  id: 'rushfog', group: 'Rushing fog', defaults: RUSH,
  neutral: { puff: 0, drift: 0 },
  units: { driftH: [1, ' m', 2], near: [1, ' m', 2], far: [1, ' m', 1], tail: [1, ' m', 0], cover: [100, ' %', 0], driftRun: [1, '\u00d7', 2] },
  rows: [
    ['puff', 'Turbulence', 0, 0.08, 0.0005, RUSH.puff, 'Density noise stretched along the flow.'],
    ['drift', 'Ground drift', 0, 1.5, 0.01, RUSH.drift, 'Low, fast streaks along the ground.'],
    ['driftH', 'Drift height', 0.1, 10, 0.01, RUSH.driftH, 'How high the drift reaches.'],
    ['driftRun', 'Drift speed ratio', 0, 2, 0.01, RUSH.driftRun, 'How much faster the drift runs than the air.'],
    ['curtain', 'Vertical sheets', 0, 0.6, 0.005, RUSH.curtain, 'Tall thin sheets along the flow.'],
    ['bank', 'Fog banks', 0, 0.6, 0.005, RUSH.bank, 'Large, slow variations in density.'],
    ['cover', 'Coverage', 0, 1, 0.01, RUSH.cover, 'How much of the air the curtains and banks fill.'],
    ['gust', 'Gust gain', 0, 10, 0.05, RUSH.gust, 'How much a gust front thickens the fog.'],
    ['size', 'Noise scale', 0.25, 4, 0.01, RUSH.size, 'Scales every layer\u2019s noise.'],
    ['near', 'Near distance', 0, 3, 0.01, RUSH.near, 'Where the march starts.'],
    ['far', 'Fine-step range', 4, 120, 0.5, RUSH.far, 'Where the fine steps end.'],
    ['steps', 'Fine steps', 4, 48, 1, RUSH.steps, 'Fine steps in the near span.'],
    ['tail', 'Coarse-step range', 0, 600, 1, RUSH.tail, 'Where the long steps end; at or under the fine-step range, no tail.'],
    ['tailSteps', 'Coarse steps', 0, 16, 1, RUSH.tailSteps, 'Long steps in the tail.'],
  ],
  sections: [
    ['Layers', ['puff', 'curtain', 'bank', 'cover', 'gust', 'size']], ['Ground drift', ['drift', 'driftH', 'driftRun']],
    ['March', ['near', 'far', 'steps', 'tail', 'tailSteps']],
  ],
} as const satisfies FxSpec;

/** Rushing fog's bodies: the WebGPU twin alone. */
export const RUSHBODY_FX = {
  id: 'rushbody', group: 'Rushing fog', defaults: BODY,
  units: { body: [1, ' m', 1], low: [1, ' m', 1], swellSize: [1, ' m', 0], aloft: [100, ' %', 0] },
  rows: [
    ['part', 'Parts', 0, 1, 0.01, BODY.part, 'How far the fog parts into drifts, with clear air between them.'],
    ['body', 'Drift size', 1, 30, 0.1, BODY.body, 'How big one drift is.'],
    ['low', 'Thinning height', 0, 40, 0.1, BODY.low, 'The height over which the fog thins; 0 is even to the top.'],
    ['swell', 'Swells', 0, 2, 0.01, BODY.swell, 'How far the top of the fog rises and sinks as it goes by.'],
    ['swellSize', 'Swell size', 4, 120, 1, BODY.swellSize, 'How far it is from one rise to the next.'],
    ['lift', 'Gust lift', 0, 4, 0.01, BODY.lift, 'How far a gust raises the top and the ground drift.'],
    ['aloft', 'Stays aloft', 0, 1, 0.01, BODY.aloft, 'The share of the fog that does not thin with height.'],
  ],
  sections: [['Drifts', ['part', 'body', 'low', 'swell', 'swellSize', 'lift', 'aloft']]],
} as const satisfies FxSpec;

export const FOG_FX = {
  id: 'fog', role: 'effect', group: 'Fog',
  takes: { key: 'fvLight(d, sunDir, \u2026)', keyColour: 'fvLight(\u2026, sun, \u2026)', ambient: 'fvLight(\u2026, fog, \u2026)', wind: 'fvSea(p, drift)', time: 'fvSea(p, drift)' },
  partners: ['weather', 'daytime'], defaults: { ...B, ...RUSH, ...BODY },
  neutral: { ...FOGBANKS_FX.neutral, ...RUSHFOG_FX.neutral },
  units: { ...FOGBANKS_FX.units, ...RUSHFOG_FX.units, ...RUSHBODY_FX.units },
  rows: [...FOGBANKS_FX.rows, ...RUSHFOG_FX.rows, ...RUSHBODY_FX.rows],
  sections: [...FOGBANKS_FX.sections, ...RUSHFOG_FX.sections.slice(0, 2), ...RUSHBODY_FX.sections, RUSHFOG_FX.sections[2]],
  backends: { webgl2: 'fogvolume.js', webgpu: 'fogvolume-tsl.js' },
} satisfies FxSpec;

/** Where fvMarch() ends each step on a ray of len metres, from the eye. */
export function bankMarch(steps: number, len: number): number[] {
  const near = 12;
  return Array.from({ length: steps }, (_, i) => (len <= near ? len * (i + 1) / steps : near * (len / near) ** ((i + 0.5) / (steps - 1)))).map(t => Math.min(t, len));
}
/** Where rfMarch() starts each step: the fine ones, then the coarse ones. */
export function rushMarch(v: { near: number; far: number; steps: number; tail: number; tailSteps: number }): { fine: number[]; coarse: number[] } {
  const n = v.tail > v.far ? v.tailSteps : 0;
  return {
    fine: Array.from({ length: v.steps }, (_, i) => v.near + (v.far - v.near) * i / v.steps),
    coarse: Array.from({ length: n }, (_, i) => v.far + (v.tail - v.far) * i / n),
  };
}
