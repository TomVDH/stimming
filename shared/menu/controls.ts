export const SHOWCASE_IDS = [
  'morpher', 'pop', 'fidget', 'domino', 'pins', 'galaxy',
  'prism', 'kaleido', 'glass', 'chladni', 'pendulum', 'pool',
  'scope', 'fire', 'rain', 'bubbles', 'eyes', 'window',
  'fireworks', 'trainride', 'cauldron', 'windtunnel', 'starchart', 'whiteout',
];

interface DayStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const REROLL_KEY = 'stimming.reroll.day';

export function localDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createRerollLimiter(storage: DayStorage | null, unlimited = false, now = () => new Date()) {
  const available = () => {
    if (unlimited) return true;
    try { return storage?.getItem(REROLL_KEY) !== localDay(now()); }
    catch { return true; }
  };
  return {
    available,
    consume() {
      if (!available()) return false;
      if (!unlimited) {
        try { storage?.setItem(REROLL_KEY, localDay(now())); }
        catch { }
      }
      return true;
    },
  };
}
