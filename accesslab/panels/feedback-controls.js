// @ts-check
// Bar controls, settings and How to play editor inside the Feedback desk.
import { CONTROL_KINDS, CONTROL_LOCATIONS, CONTROL_SOURCES, NUDGE_MAX, blankControls } from '../control-schema.js';
import { createPreviewEye } from '../feedback-preview.js';
import { keyboardSvg } from '../../shared/glyphs.js';

const TABS = ['bar', 'settings', 'help', 'system'];
const SOURCE_NAMES = /** @type {Record<string, string>} */ ({
  signal: 'Signal capture',
  manual: 'Manual entry',
  own: 'Own bar',
  none: 'No controls',
});

// Pure data and diff helpers (schema-3 compatible).

/**
 * Maps a control entry to its player-facing menu tab.
 * @param {any} x
 * @returns {'bar' | 'settings' | 'system'}
 */
export function controlBucket(x) {
  if (x.location === 'bar' || x.location === 'canvas') return 'bar';
  if (x.location === 'settings') return 'settings';
  if (x.location === 'system' && (x.id === 'quality' || x.id === 'reset')) return 'settings';
  return 'system';
}

const canonicalOptions = (/** @type {any[]|undefined} */ opts) =>
  opts === undefined ? undefined : opts.map(o => ({
    value: String(o.value ?? ''),
    label: String(o.label ?? ''),
    ...(o.group ? { group: String(o.group) } : {}),
    ...(o.key ? { key: String(o.key) } : {}),
  }));

const canonicalControl = (/** @type {any} */ x) => ({
  kind: String(x.kind ?? ''),
  id: String(x.id ?? ''),
  location: String(x.location ?? ''),
  label: String(x.label ?? ''),
  ...(x.group ? { group: String(x.group) } : {}),
  ...(x.key ? { key: String(x.key) } : {}),
  ...(x.control ? { control: String(x.control) } : {}),
  ...(x.options !== undefined ? { options: canonicalOptions(x.options) } : {}),
  ...(x.delete ? { delete: true } : {}),
});

const canonicalEntry = (/** @type {any} */ x) => ({
  input: String(x.input ?? ''),
  label: String(x.label ?? ''),
  ...(x.delete ? { delete: true } : {}),
});

/**
 * Returns the edit state of a control row against its observed baseline.
 * @param {any} obs
 * @param {any} cur
 * @returns {'unchanged' | 'edited' | 'added' | 'deleted'}
 */
export function controlRowState(obs, cur) {
  if (cur?.delete) return 'deleted';
  if (!obs) return 'added';
  return JSON.stringify(canonicalControl(obs)) === JSON.stringify(canonicalControl(cur)) ? 'unchanged' : 'edited';
}

/**
 * Returns the edit state of a help row against its observed baseline.
 * @param {any} obs
 * @param {any} cur
 * @returns {'unchanged' | 'edited' | 'added' | 'deleted'}
 */
export function helpRowState(obs, cur) {
  if (cur?.delete) return 'deleted';
  if (!obs) return 'added';
  return JSON.stringify(canonicalEntry(obs)) === JSON.stringify(canonicalEntry(cur)) ? 'unchanged' : 'edited';
}

/**
 * Collapses sparse edits back to null whenever they match observed data identically.
 * @param {any} rec
 */
export function collapseCleanEdits(rec) {
  const o = rec.controls.observed, e = rec.controls.edits;
  if (e.index !== null && e.index.length === o.index.length
    && e.index.every((/** @type {any} */ x, /** @type {number} */ i) => controlRowState(o.index[i], x) === 'unchanged')) {
    e.index = null;
  }
  if (e.panel.entries !== null && e.panel.entries.length === o.panel.entries.length
    && e.panel.entries.every((/** @type {any} */ x, /** @type {number} */ i) => helpRowState(o.panel.entries[i], x) === 'unchanged')) {
    e.panel.entries = null;
  }
}

/**
 * Checks whether live Signal inspect output differs from the saved observed snapshot.
 * @param {any} observed
 * @param {any} live
 */
export function diffLiveInspect(observed, live) {
  if (!live) return false;
  const norm = (/** @type {any} */ d) => JSON.stringify({
    index: (d.index || []).map(canonicalControl),
    helpQuip: d.panel?.helpQuip ?? null,
    entries: (d.panel?.entries || []).map(canonicalEntry),
  });
  return norm(observed) !== norm(live);
}

/**
 * Turns an option label into a clean slug value.
 * @param {string} label
 */
export function slugifyOptionValue(label) {
  return String(label || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Counts player-meaningful edit slots across controls, help helper and help rows.
 * @param {any} rec
 */
export function countControlEdits(rec) {
  const o = rec.controls.observed, e = rec.controls.edits;
  let n = 0;
  if (e.index !== null) {
    e.index.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
      if (controlRowState(o.index[i], x) !== 'unchanged') n++;
    });
  }
  if (e.panel.helpQuip !== null) n++;
  if (e.panel.nudge != null) n++;
  if (e.panel.entries !== null) {
    e.panel.entries.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
      if (helpRowState(o.panel.entries[i], x) !== 'unchanged') n++;
    });
  }
  return n;
}

// DOM element builders.

const el = (/** @type {string} */ tag, cls = '', value = '') => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (value) n.textContent = value;
  return n;
};

const wordBtn = (/** @type {string} */ label, /** @type {() => void} */ fn, /** @type {boolean|null} */ pressed = null, cls = '') => {
  const b = /** @type {HTMLButtonElement} */ (el('button', `w ${cls}`.trim(), label));
  b.type = 'button';
  if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
  b.onclick = fn;
  return b;
};

const textInput = (/** @type {string|undefined} */ value, /** @type {string} */ hint, /** @type {(v: string) => void} */ set, label = hint, cls = '') => {
  const t = /** @type {HTMLInputElement} */ (el('input', cls));
  t.type = 'text';
  t.value = value ?? '';
  t.placeholder = hint;
  t.setAttribute('aria-label', label);
  t.oninput = () => set(t.value);
  return t;
};

const selectBox = (/** @type {string[]} */ words, /** @type {string} */ value, /** @type {(v: string) => void} */ set, /** @type {string} */ label, /** @type {Record<string, string>} */ names = {}) => {
  const s = /** @type {HTMLSelectElement} */ (el('select'));
  s.setAttribute('aria-label', label);
  s.append(...words.map(w => new Option(names[w] || w, w, false, w === value)));
  s.onchange = () => set(s.value);
  return s;
};

const cell = (/** @type {string} */ label, /** @type {Node} */ control, cls = '', hint = '') => {
  const wrap = el('label', `ctl-cell ${cls}`.trim());
  wrap.append(el('span', 'hd', label), control);
  if (hint) wrap.append(el('span', 'ctl-hint', hint));
  return wrap;
};

const kbdBadge = (/** @type {string} */ text) => el('kbd', 'sg-kbd', text);
const modifierKey = (/** @type {string} */ key) => ({
  control: 'Ctrl', ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift',
  command: '⌘', cmd: '⌘', option: '⌥', opt: '⌥',
}[key.toLowerCase()] || key.toUpperCase());
const keycap = (/** @type {string} */ text, /** @type {string} */ kind = '') => {
  const node = /** @type {HTMLElement} */ (kbdBadge(text));
  node.classList.add('ctl-keycap');
  if (kind) node.classList.add(`is-${kind}`);
  return node;
};

const MOUSE = 'M3 6.5a3.5 3.5 0 0 1 7 0v3a3.5 3.5 0 0 1-7 0z';
const LEFT = `<path d="${MOUSE}M3 7h7M6.5 3v4"/><path class="solid" d="M6.5 3A3.5 3.5 0 0 0 3 6.5V7h3.5z"/>`;
const RIGHT = `<path d="${MOUSE}M3 7h7M6.5 3v4"/><path class="solid" d="M6.5 3a3.5 3.5 0 0 1 3.5 3.5V7H6.5z"/>`;
// Touch: a fingertip is a dot in a ring, the mouse's size.
const POINT = '<circle class="solid" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/>';
// Two or three fingers: dots of one size in the mouse's footprint.
const TWO = '<circle class="solid" cx="4.5" cy="5.5" r="2"/><circle class="solid" cx="8.5" cy="10.5" r="2"/>';
const THREE = '<circle class="solid" cx="3.5" cy="5.5" r="1.8"/><circle class="solid" cx="9.5" cy="5.5" r="1.8"/><circle class="solid" cx="6.5" cy="11" r="1.8"/>';
// Pinch: two fingers on one line; the arrows show where they go.
const PINCH_OUT = '<circle class="solid" cx="9" cy="8" r="2"/><circle class="solid" cx="15" cy="8" r="2"/><path d="M6 8H2.5M4 6.5 2.5 8 4 9.5M18 8h3.5M20 6.5 21.5 8 20 9.5"/>';
const PINCH_IN = '<circle class="solid" cx="3.5" cy="8" r="2"/><circle class="solid" cx="20.5" cy="8" r="2"/><path d="M7 8h4M9.5 6.5 11 8 9.5 9.5M17 8h-4M14.5 6.5 13 8 14.5 9.5"/>';
const MOVE = '<path d="M13 8h8M15 6l-2 2 2 2M19 6l2 2-2 2"/>';
// A hold: a dot where the press starts, a line to the release (Tom, 2026-12-13).
const STAY = '<circle class="solid" cx="14" cy="8" r="1.5"/><path d="M14 8h6.5M20.5 5.5v5"/>';
const STAY_MOVE = '<circle class="solid" cx="14" cy="8" r="1.5"/><path d="M14 8h7M19 6l2 2-2 2"/>';
const ROUND = '<path d="M17 4a4 4 0 1 1-3.46 2M11.47 6.75 13.54 6l.38 2.17"/>';
const GESTURES = {
  click: LEFT, 'right-click': RIGHT, 'double-click': LEFT,
  drag: LEFT + MOVE, 'right-drag': RIGHT + MOVE,
  hold: LEFT + STAY, 'hold + drag': LEFT + STAY_MOVE,
  circle: LEFT + ROUND, 'touch-circle': POINT + ROUND,
  move: `<path d="${MOUSE}M3 7h7M6.5 3v4"/>${MOVE}`,
  release: `<path d="${MOUSE}M3 7h7M6.5 3v4"/><path d="M17 11V5M14.5 7.5 17 5l2.5 2.5"/>`,
  'touch-release': '<circle cx="6.5" cy="8" r="4.5"/><path d="M17 11V5M14.5 7.5 17 5l2.5 2.5"/>',
  scroll: `<path d="${MOUSE}"/><rect class="solid" x="5.75" y="4.5" width="1.5" height="3.2" rx="0.75"/><path d="M15 6.5l2-2 2 2M15 9.5l2 2 2-2"/>`,
  tap: POINT, 'double-tap': POINT,
  'long-press': POINT + STAY, 'touch-drag': POINT + MOVE,
  'touch-hold-drag': POINT + STAY_MOVE,
  'two-finger tap': TWO, 'two-finger drag': TWO + MOVE, 'three-finger drag': THREE + MOVE,
  pinch: PINCH_IN, 'pinch out': PINCH_OUT, 'pinch in': PINCH_IN,
  'scroll up': `<path d="${MOUSE}"/><rect class="solid" x="5.75" y="7" width="1.5" height="3.2" rx="0.75"/><path d="M17 11V5M14.5 7.5 17 5l2.5 2.5"/>`,
  'scroll down': `<path d="${MOUSE}"/><rect class="solid" x="5.75" y="4" width="1.5" height="3.2" rx="0.75"/><path d="M17 5v6m-2.5-2.5L17 11l2.5-2.5"/>`,
};
const TOUCH_GESTURES = {
  release: 'touch-release', click: 'tap', 'double-click': 'double-tap',
  'right-click': 'long-press', drag: 'touch-drag', 'right-drag': 'two-finger drag',
  hold: 'long-press', 'hold + drag': 'touch-hold-drag', scroll: 'pinch',
  circle: 'touch-circle', move: 'touch-drag',
  'scroll up': 'pinch out', 'scroll down': 'pinch in',
};
const INPUT_KINDS = ['hold + drag', 'two-finger tap', 'two-finger drag', 'three-finger drag', 'scroll up', 'scroll down', 'pinch out', 'pinch in', 'release', 'right-drag', 'right-click', 'double-click', 'long-press', 'double-tap', 'click', 'tap', 'drag', 'hold', 'scroll', 'pinch', 'circle', 'move'];

export function inputPreview(/** @type {string} */ input, /** @type {boolean} */ mobile) {
  const wrap = el('span', 'sg-input');
  const word = input.toLowerCase().trim();
  if (/^(ctrl|control|alt|shift|cmd|command|option|opt)$/.test(word)) {
    const cap = keycap(modifierKey(word));
    cap.setAttribute('aria-label', word);
    wrap.append(cap);
    return wrap;
  }
  if (word === 'azerty') {
    wrap.insertAdjacentHTML('beforeend', keyboardSvg('AZERTY keyboard'));
    return wrap;
  }
  if (['bksp', 'backspace'].includes(word)) {
    const cap = keycap('⌫', 'backspace');
    cap.setAttribute('aria-label', 'Backspace');
    wrap.append(cap);
    return wrap;
  }
  if (['space', 'spacebar'].includes(word)) {
    const cap = keycap('', 'spacebar');
    cap.setAttribute('aria-label', 'Space');
    wrap.append(cap);
    return wrap;
  }
  if (['arrows', 'arrow keys', 'cursor keys'].includes(word)) {
    const row = el('span', 'ctl-keyRow ctl-arrows');
    for (const arrow of ['←', '↑', '↓', '→']) row.append(keycap(arrow));
    wrap.append(row);
    return wrap;
  }
  const mod = word.match(/^(shift|ctrl|control|alt|cmd|command|option|opt)\s*\+\s*(.+)$/);
  if (mod && INPUT_KINDS.some(k => mod[2].startsWith(k))) {
    wrap.append(keycap(modifierKey(mod[1])), inputPreview(mod[2], mobile));
    return wrap;
  }
  const aliases = { arrows: '← → ↑ ↓', type: 'a-z', hover: 'move', swipe: 'drag', press: 'click' };
  let normalized = word.replace(/^(arrows|type|hover|swipe|press)\b/, k => aliases[k]);
  let kind = INPUT_KINDS.find(k => normalized.startsWith(k));
  if (!kind) {
    const keys = normalized.split(/\s+/).flatMap(k => k.length > 1 && !/^[←→↑↓]+$/.test(k) ? k.split(/[\/+]+/) : [k]).filter(Boolean);
    keys.filter((k, i) => !(k === '+' && i > 0 && i < keys.length - 1)).forEach(k => wrap.append(keycap(/^(ctrl|control|alt|shift|cmd|command|option|opt)$/.test(k) ? modifierKey(k) : k.length === 1 ? k.toUpperCase() : k)));
    return wrap;
  }
  const rest = normalized.slice(kind.length).trim();
  const repeated = kind.startsWith('double');
  if (mobile && TOUCH_GESTURES[kind]) kind = TOUCH_GESTURES[kind];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = GESTURES[kind] || '';
  wrap.append(svg);
  if (repeated) wrap.append(el('small', '', '2×'));
  if (rest) wrap.append(el('small', '', rest));
  return wrap;
}

/**
 * Renders the unified Bar controls, settings and How to play editor.
 * @param {HTMLElement} host
 * @param {any} rec
 * @param {() => void} touch
 * @param {() => Promise<any> | any} capture
 * @param {{
 *   onSummary?: () => void,
 *   tab?: string,
 *   setTab?: (t: string) => void,
 *   liveData?: any,
 *   expanded?: Set<number>,
 *   helpDevice?: 'mouse'|'mobile',
 *   setHelpDevice?: (device: 'mouse'|'mobile') => void,
 *   previewed?: boolean,
 * }} [opts]
 */
export function renderControlPanel(host, rec, touch, capture, opts = {}) {
  const c = rec.controls, o = c.observed, e = c.edits;
  const expanded = opts.expanded ?? new Set();
  let activeTab = TABS.includes(opts.tab || '') ? /** @type {string} */ (opts.tab) : 'bar';
  const manual = ['manual', 'own'].includes(o.source);

  const ensureIndex = () => {
    if (manual) return o.index;
    e.index ??= structuredClone(o.index);
    return e.index;
  };
  const ensureEntries = () => {
    if (manual) return o.panel.entries;
    e.panel.entries ??= structuredClone(o.panel.entries);
    return e.panel.entries;
  };

  const commitInline = () => {
    if (!manual) collapseCleanEdits(rec);
    updateBarCounts();
    opts.onSummary?.();
    touch();
  };

  const rerender = (nextTab = activeTab, dirty = true) => {
    activeTab = nextTab;
    opts.setTab?.(activeTab);
    if (!manual) collapseCleanEdits(rec);
    if (dirty) {
      opts.onSummary?.();
      touch();
    }
    renderControlPanel(host, rec, touch, capture, { ...opts, tab: activeTab, expanded });
  };

  const applyLive = (/** @type {any} */ data) => {
    rec.controls.observed = { source: 'signal', captured: new Date().toISOString().slice(0, 10), ...structuredClone(data) };
    expanded.clear();
    rerender(activeTab, true);
  };

  const box = el('div', 'ctl');
  const status = el('p', 'status');
  status.setAttribute('role', 'status');

  // Shell bar menu: Bar / Settings / Help / System // Sync / Reset edits.
  const nav = el('div', 'bar ctl-bar');
  nav.setAttribute('role', 'tablist');
  nav.setAttribute('aria-label', 'Bar controls menu');

  /** @type {Record<string, HTMLElement>} */
  const tabCountEls = {};
  const tabLabels = /** @type {[string, string][]} */ ([
    ['bar', 'Bar'],
    ['settings', 'Settings'],
    ['help', 'Help'],
    ['system', 'System'],
  ]);
  tabLabels.forEach(([id, label], idx) => {
    if (idx) nav.append(el('span', 'sl', '/'));
    const b = wordBtn('', () => rerender(id, false), activeTab === id);
    b.setAttribute('role', 'tab');
    b.dataset.controlTab = id;
    b.setAttribute('aria-selected', String(activeTab === id));
    const num = el('small', 'ctl-cnt');
    tabCountEls[id] = num;
    b.append(document.createTextNode(label + ' '), num);
    if (['bar', 'settings', 'help'].includes(id)) {
      b.append(createPreviewEye(Boolean(opts.previewed)));
    }
    nav.append(b);
  });

  const liveDiffers = !manual && diffLiveInspect(o, opts.liveData);
  const canQuickCapture = !manual && (liveDiffers || o.source === 'none');
  nav.append(el('span', 'sl sl-sys', '//'));

  if (canQuickCapture) {
    const syncBtn = wordBtn(liveDiffers ? 'Sync live bar' : 'Capture live bar', async () => {
      if (opts.liveData) { applyLive(opts.liveData); return; }
      syncBtn.disabled = true; syncBtn.textContent = 'Capturing…'; status.textContent = '';
      try { applyLive(await capture()); } catch (err) {
        syncBtn.textContent = 'Capture live bar'; syncBtn.disabled = false;
        status.textContent = String(/** @type {any} */ (err)?.message || err);
      }
    }, null, liveDiffers ? 'ctl-sync' : '');
    nav.append(syncBtn);
  }

  const resetBtn = wordBtn('Reset edits', () => {
    rec.controls.edits = blankControls().edits;
    expanded.clear();
    rerender(activeTab, true);
  });
  nav.append(resetBtn);

  const updateBarCounts = () => {
    const list = e.index ?? o.index;
    const entries = e.panel.entries ?? o.panel.entries;
    const helpBase = rec.snapshot?.helpQuip ?? o.panel.helpQuip ?? '';
    const helpCur = e.panel.helpQuip ?? helpBase;
    tabCountEls.bar.textContent = String(list.filter((/** @type {any} */ x) => controlBucket(x) === 'bar').length);
    tabCountEls.settings.textContent = String(list.filter((/** @type {any} */ x) => controlBucket(x) === 'settings').length);
    tabCountEls.help.textContent = String(entries.length + (helpCur.trim() ? 1 : 0));
    tabCountEls.system.textContent = String(list.filter((/** @type {any} */ x) => controlBucket(x) === 'system').length);
    const edits = countControlEdits(rec);
    resetBtn.disabled = edits === 0;
    resetBtn.textContent = edits ? `Reset ${edits} edit${edits === 1 ? '' : 's'}` : 'Reset edits';
  };
  updateBarCounts();

  box.append(nav, status);

  // ---- Help tab: Pane 1 helper text + Pane 2 inline keycap/gesture rows ----
  if (activeTab === 'help') {
    const panel = el('section', 'ctl-panel');
    const helpBase = rec.snapshot?.helpQuip ?? o.panel.helpQuip ?? '';
    const helpCur = e.panel.helpQuip ?? helpBase;
    const p1Head = el('div', 'ctl-secHead');
    const p1Title = el('span', 'hd');
    const p1Mark = el('span', 'editMark', 'edited');
    const p1Changed = e.panel.helpQuip !== null && helpCur !== helpBase;
    p1Mark.hidden = !p1Changed;
    p1Title.append('How to play · pane 1 ', p1Mark, createPreviewEye(Boolean(opts.previewed)));
    const resetHelp = wordBtn('Reset helper', () => {
      e.panel.helpQuip = null;
      rerender('help', true);
    });
    resetHelp.disabled = e.panel.helpQuip === null;
    p1Head.append(p1Title, resetHelp);

    const quip = /** @type {HTMLTextAreaElement} */ (el('textarea', 'ctl-quip'));
    quip.id = 'ctl-helpQuip';
    quip.rows = 2;
    quip.value = helpCur;
    quip.placeholder = helpBase || 'Short player hint shown at the top of How to play…';
    quip.setAttribute('aria-label', 'How to play helper text');
    quip.dataset.changed = String(p1Changed);
    quip.oninput = () => {
      const next = quip.value;
      e.panel.helpQuip = next === helpBase ? null : next;
      const dirty = e.panel.helpQuip !== null && next !== helpBase;
      quip.dataset.changed = String(dirty);
      p1Mark.hidden = !dirty;
      resetHelp.disabled = e.panel.helpQuip === null;
      commitInline();
    };
    panel.append(p1Head, quip);

    const p2Head = el('div', 'ctl-secHead ctl-p2');
    const helpDevice = opts.helpDevice === 'mobile' ? 'mobile' : 'mouse';
    const devicePicker = el('div', 'seg ctl-device');
    devicePicker.setAttribute('role', 'group');
    devicePicker.setAttribute('aria-label', 'Help gesture icon preview');
    for (const [device, label] of /** @type {const} */ ([['mouse', 'MKB'], ['mobile', 'Mobile']])) {
      devicePicker.append(wordBtn(label, () => {
        opts.helpDevice = device;
        opts.setHelpDevice?.(device);
        rerender('help', false);
      }, helpDevice === device));
    }
    const p2Title = el('span', 'hd');
    p2Title.append('How to play · pane 2 ', createPreviewEye(Boolean(opts.previewed)));
    p2Head.append(
      p2Title,
      devicePicker,
      wordBtn('+ Help row', () => {
        ensureEntries().push({ input: '', label: '' });
        rerender('help', true);
      }));
    panel.append(p2Head);

    const keyLegend = el('div', 'ctl-keyLegend');
    keyLegend.setAttribute('aria-label', 'Key and gesture preview legend');
    const keyLine = el('span', 'ctl-keyLegendLine');
    keyLine.append(document.createTextNode('KEYS  AZERTY = keyboard · bksp = backspace · space = spacebar · arrows = '));
    const legendArrows = el('span', 'ctl-keyRow ctl-arrows ctl-legendArrows');
    for (const arrow of ['←', '↑', '↓', '→']) legendArrows.append(keycap(arrow));
    keyLine.append(legendArrows, document.createTextNode(' cursor keys'));
    keyLegend.append(
      keyLine,
      el('span', 'ctl-keyLegendLine', 'MODIFIERS  Ctrl / Alt (Windows) · ⌘ Command / ⌥ Option (Mac)'),
      el('span', 'ctl-keyLegendLine', 'GESTURES  MKB: click, scroll · Mobile: tap, pinch · scroll up = pinch out / zoom in; down = pinch in / zoom out'));
    panel.append(keyLegend);

    const shown = e.panel.entries ?? o.panel.entries;
    if (!shown.length) {
      panel.append(el('p', 'ctl-empty', 'No help rows yet. Click + Help row to add one.'));
    } else {
      const cols = el('div', 'ctl-helpRow ctl-helpCols');
      cols.append(el('span', 'hd', 'Keycap'), el('span', 'hd', 'Input / Key'), el('span', 'hd', 'Instruction'), el('span', 'hd', 'Order & action'));
      panel.append(cols);

      shown.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
        const obs = manual ? null : o.panel.entries[i];
        const state = manual ? (x.delete ? 'deleted' : 'unchanged') : helpRowState(obs, x);
        const rowEl = el('div', `ctl-helpRow${x.delete ? ' is-deleted' : ''}`);
        const preview = el('span', 'ctl-kbdCell');
        const paintPreview = (/** @type {string} */ val) => {
          preview.replaceChildren(val.trim() ? inputPreview(val, helpDevice === 'mobile') : el('span', 'mono ctl-dim', '–'));
        };
        paintPreview(x.input);

        const inKey = textInput(x.input, 'Gesture or key', v => {
          const list = ensureEntries();
          list[i].input = v;
          paintPreview(v);
          commitInline();
        }, `Help row ${i + 1} input`, 'mono');

        const inLab = textInput(x.label, 'What it does', v => {
          const list = ensureEntries();
          list[i].label = v;
          commitInline();
        }, `Help row ${i + 1} instruction`);

        const acts = el('div', 'ctl-rowActs');
        const up = wordBtn('↑', () => {
          const list = ensureEntries();
          if (i) [list[i - 1], list[i]] = [list[i], list[i - 1]];
          rerender('help', true);
        });
        const down = wordBtn('↓', () => {
          const list = ensureEntries();
          if (i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
          rerender('help', true);
        });
        up.disabled = i === 0;
        down.disabled = i === shown.length - 1;
        up.setAttribute('aria-label', `Move help row ${i + 1} up`);
        down.setAttribute('aria-label', `Move help row ${i + 1} down`);

        if (state === 'added' || manual) {
          const rm = wordBtn('Remove', () => {
            ensureEntries().splice(i, 1);
            rerender('help', true);
          });
          acts.append(up, down, rm);
        } else {
          if (state === 'edited') {
            acts.append(wordBtn('Undo', () => {
              const list = ensureEntries();
              list[i] = structuredClone(obs);
              rerender('help', true);
            }));
          }
          acts.append(up, down, wordBtn(x.delete ? 'Restore' : 'Delete', () => {
            const list = ensureEntries();
            list[i].delete = !list[i].delete;
            if (!list[i].delete) delete list[i].delete;
            rerender('help', true);
          }, !!x.delete, 'ctl-del'));
        }
        rowEl.append(preview, inKey, inLab, acts);
        panel.append(rowEl);
      });
    }

    // ---- Nudge: up to four quiet lines the toy shows once (shared/nudge.ts) ----
    const nudgeBase = /** @type {{ input: string, text: string }[]} */ (rec.snapshot?.nudge ?? []);
    const nudgeCur = e.panel.nudge ?? nudgeBase;
    const ensureNudge = () => (e.panel.nudge ??= structuredClone(nudgeBase));
    // An edit that matches toys.json again is no edit.
    const settleNudge = () => {
      if (e.panel.nudge && JSON.stringify(e.panel.nudge) === JSON.stringify(nudgeBase)) e.panel.nudge = null;
      nMark.hidden = e.panel.nudge == null;
      resetNudge.disabled = e.panel.nudge == null;
    };
    const nHead = el('div', 'ctl-secHead ctl-p2');
    const nTitle = el('span', 'hd');
    const nMark = el('span', 'editMark', 'edited');
    nTitle.append(`Nudge · ${NUDGE_MAX} at most `, nMark, createPreviewEye(Boolean(opts.previewed)));
    const resetNudge = wordBtn('Reset nudge', () => {
      e.panel.nudge = null;
      rerender('help', true);
    });
    const addNudge = wordBtn('+ Nudge', () => {
      ensureNudge().push({ input: '', text: '' });
      rerender('help', true);
    });
    addNudge.disabled = nudgeCur.length >= NUDGE_MAX;
    nHead.append(nTitle, resetNudge, addNudge);
    panel.append(nHead);
    settleNudge();
    if (!nudgeCur.length) {
      panel.append(el('p', 'ctl-empty', 'No nudge yet. The toy shows each line once, after a quiet spell, one at a time.'));
    } else {
      const nCols = el('div', 'ctl-helpRow ctl-helpCols');
      nCols.append(el('span', 'hd', 'Keycap'), el('span', 'hd', 'Input / Key'), el('span', 'hd', 'Line'), el('span', 'hd', 'Order & action'));
      panel.append(nCols);
      nudgeCur.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
        const rowEl = el('div', 'ctl-helpRow');
        const preview = el('span', 'ctl-kbdCell');
        const paint = (/** @type {string} */ val) => {
          preview.replaceChildren(val.trim() ? inputPreview(val, helpDevice === 'mobile') : el('span', 'mono ctl-dim', '–'));
        };
        paint(x.input);
        const inKey = textInput(x.input, 'Gesture or key', v => {
          ensureNudge()[i].input = v;
          paint(v);
          settleNudge();
          commitInline();
        }, `Nudge ${i + 1} input`, 'mono');
        const inText = textInput(x.text, 'The line, such as Type to spell', v => {
          ensureNudge()[i].text = v;
          settleNudge();
          commitInline();
        }, `Nudge ${i + 1} line`);
        const acts = el('div', 'ctl-rowActs');
        const up = wordBtn('↑', () => {
          const list = ensureNudge();
          if (i) [list[i - 1], list[i]] = [list[i], list[i - 1]];
          rerender('help', true);
        });
        up.disabled = i === 0;
        up.setAttribute('aria-label', `Move nudge ${i + 1} up`);
        acts.append(up, wordBtn('Remove', () => {
          ensureNudge().splice(i, 1);
          rerender('help', true);
        }));
        rowEl.append(preview, inKey, inText, acts);
        panel.append(rowEl);
      });
    }
    box.append(panel);
    host.replaceChildren(box);
    return;
  }

  // ---- Controls ledger (Bar, Settings, System) ----
  const activeList = e.index ?? o.index;
  const pairs = activeList
    .map((/** @type {any} */ x, /** @type {number} */ i) => ({ x, i, obs: manual ? null : o.index[i] }))
    .filter(({ x }) => controlBucket(x) === activeTab);

  // Header strip with contextual + Add buttons.
  const head = el('div', 'ctl-secHead');
  const titleMap = /** @type {Record<string, string>} */ ({
    bar: 'Control bar & toy-surface actions',
    settings: 'Settings panel rows',
    system: 'Built-in shell controls',
  });
  const headLabel = el('span', 'hd', `${titleMap[activeTab]}${o.captured && !manual ? ` · ${o.captured}` : ''}`);
  if (['bar', 'settings'].includes(activeTab)) headLabel.append(createPreviewEye(Boolean(opts.previewed)));
  head.append(headLabel);

  const addNew = (/** @type {string} */ kind, /** @type {string} */ location, /** @type {string} */ prefix) => {
    const list = ensureIndex();
    const idx = list.length;
    list.push({ kind, id: `${prefix}-${idx + 1}`, location, label: '' });
    expanded.add(idx);
    rerender(activeTab, true);
  };
  if (activeTab === 'bar') {
    head.append(
      wordBtn('+ Bar control', () => addNew('action', 'bar', 'bar')),
      wordBtn('+ Gesture', () => addNew('gesture', 'canvas', 'gesture')));
  } else if (activeTab === 'settings') {
    head.append(wordBtn('+ Setting', () => addNew('setting', 'settings', 'setting')));
  } else {
    head.append(wordBtn('+ System row', () => addNew('system', 'system', 'system')));
  }
  box.append(head);

  if (o.source === 'none' && !activeList.length) {
    const emptyBar = el('div', 'ctl-emptyRow');
    emptyBar.append(
      el('p', 'ctl-empty', 'Open the live bar to auto-read controls, or switch to Manual entry for a custom bar.'),
      wordBtn('Switch to Manual entry', () => {
        o.source = 'manual';
        o.captured = new Date().toISOString().slice(0, 10);
        rerender(activeTab, true);
      }));
    box.append(emptyBar);
  } else if (!pairs.length) {
    box.append(el('p', 'ctl-empty', `No ${titleMap[activeTab].toLowerCase()} yet.`));
  }

  /**
   * Builds a single expandable ledger row with in-place summary updates.
   * @param {{ x: any, i: number, obs: any }} entry
   */
  const buildRow = ({ x, i, obs }) => {
    const isOpen = expanded.has(i);
    const rowWrap = el('div', `ctl-row${isOpen ? ' is-open' : ''}${x.delete ? ' is-deleted' : ''}`);
    const rowHead = el('div', 'ctl-rowHead');
    const mainInfo = el('div', 'ctl-rowMain');
    const titleEl = el('span', 'ctl-rowTitle');
    const liveEl = el('span', 'mono ctl-rowLive');
    const metaEl = el('span', 'mono ctl-rowMeta');
    const kbdHost = el('span', 'ctl-rowKbd');
    const badgeEl = el('span', 'ctl-badge');
    mainInfo.append(titleEl, liveEl, metaEl, kbdHost, badgeEl);

    const acts = el('div', 'ctl-rowActs');
    const editBtn = wordBtn(isOpen ? 'Done' : 'Edit', () => {
      const openNow = !expanded.has(i);
      if (openNow) expanded.add(i); else expanded.delete(i);
      rowWrap.classList.toggle('is-open', openNow);
      editor.hidden = !openNow;
      editBtn.textContent = openNow ? 'Done' : 'Edit';
      editBtn.setAttribute('aria-pressed', String(openNow));
    }, isOpen);

    const undoBtn = wordBtn('Undo', () => {
      const list = ensureIndex();
      list[i] = structuredClone(obs);
      rerender(activeTab, true);
    });

    const delBtn = (!manual && obs)
      ? wordBtn(x.delete ? 'Restore' : 'Delete', () => {
          const list = ensureIndex();
          list[i].delete = !list[i].delete;
          if (!list[i].delete) delete list[i].delete;
          rerender(activeTab, true);
        }, !!x.delete, 'ctl-del')
      : wordBtn('Remove', () => {
          ensureIndex().splice(i, 1);
          expanded.delete(i);
          rerender(activeTab, true);
        });

    acts.append(editBtn, undoBtn, delBtn);
    rowHead.append(mainInfo, acts);

    const paintSummary = (/** @type {any} */ cur) => {
      const st = manual ? (cur.delete ? 'deleted' : 'unchanged') : controlRowState(obs, cur);
      rowWrap.classList.toggle('is-deleted', !!cur.delete);
      titleEl.replaceChildren(document.createTextNode(cur.label || cur.id || 'Untitled control'));
      if (['bar', 'settings'].includes(activeTab) && cur.location !== 'canvas') {
        titleEl.append(createPreviewEye(Boolean(opts.previewed)));
      }
      liveEl.textContent = cur.value && cur.value !== cur.label ? `· ${cur.value}` : '';
      liveEl.hidden = !liveEl.textContent;
      const metaParts = [cur.location !== activeTab ? `${cur.location} · ${cur.kind}` : cur.kind];
      if (cur.options?.length) metaParts.push(`${cur.options.length} opt${cur.options.length === 1 ? '' : 's'}`);
      metaEl.textContent = metaParts.join(' · ');
      kbdHost.replaceChildren(...(cur.key ? [kbdBadge(cur.key)] : []));
      badgeEl.dataset.state = st;
      badgeEl.textContent = st === 'unchanged' ? '' : st;
      badgeEl.hidden = st === 'unchanged';
      undoBtn.hidden = manual || st !== 'edited';
    };
    paintSummary(x);

    // Inline editor panel (expanded on demand).
    const editor = el('div', 'ctl-editor');
    editor.hidden = !isOpen;

    const getCur = () => (e.index ?? o.index)[i];
    const editField = (/** @type {(cur: any) => void} */ mutate, structural = false) => {
      const list = ensureIndex();
      mutate(list[i]);
      if (structural) { rerender(activeTab, true); return; }
      paintSummary(list[i]);
      commitInline();
    };

    const primaryGrid = el('div', 'ctl-gridPrimary');
    primaryGrid.append(
      cell('Visible label', textInput(x.label, 'Label shown to player', v => editField(cur => { cur.label = v; }), `Control ${i + 1} visible label`), 'ctl-span2'),
      cell('Key', textInput(x.key || '', 'Shortcut', v => editField(cur => { if (v) cur.key = v; else delete cur.key; }), `Control ${i + 1} key`, 'mono')),
      cell('Group', textInput(x.group || '', 'Optional group', v => editField(cur => { if (v) cur.group = v; else delete cur.group; }), `Control ${i + 1} group`)));

    const schemaGrid = el('div', 'ctl-gridSchema');
    schemaGrid.append(
      cell('Where it appears', selectBox(CONTROL_LOCATIONS, x.location, v => editField(cur => { cur.location = v; }, true), `Control ${i + 1} location`, {
        bar: 'Control bar', settings: 'Settings panel', canvas: 'Toy surface', system: 'Shell controls',
      }), '', 'Choose the surface where players find this control.'),
      cell('Control type', selectBox(CONTROL_KINDS, x.kind, v => editField(cur => { cur.kind = v; }, true), `Control ${i + 1} type`, {
        action: 'Button / action', choice: 'Choice', slider: 'Slider', setting: 'Setting row', gesture: 'Gesture', system: 'System control',
      }), '', 'Choose what the control does: action, choice, slider, setting row, gesture or system control.'),
      cell('ID', textInput(x.id, 'control-id', v => editField(cur => { cur.id = v; }), `Control ${i + 1} id`, 'mono')));

    editor.append(primaryGrid, schemaGrid);

    // Structured options sub-editor (no pipe-delimited text).
    const hasOptions = x.options !== undefined || x.kind === 'choice';
    const optSection = el('div', 'ctl-opts');
    if (hasOptions) {
      const optHead = el('div', 'ctl-secHead');
      optHead.append(
        el('span', 'hd', 'Options'),
        wordBtn('+ Option', () => editField(cur => {
          cur.options ??= [];
          cur.options.push({ value: '', label: '' });
        }, true)));
      optSection.append(optHead);

      const listOpts = x.options || [];
      if (!listOpts.length) {
        optSection.append(el('p', 'ctl-empty', 'No options yet.'));
      } else {
        const hdr = el('div', 'ctl-optRow ctl-optCols');
        hdr.append(el('span', 'hd', 'Label'), el('span', 'hd', 'Key'), el('span', 'hd', 'Value'), el('span', 'hd', 'Order'));
        optSection.append(hdr);
        listOpts.forEach((/** @type {any} */ opt, /** @type {number} */ oi) => {
          const oRow = el('div', 'ctl-optRow');
          let customValue = Boolean(opt.value && opt.value !== slugifyOptionValue(opt.label));
          const valInput = textInput(opt.value, 'value-id', v => {
            customValue = true;
            editField(cur => { cur.options[oi].value = v; });
          }, `Option ${oi + 1} value`, 'mono');
          const labInput = textInput(opt.label, 'Option label', v => {
            editField(cur => {
              cur.options[oi].label = v;
              if (!customValue) {
                const slug = slugifyOptionValue(v);
                cur.options[oi].value = slug;
                valInput.value = slug;
              }
            });
          }, `Option ${oi + 1} label`);
          const keyInput = textInput(opt.key || '', 'Key', v => {
            editField(cur => {
              if (v) cur.options[oi].key = v;
              else delete cur.options[oi].key;
            });
          }, `Option ${oi + 1} key`, 'mono');
          const oActs = el('div', 'ctl-rowActs');
          const oUp = wordBtn('↑', () => editField(cur => {
            if (oi) [cur.options[oi - 1], cur.options[oi]] = [cur.options[oi], cur.options[oi - 1]];
          }, true));
          const oDown = wordBtn('↓', () => editField(cur => {
            if (oi < cur.options.length - 1) [cur.options[oi + 1], cur.options[oi]] = [cur.options[oi], cur.options[oi + 1]];
          }, true));
          const oRm = wordBtn('×', () => editField(cur => {
            cur.options.splice(oi, 1);
            if (!cur.options.length && cur.kind !== 'choice') delete cur.options;
          }, true));
          oUp.disabled = oi === 0;
          oDown.disabled = oi === listOpts.length - 1;
          oUp.setAttribute('aria-label', `Move option ${oi + 1} up`);
          oDown.setAttribute('aria-label', `Move option ${oi + 1} down`);
          oRm.setAttribute('aria-label', `Remove option ${oi + 1}`);
          oActs.append(oUp, oDown, oRm);
          oRow.append(labInput, keyInput, valInput, oActs);
          optSection.append(oRow);
        });
      }
      editor.append(optSection);
    } else if (x.kind === 'setting' || x.kind === 'action') {
      const optFoot = el('div', 'ctl-optFoot');
      optFoot.append(wordBtn('+ Add options list', () => editField(cur => {
        cur.options = [{ value: '', label: '' }];
      }, true)));
      editor.append(optFoot);
    }

    void getCur;
    rowWrap.append(rowHead, editor);
    return rowWrap;
  };

  if (pairs.length) {
    const ledger = el('div', 'ctl-ledger');
    if (activeTab === 'settings') {
      // Group settings cleanly by group name (Picture, Motion, System, etc.).
      /** @type {Map<string, typeof pairs>} */
      const groups = new Map();
      for (const entry of pairs) {
        const g = entry.x.group || (entry.x.location === 'system' ? 'System' : 'General');
        groups.set(g, [...(groups.get(g) || []), entry]);
      }
      const showHeaders = groups.size > 1 || [...groups.keys()][0] !== 'General';
      for (const [groupName, items] of groups) {
        if (showHeaders) ledger.append(el('p', 'hd ctl-grpHd', groupName));
        for (const entry of items) ledger.append(buildRow(entry));
      }
    } else {
      for (const entry of pairs) ledger.append(buildRow(entry));
    }
    box.append(ledger);
  }

  // System tab also hosts the Source selector and manual capture utility.
  if (activeTab === 'system') {
    const sysFoot = el('div', 'ctl-sysFoot');
    const srcLabel = el('label', 'field');
    srcLabel.append(
      el('span', 'hd', 'Source'),
      selectBox(CONTROL_SOURCES, o.source, v => {
        o.source = v;
        if (['manual', 'own'].includes(v) && !o.captured) o.captured = new Date().toISOString().slice(0, 10);
        rerender('system', true);
      }, 'Control source', SOURCE_NAMES));
    sysFoot.append(srcLabel);
    if (!manual) {
      const capBtn = wordBtn('Re-capture from toy', async () => {
        capBtn.disabled = true; capBtn.textContent = 'Capturing…'; status.textContent = '';
        try { applyLive(await capture()); } catch (err) {
          capBtn.textContent = 'Re-capture from toy'; capBtn.disabled = false;
          status.textContent = String(/** @type {any} */ (err)?.message || err);
        }
      });
      sysFoot.append(capBtn);
    }
    box.append(sysFoot);
  }

  host.replaceChildren(box);
}
