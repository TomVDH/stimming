// The transistor radio: the case splits, the shells fold,
// then the ram meets the battery and it shoots out.
// Units: scene units (1 is 100 mm).

// Tuning.
// w, h, d: the case. split: the shells pop apart.
// hit: the ram meets the battery. pop: the battery shoots out.
// peak: the load just before the pop.
// pile: the wreck after the pop. solid: the flat wreck.
export const RADIO = { w: 1.7, h: 1.0, d: 0.5, split: 0.025, hit: 0.46, pop: 0.5, peak: 0.88, pile: 0.36, solid: 0.12 };
// The 9 V battery stands in the back, right of the board.
export const BATT = { w: 0.265, h: 0.485, d: 0.175 };

export const isSplit = (dmax: number) => dmax >= RADIO.split;
export const isPopped = (dmax: number) => dmax >= RADIO.pop;

// Force against crush depth. The case flexes, splits, folds with creaks.
// The battery takes the load, then shoots out; the wreck crunches flat.
export function radioLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { h, split, hit, pop, peak, pile, solid } = RADIO;
  if (!isPopped(dmax) && d < pop) {
    if (!isSplit(dmax) && d < split) return 0.5 * d / split;
    // Thin plastic folds: each crease drops the load a little.
    if (d < hit) return 0.12 + 0.13 * (d - split) / (hit - split) - 0.04 * ((d - split) / 0.03 % 1);
    return 0.25 + (peak - 0.25) * Math.sqrt((d - hit) / (pop - hit));
  }
  const x = (d - (h - pile)) / (pile - solid);
  if (x <= 0) return 0;
  // The board, the speaker and the shells crunch in steps.
  if (x < 1) return 0.12 + 0.6 * x - 0.12 * (x * 5 % 1);
  return 0.8 + (d - (h - solid)) / 0.003;
}
// Before the split the case keeps no dent.
export const radioElastic = (dmax: number) => !isSplit(dmax);
