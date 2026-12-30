// The cloud deck's front: its knobs, and no renderer.
// clouddeck-tsl.ts draws it, on WebGPU and on three's WebGL2 backend.
import type { FxSpec } from './fx-spec.js';

const D = { cover: 0.3, base: 1.4, top: 3.6, dens: 9, pattern: 1, high: 0.3, sheet: 7 };

export const CLOUDDECK_FX = {
  id: 'clouddeck', group: 'Cloud deck', defaults: D,
  role: 'effect',
  takes: { cover: 'set({ cover })', time: 'move(time, travel)', cloudTravel: 'move(time, travel)', cloudLight: 'light({ dir, gain, night })' },
  partners: ['daytime', 'weather', 'sea'],
  neutral: { cover: 0, high: 0 },
  rows: [
    ['cover', 'Cloud cover', 0, 1, 0.01, D.cover, 'How much of the sky the low clouds fill: 0 is clear, 1 is overcast.'],
    ['base', 'Cloud base', 0.3, 4, 0.05, D.base, 'Height of the underside before any folds or wall cloud, in km.'],
    ['top', 'Cloud top', 0.8, 8, 0.05, D.top, 'The tallest a cloud can stand, in km. Scattered cloud reaches about half of it.'],
    ['dens', 'Density', 1, 30, 0.5, D.dens, 'Light lost per km of cloud. Low is thin and hazy, high is solid and white.'],
    ['pattern', 'Pattern', 0, 40, 1, D.pattern, 'Another stretch of the same sky.'],
    ['high', 'High cloud', 0, 1, 0.01, D.high, 'How much of the sky the thin high sheet fills. It turns red from below after sunset.'],
    ['sheet', 'High cloud height', 5, 12, 0.1, D.sheet, 'In km. A higher sheet keeps the sun longer after sunset.'],
  ],
  sections: [['Low cloud', ['cover', 'base', 'top', 'dens', 'pattern']], ['High cloud', ['high', 'sheet']]],
  parts: { cover: ['base', 'top', 'dens', 'pattern'], high: ['sheet'] },
  units: { cover: [100, ' %', 0], high: [100, ' %', 0], base: [1, ' km', 2], top: [1, ' km', 2], sheet: [1, ' km', 1], dens: [1, ' /km', 1] },
  // One file draws on both backends.
  backends: { webgl2: 'clouddeck-tsl.js', webgpu: 'clouddeck-tsl.js' },
} as const satisfies FxSpec;

/** The deck's own drift in m/s, for a host with no wind of its own. The clouds move this way. */
export const DECK_DRIFT = { low: { x: -12, z: -4 }, high: { x: -30, z: -11 } } as const;
/** How far the low cloud and the high sheet have come, in metres. */
export type DeckTravel = { readonly low: { readonly x: number; readonly z: number }; readonly high: { readonly x: number; readonly z: number } };

/** The deck's own drift after t seconds. */
export const deckTravel = (t: number): DeckTravel => ({ low: { x: DECK_DRIFT.low.x * t, z: DECK_DRIFT.low.z * t }, high: { x: DECK_DRIFT.high.x * t, z: DECK_DRIFT.high.z * t } });
/** Where the pattern stands under that drift, in km: x and z for the low cloud, then for the high sheet. The pattern slides against the drift. */
export const deckStand = (pattern: number, { low, high }: DeckTravel) => {
  const x = pattern * 13.7, z = pattern * -9.1;
  return [x - low.x / 1000, z - low.z / 1000, x - high.x / 1000, z - high.z / 1000] as const;
};
/** How far the drift moved between two moments, in seconds of the deck's own drift. */
export const deckStep = (a: DeckTravel, b: DeckTravel) => Math.hypot(a.low.x - b.low.x, a.low.z - b.low.z) / Math.hypot(DECK_DRIFT.low.x, DECK_DRIFT.low.z);

const unit = (x: number) => Math.min(1, Math.max(0, x));
/** The density a cell needs to hold cloud. It runs from 0.86, clear, to 0.34; near zero cover it clears the last cells. */
export const deckCut = (cover: number) => { const k = unit(cover); return 0.86 - 0.27 * k - 0.25 * k ** 4 + Math.max(0, 0.05 - k) * 6; };
/** The height the tallest cloud reaches, in km. Scattered cloud stays low; a full deck grows tall. */
export const deckTop = (cover: number, base: number, top: number) => base + (Math.max(top, base + 0.3) - base) * (0.45 + 0.55 * unit(cover));
/** The light left after an optical depth: one direct term, and two that stand for scattered light. */
export const deckLight = (od: number) => (Math.exp(-od) + 0.5 * Math.exp(-0.3 * od) + 0.16 * Math.exp(-0.1 * od)) / 1.66;

/** The deck's values by key. */
export type DeckValues = Record<keyof typeof D, number>;
