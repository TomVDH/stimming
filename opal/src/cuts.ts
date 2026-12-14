// Opal cuts: the stone's outline, as one or two domes on the tray.
// A cut is a union of ellipsoids: centre and semi-axes in tray units.
// Every dome stays above the colour layers, which reach up to z = 0.29.

export interface Lobe { c: [number, number]; ax: [number, number, number] }
export interface Cut { label: string; lobes: Lobe[] }

export const CUTS: Record<string, Cut> = {
  // The classic dome, as Opal turn first had it.
  cabochon: { label: 'Cabochon', lobes: [{ c: [0, 0], ax: [1.0, 0.72, 0.4] }] },
  // Longer and slimmer, a lower dome.
  oval: { label: 'Oval', lobes: [{ c: [0, 0], ax: [1.0, 0.54, 0.36] }] },
  // Two overlapping domes: a rounded pebble with a soft waist.
  freeform: { label: 'Freeform', lobes: [{ c: [-0.12, 0.04], ax: [0.84, 0.66, 0.38] }, { c: [0.2, -0.06], ax: [0.78, 0.56, 0.38] }] },
};
export const CUT_IDS = Object.keys(CUTS);

// The dome's height at a point: the highest lobe, or 0 outside the stone.
export function heightAt(cut: Cut, x: number, y: number): number {
  let h = 0;
  for (const L of cut.lobes) {
    const u = ((x - L.c[0]) / L.ax[0]) ** 2 + ((y - L.c[1]) / L.ax[1]) ** 2;
    if (u < 1) h = Math.max(h, L.ax[2] * Math.sqrt(1 - u));
  }
  return h;
}
// True when a point at height z lies inside the stone.
export const insideCut = (cut: Cut, x: number, y: number, z: number): boolean => z < heightAt(cut, x, y);

// The surface point and unit normal over a point: the highest lobe's.
export function surfaceAt(cut: Cut, x: number, y: number): { p: [number, number, number]; n: [number, number, number] } {
  let best = cut.lobes[0], bh = -1;
  for (const L of cut.lobes) {
    const u = ((x - L.c[0]) / L.ax[0]) ** 2 + ((y - L.c[1]) / L.ax[1]) ** 2;
    const h = u < 1 ? L.ax[2] * Math.sqrt(1 - u) : 0;
    if (h > bh) { bh = h; best = L; }
  }
  const dx = x - best.c[0], dy = y - best.c[1];
  const n: [number, number, number] = [dx / best.ax[0] ** 2, dy / best.ax[1] ** 2, bh / best.ax[2] ** 2];
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return { p: [x, y, Math.max(bh, 0)], n: [n[0] / l, n[1] / l, n[2] / l] };
}
