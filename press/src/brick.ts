// The brick: it stands on edge, takes a big load, cracks, then crumbles.
// Chunks fall away; the ram grinds the rest to rubble.
// Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// w, h, d: brick size. crack, crumble: crush depths where it fails.
// pile: the loose chunk pile. rubble: the ground layer, solid.
export const BRICK = { w: 2.15, h: 1.02, d: 0.65, crack: 0.015, crumble: 0.045, pile: 0.42, rubble: 0.07 };

export const isCracked = (dmax: number) => dmax >= BRICK.crack;
export const isCrumbled = (dmax: number) => dmax >= BRICK.crumble;

// Force against crush depth. A steep climb to the crack, a drop,
// a second climb to the crumble, then a crunch through the pile.
export function brickLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { h, crack, crumble, pile, rubble } = BRICK;
  if (!isCrumbled(dmax) && d < crumble) {
    if (!isCracked(dmax) && d < crack) return 0.9 * d / crack;
    return 0.55 + 0.3 * (d - crack) / (crumble - crack);
  }
  const x = (d - (h - pile)) / (pile - rubble);
  if (x <= 0) return 0;
  // Each chunk the ram breaks drops the load a little.
  if (x < 1) return 0.2 + 0.5 * x - 0.22 * (x * 7 % 1);
  return 0.85 + (d - (h - rubble)) / 0.003;
}
// Before the crack the brick keeps no dent.
export const brickElastic = (dmax: number) => !isCracked(dmax);
