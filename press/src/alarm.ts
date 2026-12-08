// The twin-bell alarm clock: the bells crumple, the drum goes oval,
// the face glass pops, then the works burst out.
// Units: scene units (1 is 100 mm).

// Tuning.
// r, depth, legs: the drum and the feet under it. h: the top of the bells.
// dent: the bells first give. drum: the ram meets the drum, the bells flat.
// pop: drum squash where the face glass pops. works: the ram meets the works.
// spill: the gears burst out. pile: the wreck after. solid: the flat wreck.
export const ALARM = { r: 0.46, depth: 0.36, legs: 0.1, h: 1.25, dent: 0.01, drum: 0.2, pop: 0.05, works: 0.42, spill: 0.47, pile: 0.52, solid: 0.25 };

// Drum squash: how far the drum top has dropped at crush depth d.
export const squashOf = (d: number) => Math.max(0, d - ALARM.drum);
export const isPopped = (dmax: number) => squashOf(dmax) >= ALARM.pop;
export const isSpilled = (dmax: number) => squashOf(dmax) >= ALARM.spill;

// Force against crush depth. Soft bells, a stiff drum ring to the pop,
// a slow oval squash, the works, the spill, then the stack crunch.
export function alarmLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { h, dent, drum, pop, works, spill, pile, solid } = ALARM;
  if (!isSpilled(dmax) && squashOf(d) < spill) {
    if (dmax < dent && d < dent) return 0.3 * d / dent;
    // The bell domes buckle in small steps.
    if (d < drum) return 0.12 + 0.18 * d / drum - 0.05 * (d / 0.04 % 1);
    const s = squashOf(d);
    if (!isPopped(dmax) && s < pop) return 0.3 + 0.38 * s / pop;
    if (s < works) return 0.32 + 0.1 * (s - pop) / (works - pop) - 0.04 * ((s - pop) / 0.05 % 1);
    return 0.42 + 0.45 * (s - works) / (spill - works);
  }
  const x = (d - (h - pile)) / (pile - solid);
  if (x <= 0) return 0;
  if (x < 1) return 0.15 + 0.65 * x - 0.1 * (x * 4 % 1);
  return 0.8 + (d - (h - solid)) / 0.003;
}
// Before the bells dent the clock keeps no dent.
export const alarmElastic = (dmax: number) => dmax < ALARM.dent;
