// How full a new garage is: from empty to full, never the same twice in a row.
const LEVELS = [0, 0.2, 0.5, 0.8, 1];
let last = -1;
/** The share of the pallets that get a car. ?full= sets it for the first garage of a page. */
export function fullness(): number {
  const asked = last < 0 ? new URLSearchParams(location.search).get('full') : null;
  const open = LEVELS.map((_, i) => i).filter(i => i !== last);
  last = open[Math.floor(Math.random() * open.length)];
  if (asked !== null && asked !== '' && Number(asked) >= 0) return Math.min(1, Number(asked));
  // No two half-full garages are quite the same.
  return LEVELS[last] % 1 ? LEVELS[last] + 0.16 * (Math.random() - 0.5) : LEVELS[last];
}
