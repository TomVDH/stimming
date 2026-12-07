// The clock text and the best times. No three.js, no DOM.

// Seconds as 12.4, or as 1:02.4 from a minute up.
export function clock(s: number): string {
  const tenths = Math.floor(Math.max(0, s) * 10);
  const m = Math.floor(tenths / 600), rest = (tenths % 600) / 10;
  return m ? `${m}:${rest.toFixed(1).padStart(4, '0')}` : rest.toFixed(1);
}
export const beats = (t: number, best: number | null) => best === null || t < best;
// A stored value that is no positive number counts as none.
export function parseBest(raw: string | null): number | null {
  const v = Number(raw);
  return raw !== null && Number.isFinite(v) && v > 0 ? v : null;
}
