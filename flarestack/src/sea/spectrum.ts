// The sea state: JONSWAP wave systems, split over three cascades.
// The actual Flare Stack recipe lives in shared/ocean-flare.ts so FX Lab uses the same definition.
export { M, BITS, FLARE_CASCADES as CASCADES, SPIKE_CASCADES, seaAt, DRAWS, fillH0, spectrum, G } from '../../../shared/ocean-flare.js';
export type { System, Cascade } from '../../../shared/ocean-flare.js';
