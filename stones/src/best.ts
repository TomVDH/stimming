// The most skips in one throw, kept per browser.
import { TOY } from './setup.ts';

const KEY = `stimming.${TOY}.best`;
let best = (() => { try { return Math.max(0, +(localStorage.getItem(KEY) ?? '') || 0); } catch { return 0; } })();

/** Counts a throw. record is true when it beats an older best. */
export function countBest(n: number) {
  const record = best > 0 && n > best;
  if (n > best) {
    best = n;
    try { localStorage.setItem(KEY, String(best)); } catch { /* storage is optional */ }
  }
  return { best, record };
}
