// Billows' front: the shape of round smoke lobes, and no renderer. Both backends take these keys.
// billows-tsl.ts is the main version, for WebGPU. billows.ts is its WebGL2 twin.
// The defaults are Volcano's column, the reference. Lengths are in units: a cell of the gas grid, unless the host says otherwise.
import type { FxSpec } from './fx-spec.js';

/** The lobes' numbers. Explosion's kinds start from them too. */
export const BILLOWS = { lobe: 21.4, depth: 0.85, fine: 0.3, micro: 0, life: 18, fade: 0 };

export const BILLOWS_FX = {
  id: 'billows', role: 'effect', takes: { key: 'u.sunDir', keyColour: 'u.sun', ambient: 'u.sky' }, partners: ['fluid3d', 'volnoise', 'explosion'], group: 'Billows', defaults: BILLOWS,
  neutral: { depth: 0, fine: 0 },
  units: { life: [1, ' s', 0], lobe: [1, ' units', 1] },
  rows: [
    ['lobe', 'Billow size', 8, 45, 0.1, BILLOWS.lobe, 'Size of the billow pattern, in units. Four lobes fill it.'],
    ['depth', 'Billow depth', 0, 1.4, 0.01, BILLOWS.depth, 'How deep the creases cut into the smoke.'],
    ['fine', 'Detail', 0, 1, 0.01, BILLOWS.fine, 'Small lobes on the big ones.'],
    ['micro', 'Fine detail', 0, 1, 0.01, BILLOWS.micro, 'Lobes on the small lobes, for close views.'],
    ['life', 'Billow lifetime', 6, 60, 1, BILLOWS.life, 'Seconds a lobe rides the gas before a new one replaces it.'],
    ['fade', 'Thin smoke fade', 0, 1, 0.01, BILLOWS.fade, 'Lets thin smoke fade out softly, not break up.'],
  ],
  sections: [['Shape', ['lobe', 'depth', 'fine', 'micro']], ['Life', ['life', 'fade']]],
  backends: { webgl2: 'billows.js', webgpu: 'billows-tsl.js' },
} as const satisfies FxSpec;

export type BillowValues = { -readonly [K in keyof typeof BILLOWS]: number };

/** The mean of volnoise.ts's Worley channels. */
export const VOL_MEAN = 0.49;
/** A noise set's weight at a share of its life: 0 when it starts afresh. Two sets half a life apart have squares that add up to 1. */
export const billowWeight = (life: number): number => Math.abs(Math.sin(Math.PI * life));

/** The turn of the two noise sets. next(dt, life) gives each set's weight, and whether it keeps its place (0 starts it afresh). */
export function billowTurn() {
  let turn = 0;
  return {
    next(dt: number, life: number) {
      const was = turn;
      turn = (turn + dt / life) % 1;
      return [0, 0.5].map(i => { const a = (was + i) % 1, b = (turn + i) % 1; return { weight: billowWeight(b), keep: b < a ? 0 : 1 }; });
    },
    clear() { turn = 0; },
  };
}
