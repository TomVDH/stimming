// The storm comes and goes by itself: a lull, a slow roll in, the storm, a slow end. Pure: no scene, no clock.

/** The share of the storm that stays between two storms. 1 keeps the storm on all the time. */
export const SPELL = { calm: .35 };
/** Seconds, from the least to the most. No storm holds for less than 15. */
export const SPANS = { first: [20, 45], lull: [40, 120], rise: [18, 34], hold: [15, 75], end: [20, 40] } as const;

type Part = 'lull' | 'rise' | 'hold' | 'end';
const NEXT: Record<Part, Part> = { lull: 'rise', rise: 'hold', hold: 'end', end: 'lull' };
const smooth = (x: number) => x * x * x * (x * (6 * x - 15) + 10);

export function createSpells(random: () => number = Math.random) {
  const pick = ([a, b]: readonly [number, number]) => a + (b - a) * random();
  let part: Part = 'lull', left = pick(SPANS.first), span = left, force = 1;
  return {
    get part() { return part; },
    /** The storm is in at once, for this many seconds. Then it ends as the others do. */
    strike(secs: number) { part = 'hold'; left = span = secs; force = 1; },
    /** Goes to the next part at once. */
    next() { left = 0; },
    /** The storm now. full is the Storm row: the strongest that a storm gets. */
    step(dt: number, full: number): number {
      left -= dt;
      if (left <= 0) {
        part = NEXT[part];
        left = span = pick(SPANS[part]);
        // No two storms have the same strength.
        if (part === 'rise') force = .85 + .15 * random();
      }
      const at = 1 - left / span, share = part === 'lull' ? 0 : part === 'hold' ? 1 : smooth(part === 'rise' ? at : 1 - at);
      return full * (SPELL.calm + Math.max(0, force - SPELL.calm) * share);
    },
  };
}
