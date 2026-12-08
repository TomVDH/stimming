// The smartphone: it stands on end in a jig and buckles.
// The glass cracks, then the frame kinks and folds in half.
// Units: scene units (1 is 100 mm).

// Tuning.
// w, h, t: the phone. jig: the slot that holds its foot.
// buckle: the phone starts to bow. crack: the glass cracks. kink: the frame folds.
// peak: the load at the buckle. stack: the folded halves meet. solid: the flat wreck.
export const PHONE = { w: 0.715, h: 1.46, t: 0.078, jig: 0.14, buckle: 0.012, crack: 0.025, kink: 0.06, peak: 0.6, stack: 0.38, solid: 0.31 };

export const isBuckled = (dmax: number) => dmax >= PHONE.buckle;
export const isCracked = (dmax: number) => dmax >= PHONE.crack;
export const isKinked = (dmax: number) => dmax >= PHONE.kink;

// Force against crush depth. A stiff climb, a slow sag as it bows,
// a drop at the crack, a big drop at the kink, then the stack crunch.
export function phoneLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { h, buckle, crack, kink, peak, stack, solid } = PHONE;
  if (!isKinked(dmax) && d < kink) {
    if (!isBuckled(dmax) && d < buckle) return peak * d / buckle;
    const f = peak - 0.1 * (d - buckle) / (kink - buckle);
    return isCracked(Math.max(d, dmax)) ? f - 0.06 : f;
  }
  // The hinge gives less and less as the fold opens.
  const fold = 0.2 * Math.max(0, 1 - (d - kink) / 0.2);
  const x = (d - (h - stack)) / (stack - solid);
  if (x <= 0) return fold;
  if (x < 1) return 0.15 + 0.65 * x - 0.1 * (x * 4 % 1);
  return 0.8 + (d - (h - solid)) / 0.003;
}
// Before the buckle the phone keeps no dent.
export const phoneElastic = (dmax: number) => !isBuckled(dmax);
