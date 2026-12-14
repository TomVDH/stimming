// @ts-check
// Film's Dev rows, wired to a live Film.
// A toy puts `...filmRows(() => film, 'toyid')` in its dev list and calls nothing else.
// Values start at the module default, then FX_PRESETS, then the stored Dev value.
// Plan: docs/standards/shared-fx.md (Per-toy values).

import { DEV_ROWS, moduleRows } from './devrows.js';
import { fxPreset, fxStored } from './fx-presets.js';

const KEYS = DEV_ROWS.film.rows.map(r => r[0]);
const LOOK = ['fps', 'blend', 'shutter'];

/**
 * What the rows drive: film-gl.ts's Film, film-tsl.ts's, or a toy's stand-in.
 * @typedef {Pick<import('./film-gl.js').FilmGl, 'on' | 'drawn' | 'tune' | 'setFinish'>} DevFilm
 */

/**
 * The row values for one toy: default, then its preset, then the stored Dev value.
 * @param {string} toy
 * @returns {Record<string, number>}
 */
export function filmValues(toy) {
  /** @type {Record<string, number>} */
  const v = Object.fromEntries(DEV_ROWS.film.rows.map(r => [r[0], r[5]]));
  return Object.assign(v, fxPreset(toy, 'film'), fxStored(toy, 'film', KEYS));
}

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
  return moduleRows('film', values, (k, v) => {
    const f = typeof film === 'function' ? film() : film;
    if (f) {
      if (LOOK.includes(k)) f.tune({ [k]: v });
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
