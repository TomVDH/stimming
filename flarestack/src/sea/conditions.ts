// Flare stack's weather state: one storm, fog, wind and clock for the sea, the rain, the flames, the smoke and the clouds.
import { makeConditions, openSea } from '../../../shared/conditions.js';
import type { Air } from '../../../shared/conditions.js';
import { TUNE } from '../tune.ts';

/** The low clouds run a third faster than the wind on the sea. Dev's Cloud speed scales them. */
export const flareConditions = (storm: number, fog = 0) => makeConditions<Air>({ storm, fog, mean: openSea, aloft: mean => 1.35 * mean * TUNE.cloudSpeed });

// skCloudsN() slides its flat sheet along (0.012, 0.004) a second, in sheets of 1.2 for each height of the cloud base.
const SHEET = Math.hypot(0.012, 0.004) / 1.2;
/** The clock that takes the mirror's flat sheet down the wind with the volume; base is the clouds' height in metres. */
export function sheetClock({ travel: { low }, direction }: Pick<ReturnType<typeof flareConditions>, 'travel' | 'direction'>, base: number) {
  return -(low.x * direction.x + low.z * direction.z) / (SHEET * base);
}
