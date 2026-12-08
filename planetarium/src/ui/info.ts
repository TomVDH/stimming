// The card, the article and the time clock, from the catalog kit.
// i shows the card in any view; again, while the card stands, the article; again, it shuts.
import { makeCard, CARD_STYLES, type CardOptions } from '../../../shared/catalog/card.js';
import { makeArticle } from '../../../shared/catalog/article.js';
import { makeClock, type ClockState } from '../../../shared/catalog/clock.js';
import type { CardStyle, FigureMark } from '../../../shared/catalog/types.js';
import { TOY, stage } from '../setup.ts';
import { CARD_ROWS, FACTS, type BodyKey } from '../facts.ts';
import { WORLDS, isWorld } from '../world/bodies.ts';
import { orbitsOf } from '../world/moons.ts';
import { starCss } from './farorbit.ts';
import { farRuler, moonRuler, worldRuler } from './ruler.ts';
import { symbolOf } from './symbols.ts';
import { starOf } from '../world/far.ts';

export { CARD_STYLES };
const isStyle = (v: string): v is CardStyle => CARD_STYLES.some(s => s[0] === v);

// The orbit mark for a body: a far world's star, a moon's world, or the planets round the Sun.
function orbitOf(id: string): FigureMark | null {
  // A far world shows its own star and orbit.
  const star = isWorld(id) ? starOf(id) : null;
  if (star && isWorld(id)) return farRuler(WORLDS[id].au, WORLDS[id].colour, starCss(star));
  // A moon past the Moon stands among its world's moons, the world at the centre.
  const orb = isWorld(id) ? orbitsOf(id) : null;
  const parent = isWorld(id) ? WORLDS[id].parent : undefined;
  if (orb && isWorld(id)) return moonRuler(orb.km, orb.lit, WORLDS[id].colour, parent ? WORLDS[parent].colour : '#fff');
  // The Moon is a world too, so its check comes first.
  return id === 'moon' ? moonRuler([384400], 0, FACTS.moon.colour ?? '#fff', WORLDS.earth.colour) : isWorld(id) ? worldRuler(WORLDS[id].au, WORLDS[id].colour) : null;
}

export function makeInfo(o: { style: () => string; layout: () => string; shade: () => boolean; cover: () => { top: number; bottom: number } }) {
  const frame = (stage.closest('.stim-frame') || stage.parentElement) as HTMLElement;
  // The orbit mark on top of the card and the article, scaled to the kit's side.
  const figure = (id: string, S: number) => {
    const f = orbitOf(id);
    if (!f) return null;
    f.node.setAttribute('role', 'img');
    if (f.label) f.node.setAttribute('aria-label', f.label);
    return f.node;
  };
  // Nothing stands above the article's title (Tom, 2026-12-08: 'nothing above the title of the article card').
  // Dev > Card > Layout (Tom, 2026-12-08: 'i like a, e, c'): A the orbit under the title, C each chart in its row, E two columns.
  const opts: CardOptions = { stage, rows: CARD_ROWS, place: 'slash', compare: { glyph: '⊕', name: 'Earth' }, compareRow: 'radius', figure, shade: o.shade, symbol: symbolOf };
  const LAYOUT: Record<string, Partial<CardOptions>> = {
    a: { figureAt: 'title', figureCaption: 'distance', sizeAt: 'rows', figureRow: undefined },
    c: { figureAt: 'top', figureCaption: undefined, sizeAt: 'rows', figureRow: 'distance' },
    e: { figureAt: 'side', figureCaption: 'distance', sizeAt: 'side', figureRow: undefined },
  };
  const lay = () => Object.assign(opts, LAYOUT[o.layout()] ?? LAYOUT.a);
  lay();
  const card = makeCard(opts);
  const article = makeArticle({ stage, toy: 'Planetarium', place: 'slash', shade: o.shade, base: new URL('../', import.meta.url).href, load: () => import('../articles.ts').then(m => m.TEXT) });
  const clock = makeClock({ frame, cover: o.cover });
  const style = (): CardStyle => { const s = o.style(); return isStyle(s) ? s : 'intro'; };

  return {
    card, article, clock,
    // Plays the body's own card; again: the i key opened it.
    show(id: BodyKey, again = false) { lay(); article.close(); card.show(FACTS[id], style(), again); },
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
