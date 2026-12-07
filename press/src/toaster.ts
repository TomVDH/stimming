// The toaster: the chrome shell buckles and dents, the lever snaps,
// then the frame inside gives and the crumb tray shoots out.
// Units: scene units (1 is 100 mm).

// Tuning.
// w, h, d: the toaster on its feet. feet: the rubber feet.
// buckle: the shell starts to fold. snap: the lever breaks off.
// shoot: the frame gives and the tray shoots out. peak: the load just before.
// pile: the wreck after. solid: the flat wreck.
export const TOAST = { w: 1.7, h: 1.25, d: 0.95, feet: 0.03, buckle: 0.015, snap: 0.3, shoot: 0.62, peak: 0.74, pile: 0.5, solid: 0.2 };

export const isBuckled = (dmax: number) => dmax >= TOAST.buckle;
export const isSnapped = (dmax: number) => dmax >= TOAST.snap;
export const isShot = (dmax: number) => dmax >= TOAST.shoot;

// Force against crush depth. A stiff shell, folds with creaks,
// the frame climbs to the peak, then gives; the wreck crunches flat.
export function toastLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { h, buckle, shoot, peak, pile, solid } = TOAST;
  if (!isShot(dmax) && d < shoot) {
    if (!isBuckled(dmax) && d < buckle) return 0.45 * d / buckle;
    // Sheet metal folds: each crease drops the load a little.
    const fold = 0.22 + 0.15 * (d - buckle) / (shoot - buckle) - 0.06 * ((d - buckle) / 0.05 % 1);
    // The frame inside takes the load near the end.
    const frame = Math.max(0, d - (shoot - 0.08)) / 0.08;
    return fold + frame * (peak - 0.37);
  }
  const x = (d - (h - pile)) / (pile - solid);
  if (x <= 0) return 0;
  if (x < 1) return 0.15 + 0.65 * x - 0.1 * (x * 4 % 1);
  return 0.8 + (d - (h - solid)) / 0.003;
}
// Before the buckle the shell keeps no dent.
export const toastElastic = (dmax: number) => !isBuckled(dmax);
