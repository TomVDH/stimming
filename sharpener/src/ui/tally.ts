// The length in hand, the longest curl, and what ended the last one.
import { stage, TOY } from '../setup.ts';

const BEST_KEY = `stimming.${TOY}.best`;
// The longest curl in cm; storage is optional.
let best = (() => { try { return Math.max(0, +(localStorage.getItem(BEST_KEY) ?? '') || 0); } catch { return 0; } })();
let saved = best;
// The best before this curl, to mark a new one.
let mark = best;

function el(name: string, into: HTMLElement) {
  const d = document.createElement('div');
  d.className = name;
  into.append(d);
  return d;
}
const box = el('tally', stage);
const now = el('tally-now', box);
const top = el('tally-best', box);
const end = el('tally-end', box);
end.setAttribute('role', 'status');

const cmText = (cm: number) => `${Math.floor(cm)} cm`;
function showBest() { top.textContent = best >= 1 ? `Best ${cmText(best)}` : ''; }
showBest();

// near runs 0 to 1 as the curl closes on a break.
export function showLength(cm: number, near: number) {
  now.textContent = cm >= 1 ? cmText(cm) : '';
  now.classList.toggle('near', near > 0.2);
  now.classList.toggle('record', mark >= 1 && cm > mark);
  if (cm > best) { best = cm; showBest(); }
}

// A curl comes off: broken, or whole at a sharp point.
export function ended(cm: number, why: 'broke' | 'sharp') {
  if (cm > best) { best = cm; showBest(); }
  end.textContent = `${why === 'broke' ? 'Broke at' : 'Whole'} ${cmText(cm)}`;
  end.className = `tally-end ${why}`;
  // A reflow restarts the fade.
  void end.offsetWidth;
  end.classList.add('show');
  keep();
}

// Saves the best, and starts the next curl's record from it.
export function keep() {
  mark = best;
  if (best === saved) return;
  saved = best;
  try { localStorage.setItem(BEST_KEY, String(Math.round(best * 10) / 10)); } catch { /* storage is optional */ }
}
export function clearTally() {
  keep();
  showLength(0, 0);
  end.className = 'tally-end';
  end.textContent = '';
}
addEventListener('pagehide', keep);
