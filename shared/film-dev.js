// @ts-check
// Film's Dev rows, wired to a live Film.
// A toy puts `...filmRows(() => film, 'toyid')` in its dev list and calls nothing else.
// Values start at the module default, then FX_PRESETS, then the stored Dev value.
// Plan: docs/standards/shared-fx.md (Per-toy values).

import { FILM, FILM_FX, FILM_LENS, FILM_MEDIUM } from './film.js';
import { fxRows, fxValues } from './fxrows.js';

/**
 * What the rows drive: film-gl.ts's Film, film-tsl.ts's, or a toy's stand-in.
 * @typedef {Pick<import('./film-gl.js').FilmGl, 'on' | 'drawn' | 'tune' | 'setFinish'> & Partial<Pick<import('./film-gl.js').FilmGl, 'setMedium' | 'setLens'>>} DevFilm
 */

/**
 * The row values for one toy: default, then its preset, then the stored Dev value.
 * @param {string} toy
 * @returns {Record<string, number>}
 */
export const filmValues = toy => fxValues(FILM_FX, toy);

/**
 * The Film rows for the toy's dev list.
 * Moving a row tunes the live Film at once, on or off.
 * @param {DevFilm | null | (() => DevFilm | null)} film The Film, or a getter for a toy that makes it late.
 * @param {string} toyId
 * @param {(key: string, value: number) => void} [onChange] Runs after the Film is tuned.
 * @returns {object[]}
 */
export function filmRows(film, toyId, onChange) {
  const values = filmValues(toyId);
  filmMeter(film);
  return fxRows(FILM_FX, values, (k, v) => {
    const f = typeof film === 'function' ? film() : film;
    if (f) {
      if (k in FILM) f.tune({ [k]: v });
      else if (k in FILM_LENS) f.setLens?.({ [k]: v });
      else if (k in FILM_MEDIUM) f.setMedium?.({ [k]: v });
      else f.setFinish({ [k]: v });
    }
    onChange?.(k, v);
  });
}

/**
 * Shows Film's drawn frames a second in a corner, in Dev only.
 * It reads twice a second and does no per-frame work.
 * @param {DevFilm | null | (() => DevFilm | null)} film
 */
function filmMeter(film) {
  if (typeof document === 'undefined' || !new URLSearchParams(location.search).has('dev')) return;
  const el = document.createElement('div');
  el.className = 'film-meter';
  el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;padding:2px 6px;font:11px/1.4 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.6);border-radius:3px;pointer-events:none';
  document.body.append(el);
  setInterval(() => {
    const f = typeof film === 'function' ? film() : film;
    el.textContent = f && f.on ? `FILM ${f.drawn} fps` : 'FILM off';
  }, 500);
}
