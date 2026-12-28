// What both sides of the Vehicles card share: the drive, the first paint and the indicators.
import { CAR_PAINTS } from '../shared/vehicles/sizes.js';

// A pull-away and a stop: the seconds of each part, then its push in m/s2.
export const DRIVE = [[2.5, 3], [1.5, 0], [1.5, -5], [2, 0]], LOOP = DRIVE.reduce((sum, [t]) => sum + t, 0);
/** The push at a time in the drive. */
export const push = t => { for (const [long, a] of DRIVE) { if (t < long) return a; t -= long; } return 0; };
// The card's first paint.
export const FIRST = CAR_PAINTS.findIndex(p => p.id === 'darkred');
// The Indicators chips, in their order.
export const SIGNALS = ['off', 'left', 'right', 'both'];
