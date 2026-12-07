// The card and the article, from the catalog kit.
// i shows the card; again, while the card stands, the article; again, it shuts.
import { makeCard, CARD_STYLES } from '../../../shared/catalog/card.js';
import { makeArticle } from '../../../shared/catalog/article.js';
import type { CardStyle } from '../../../shared/catalog/types.js';
import { CARD_ROWS, factOf, lightOf } from '../facts.ts';
import { lookbackMark } from './lookback.ts';

export { CARD_STYLES };
const isStyle = (v: string): v is CardStyle => CARD_STYLES.some(s => s[0] === v);

export function makeInfo(o: { stage: HTMLElement; style: () => string }) {
  // The look-back line on top of the card and the article.
  const figure = (id: string, S: number) => {
    const l = lightOf(id);
    return l ? lookbackMark(l.light, l.ago, S) : null;
  };
  const stage = o.stage;
  const card = makeCard({ stage, rows: CARD_ROWS, place: 'slash', compare: { glyph: 'Milky Way', name: 'Milky Way' }, compareRow: 'size', figure });
  const article = makeArticle({ stage, toy: 'Deep Field', place: 'slash', figure, base: new URL('../', import.meta.url).href, load: () => import('../articles.ts').then(m => m.TEXT) });
  const style = (): CardStyle => { const s = o.style(); return isStyle(s) ? s : 'intro'; };

  return {
    card, article,
    // Plays the object's own card; again: the i key opened it.
    show(id: string, again = false) {
      const f = factOf(id);
      article.close();
      if (f) card.show(f, style(), again);
    },
    press(id: string) {
      const f = factOf(id);
      if (!f) return;
      try {
        if (article.isOpen()) article.close();
        else if (card.isOpen()) { article.open(f); card.clear(); }
        else card.show(f, style(), true);
      } catch (err) {
        // A broken fact never blocks the keys; the card and the article shut.
        card.clear(); article.close();
        console.warn('Deep Field: info', err);
      }
    },
    clear() { card.clear(); article.close(); },
  };
}

export type Info = ReturnType<typeof makeInfo>;
