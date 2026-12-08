// @ts-check
// Star Chart's card and article, from the catalog kit (bean stimming-0gb2).
// The kit draws them; this file gives the star values.
// The calls keep the toy's own shape: a card's lines, then our Sun's ratio.

import type { CardStyle, CatalogFact } from '../../shared/catalog/types.ts';
import { makeCard as kitCard, CARD_STYLES } from '../../shared/catalog/card.js';
import { makeArticle as kitArticle } from '../../shared/catalog/article.js';
import { skyMark } from '../../shared/catalog/marks.js';
import { fmtRatio } from '../../shared/catalog/format.js';
import { FIGURES, IN_FIGURE } from './sky.ts';
import { hasDrawing, drawing } from './drawings.ts';

export { CARD_STYLES };

export interface StarCardInput {
  id: string;
  name: string;
  type: string;
  latin?: string | null;
  wiki?: string | null;
  rows?: [string, string][];
}

// The card keeps four facts; the article holds them all (Tom, 2026-11-25, 2026-12-06).
const CARD_ROWS = ['distance', 'mass', 'radius', 'catalogue'];

// One solar radius, in km.
const R_SUN_KM = 695700;
// A length in km, to two figures, in words past a million.
const fmtKm: (km: number) => string = km => {
  for (const [n, w] of (([[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) as [number, string][])) if (km >= n) return `${+(km / n).toPrecision(2)} ${w} km`;
  return `${(+km.toPrecision(2)).toLocaleString('en')} km`;
};
// The diameter and the width against the Sun, read from the radius row.
// A range or a black hole's horizon takes no diameter row.
const KM: Record<string, number> = { 'R☉': R_SUN_KM, km: 1, ly: 9.4607e12 };
function sizeRows(radius: string): [string, string][] {
  const m = /^(?:about )?([\d.,]+) (R☉|km|ly)$/.exec(radius);
  if (!m) return [];
  const km = parseFloat(m[1].replace(/,/g, '')) * KM[m[2]], about = radius.startsWith('about') ? 'about ' : '';
  const rows: [string, string][] = [['diameter', about + fmtKm(2 * km)]];
  if (km !== R_SUN_KM) rows.push(['size', `${fmtRatio(km / R_SUN_KM)} × the Sun's width`]);
  return rows;
}

function starFact(c: StarCardInput, sun: { k: number } | null): CatalogFact {
  const rows = c.rows ?? [];
  return {
    id: c.id, name: c.name, type: c.type, latin: c.latin ?? null, wiki: c.wiki ?? null, colour: null,
    place: rows.find(([k]) => k === 'spectral class')?.[1] ?? null,
    rows: rows.filter(([k]) => k !== 'spectral class').flatMap(row => (row[0] === 'radius' ? [row, ...sizeRows(row[1])] : [row])),
    compare: sun ? sun.k : null,
  };
}

function figure(id: string, S?: number) {
  const at = IN_FIGURE[id];
  if (!at) return null;
  // An object off the figure's lines brings its own position: [ra, dec].
  return skyMark(FIGURES[at[0]], at[1], at[1] ? null : at[2]!, S);
}

// A test (Tom, 2026-12-08: "the black white brut icon will make an appearance on top of the article card view -- as a test";
// "add star chart icons too -- deep field as well"): the article shows the object's brut drawing in black and white beside its mark.
const artFigure = (id: string, S: number) => {
  const mark = figure(id, S);
  if (!hasDrawing(id)) return mark;
  const row = document.createElement('div');
  row.className = 'sl-art-top';
  row.style.cssText = 'display: flex; gap: 12px; align-items: center;';
  row.innerHTML = drawing(id, S, 'sl-art-icon', true).replace('<svg ', `<svg width="${S}" height="${S}" `);
  if (mark) row.append(mark);
  return row;
};

// The card and the article take the bar's star colour (Tom, 2026-11-25).
const inkOf: (stage: HTMLElement) => () => string = stage => () => (((stage.closest('.stim-frame') || stage.parentElement)?.querySelector('.sg-ui')) as HTMLElement | null)?.style.getPropertyValue('--sc-acc') ?? '';

export function makeCard(o: { stage: HTMLElement; shade?: () => boolean }) {
  const card = kitCard({ stage: o.stage, rows: CARD_ROWS, place: 'bracket', compare: { glyph: '☉', name: 'the Sun' }, compareRow: 'radius', figure, ink: inkOf(o.stage), shade: o.shade });
  return {
    ...card,
    show(c: StarCardInput, style: CardStyle = 'intro', sun: { k: number } | null = null, again = false) { card.show(starFact(c, sun), style, again); },
  };
}

let article: ReturnType<typeof kitArticle> | null = null;
/** Loads the article text once; the page calls it in idle time. */
export const loadArticles = () => article?.load();

export function makeArticle(o: { stage: HTMLElement; shade?: () => boolean }) {
  const art = kitArticle({
    stage: o.stage, toy: 'Star Chart', place: 'bracket', figure: artFigure, ink: inkOf(o.stage), shade: o.shade,
    base: new URL('../', import.meta.url).href,
    load: () => import('./articles.ts'),
  });
  article = art;
  return {
    close: art.close, isOpen: art.isOpen, setView: art.setView,
    get shown() { return art.shown; },
    open(id: string, c: Omit<StarCardInput, 'id'>, sun: { k: number } | null = null) { art.open(starFact({ ...c, id }, sun)); },
  };
}
