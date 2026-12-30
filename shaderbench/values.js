// @ts-check
// The values a card shows: the knobs, the module's defaults, the effect off, or one toy's.
// Pure data: the page and the tests read it.
import { BENCH } from './cards.js';
import { DEV_WIRES } from '../shared/devrows.js';
import { FX_PRESETS } from '../shared/fx-presets.js';

/** @typedef {Record<string, any>} Values */
/** The audit's record of one module file. @typedef {{ users: { id: string, name: string }[], sites: { id: string, values: Values }[] }} Audit */

// A toy id whose card call has another name.
const CALL_OF = { trainride: 'train' };
/** The toy's own call in DEV_WIRES, or null. @param {any} card @param {string} toy */
export const callOf = (card, toy) => {
  const k = /** @type {Record<string, string>} */ (CALL_OF)[toy] ?? toy;
  return card.wires && /** @type {any} */ (DEV_WIRES)[card.wires][k] ? k : null;
};
/** The wiring of the call that is set, or null. @param {any} card @param {Values} v */
export const wiring = (card, v) => (card.wires ? /** @type {any} */ (DEV_WIRES)[card.wires][v.call] ?? null : null);

/** The knobs a toy's numbers may set. @param {any} card @returns {Set<string>} */
const keysOf = card => new Set(card.devKeys ?? card.knobs.map((/** @type {any[]} */ k) => k[0]));

/** A card's values at first open. gl: this browser takes WebGL2. @param {string} id @param {boolean} [gl] @returns {Values} */
export function startValues(id, gl = false) {
  const card = /** @type {any} */ (BENCH)[id];
  /** @type {Values} */
  const v = Object.fromEntries(card.knobs.map((/** @type {any[]} */ k) => [k[0], k[5]]));
  if (card.calls) v.call = card.calls[0][0];
  if (card.fx?.backends) v.backend = gl ? 'webgl2' : 'webgpu';
  for (const p of card.picks ?? []) v[p.key] = p.list[0][0];
  // A wired toy's own rows, per call.
  if (card.wires) v.sem = Object.fromEntries(Object.entries(/** @type {any} */ (DEV_WIRES)[card.wires]).map(([c, w]) => [c, Object.fromEntries(w.rows.map((/** @type {any[]} */ r) => [r[0], r[5]]))]));
  return Object.assign(v, card.start);
}
/**
 * Drives a post card's roots from its toy's rows.
 * Pane drops drives its own, with time.
 * @param {any} card @param {Values} v
 */
export function drive(card, v) {
  const w = card.chain && wiring(card, v);
  return w ? Object.assign(v, w.fixed, w.drive(v.sem[v.call], 0, {})) : v;
}
/**
 * The module's defaults under the card's present scene and model.
 * @param {any} card @param {Values} v The card's present values.
 * @returns {Values}
 */
export function defaultValues(card, v) {
  const out = structuredClone(v), lab = new Set(card.lab ?? []), seen = new Set();
  // A model keeps its own numbers: its preset is the default.
  /** @type {Values} */
  const model = { ...card.presets?.[v.call] };
  for (const p of card.picks ?? []) Object.assign(model, p.loads?.[v[p.key]]);
  // A card with versions names the open one's numbers.
  Object.assign(model, card.model?.(v));
  for (const [k, , , , , d, , call] of card.knobs) {
    // A key may have a row per call; the open call's row counts.
    if (lab.has(k) || (call && call !== v.call) || seen.has(k)) continue;
    seen.add(k);
    out[k] = model[k] ?? d;
  }
  // A light's own settings are no default.
  if (out.looks) out.looks = {};
  // A plain pick is the module's own; a pick with presets is a model.
  for (const p of card.picks ?? []) if (!p.loads) out[p.key] = p.list[0][0];
  if (card.wires) out.call = 'roots';
  if (card.tuning) Object.assign(out, card.tuning.load({}));
  return out;
}
/**
 * The knobs' neutral values: the picture stays as it was.
 * A knob with no neutral takes its default.
 * A key with a row per call takes the open call's row.
 * @param {any} card @param {readonly string[]} keys @param {string} [call] @returns {Values}
 */
export function neutralValues(card, keys, call) {
  /** @type {Map<string, number>} */
  const by = new Map();
  for (const [k, , , , , d, , only] of card.knobs) if (!by.has(k) || !only || !call || only === call) by.set(k, d);
  return Object.fromEntries(keys.map(k => [k, card.fx?.neutral?.[k] ?? by.get(k)]));
}
/** What one audited call sets on a card. @param {any} card @param {{ values: Values }} site @returns {Values} */
export function sitePatch(card, site) {
  const keys = keysOf(card), out = Object.fromEntries(Object.entries(site.values).filter(([k, x]) => keys.has(k) && typeof x === 'number'));
  if (card.calls?.some((/** @type {string[]} */ c) => c[0] === site.values.mode)) out.call = site.values.mode;
  for (const p of card.picks ?? []) if (p.list.some((/** @type {string[]} */ x) => x[0] === site.values[p.key])) out[p.key] = site.values[p.key];
  return out;
}
/**
 * A toy's own numbers in FX_PRESETS for a card, or null.
 * An empty preset still names a toy that runs the module's defaults.
 * A key that another module held before counts too.
 * @param {any} card @param {string} toy @returns {Values | null}
 */
export function presetOf(card, toy) {
  const held = /** @type {any} */ (FX_PRESETS)[toy] ?? {}, keys = keysOf(card);
  /** @type {Values} */
  const out = {};
  let found = false;
  for (const [k, mod] of Object.entries(card.fx?.was ?? {})) if (held[/** @type {string} */ (mod)]) { found = true; if (k in held[/** @type {string} */ (mod)]) out[k] = held[/** @type {string} */ (mod)][k]; }
  for (const m of [card.dev ?? []].flat()) if (held[m]) { found = true; for (const [k, x] of Object.entries(held[m])) if (keys.has(k)) out[k] = x; }
  return found ? out : null;
}
/**
 * One toy's own numbers for a card: its wiring, else its audited call and its preset.
 * Null when the toy passes nothing a knob takes.
 * @param {any} card @param {string} toy @param {Audit} [audit]
 * @returns {Values | null}
 */
export function toyPatch(card, toy, audit) {
  const call = callOf(card, toy);
  if (call) return { call };
  const site = audit?.sites.find(s => s.id === toy && Object.keys(sitePatch(card, s)).length), own = presetOf(card, toy);
  if (!site && !own) return null;
  // A toy that calls the effect by itself never ran the module that held these keys.
  const none = own ? {} : neutralValues(card, Object.keys(card.fx?.was ?? {}));
  return { ...none, ...(site && sitePatch(card, site)), ...own };
}
/**
 * The toys a card can show, by name.
 * @param {any} card @param {Audit} [audit] @param {(id: string) => string} [nameOf]
 * @returns {[string, string][]}
 */
export function toysOf(card, audit, nameOf = id => id) {
  const ids = new Set([
    ...(audit?.users ?? []).map(u => u.id),
    ...Object.keys(FX_PRESETS).filter(t => presetOf(card, t)),
  ]);
  return [...ids].filter(id => toyPatch(card, id, audit)).map(id => /** @type {[string, string]} */ ([id, nameOf(id)])).sort((a, b) => a[1].localeCompare(b[1]));
}
/**
 * The sides Compare offers, as key and name.
 * @param {any} card @param {Audit} [audit] @param {(id: string) => string} [nameOf]
 * @returns {{ plain: [string, string][], toys: [string, string][] }}
 */
export const sidesOf = (card, audit, nameOf) => ({
  // A module with no knobs has no defaults to show.
  plain: [...(card.knobs.some((/** @type {any[]} */ k) => !card.lab?.includes(k[0])) ? [/** @type {[string, string]} */ (['default', 'Default'])] : []), ['knobs', 'Knobs'], ...(card.off ? [/** @type {[string, string]} */ (['off', 'Effect off'])] : []),
    ...(card.looks ?? []).map((/** @type {[string, Values]} */ [n], /** @type {number} */ i) => /** @type {[string, string]} */ ([`look:${i}`, n]))],
  toys: toysOf(card, audit, nameOf).map(([id, n]) => [`toy:${id}`, n]),
});
/**
 * One side as the frame takes it.
 * @param {any} card @param {string} key From sidesOf(). @param {Values} v The knobs. @param {Audit} [audit]
 * @returns {import('./frame.js').Side}
 */
export function sideValues(card, key, v, audit) {
  // The knobs go live: a wired card writes its driven roots back to them.
  if (key === 'knobs') return { values: drive(card, v), kind: 'values' };
  if (key === 'off') {
    const off = typeof card.off === 'function' ? card.off(v) : card.off;
    return off === true ? { values: v, kind: 'off' } : { values: Object.assign(structuredClone(v), off), kind: 'values' };
  }
  if (key.startsWith('look:')) return { values: Object.assign(structuredClone(v), card.looks[+key.slice(5)][1]), kind: 'values' };
  const base = defaultValues(card, v);
  return { values: drive(card, key.startsWith('toy:') ? Object.assign(base, toyPatch(card, key.slice(4), audit)) : base), kind: 'values' };
}
