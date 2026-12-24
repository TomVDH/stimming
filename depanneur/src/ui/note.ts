// The article: the shop on the left, the text over the dark street on the right.
import { reduced } from '../../../shared/stim.js';
import { makeArticle } from '../../../shared/catalog/article.js';
import { ARTICLES } from '../article.ts';

/** The words of the line in the ? sheet. */
export const READ = 'Read the article';
/** Two presses of I within this many milliseconds open the article. */
const TWICE = 500;
/** Pixels that each key scrolls the text. */
const SCROLL: Record<string, number> = { ArrowUp: -60, ArrowDown: 60, PageUp: -300, PageDown: 300, Home: -1e5, End: 1e5 };
const TYPING = 'input, select, textarea, [role="dialog"], [role="radiogroup"], [role="slider"]';

/** ready: false keeps it shut. frame: called with true as it opens, with false as it closes. */
export function createNote(stage: HTMLElement, ready: () => boolean, frame: (on: boolean) => void) {
  const article = makeArticle({ stage, toy: 'Dépanneur', base: new URL('./', location.href).href, load: async () => ({ ARTICLES }) });
  let on = false, pressed = -Infinity;
  article.setView('wide');
  const open = () => {
    if (on || !ready()) return;
    on = true;
    frame(true);
    article.open({ id: 'depanneur', name: 'Dépanneur', type: '', place: null, latin: null, rows: [], wiki: null, colour: null, compare: null });
  };
  /** back: the view returns to where it was. */
  const close = (back = true) => {
    if (!on) return;
    on = false;
    article.close();
    pressed = -Infinity;
    if (back) frame(false);
  };
  stage.addEventListener('click', e => { if ((e.target as Element).closest?.('.a-hint')) close(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.repeat && !SCROLL[e.key]) || (e.target as Element).closest?.(TYPING)) return;
    if (on && e.key === 'Escape') { close(); return; }
    if (on && SCROLL[e.key]) {
      // The shovel and the camera do not take these keys.
      e.preventDefault();
      e.stopImmediatePropagation();
      stage.querySelector('.cat-art .a-body')?.scrollBy({ top: SCROLL[e.key], behavior: reduced() ? 'auto' : 'smooth' });
      return;
    }
    if (e.key.toLowerCase() !== 'i') return;
    if (on) close();
    else if (e.timeStamp - pressed < TWICE) open();
    else pressed = e.timeStamp;
  }, { capture: true });
  // The line in the ? sheet opens it too: a phone has no I key.
  for (const row of document.querySelectorAll<HTMLElement>('.sg-how-row')) {
    if (row.lastElementChild?.textContent !== READ) continue;
    row.classList.add('note-row');
    row.setAttribute('role', 'button');
    row.tabIndex = 0;
    const go = () => { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); open(); };
    row.addEventListener('click', go);
    row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  }
  return { get on() { return on; }, open, close };
}
