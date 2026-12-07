// The glass tumbler: it takes the load stiff and still, then shatters.
// Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// r, rb: top and bottom radius. wall, base: glass thickness.
// at: crush depth where it shatters. peak: the load just before.
export const GLASS = { r: 0.3, rb: 0.25, h: 0.95, wall: 0.025, base: 0.12, at: 0.03, peak: 0.97 };

// The shard pile: its top, and the depth where the shards are fine and solid.
export const PILE = 0.05;
export const FINE = 0.014;

export const isShattered = (dmax: number) => dmax >= GLASS.at;

// Force against crush depth. A steep climb, a long hold near the peak,
// then nothing until the ram grinds the shards on the bed.
export function glassLoad(d: number, dmax = 0) {
  if (d <= 0) return 0;
  const { at, peak, h } = GLASS, knee = 0.4 * at;
  if (!isShattered(dmax) && d < at) return d < knee ? 0.86 * d / knee : 0.86 + (peak - 0.86) * (d - knee) / (at - knee);
  const x = (d - (h - PILE)) / (PILE - FINE);
  if (x <= 0) return 0;
  // The shards crunch: each one that breaks drops the load a little.
  if (x < 1) return 0.15 + 0.7 * x - 0.18 * (x * 5 % 1);
  return 0.85 + (d - (h - FINE)) / 0.003;
}
// Before it shatters the glass keeps no dent.
export const glassElastic = (dmax: number) => !isShattered(dmax);
