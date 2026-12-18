// @ts-check
// Access glyphs, flags and tech tags for the intro and the workbenches.
// Plan: docs/plans/access.md. Data: each toy's "access" and "tech" in toys.json.

// Glyphs: 24 by 16 hairlines in Signal Stim's How to play idiom.
// The left half is the subject, the right half the modifier.
export const SPRITE = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>
    <symbol id="g-flash" viewBox="0 0 24 16"><rect fill="currentColor" stroke="none" x="2.5" y="4" width="8" height="8"/><path d="M15 4.5v7M18 4.5v7M21 4.5v7"/></symbol>
    <symbol id="g-hold" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/><path d="M13.5 5.5v5M13.5 8h7M20.5 5.5v5"/></symbol>
    <symbol id="g-drag" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/><path d="M12.6 8h3.6" stroke-dasharray="0.01 1.8"/><circle cx="20" cy="8" r="2.4"/><circle fill="currentColor" stroke="none" cx="20" cy="8" r="0.7"/></symbol>
    <symbol id="g-colour" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="9" cy="8" r="4.5"/><circle cx="15" cy="8" r="4.5"/></symbol>
    <symbol id="g-sound" viewBox="0 0 24 16"><path d="M5.5 11.5V8a6.5 6.5 0 0 1 13 0v3.5"/><rect fill="currentColor" stroke="none" x="4.2" y="9.2" width="3.2" height="5" rx="0.9"/><rect fill="currentColor" stroke="none" x="16.6" y="9.2" width="3.2" height="5" rx="0.9"/></symbol>
    <symbol id="g-motion" viewBox="0 0 24 16"><rect x="2.5" y="4" width="8.5" height="8" rx="1"/><path d="M18.2 4.5a3.5 3.5 0 1 1-3.03 1.75M13.1 7l2.07-.75.38 2.17"/></symbol>
</defs></svg>`;

/** Puts the glyph sprite in the page once. @param {Document} [doc] */
export function injectSprite(doc = document) {
  if (doc.getElementById('access-glyphs')) return;
  const host = doc.createElement('div');
  host.id = 'access-glyphs';
  host.innerHTML = SPRITE;
  doc.body.prepend(host);
}

/**
 * The five access categories, warnings first (Tom, 2026-12-06).
 * A warn category opens the gate. A note category only shows.
 * @type {Record<string, { word: string, glyph: string, tier: 'warn' | 'note' }>}
 */
export const CATEGORY = {
  light: { word: 'Light', glyph: 'flash', tier: 'warn' },
  motion: { word: 'Motion', glyph: 'motion', tier: 'warn' },
  hands: { word: 'Hands', glyph: 'hold', tier: 'note' },
  colour: { word: 'Colour', glyph: 'colour', tier: 'note' },
  sound: { word: 'Sound', glyph: 'sound', tier: 'note' },
};
/** The word per category. @type {Record<string, string>} */
export const WORD = Object.fromEntries(Object.entries(CATEGORY).map(([k, c]) => [k, c.word]));
/** What each hand need asks of the player. @type {Record<string, string>} */
export const HANDS = {
  hold: 'Hold a button or key',
  drag: 'Drag or aim with care',
  keys: 'Play on the keyboard',
};
/** @type {Record<string, string>} */
export const TAG = { dom: 'DOM', canvas2d: '2D', webgl2: 'GL', three: '3D', webgpu: 'GPU' };
/** @type {Record<string, string>} */
export const TAG_NAME = { dom: 'DOM, SVG, CSS', canvas2d: 'Canvas 2D', webgl2: 'WebGL2', three: 'three.js', webgpu: 'WebGPU' };

/** A glyph by name. @param {string} id */
export const glyph = id => `<svg class="g" aria-hidden="true"><use href="#g-${id}"/></svg>`;
/** The first OKLCH stop of a colour or gradient: the toy's ink. @param {string} css */
export const inkOf = css => { const m = String(css || '').match(/oklch\([^)]*\)/); return m ? m[0] : '#fff'; };

/**
 * The categories an access record turns on, warnings first. A null record shows none.
 * @param {any} access
 * @returns {string[]}
 */
export function flags(access) {
  if (!access) return [];
  const out = [];
  if (access.flash === 'strobe') out.push('light');
  if (access.motion === 'strong') out.push('motion');
  if ((access.motor || []).some((/** @type {string} */ m) => HANDS[m])) out.push('hands');
  if (access.colour === 'needed') out.push('colour');
  if (access.sound === 'needed') out.push('sound');
  return out;
}
/** Glyph and word per category. @param {any} access */
export const flagsHTML = access => flags(access).map(k => `<span class="acc-i">${glyph(CATEGORY[k].glyph)}<b>${WORD[k]}</b></span>`).join('');
/** True while no access icon shows in the intro or the menu (Tom, 2026-12-14). */
const FLAGS_PARKED = true;
/** The icons the public UI shows: none while parked. The desk calls `flagsHTML`. @param {any} access */
export const shownFlagsHTML = access => (FLAGS_PARKED ? '' : flagsHTML(access));
/** The categories in words, for a screen reader. @param {any} access */
export const flagsText = access => flags(access).map(k => WORD[k]).join(', ');

/** True while no pre-play gate shows, whatever the switch says. */
const GATES_PARKED = true;

/**
 * Reports whether the visitor turned on the access switch.
 * Gates open only then.
 * @returns {boolean}
 */
export function gatesOn() {
  // The gates are parked (Tom, 2026-12-14: "we will park the access gates for now").
  if (GATES_PARKED) return false;
  try { return localStorage.getItem('stimming.access') === 'on'; } catch { return false; }
}

/**
 * Reports whether an access record opens the pre-play accessibility gate.
 * @param {any} access
 * @returns {boolean}
 */
export function shouldGate(access) {
  if (!access || access.gate === 'off') return false;
  if (access.gate === 'on') return true;
  return flags(access).some(k => CATEGORY[k].tier === 'warn');
}

/** The gate's line per category. @type {Record<string, (a: any) => { label: string, detail: string }>} */
const GATE_LINE = {
  light: a => ({ label: 'Fast flashing light', detail: a.flashOn === 'auto' ? 'Flashes come on their own' : 'Your input can make rapid flashes' }),
  motion: () => ({ label: 'Strong motion', detail: 'Large camera moves, spin, zoom or shake' }),
  hands: a => ({ label: 'Hands', detail: (a.motor || []).filter((/** @type {string} */ m) => HANDS[m]).map((/** @type {string} */ m) => HANDS[m]).join('; ') }),
  colour: () => ({ label: 'Colour needed', detail: 'Play depends on telling hues apart' }),
  sound: () => ({ label: 'Sound needed', detail: 'Some of the play is in the sound only' }),
};

/**
 * Collects one gate line per category the record turns on.
 * @param {any} access
 * @returns {Array<{ key: string, glyph: string, label: string, detail: string, severity: 'warn' | 'info' }>}
 */
export function gateItems(access) {
  return flags(access).map(k => ({ key: k, glyph: CATEGORY[k].glyph, ...GATE_LINE[k](access), severity: CATEGORY[k].tier === 'warn' ? 'warn' : 'info' }));
}

/**
 * Renders the lean pre-play gate: the warnings as the title, the notes as one line.
 * @param {any} access
 */
export function gateHTML(access) {
  const items = gateItems(access);
  const warns = items.filter(it => it.severity === 'warn'), notes = items.filter(it => it.severity !== 'warn');
  // A gate forced on with no warning keeps a plain title.
  const title = warns.length
    ? warns.map(it => `<span class="intro-gate-warn">${glyph(it.glyph)}<span>${it.label}</span></span>`).join('')
    : '<span class="intro-gate-warn"><span>Before you play</span></span>';
  const line = notes.length
    ? `<p class="intro-gate-notes">${notes.map(it => `<span class="intro-gate-note">${glyph(it.glyph)}<b>${WORD[it.key]}</b></span>`).join('')}</p>`
    : '';
  return `<h2 class="intro-gate-title" id="intro-gate-title">${title}</h2>${line}`;
}

/* ---------- Calm state & gate memory ---------- */
const CALM_KEY = 'stimming.calm';
const CALM_EVENT = 'stim:calm';
const GATE_PREFIX = 'stimming.gate.';
/** @type {boolean | null} */
let sessionCalm = null;

const getStore = (/** @type {'localStorage' | 'sessionStorage'} */ name, /** @type {string} */ k) => {
  try { return globalThis[name]?.getItem(k) ?? null; } catch { return null; }
};
const setStore = (/** @type {'localStorage' | 'sessionStorage'} */ name, /** @type {string} */ k, /** @type {string} */ v) => {
  try { globalThis[name]?.setItem(k, v); } catch { /* storage is optional */ }
};
const prefersReduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const emitCalm = (/** @type {boolean} */ next) => {
  if (typeof dispatchEvent === 'function' && typeof CustomEvent === 'function') dispatchEvent(new CustomEvent(CALM_EVENT, { detail: next }));
};

/**
 * Reports whether Calm is on. Starts on under reduced motion when unset.
 * @returns {boolean}
 */
export function calm() {
  if (sessionCalm !== null) return sessionCalm;
  const raw = getStore('localStorage', CALM_KEY);
  if (raw === '1') return true;
  if (raw === '0') return false;
  return prefersReduced();
}

/**
 * Sets site-wide Calm and notifies listeners when the effective state changes.
 * @param {boolean} on
 */
export function setCalm(on) {
  const next = !!on;
  const prev = calm();
  sessionCalm = null;
  setStore('localStorage', CALM_KEY, next ? '1' : '0');
  if (next !== prev) emitCalm(next);
}

/**
 * Overrides Calm for the current page load only.
 * @param {boolean | null} on
 */
export function setSessionCalm(on) {
  const prev = calm();
  sessionCalm = on == null ? null : !!on;
  const next = calm();
  if (next !== prev) emitCalm(next);
}

/**
 * Subscribes to Calm changes across the tab, storage, and reduced motion.
 * @param {(on: boolean) => void} fn
 * @returns {() => void}
 */
export function onCalm(fn) {
  let last = calm();
  const check = () => {
    const cur = calm();
    if (cur !== last) { last = cur; fn(cur); }
  };
  const onStorage = (/** @type {StorageEvent} */ e) => { if (e.key === CALM_KEY || e.key === null) check(); };
  if (typeof addEventListener === 'function') {
    addEventListener(CALM_EVENT, check);
    addEventListener('storage', onStorage);
  }
  const rm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  rm?.addEventListener?.('change', check);
  return () => {
    if (typeof removeEventListener === 'function') {
      removeEventListener(CALM_EVENT, check);
      removeEventListener('storage', onStorage);
    }
    rm?.removeEventListener?.('change', check);
  };
}

/**
 * Reads the visitor's gate decision for one toy in this browser session.
 * @param {string} id
 * @returns {'calm' | 'made' | null}
 */
export function gateChoice(id) {
  const raw = id ? getStore('sessionStorage', GATE_PREFIX + id) : null;
  return raw === 'calm' || raw === 'made' ? raw : null;
}

/**
 * Stores one toy's gate decision for this browser session.
 * @param {string} id
 * @param {'calm' | 'made'} choice
 */
export function rememberGate(id, choice) {
  if (id && (choice === 'calm' || choice === 'made')) setStore('sessionStorage', GATE_PREFIX + id, choice);
}

/**
 * Tech tags. Outline: supported. Filled: runs now. A WebGPU toy without WebGPU runs GL.
 * `now: 'webgl2'`: WebGPU is on trial, and the toy's own page still runs WebGL2.
 * @param {{ tier: string, webgpu: boolean, now?: string } | null | undefined} tech
 * @param {boolean} [noGpu]
 */
export function techHTML(tech, noGpu = false) {
  if (!tech || !TAG[tech.tier]) return '';
  const tag = (/** @type {string} */ k, /** @type {string} */ cls) => `<span class="tag ${cls}" title="${TAG_NAME[k]}">${TAG[k]}</span>`;
  if (!tech.webgpu) return `<span class="tags">${tag(tech.tier, 'now')}</span>`;
  // A trial page says so with `data-gpu` on its html element.
  if (tech.now === 'webgl2' && !(typeof document !== 'undefined' && document.documentElement.hasAttribute('data-gpu'))) return `<span class="tags">${tag(tech.tier, '')}${tag('webgpu', '')}${tag('webgl2', 'now')}</span>`;
  const hasGpu = typeof navigator !== 'undefined' && Boolean(/** @type {any} */ (navigator).gpu);
  return hasGpu && !noGpu ? `<span class="tags">${tag(tech.tier, '')}${tag('webgpu', 'now')}</span>`
    : `<span class="tags">${tag(tech.tier, '')}${tag('webgpu', 'off')}${tag('webgl2', 'now')}</span>`;
}
