// The CRT television: the case cracks and caves, then the tube implodes.
// The ram drops through and crushes the wreck flat.
// Units: scene units (1 is 100 mm).

// Tuning.
// S: the scale of the TV tree classic set.
// crack: the case top cracks. cave: the top meets the tube. implode: the tube fails.
// peak: the load just before the tube fails.
// pile: the wreck under the fallen ram. solid: the flat wreck.
export const CRT = { S: 3.2, crack: 0.03, cave: 0.075, implode: 0.1, peak: 0.96, pile: 0.5, solid: 0.15 };
// The case: the TV tree classic set sizes at scale S.
export const CASE = { w: 0.44 * CRT.S, h: 0.34 * CRT.S, d: 0.3 * CRT.S };

export const isCracked = (dmax: number) => dmax >= CRT.crack;
export const isImploded = (dmax: number) => dmax >= CRT.implode;

// Force against crush depth. The case flexes stiff, cracks, caves in steps.
// The tube holds near the peak, then fails: the ram falls to the wreck.
export function crtLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { crack, cave, implode, peak, pile, solid } = CRT, h = CASE.h;
  if (!isImploded(dmax) && d < implode) {
    if (!isCracked(dmax) && d < crack) return 0.45 * d / crack;
    // The plastic creaks: each small step drops the load a little.
    if (d < cave) return 0.2 + 0.1 * (d - crack) / (cave - crack) - 0.05 * ((d - crack) / 0.012 % 1);
    return 0.3 + (peak - 0.3) * Math.sqrt((d - cave) / (implode - cave));
  }
  const x = (d - (h - pile)) / (pile - solid);
  if (x <= 0) return 0;
  // The chassis and the glass crunch in steps.
  if (x < 1) return 0.15 + 0.65 * x - 0.15 * (x * 6 % 1);
  return 0.8 + (d - (h - solid)) / 0.003;
}
// Before the crack the case keeps no dent.
export const crtElastic = (dmax: number) => !isCracked(dmax);
