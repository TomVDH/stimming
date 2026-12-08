// The keyboard: the tilt feet snap, the keys bottom out, the caps pop
// off and scatter, then the case cracks in two and the board bends.
// Units: scene units (1 is 100 mm).

// Tuning.
// w, d: the case in plan. base: the case height. gap: cap bottom over the case.
// cap: the cap height. tilt: the back lift on the feet. h: the back cap tops.
// feet: the feet snap. travel: key travel. popEnd: the last cap pops.
// works: the ram meets the switches. crack: the case cracks. solid: the flat wreck.
export const KEYS = { w: 2.2, d: 0.84, base: 0.15, gap: 0.05, cap: 0.12, tilt: 0.08, h: 0.4, feet: 0.03, travel: 0.04, popEnd: 0.17, works: 0.21, crack: 0.26, solid: 0.07 };
// The keys bottom out here, and the first caps pop.
export const BOTTOM = KEYS.tilt + KEYS.travel;

export const isSnapped = (dmax: number) => dmax >= KEYS.feet;
export const isCracked = (dmax: number) => dmax >= KEYS.crack;

// Force against crush depth. The feet bend and snap, the board drops,
// the key springs, the caps pop one by one, the switches, the case, the crack.
export function keysLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { h, feet, tilt, travel, popEnd, works, crack, solid } = KEYS;
  if (!isSnapped(dmax) && d < feet) return 0.32 * d / feet;
  if (d < tilt) return 0;
  if (d < BOTTOM) return 0.05 + 0.08 * (d - tilt) / travel;
  if (!isCracked(dmax) && d < crack) {
    // Each cap that pops drops the load a little.
    if (d < popEnd) return 0.16 + 0.22 * (d - BOTTOM) / (popEnd - BOTTOM) + 0.09 * ((d - BOTTOM) / 0.01 % 1);
    if (d < works) return 0.2 + 0.08 * (d - popEnd) / (works - popEnd);
    return 0.3 + 0.55 * (d - works) / (crack - works);
  }
  const x = Math.max(0, (d - crack) / (h - solid - crack));
  if (x < 1) return 0.1 + 0.62 * x + 0.08 * (x * 5 % 1);
  return 0.8 + (d - (h - solid)) / 0.003;
}
// Before the feet snap the board keeps no set.
export const keysElastic = (dmax: number) => !isSnapped(dmax);
