// Load order: play/tally runs first.
import './tally.ts';
import { reduced } from '../../../shared/stim.js';
import { stageEl } from '../setup.ts';
import { CARDS } from '../keeper/cards.ts';
import { stepAt } from '../keeper/steps.ts';
import type { StepId } from '../keeper/steps.ts';
import type { YearState } from '../keeper/year.ts';

// The field-guide card: bottom left, above the bar, in the tally card's style.
// It shows the step's name and facts, and fades over to the next step's card.
const card = document.createElement('div');
card.className = 'sr-guide';
card.setAttribute('role', 'note');
const style = document.createElement('style');
style.textContent = `
.sr-guide { position: absolute; left: 12px; bottom: 76px; z-index: 2; pointer-events: none; max-width: min(27em, calc(100% - 24px));
  font: 500 11px/1.55 var(--slab); color: var(--fg); background: var(--glass); box-shadow: var(--shadow); padding: 9px 11px;
  opacity: 0; transition: opacity 0.9s ease; }
.sr-guide.is-on { opacity: 1; }
.sr-guide h2 { margin: 0 0 4px; font: inherit; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
.sr-guide p { margin: 0; }
.sr-guide p + p { margin-top: 2px; }
@media (prefers-reduced-motion: reduce) { .sr-guide { transition: none; } }`;
document.head.append(style);
stageEl.append(card);

function fill(id: StepId): void {
  const c = CARDS[id];
  const h = document.createElement('h2');
  h.textContent = c.title;
  card.replaceChildren(h, ...c.facts.map(f => { const p = document.createElement('p'); p.textContent = f; return p; }));
}

let shown: StepId | null = null;
let swap = 0;
// Called each frame with the year; a new step fades the card out, swaps it, fades it in.
export function stepGuide(s: YearState): void {
  const id = stepAt(s).id;
  if (id === shown) return;
  shown = id;
  window.clearTimeout(swap);
  if (reduced() || !card.classList.contains('is-on')) { fill(id); card.classList.add('is-on'); return; }
  card.classList.remove('is-on');
  swap = window.setTimeout(() => { fill(id); card.classList.add('is-on'); }, 900);
}
