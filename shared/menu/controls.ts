export const SHOWCASE_IDS = [
  'morpher', 'pop', 'fidget', 'domino', 'pins', 'galaxy',
  'prism', 'kaleido', 'glass', 'chladni', 'pendulum', 'pool',
  'scope', 'fire', 'rain', 'bubbles', 'eyes', 'window',
  'fireworks', 'trainride', 'cauldron', 'windtunnel', 'starchart', 'whiteout',
  'sonder',
];

// The Out there trio shares one deal, 60% of the time (Tom, 2026-12-07).
// The offer runs two weeks: it stops at the start of SPACE_TRIO_UNTIL.
export const SPACE_TRIO_IDS = ['starchart', 'planetarium', 'deepfield'];
export const SPACE_TRIO_UNTIL = '2026-12-21';
export const SPACE_TRIO_CHANCE = 0.6;

export function spaceTrioOpen(now: Date): boolean {
  return localDay(now) < SPACE_TRIO_UNTIL;
}

export function spaceTrioDue(now: Date, roll: number): boolean {
  return spaceTrioOpen(now) && roll < SPACE_TRIO_CHANCE;
}

// Until this day every toy deals alike: no rares, no tiers, no trio (Tom, 2026-12-15).
export const EVEN_DEAL_UNTIL = '2027-01-01';

export function evenDeal(now: Date): boolean {
  return localDay(now) < EVEN_DEAL_UNTIL;
}

interface DayStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// The store holds the day and its count: "2026-12-15 3".
const REROLL_KEY = 'stimming.reroll.day';
export const REROLLS_PER_DAY = 5;

export function localDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createRerollLimiter(storage: DayStorage | null, unlimited = false, now = () => new Date()) {
  const used = () => {
    try {
      const [day, count] = (storage?.getItem(REROLL_KEY) ?? '').split(' ');
      // A bare date comes from the one-a-day rule: one used.
      return day === localDay(now()) ? Number(count ?? 1) || 0 : 0;
    }
    catch { return 0; }
  };
  const available = () => unlimited || used() < REROLLS_PER_DAY;
  return {
    available,
    consume() {
      if (!available()) return false;
      if (!unlimited) {
        try { storage?.setItem(REROLL_KEY, `${localDay(now())} ${used() + 1}`); }
        catch { }
      }
      return true;
    },
  };
}
