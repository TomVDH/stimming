// @ts-check
// Star Chart's card and article, from the catalog kit (bean stimming-0gb2).
// The kit draws them; this file gives the star values.
// The calls keep the toy's own shape: a card's lines, then our Sun's ratio.

import { makeCard as kitCard, CARD_STYLES } from '../shared/catalog/card.js';
import { makeArticle as kitArticle } from '../shared/catalog/article.js';
import { skyMark } from '../shared/catalog/marks.js';
import { fmtRatio } from '../shared/catalog/format.js';
import { FIGURES, IN_FIGURE } from './sky.js';

export { CARD_STYLES };

// The card keeps four facts; the article holds them all (Tom, 2026-11-25, 2026-12-06).
const CARD_ROWS = ['distance', 'mass', 'radius', 'catalogue'];

// One solar radius, in km.
const R_SUN_KM = 695700;
// A length in km, to two figures, in words past a million.
const fmtKm = km => {
  for (const [n, w] of /** @type {[number, string][]} */ ([[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']])) if (km >= n) return `${+(km / n).toPrecision(2)} ${w} km`;
  return `${(+km.toPrecision(2)).toLocaleString('en')} km`;
};
// The diameter and the width against the Sun, read from the radius row.
// A range or a black hole's horizon takes no diameter row.
const KM = { 'R☉': R_SUN_KM, km: 1, ly: 9.4607e12 };
/** @param {string} radius @returns {[string, string][]} */
function sizeRows(radius) {
  const m = /^(?:about )?([\d.,]+) (R☉|km|ly)$/.exec(radius);
  if (!m) return [];
  const km = parseFloat(m[1].replace(/,/g, '')) * KM[m[2]], about = radius.startsWith('about') ? 'about ' : '';
  /** @type {[string, string][]} */
  const rows = [['diameter', about + fmtKm(2 * km)]];
  if (km !== R_SUN_KM) rows.push(['size', `${fmtRatio(km / R_SUN_KM)} × the Sun's width`]);
  return rows;
}

/**
 * The kit's record for a star: the spectral class as its place, our Sun as its compare.
 * The article reads the size out in full; the graph stays on the card (Tom, 2026-12-06).
 * @param {{ id: string, name: string, type: string, latin?: string | null, wiki?: string | null, rows?: [string, string][] }} c
 * @param {{ k: number } | null} sun
 */
function starFact(c, sun) {
  const rows = c.rows ?? [];
  return {
    id: c.id, name: c.name, type: c.type, latin: c.latin ?? null, wiki: c.wiki ?? null, colour: null,
    place: rows.find(([k]) => k === 'spectral class')?.[1] ?? null,
    rows: rows.filter(([k]) => k !== 'spectral class').flatMap(row => (row[0] === 'radius' ? [row, ...sizeRows(row[1])] : [row])),
    compare: sun ? sun.k : null,
  };
}

/** The object's constellation, the object ringed; null where it has none. @param {string} id @param {number} S */
function figure(id, S) {
  const at = IN_FIGURE[id];
  if (!at) return null;
  // An object off the figure's lines brings its own position: [ra, dec].
  return skyMark(FIGURES[at[0]], at[1], at[1] ? null : at[2], S);
}

// The card and the article take the bar's star colour (Tom, 2026-11-25).
/** @param {HTMLElement} stage */
const inkOf = stage => () => /** @type {HTMLElement | null} */ ((stage.closest('.stim-frame') || stage.parentElement)?.querySelector('.sg-ui'))?.style.getPropertyValue('--sc-acc') ?? '';

/**
 * Builds the star card on the stage.
 * @param {{ stage: HTMLElement, shade?: () => boolean }} o
 */
export function makeCard(o) {
  const card = kitCard({ stage: o.stage, rows: CARD_ROWS, place: 'bracket', compare: { glyph: '☉', name: 'the Sun' }, compareRow: 'radius', figure, ink: inkOf(o.stage), shade: o.shade });
  return {
    ...card,
    /**
     * @param {Parameters<typeof starFact>[0]} c The card's lines.
     * @param {import('../shared/catalog/types.js').CardStyle} style One of CARD_STYLES.
     * @param {{ k: number } | null} sun The object's radius in R☉ beside our Sun, or null on the Sun.
     * @param {boolean} again The i key opened it: the hint says press i again.
     */
    show(c, style = 'intro', sun = null, again = false) { card.show(starFact(c, sun), style, again); },
  };
}

let article = null;
/** Loads the article text once; the page calls it in idle time. */
export const loadArticles = () => article?.load();

/**
 * Builds the article on the stage.
 * @param {{ stage: HTMLElement, shade?: () => boolean }} o
 */
export function makeArticle(o) {
  const art = kitArticle({
    stage: o.stage, toy: 'Star Chart', place: 'bracket', figure, ink: inkOf(o.stage), shade: o.shade,
    base: new URL('./', import.meta.url).href,
    load: () => import('./articles.js'),
  });
  article = art;
  return {
    close: art.close, isOpen: art.isOpen, setView: art.setView,
    get shown() { return art.shown; },
    /**
     * @param {string} id The object's id.
     * @param {Parameters<typeof starFact>[0]} c The card's lines, every fact row, and the source.
     * @param {{ k: number } | null} sun The object's radius in R☉, or null on the Sun.
     */
    open(id, c, sun = null) { art.open(starFact({ ...c, id }, sun)); },
  };
}
