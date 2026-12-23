/* ---------- phosphors ---------- */
// Flash and glow colours, fast and slow decay, the slow share and gains.
import { oklchLinear } from '../../../shared/stim.js';
import { type Vec3 } from '../types.ts';
export const lin = (c: Vec3) => oklchLinear(...c).map(x => Math.max(0, x));
// The tube bulges a little; the pointer maps through the same curve.
export const WARP = 0.045;
// Colour fringing grows with distance from the centre.
export const FRINGE = 0.011;
