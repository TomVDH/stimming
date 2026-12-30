// The card, the article and the turn clock, from the catalog kit.
// i shows the card; again, while the card stands, the article; again, it shuts.
import { makeCard, CARD_STYLES } from '../../../shared/catalog/card.js';
import { makeArticle } from '../../../shared/catalog/article.js';
import { makeClock } from '../../../shared/catalog/clock.js';
import type { CardStyle } from '../../../shared/catalog/types.js';
import { CARD_ROWS, factOf, isShort, lightOf } from '../facts.ts';
import { lookbackMark } from './lookback.ts';
import { hasDrawing, drawing } from '../drawings.ts';

export { CARD_STYLES };
const isStyle = (v: string): v is CardStyle => CARD_STYLES.some(s => s[0] === v);

const NS = 'http://www.w3.org/2000/svg';
// The Milky Way's spiral mark for the size chart.
// K: the Milky Way's tray glyph in ui/bar.ts, with a heavier line.
function spiral() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 12c0-2 2.6-3 4.3-1.6 2.3 1.9 1 6-2.3 7.1-4.6 1.6-8.6-2.3-7.6-6.6C7.5 6 13.6 3.6 18 6.4"/><path d="M12 12c0 2-2.6 3-4.3 1.6-2.3-1.9-1-6 2.3-7.1 4.6-1.6 8.6 2.3 7.6 6.6C16.5 18 10.4 20.4 6 17.6"/></g><circle cx="12" cy="12" r="1.8" fill="currentColor"/>';
  return svg;
}

export function makeInfo(o: { stage: HTMLElement; style: () => string; shade: () => boolean }) {
  // The look-back line on top of the card and the article.
  const figure = (id: string, S: number) => {
    const l = lightOf(id);
    return l ? lookbackMark(l.light, l.ago, S) : null;
  };
  // A test (Tom, 2026-12-08: "the black white brut icon will make an appearance on top of the article card view -- as a test";
  // "add star chart icons too -- deep field as well"): the article shows the object's brut drawing in black and white beside its mark.
  const artFigure = (id: string, S: number) => {
    const mark = figure(id, S);
    if (!hasDrawing(id)) return mark;
    const row = document.createElement('div');
    row.className = 'df-art-top';
    row.style.cssText = 'display: flex; gap: 12px; align-items: center;';
    row.innerHTML = drawing(id, S, 'df-art-icon', true).replace('<svg ', `<svg width="${S}" height="${S}" `);
    if (mark) row.append(mark);
    return row;
  };
  const stage = o.stage;
  const card = makeCard({ stage, rows: CARD_ROWS, place: 'slash', compare: { glyph: spiral, name: 'Milky Way' }, compareRow: 'size', figure, shade: o.shade });
  const article = makeArticle({ stage, toy: 'Deep Field', place: 'slash', figure: artFigure, shade: o.shade, base: new URL('../', import.meta.url).href, load: () => import('../articles.ts').then(m => m.TEXT) });
  const style = (): CardStyle => { const s = o.style(); return isStyle(s) ? s : 'intro'; };

  // The turn clock, as the sisters'.
  const clock = makeClock({ frame: (stage.closest('.stim-frame') || stage.parentElement) as HTMLElement, cover: () => ({ top: 0, bottom: 0 }) });
  return {
    card, article, clock,
    // Plays the object's own card; again: the i key opened it.
    show(id: string, again = false) {
      const f = factOf(id);
      article.close();
      // A short card has no article, so its i hint stays off.
      stage.classList.toggle('df-short', isShort(id));
      if (f) card.show(f, style(), again);
    },
    press(id: string) {
      const f = factOf(id);
      if (!f) return;
      try {
        stage.classList.toggle('df-short', isShort(id));
        if (article.isOpen()) article.close();
        else if (card.isOpen()) { if (isShort(id)) card.fade(); else { article.open(f); card.clear(); } }
        else card.show(f, style(), true);
      } catch (err) {
        // A broken fact never blocks the keys; the card and the article shut.
        card.clear(); article.close();
        console.warn('Deep Field: info', err);
      }
    },
    clear() { card.clear(); article.close(); clock.hide(); },
  };
}

export type Info = ReturnType<typeof makeInfo>;
