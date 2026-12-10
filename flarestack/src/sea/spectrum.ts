// The sea state: JONSWAP wave systems, split over three cascades.
// The actual Flare Stack recipe lives in shared/ocean-recipe.ts so FX Lab uses the same definition.
export { M, BITS, SEA_CASCADES as CASCADES, SPIKE_CASCADES, seaAt, DRAWS, fillH0, spectrum, G } from '../../../shared/ocean-recipe.js';
export type { System, Cascade } from '../../../shared/ocean-recipe.js';
