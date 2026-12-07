// The card, the article and the time clock, from the catalog kit.
// i shows the card in any view; again, while the card stands, the article; again, it shuts.
import { makeCard, CARD_STYLES } from '../../../shared/catalog/card-v1.js';
import { makeArticle } from '../../../shared/catalog/article-v1.js';
import { makeClock, type ClockState } from '../../../shared/catalog/clock.js';
import type { CardStyle } from '../../../shared/catalog/types.js';
import { TOY, stage } from '../setup.ts';
import { CARD_ROWS, FACTS, type BodyKey } from '../facts.ts';
import { WORLDS, isWorld } from '../world/bodies.ts';
import { worldOrbit, moonOrbit } from './orbit.ts';
import { orbitsOf } from '../world/moons.ts';
import { farOrbit } from './farorbit.ts';
import { starOf } from '../world/far.ts';

export { CARD_STYLES };
const isStyle = (v: string): v is CardStyle => CARD_STYLES.some(s => s[0] === v);

export function makeInfo(o: { style: () => string; cover: () => { top: number; bottom: number } }) {
  const frame = (stage.closest('.stim-frame') || stage.parentElement) as HTMLElement;
  const card = makeCard({
    stage, rows: CARD_ROWS, place: 'slash',
    compare: { glyph: '⊕', name: 'Earth' },
    figure: id => {
      // A far world shows its own star and orbit.
      const star = isWorld(id) ? starOf(id) : null;
      if (star && isWorld(id)) return farOrbit(star, WORLDS[id].au, WORLDS[id].colour);
      // A moon past the Moon shows its world's moons, this one lit.
      const orb = isWorld(id) ? orbitsOf(id) : null;
      if (orb && isWorld(id)) return moonOrbit(orb.km, orb.lit, WORLDS[id].colour);
      // The Moon is a world too, so its check comes first.
      return id === 'moon' ? moonOrbit([384400], 0, FACTS.moon.colour ?? '#fff') : isWorld(id) ? worldOrbit(WORLDS[id].au, WORLDS[id].colour) : null;
    },
  });
  const article = makeArticle({ stage, toy: 'Planetarium', place: 'slash', base: new URL('../', import.meta.url).href, load: () => import('../articles.ts').then(m => m.TEXT) });
  const clock = makeClock({ frame, cover: o.cover });
  const style = (): CardStyle => { const s = o.style(); return isStyle(s) ? s : 'intro'; };

  return {
    card, article, clock,
    // Plays the body's own card; again: the i key opened it.
    show(id: BodyKey, again = false) { article.close(); card.show(FACTS[id], style(), again); },
    press(id: BodyKey) {
      try {
        if (article.isOpen()) article.close();
        else if (card.isOpen()) { article.open(FACTS[id]); card.clear(); }
        else card.show(FACTS[id], style(), true);
      } catch (err) {
        // A broken fact never blocks the keys; the card and the article shut.
        card.clear(); article.close();
        console.warn(`${TOY}: info`, err);
      }
    },
    clear() { card.clear(); article.close(); },
    clockShow(id: string, c: ClockState) { clock.show(id, c); },
  };
}

export type Info = ReturnType<typeof makeInfo>;
