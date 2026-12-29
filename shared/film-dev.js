// @ts-check
// Film's and Lens's Dev rows, wired to a live Film: one stage draws both.
// A toy puts `...filmRows(() => film, 'toyid')` in its dev list and calls nothing else.
// Values start at the module default, then FX_PRESETS, then the stored Dev value.
// Plan: docs/standards/shared-fx.md (Per-toy values).

import { FILM, FILM_FX, FILM_MEDIUM } from './film.js';
import { LENS_FX, LENS_OFF } from './lens-fx.js';
import { LENS_STYLES } from './lens-styles.js';
import { FLARE_PARTS } from './lenslights.js';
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
export const filmValues = toy => ({ ...fxValues(FILM_FX, toy), ...fxValues(LENS_FX, toy) });

/**
 * The Lens rows, then the Film rows, for the toy's dev list.
 * Moving a row tunes the live Film at once, on or off.
 * @param {DevFilm | null | (() => DevFilm | null)} film The Film, or a getter for a toy that makes it late.
 * @param {string} toyId
 * @param {(key: string, value: number) => void} [onChange] Runs after the Film is tuned.
 * @returns {object[]}
 */
export function filmRows(film, toyId, onChange) {
  const values = filmValues(toyId);
  filmMeter(film);
  /** @param {string} k @param {number} v */
  const moved = (k, v) => {
    const f = typeof film === 'function' ? film() : film;
    if (f) {
      if (k in FILM) f.tune({ [k]: v });
      else if (k in LENS_OFF) f.setLens?.({ [k]: v });
      else if (k in FILM_MEDIUM) f.setMedium?.({ [k]: v });
      else f.setFinish({ [k]: v });
    }
    onChange?.(k, v);
  };
  return [...fxRows(LENS_FX, values, moved), ...fxRows(FILM_FX, values, moved)];
}

/**
 * The rows of the lights that flare: a group for each, with its style, its size and its parts.
 * A new style moves the part rows to its own values.
 * @param {import('./lenslights.js').LensLights} flares
 * @param {Record<string, string>} names Each light's name in put(), and its label.
 * @param {(id: string) => { set(v: number): void } | null | undefined} setting The bar's handle for a row: ui.setting.
 * @param {() => void} [onChange]
 * @returns {object[]}
 */
export function flareRows(flares, names, setting, onChange) {
  return Object.entries(names).flatMap(([light, label]) => {
    const v = flares.values(light), base = { group: `Flare: ${label}`, persist: true }, id = (/** @type {string} */ k) => `flares.${light}.${k}`;
    const part = (/** @type {'size' | import('./lenslights.js').FlarePart} */ k) => {
      const [, name, min, max, step, , hint] = LENS_FX.rows.find(r => r[0] === k) ?? [k, k, 0, 1, 0.01, 0, ''];
      return { ...base, id: id(k), label: k === 'size' ? 'Size' : name, hint: k === 'size' ? 'The whole flare.' : hint, type: 'slider', min, max, step, value: v[k],
        onInput: (/** @type {number} */ x) => { flares.tune(light, { [k]: x }); onChange?.(); } };
    };
    return [
      { ...base, id: id('style'), label: 'Style', type: 'choice', display: 'stepper', value: v.style, options: Object.entries(LENS_STYLES).map(([value, s]) => ({ value, label: s.name })),
        onPick: (/** @type {string} */ style) => { const now = flares.tune(light, { style }); for (const k of FLARE_PARTS) setting(id(k))?.set(now[k]); onChange?.(); } },
      part('size'), ...FLARE_PARTS.map(part),
    ];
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
