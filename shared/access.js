// @ts-check
// Access glyphs, flags and tech tags for the intro and the workbenches.
// Plan: docs/plans/access.md. Data: each toy's "access" and "tech" in toys.json.

// Glyphs: 24 by 16 hairlines in Signal Stim's How to play idiom.
// The left half is the subject, the right half the modifier.
export const SPRITE = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>
    <symbol id="g-flash" viewBox="0 0 24 16"><rect fill="currentColor" stroke="none" x="2.5" y="4" width="8" height="8"/><path d="M15 4.5v7M18 4.5v7M21 4.5v7"/></symbol>
    <symbol id="g-taps" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/><path d="M15 4.5v7M18 4.5v7M21 4.5v7"/></symbol>
    <symbol id="g-hold" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/><path d="M13.5 5.5v5M13.5 8h7M20.5 5.5v5"/></symbol>
    <symbol id="g-drag" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/><path d="M12.6 8h3.6" stroke-dasharray="0.01 1.8"/><circle cx="20" cy="8" r="2.4"/><circle fill="currentColor" stroke="none" cx="20" cy="8" r="0.7"/></symbol>
    <symbol id="g-colour" viewBox="0 0 24 16"><circle fill="currentColor" stroke="none" cx="9" cy="8" r="4.5"/><circle cx="15" cy="8" r="4.5"/></symbol>
    <symbol id="g-sound" viewBox="0 0 24 16"><path d="M5.5 11.5V8a6.5 6.5 0 0 1 13 0v3.5"/><rect fill="currentColor" stroke="none" x="4.2" y="9.2" width="3.2" height="5" rx="0.9"/><rect fill="currentColor" stroke="none" x="16.6" y="9.2" width="3.2" height="5" rx="0.9"/></symbol>
    <symbol id="g-motion" viewBox="0 0 24 16"><rect x="2.5" y="4" width="8.5" height="8" rx="1"/><path d="M18.2 4.5a3.5 3.5 0 1 1-3.03 1.75M13.1 7l2.07-.75.38 2.17"/></symbol>
    <symbol id="g-pattern" viewBox="0 0 24 16"><rect x="3" y="3.5" width="3" height="9" fill="currentColor" stroke="none"/><rect x="8.5" y="3.5" width="3" height="9" fill="currentColor" stroke="none"/><rect x="14" y="3.5" width="3" height="9" fill="currentColor" stroke="none"/><path d="M19.5 3.5v9"/></symbol>
    <symbol id="g-contrast" viewBox="0 0 24 16"><circle cx="12" cy="8" r="5"/><path d="M12 3a5 5 0 0 0 0 10z" fill="currentColor" stroke="none"/></symbol>
    <symbol id="g-pace" viewBox="0 0 24 16"><circle cx="12" cy="8.5" r="4.8"/><path d="M10.2 2h3.6M12 8.5V5.5M12 8.5l2.5 1.5"/></symbol>
    <symbol id="g-tilt" viewBox="0 0 24 16"><rect x="7" y="4" width="6" height="9" rx="1" transform="rotate(-18 10 8.5)"/><path d="M15.5 5a4.5 4.5 0 0 1 2 6"/></symbol>
    <symbol id="g-soundRisk" viewBox="0 0 24 16"><path d="M4.5 11.5V8a5.5 5.5 0 0 1 11 0v3.5"/><rect fill="currentColor" stroke="none" x="3.5" y="9.2" width="2.6" height="4.6" rx="0.8"/><rect fill="currentColor" stroke="none" x="13.9" y="9.2" width="2.6" height="4.6" rx="0.8"/><path d="M19 4.5v7M21.5 5.5v5"/></symbol>
</defs></svg>`;

/** Puts the glyph sprite in the page once. @param {Document} [doc] */
export function injectSprite(doc = document) {
  if (doc.getElementById('access-glyphs')) return;
  const host = doc.createElement('div');
  host.id = 'access-glyphs';
  host.innerHTML = SPRITE;
  doc.body.prepend(host);
}

/** @type {Record<string, string>} */
export const WORD = {
  flash: 'Flashing', taps: 'Fast taps', hold: 'Long hold', drag: 'Precise drag',
  multi: 'Two fingers', keys: 'Keyboard', tilt: 'Device tilt',
  pattern: 'Patterns', contrast: 'Contrast', pace: 'Timed',
  sudden: 'Sudden sound', sustained: 'Sustained sound', high: 'High pitch',
  colour: 'Colour', motion: 'Strong motion', sound: 'Sound',
};
/** @type {Record<string, string>} */
const GLYPH_ALIAS = { multi: 'taps', keys: 'hold', sudden: 'soundRisk', sustained: 'soundRisk', high: 'soundRisk' };
/** @type {Record<string, string>} */
const MOTOR_DETAIL = {
  taps: 'Repeated or brisk tapping',
  hold: 'Hold down a button or key',
  drag: 'Precise dragging or aiming',
  multi: 'Two or more touch points',
  keys: 'Keyboard input used in play',
  tilt: 'Tilting or shaking the device',
};
/** @type {Record<string, { label: string, detail: string, severity: 'warn' | 'info' }>} */
const SOUND_RISK_META = {
  sudden: { label: 'Sudden loud sounds', detail: 'Sharp transient volume spikes', severity: 'warn' },
  sustained: { label: 'Sustained drone or hum', detail: 'Continuous audio while active', severity: 'info' },
  high: { label: 'High-pitched tones', detail: 'Bright or piercing frequencies', severity: 'info' },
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
 * The flags an access record turns on, warnings first. A null record shows none.
 * @param {any} access
 * @returns {string[]}
 */
export function flags(access) {
  if (!access) return [];
  const out = [];
  if (access.flash === 'strobe') out.push('flash');
  if (access.pattern === 'strong') out.push('pattern');
  for (const m of access.motor || []) if (WORD[m]) out.push(m);
  if (access.colour === 'needed') out.push('colour');
  if (access.motion === 'strong') out.push('motion');
  for (const k of access.soundRisk || []) if (WORD[k]) out.push(k);
  if (access.contrast === 'glare') out.push('contrast');
  if (access.pace === 'fast') out.push('pace');
  return out;
}
/** Glyph and word per flag. @param {any} access */
export const flagsHTML = access => flags(access).map(k => `<span class="acc-i">${glyph(GLYPH_ALIAS[k] || k)}<b>${WORD[k]}</b></span>`).join('');
/** The flags in words, for a screen reader. @param {any} access */
export const flagsText = access => flags(access).map(k => WORD[k]).join(', ');

/**
 * Reports whether the visitor turned on the access switch.
 * Gates open only then.
 * @returns {boolean}
 */
export function gatesOn() {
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
  return access.flash === 'strobe'
    || access.motion === 'strong'
    || access.pattern === 'strong'
    || (Array.isArray(access.soundRisk) && access.soundRisk.length > 0);
}

/**
 * Collects every active sensory or motor note for the pre-play gate.
 * @param {any} access
 * @returns {Array<{ key: string, glyph: string, label: string, detail: string, severity: 'warn' | 'info' }>}
 */
export function gateItems(access) {
  if (!access) return [];
  /** @type {Array<{ key: string, glyph: string, label: string, detail: string, severity: 'warn' | 'info' }>} */
  const items = [];
  if (access.flash === 'strobe') {
    items.push({
      key: 'flash', glyph: 'flash', label: 'Fast flashing light',
      detail: access.flashOn === 'auto' ? 'Flashes on its own without input' : 'Triggered by input; rapid bursts possible',
      severity: 'warn',
    });
  } else if (access.flash === 'soft') {
    items.push({
      key: 'flash-soft', glyph: 'flash', label: 'Soft flashes',
      detail: access.flashOn === 'auto' ? 'Occasional luminance shifts on its own' : 'Gentle luminance shifts on input',
      severity: 'info',
    });
  }
  if (access.pattern === 'strong') {
    items.push({ key: 'pattern', glyph: 'pattern', label: 'Intense visual patterns', detail: 'High-contrast stripes, grids, or moire', severity: 'warn' });
  } else if (access.pattern === 'mild') {
    items.push({ key: 'pattern-mild', glyph: 'pattern', label: 'Repeating visual patterns', detail: 'Moderate rhythmic patterns', severity: 'info' });
  }
  if (access.motion === 'strong') {
    items.push({ key: 'motion', glyph: 'motion', label: 'Strong motion', detail: 'Large camera moves, spin, zoom, or shake', severity: 'warn' });
  }
  if (access.contrast === 'glare') {
    items.push({ key: 'contrast-glare', glyph: 'contrast', label: 'Bright glare and bloom', detail: 'High-luminance peaks against a dark scene', severity: 'info' });
  } else if (access.contrast === 'low') {
    items.push({ key: 'contrast-low', glyph: 'contrast', label: 'Low-contrast dim scene', detail: 'Subtle detail in low ambient light', severity: 'info' });
  }
  for (const risk of Array.isArray(access.soundRisk) ? access.soundRisk : []) {
    const meta = SOUND_RISK_META[risk];
    if (meta) items.push({ key: `soundRisk-${risk}`, glyph: 'soundRisk', ...meta });
  }
  if (access.sound === 'needed') {
    items.push({ key: 'sound-needed', glyph: 'sound', label: 'Sound needed', detail: 'Audio carries key information', severity: 'info' });
  }
  if (access.colour === 'needed') {
    items.push({ key: 'colour-needed', glyph: 'colour', label: 'Colour needed', detail: 'Meaning depends on telling hues apart', severity: 'info' });
  } else if (access.colour === 'hint') {
    items.push({ key: 'colour-hint', glyph: 'colour', label: 'Colour hints', detail: 'Hue used as a secondary visual cue', severity: 'info' });
  }
  for (const m of Array.isArray(access.motor) ? access.motor : []) {
    items.push({ key: `motor-${m}`, glyph: GLYPH_ALIAS[m] || m, label: WORD[m] || m, detail: MOTOR_DETAIL[m] || 'Specific motor input', severity: 'info' });
  }
  if (access.pace === 'fast') {
    items.push({ key: 'pace-fast', glyph: 'pace', label: 'Fast reaction pace', detail: 'Quick responses required', severity: 'warn' });
  } else if (access.pace === 'timed') {
    items.push({ key: 'pace-timed', glyph: 'pace', label: 'Timed interactions', detail: 'Runs on timed windows or intervals', severity: 'info' });
  }
  return items;
}

/**
 * Renders pre-play accessibility gate markup for a toy.
 * @param {any} access
 */
export function gateHTML(access) {
  const items = gateItems(access);
  const warns = items.filter(it => it.severity === 'warn');
  // A flash-only warning keeps Section 3's headline wording.
  const strobeOnly = access?.flash === 'strobe' && warns.length === 1;
  const heading = strobeOnly
    ? `<h2 class="intro-gate-title is-warn" id="intro-gate-title">${glyph('flash')}<span>Fast flashing light</span></h2>`
    : `<h2 class="intro-gate-title" id="intro-gate-title">Accessibility check</h2>`;
  const rows = items.length
    ? `<div class="intro-gate-list">${items.map(it => `<div class="intro-gate-row${it.severity === 'warn' ? ' is-warn' : ''}">${glyph(it.glyph)}<span class="intro-gate-copy"><b>${it.label}</b><small>${it.detail}</small></span></div>`).join('')}</div>`
    : '<p class="intro-gate-empty">No sensory or motor flags are set on this toy.</p>';
  const calmNote = access?.calm ? 'Calm softens flashes, motion, and audio bursts.' : 'Calm skips the intro flash and reduces motion.';
  return `${heading}${rows}<p class="intro-gate-calm">${calmNote}</p>`;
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
 * @param {{ tier: string, webgpu: boolean } | null | undefined} tech
 * @param {boolean} [noGpu]
 */
export function techHTML(tech, noGpu = false) {
  if (!tech || !TAG[tech.tier]) return '';
  const tag = (/** @type {string} */ k, /** @type {string} */ cls) => `<span class="tag ${cls}" title="${TAG_NAME[k]}">${TAG[k]}</span>`;
  if (!tech.webgpu) return `<span class="tags">${tag(tech.tier, 'now')}</span>`;
  const hasGpu = typeof navigator !== 'undefined' && Boolean(/** @type {any} */ (navigator).gpu);
  return hasGpu && !noGpu ? `<span class="tags">${tag(tech.tier, '')}${tag('webgpu', 'now')}</span>`
    : `<span class="tags">${tag(tech.tier, '')}${tag('webgpu', 'off')}${tag('webgl2', 'now')}</span>`;
}
