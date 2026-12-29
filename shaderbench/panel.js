// @ts-check
// The card panel: one layout for every Shader bench card, built from its data in cards.js.
// Order: run, backend, the card's own rows, model, compare, module knobs, lab knobs.
import { marksOf } from './cards.js';
import { autoMode } from '../shared/signal-core.js';
import { FIG_H, FIG_W } from './figs.js';
import { defaultValues, neutralValues, sidesOf, wiring } from './values.js';

/** @typedef {Record<string, any>} Values */
/**
 * @typedef {object} PanelOpts
 * @property {string} id
 * @property {any} card
 * @property {Values} v The knobs' values; the panel writes to them.
 * @property {ReturnType<typeof import('./frame.js').cardFrame>} frame
 * @property {HTMLElement} view The picture's box.
 * @property {import('./values.js').Audit} [audit]
 * @property {{ left: string | null, right: string }} cmp Compare's two sides.
 * @property {Record<string, boolean>} parts Which parts of the post chain run.
 * @property {(k: string, lo: number, hi: number) => HTMLElement[]} under What sits under a knob: the toys' ticks.
 * @property {(id: string) => string} nameOf A card's name.
 * @property {(id: string) => string} toyName A toy's name.
 * @property {((api: { v: Values, follow: (p: Values) => void, change: () => void }) => { el: HTMLElement, update: () => void }) | undefined} extra The card's own row.
 * @property {() => void} change Runs after a value changed.
 * @property {() => void} rebuild Runs when the rows themselves change.
 * @property {(id: string, group?: string) => void} go Opens another card.
 */

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag @param {Record<string, any>} [props] @param {...(Node | string)} kids
 * @returns {HTMLElementTagNameMap[K]}
 */
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, x] of Object.entries(props)) if (x != null) /** @type {any} */ (e)[k] = x;
  e.append(...kids);
  return e;
}
/** A labelled row of the desk's grid. @param {string} label @param {string | undefined} tip @param {...Node} kids */
const line = (label, tip, ...kids) => el('div', { className: 'r' }, el('span', { className: 'lab', textContent: label, title: tip }), kids.length === 1 ? kids[0] : el('div', {}, ...kids));
/** @param {string} text @param {boolean | null} lit @param {() => void} act @param {string} [tip] */
function word(text, lit, act, tip) {
  const b = el('button', { type: 'button', textContent: text, title: tip });
  if (lit != null) b.setAttribute('aria-pressed', String(lit));
  b.addEventListener('click', act);
  return b;
}
/** @param {HTMLButtonElement[]} bs */
const seg = bs => el('div', { className: 'seg' }, ...bs);
/**
 * @param {string} name For a screen reader.
 * @param {{ label?: string, list: [string, string][] }[]} groups @param {string} at @param {(k: string) => void} act
 */
function select(name, groups, at, act, f = '') {
  const s = el('select');
  if (f) s.dataset.f = f;
  s.setAttribute('aria-label', name);
  for (const g of groups) {
    const os = g.list.map(([k, n]) => new Option(n, k, false, k === at));
    s.append(...(g.label && os.length ? [el('optgroup', { label: g.label }, ...os)] : os));
  }
  s.addEventListener('change', () => act(s.value));
  return s;
}
/* ---------- the shell's Dev sheet parts (shared/signal.css), for a card with sheet ---------- */
const CARET = '<i class="sg-caret" aria-hidden="true"></i>';
/** The shell's Reset: the arrow, then the word (shared/signal.ts). */
const RESET = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.5-3.6L3 6"/><path d="M3 2.5V6h3.5"/></svg><span>Reset</span>';
/** A Dev row: label, then a control over the last two columns. @param {string} label @param {string | undefined} tip @param {...HTMLElement} kids */
function devLine(label, tip, ...kids) {
  for (const k of kids) k.classList.add('sg-dev-wide');
  return el('div', { className: 'sg-dev-row', title: tip }, el('span', { className: 'sg-dev-lb', textContent: label }), ...kids);
}
/** @param {string} text @param {boolean | null} lit @param {() => void} act @param {string} [tip] */
function devWord(text, lit, act, tip) {
  const b = word('', lit, act, tip);
  b.className = 'sg-btn';
  b.append(el('span', { textContent: text }));
  return b;
}
/** @param {HTMLElement[]} bs */
const devSeg = bs => { const s = el('div', { className: 'sg-seg' }, ...bs); s.setAttribute('role', 'group'); return s; };
/**
 * One choice, as the shell draws it: a row of words, or a stepper when the words are many. The stepper's name opens the list.
 * @param {string} name @param {{ label?: string, list: [string, string][] }[]} groups @param {string} at @param {(k: string) => void} act @param {(k: string) => string | undefined} tipOf
 */
function devChoice(name, groups, at, act, tipOf) {
  const all = groups.flatMap(g => g.list), here = Math.max(0, all.findIndex(x => x[0] === at));
  if (all.length <= 4 && all.reduce((n, x) => n + x[1].length, 0) <= 24) {
    return devSeg(all.map(([k, n]) => { const b = devWord(n, k === at, () => act(k), tipOf(k)); b.dataset.f = `${name} ${k}`; return b; }));
  }
  const step = (/** @type {number} */ d, /** @type {string} */ glyph, /** @type {string} */ say) => {
    const b = el('button', { type: 'button', className: 'sg-btn sg-ico', textContent: glyph });
    b.setAttribute('aria-label', `${say} ${name.toLowerCase()}`);
    b.dataset.f = `${name} ${d}`;
    b.addEventListener('click', () => act(all[(here + d + all.length) % all.length][0]));
    return b;
  };
  const list = select(name, groups, at, act);
  list.className = 'sg-step-now';
  list.title = tipOf(at) ?? '';
  list.dataset.f = name;
  return el('div', { className: 'sg-step' }, step(-1, '\u2039', 'Previous'), list, step(1, '\u203a', 'Next'));
}
/** The open group of each card, kept for the next visit. */
const GROUP = (/** @type {string} */ id) => `stimming.shaderbench.${id}.group`;
const keep = (/** @type {string} */ k, /** @type {string} */ v) => { try { localStorage.setItem(k, v); } catch { /* storage is off */ } };
const kept = (/** @type {string} */ k) => { try { return localStorage.getItem(k); } catch { return null; } };

/** The sections a person closed, by card and name: a rebuild keeps them closed. */
const shut = new Set();
/** The mode each card last showed, by card and knob: a new one lights its settings. @type {Map<string, any>} */
const seenMode = new Map();
/** Local builds from tools/scenewas.mjs. @type {Promise<Record<string, { name: string, file: string }[]>> | undefined} */
let archive;
/** As many places as the step has. @param {number} step */
const places = step => Math.max(0, Math.min(4, -Math.floor(Math.log10(step))));

const RUN_TIP = {
  play: 'Run or pause the card.', step: 'One frame on, while paused.',
  clear: 'Empty the picture and start again.', gust: 'Send a gust across.',
  again: 'Start it again.', copy: 'Copy the settings that differ from the defaults.',
};
/** @type {[string, string][]} */
const BACKENDS = [['webgpu', 'WebGPU'], ['webgl2', 'WebGL2']];
const RUN_NAME = { step: 'Step', clear: 'Clear', gust: 'Gust', again: 'Replay', copy: 'Copy' };

/**
 * Builds the panel for one card.
 * @param {PanelOpts} o
 */
export function cardPanel(o) {
  const { card, frame, cmp } = o;
  // A card may show one light's own values in place of everyone's.
  const v = card.edit?.(o.v) ?? o.v, held = (/** @type {string} */ k) => !o.v.sel || !card.ownKeys || card.ownKeys.has(k);
  // A card with sheet wears the shell's Dev sheet; the rest wait for their turn.
  const dev = !!card.sheet, rowOf = dev ? devLine : line, wordOf = dev ? devWord : word, segOf = dev ? devSeg : seg;
  /** @type {HTMLElement[]} */
  const els = [];
  /** Each knob's row, by key. @type {Map<string, { show: () => void, row: HTMLElement }>} */
  const knobs = new Map();
  const tuning = card.tuning;
  let sky = frame.live.sky;
  tuning?.follow(v);
  const base = defaultValues(card, o.v);
  // The Dev sheet rests at neutral: a lit name is a knob that shows in the picture.
  const rest = dev ? { ...base, ...neutralValues(card, card.fx ? Object.keys(card.fx.defaults) : [], v.call) } : base;
  /** The figures beside the knobs: each draws itself again when a value moves. @type {(() => void)[]} */
  const figs = [];
  let due = 0;
  const redraw = () => { due ||= requestAnimationFrame(() => { due = 0; for (const f of figs) f(); }); };
  const change = () => {
    if (tuning) {
      tuning.follow(v, frame.live.wet, v.sequence && sky ? sky : undefined);
      for (const k of tuning.driven) knobs.get(k)?.show();
    }
    redraw(); o.change();
  };
  /** Runs a change that rebuilds the panel; the control in focus takes it back. @param {() => void} run */
  const refocus = run => {
    const at = /** @type {HTMLElement | null} */ (document.activeElement)?.dataset.f;
    run();
    if (at) /** @type {HTMLElement | null} */ (document.querySelector(`[data-f="${CSS.escape(at)}"]`))?.focus({ preventScroll: true });
  };
  const set = (/** @type {Values} */ patch) => {
    const at = /** @type {HTMLElement | null} */ (document.activeElement)?.dataset.f;
    Object.assign(v, patch);
    tuning?.follow(v);
    if (cmp.left && card.hide?.('compare', v)) { cmp.left = null; cmp.right = 'knobs'; }
    o.rebuild();
    o.change();
    // The rebuilt control takes the focus back.
    if (at) /** @type {HTMLElement | null} */ (document.querySelector(`[data-f="${CSS.escape(at)}"]`))?.focus({ preventScroll: true });
  };

  /* ---------- run ---------- */
  const play = wordOf('', null, () => frame.play(!frame.playing), card.tips?.play ?? RUN_TIP.play), playName = play.firstElementChild ?? play;
  const read = el('div', { className: 'read' }), note = el('p', { className: 'note' });
  /** Copies the module's knobs that stand off their default, ready to paste into a front or a preset. */
  const copy = async (/** @type {HTMLElement} */ at) => {
    const own = defaultValues(card, v), keys = Object.keys(card.fx?.defaults ?? {}).filter(k => v[k] !== own[k]);
    const picks = Object.fromEntries((card.picks ?? []).map((/** @type {any} */ p) => [p.key, v[p.key]]));
    const label = at.querySelector('span') ?? at, was = label.textContent;
    if (tuning) { if (await tuning.copy(v)) label.textContent = 'Copied'; }
    else try { await navigator.clipboard.writeText(JSON.stringify({ [card.fx?.id ?? o.id]: { ...picks, ...(card.model && { version: v.version }), ...Object.fromEntries(keys.map(k => [k, v[k]])) } })); label.textContent = 'Copied'; } catch { label.textContent = 'No clipboard'; }
    setTimeout(() => { label.textContent = was; }, 1200);
  };
  const copyWord = () => { const w = wordOf(RUN_NAME.copy, null, () => copy(w), card.tips?.copy ?? RUN_TIP.copy); return w; };
  const acts = (card.run ?? []).filter((/** @type {string} */ k) => !card.hide?.(k, v)).map((/** @type {'play' | 'step' | 'clear' | 'gust' | 'again' | 'copy'} */ k) => (k === 'play' ? play : k === 'copy' ? copyWord() : wordOf(RUN_NAME[k], null, () => frame.act(k), card.tips?.[k] ?? RUN_TIP[k])));
  const runRow = dev ? el('div', {}, ...(acts.length ? [segOf(acts)] : []), read, note) : line('Run', undefined, ...(acts.length ? [seg(acts)] : []), read, note);
  runRow.classList.add('pin');
  els.push(runRow);
  const follow = (/** @type {Values} */ patch) => {
    Object.assign(v, patch);
    for (const k of Object.keys(patch)) knobs.get(k)?.show();
    redraw();
  };

  /* ---------- backend ---------- */
  if (card.fx?.backends && !card.hide?.('backend', v)) {
    els.push(rowOf('Backend', 'One effect, two renderers. The same knobs drive both.', segOf(BACKENDS.map(([k, n]) =>
      wordOf(n, v.backend === k, () => set({ backend: k }), `shared/${card.fx.backends[k]}`)))));
  }
  const extra = o.extra?.({ v: o.v, follow, change: o.change });
  if (extra) els.push(extra.el);

  // An archive opens with its own knobs and clock, outside the live card.
  const albedo = card.stage ? card.stage(o.v) === 'Albedo' : card.scene === 'Albedo' && v.call === 'deck';
  if (albedo && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    const slot = el('div', { hidden: true });
    els.push(slot);
    archive ??= fetch(new URL('./scenes/was/versions.json', import.meta.url)).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    archive.then(data => {
      if (!data.albedo?.length && !data.albedoToy?.length) return;
      const gl = v.backend === 'webgl2' ? '&gl' : '';
      const scene = `./scenes/spike.html?scene=albedo${gl}&from=${encodeURIComponent(o.id)}&was=`;
      /** @type {{ label?: string, list: [string, string][] }[]} */
      const groups = [
        { list: [['', 'Now']] },
        { label: 'Albedo scene', list: (data.albedo ?? []).map(x => [scene + encodeURIComponent(x.name), x.name]) },
        { label: 'Albedo toy', list: (data.albedoToy ?? []).map(x => ['./scenes/was/' + x.file, x.name]) },
      ];
      const pick = devChoice('Version', groups, '', href => { if (href) location.href = href; }, () => 'Open an earlier Albedo scene or toy.');
      slot.replaceWith(devLine('Version', 'Earlier Albedo skies with their original controls.', pick));
    });
  }

  /* ---------- model ---------- */
  if (card.chain) {
    els.push(rowOf('Parts', 'Which parts of the post chain run on the picture.',
      segOf(card.chain.map((/** @type {string} */ k) => {
        const b = wordOf(o.nameOf(k), o.parts[k], () => { o.parts[k] = !o.parts[k]; refocus(() => { o.rebuild(); o.change(); }); });
        b.dataset.f = `part ${k}`;
        return b;
      }))));
  }
  if (card.calls) {
    const pickCall = (/** @type {string} */ k) => set({ call: k, ...card.presets?.[k] });
    const label = card.callLabel ?? (card.wires || card.presets ? 'Toy' : 'Model');
    els.push(rowOf(label, card.tips?.call, dev ? devChoice(label, [{ list: card.calls }], v.call, pickCall, k => card.callTips?.[k]) : card.calls.length > 4
      ? select(label, [{ list: card.calls }], v.call, pickCall)
      : seg(card.calls.map((/** @type {[string, string]} */ [k, n]) => word(n, v.call === k, () => pickCall(k), card.callTips?.[k])))));
  }
  for (const p of card.picks ?? []) {
    const act = (/** @type {string} */ k) => set({ [p.key]: k, ...p.loads?.[k], ...p.select?.(k, v, frame.playing) });
    els.push(rowOf(p.label, p.tip, dev ? devChoice(p.label, [{ list: p.list }], v[p.key], act, k => p.tips?.[k]) : select(p.label, [{ list: p.list }], v[p.key], act), ...(dev ? [] : o.under(p.key, 0, 1))));
  }
  const galleryAt = els.length;
  /** The button rows that stand in a knob's place. @type {Record<string, HTMLElement[]>} */
  const rowsAt = {};
  /** Each button row's buttons: a slider that moves off a preset puts its button out. @type {Map<string, HTMLElement[]>} */
  const chipRows = new Map();
  for (const [label, tip, list, at] of card.chips?.(v) ?? []) {
    const bs = list.map((/** @type {[string, boolean, Values, string]} */ [n, lit, patch, t]) => wordOf(n, lit, () => set(patch), t)), r = rowOf(label, tip, segOf(bs));
    chipRows.set(`${at ?? ''} ${label}`, bs);
    if (at) (rowsAt[at] ??= []).push(r); else els.push(r);
  }
  if (chipRows.size) figs.push(() => {
    for (const [label, , list, at] of card.chips(v)) list.forEach((/** @type {[string, boolean]} */ [, lit], /** @type {number} */ i) => chipRows.get(`${at ?? ''} ${label}`)?.[i]?.setAttribute('aria-pressed', String(!!lit)));
  });
  if (card.gallery) {
    const gallery = card.gallery({ v, set, id: o.id, go: o.go, playing: () => frame.playing, el, word: devWord, seg: devSeg, line: devLine, choice: devChoice });
    els.splice(card.picks ? galleryAt : els.length, 0, ...gallery.rows);
    figs.push(gallery.update);
  }

  /* ---------- compare ---------- */
  // One side alone has nothing to compare.
  const sides = sidesOf(card, o.audit, o.toyName), groups = [{ list: sides.plain }, { label: 'Toys', list: sides.toys }];
  if (sides.plain.length + sides.toys.length > 1 && !card.hide?.('compare', v)) {
    const left = select('Left side', [{ list: [['', 'No compare']] }, ...groups], cmp.left ?? '', k => { cmp.left = k || null; if (!k) cmp.right = 'knobs'; refocus(() => { o.rebuild(); o.change(); }); }, 'cmp left');
    const box = el('div', { className: 'pair' }, left);
    if (cmp.left) box.append(select('Right side', groups, cmp.right, k => { cmp.right = k; refocus(() => { o.rebuild(); o.change(); }); }, 'cmp right'));
    els.push(rowOf(dev ? 'Compare' : 'Split', 'Two sides on one picture: the left pick, the right pick. Drag the line.', box));
  }

  /* ---------- knobs ---------- */
  const w = wiring(card, v), lab = new Set(card.lab ?? []);
  /** Which toy rows drive each root. @type {Record<string, string[]>} */
  const by = {};
  const main = el('section', { className: 'card' }, el('div', { className: 'head' }, el('span', { textContent: card.name }), el('small', { textContent: `shared/${card.file}` })));
  const bench = el('section', { className: 'card' }, el('div', { className: 'head' }, el('span', { textContent: 'Lab' }), el('small', { textContent: card.stage ? card.stage(v) || card.fallbackName : card.scene })));
  /**
   * @param {{ k: string, label: string, lo: number, hi: number, step: number, at: Values, def?: number, tip?: string, lock?: string, check?: boolean, fmt: (x: number) => string, moved: () => void }} r
   */
  function slider(r) {
    const name = el('span', { textContent: r.label, title: dev ? undefined : r.lock || r.tip, className: dev ? 'sg-dev-lb' : '' }), out = el('output', { className: dev ? 'sg-dev-v' : '' });
    const inp = el('input', { type: r.check ? 'checkbox' : 'range' });
    if (card.ownKeys?.has(r.k)) inp.dataset.f = `knob ${r.k}`;
    const row = dev ? el('div', { className: 'sg-dev-row', title: r.lock || r.tip }, name, inp, out) : el('label', { className: `row${r.check ? ' check' : ''}` }, name, inp, out);
    if (dev) inp.setAttribute('aria-label', r.label);
    if (!r.check) Object.assign(inp, { min: r.lo, max: r.hi, step: r.step });
    if (r.tip && !dev) inp.title = r.tip;
    inp.disabled = !!r.lock;
    const driven = tuning?.driven.has(r.k), hold = `hold_${r.k}`;
    const mode = driven ? autoMode(row, r.label, {
      manual: () => !!v[hold], toggle: () => { v[hold] = +!v[hold]; change(); },
    }) : null;
    const show = () => {
      mode?.();
      const x = r.at[r.k], off = driven ? !!v[hold] : !r.lock && r.def != null && Math.abs(x - r.def) > r.step / 2;
      if (r.check) inp.checked = !!x; else inp.value = x;
      out.textContent = r.fmt(x);
      if (dev) inp.style.setProperty('--v', `${(x - r.lo) / (r.hi - r.lo || 1) * 100}%`);
      row.classList.toggle('moved', off);
      // A moved knob's name is its reset button.
      name.tabIndex = off ? 0 : -1;
      if (off) { name.setAttribute('role', 'button'); name.setAttribute('aria-label', `Reset ${r.label}`); } else { name.removeAttribute('role'); name.removeAttribute('aria-label'); }
    };
    inp.addEventListener('input', () => { if (driven) v[hold] = 1; r.at[r.k] = r.check ? +inp.checked : +inp.value; show(); r.moved(); });
    const reset = (/** @type {Event} */ e) => { e.preventDefault(); if (!row.classList.contains('moved')) return; if (driven) v[hold] = 0; r.at[r.k] = r.def; show(); r.moved(); };
    name.addEventListener('click', reset);
    name.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') reset(e); });
    show();
    return { row, show };
  }
  /** One figure: the drawing, its name and its reading. @param {import('./figs.js').Fig} f */
  function figure(f) {
    const pic = el('div'), now = el('b'), under = f.paint ? el('canvas') : null;
    const box = el('figure', { title: f.tip }, el('figcaption', {}, f.name, now), under ? el('div', { className: 'painted' }, under, pic) : pic);
    const show = () => {
      box.hidden = !!f.hide?.(v);
      // A closed group draws when it opens.
      if (box.hidden || box.closest('.sg-dev-rows')?.hasAttribute('hidden')) return;
      const [svg, reading] = f.draw(v, frame.live);
      pic.innerHTML = `<svg viewBox="0 0 ${FIG_W} ${f.h ?? FIG_H}" role="${f.parts ? 'group' : 'img'}" aria-label="${f.name}${reading ? `: ${reading}` : ''}">${svg}</svg>`;
      now.textContent = reading;
      const pen = under?.getContext('2d');
      if (!under || !pen) return;
      // Two dots to a unit, so the canvas stays sharp.
      Object.assign(under, { width: FIG_W * 2, height: (f.h ?? FIG_H) * 2 });
      pen.scale(2, 2);
      f.paint?.(pen, v, frame.live);
    };
    figs.push(show);
    show();
    // A named part of the drawing goes to its own knob.
    const go = (/** @type {Event} */ e) => {
      const k = /** @type {HTMLElement} */ (e.target).closest?.('[data-go]')?.getAttribute('data-go'), row = k && knobs.get(k)?.row;
      if (!row) return;
      e.preventDefault();
      // A name may lead to a control in a closed group.
      const shutDoor = doors.find(d => d.rows.hidden && d.rows.contains(row));
      if (shutDoor) shutDoor.head.click();
      row.scrollIntoView({ block: 'center', behavior: 'instant' });
      row.querySelector('input')?.focus({ preventScroll: true });
      row.classList.remove('found');
      void row.offsetWidth;
      row.classList.add('found');
    };
    const turn = f.drag;
    if (turn) {
      pic.className = 'drag';
      /** What the drag holds, from the press to the release. @type {any} */
      let held = null;
      const at = (/** @type {PointerEvent | MouseEvent} */ e) => { const b = /** @type {Element} */ (pic.firstElementChild).getBoundingClientRect(), k = FIG_W / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
      const put = (/** @type {Values | null | undefined} */ p) => {
        if (!p) return;
        follow(p);
        if (Object.keys(p).some(k => card.rehide?.includes(k))) rehide();
        o.change();
      };
      pic.addEventListener('pointerdown', e => {
        const [x, y] = at(e);
        held = e.button ? null : f.grab?.(v, x, y);
        if (!held) return;
        e.preventDefault();
        pic.setPointerCapture(e.pointerId);
      });
      pic.addEventListener('pointermove', e => { if (held) { const [x, y] = at(e); put(turn(held, x, y)); } });
      for (const n of /** @type {const} */ (['pointerup', 'pointercancel'])) pic.addEventListener(n, () => { held = null; });
      pic.addEventListener('dblclick', e => { const [x, y] = at(e); put(f.home?.(x, y, v)); });
    }
    if (f.parts) {
      pic.addEventListener('click', go);
      pic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    }
    return box;
  }
  const plain = (/** @type {number} */ step) => (/** @type {number} */ x) => (+x).toFixed(places(step));

  // A pick and its figure that stay in view over the groups.
  if (card.pinned) {
    const { k, label, tip, figs: list } = card.pinned, names = card.names[k].map((/** @type {string} */ n, /** @type {number} */ i) => [String(i), n]);
    els.push(el('div', { className: 'pin' }, rowOf(label, tip, devChoice(label, [{ list: names }], String(Math.round(+v[k])), i => set({ [k]: +i }), i => card.nameTips?.[k]?.[+i])), el('div', { className: 'figs' }, ...list.map(figure))));
  }
  // A front with sections gives each one a heading that opens and closes it.
  /** @type {Map<string, HTMLElement>} */
  const parts = new Map();
  /** Figures that stand under a mode's buttons. @type {Map<string, HTMLElement>} */
  const after = new Map();
  /** The Dev sheet's groups: one line each, one open at a time. @type {{ name: string, head: HTMLElement, rows: HTMLElement }[]} */
  const doors = [];
  const openDoor = (/** @type {string} */ name) => {
    for (const d of doors) { d.head.setAttribute('aria-expanded', String(d.name === name)); d.rows.hidden = d.name !== name; }
    for (const f of figs) f();
  };
  /**
   * A group's Reset sets each of its knobs to its rest.
   * @param {string} name @param {HTMLElement} rows @param {Values} to @param {Values} at What holds the values.
   */
  function resetRow(name, rows, to, at) {
    const far = () => Object.keys(to).some(k => tuning?.driven.has(k) ? tuning.manual(at, k) : Math.abs(+at[k] - to[k]) > 1e-6);
    const b = el('button', { type: 'button', className: 'sg-btn', innerHTML: RESET, title: `Set every control in ${name} to neutral.` });
    b.setAttribute('aria-label', `Reset ${name}`);
    b.dataset.f = `reset ${name}`;
    b.addEventListener('click', () => {
      if (!far()) return;
      for (const k of Object.keys(to)) if (tuning?.driven.has(k)) at[`hold_${k}`] = 0;
      Object.assign(at, to); set({});
    });
    // The button keeps the focus when it has nothing to do.
    const show = () => b.setAttribute('aria-disabled', String(!far()));
    figs.push(show);
    show();
    rows.append(el('div', { className: 'group-reset' }, b));
  }
  /** @param {string} name */
  function door(name) {
    const head = el('button', { type: 'button', className: 'sg-btn sg-dev-gh', innerHTML: `<span>${name}</span><small></small>${CARET}` }), rows = el('div', { className: 'sg-dev-rows', id: `fx-${o.id}-${doors.length}` });
    head.setAttribute('aria-controls', rows.id);
    head.dataset.f = `group ${name}`;
    head.addEventListener('click', () => { const to = rows.hidden ? name : ''; keep(GROUP(o.id), to); openDoor(to); });
    doors.push({ name, head, rows });
    els.push(head, rows);
    return rows;
  }
  // A wired module: the toy's own rows first, each with its formulas; the roots follow.
  if (w) {
    // The Dev sheet gives the toy's rows a group of their own.
    const host = dev ? door(`${w.name} controls`) : main;
    if (!dev) main.append(el('h3', { className: 'wires', textContent: `${w.name} controls` }));
    const sv = v.sem[v.call];
    for (const [k, label, lo, hi, step, def] of w.rows) {
      // A toy's row shows its unit as a module's row does.
      const u = w.units?.[k];
      host.append(slider({ k, label, lo, hi, step, def, at: sv, fmt: u ? (/** @type {number} */ x) => (+x * u[0]).toFixed(u[2]) + u[1] : plain(step), moved: o.change }).row);
      // The note names the roots this row moves; a root of its own name needs none.
      const ws = w.wires.filter((/** @type {any[]} */ x) => x[1] === k);
      const names = ws.map((/** @type {any[]} */ x) => card.knobs.find((/** @type {any[]} */ q) => q[0] === x[0])?.[1] ?? x[0]).filter((/** @type {string} */ n) => n !== label);
      if (names.length) host.append(el('p', { className: 'note wire', textContent: `\u2192 ${names.join(', ')}` }));
      // The maths stays one click away.
      const maths = ws.map((/** @type {any[]} */ x) => x[2]).filter(Boolean);
      if (maths.length) host.append(el('details', { className: 'maths' }, el('summary', { textContent: 'Maths' }), el('div', { textContent: maths.join('\n') })));
      for (const x of ws) (by[x[0]] ??= []).push(label);
    }
    if (!dev) main.append(el('h3', { className: 'wires', textContent: 'Module settings' }));
  }
  for (const [name, keys] of card.fx?.sections ?? []) {
    const drawn = (card.figs?.[name] ?? []).map(figure), strip = el('div', { className: 'figs' }, ...drawn);
    // A section that opens on a mode keeps that mode's buttons first.
    const led = drawn.length && card.modes?.some((/** @type {any} */ m) => m.by === keys[0]);
    if (led) after.set(keys[0], strip);
    if (dev) {
      const rows = door(name);
      for (const k of keys) parts.set(k, rows);
      if (drawn.length && !led) rows.append(strip);
      continue;
    }
    const d = el('details', { className: 'part', open: !shut.has(`${o.id} ${name}`) }, el('summary', { textContent: name }));
    d.addEventListener('toggle', () => { if (d.open) shut.delete(`${o.id} ${name}`); else shut.add(`${o.id} ${name}`); });
    for (const k of keys) parts.set(k, d);
    if (drawn.length && !led) d.append(strip);
    main.append(d);
  }
  const stage = dev && lab.size ? door('Test scene') : bench;
  // An amount of the module's has its own settings under it.
  const modes = [...(card.modes ?? []), ...Object.entries(card.fx?.parts ?? {}).map(([by, keys]) => ({ by, always: true, name: null, keys: () => keys }))];
  // The settings of the picked mode stand in one marked block, under the mode's own buttons.
  /** @type {Map<any, HTMLElement>} */
  const blocks = new Map();
  /** @param {string} k @param {HTMLElement} host @returns {HTMLElement} */
  const inMode = (k, host) => {
    const m = modes.find((/** @type {any} */ x) => (x.always || v[x.by]) && x.keys(v).includes(k));
    if (!m) return host;
    let b = blocks.get(m);
    if (!b) {
      const id = `${o.id} ${m.by}`, fresh = !m.always && seenMode.has(id) && seenMode.get(id) !== v[m.by];
      b = m.name ? el('div', { className: `mode${fresh ? ' fresh' : ''}` }, el('h3', { textContent: m.name(v) })) : el('div', { className: 'sub' });
      blocks.set(m, b);
      host.append(b);
    }
    return b;
  };
  /** Rows and headings a knob may hide. @type {{ k: string, els: HTMLElement[] }[]} */
  const hideable = [];
  const rehide = () => {
    for (const h of hideable) for (const e of h.els) e.hidden = !!card.hide?.(h.k, v);
    for (const b of blocks.values()) b.hidden = ![...b.children].some(e => e.tagName !== 'H3' && !(/** @type {HTMLElement} */ (e)).hidden);
    for (const d of doors) {
      const n = [...d.rows.querySelectorAll('.sg-dev-row')].filter(e => !(/** @type {HTMLElement} */ (e).hidden)).length;
      /** @type {HTMLElement} */ (d.head.querySelector('small')).textContent = `${n}`;
      // A group with no knob to show goes, with its open rows.
      d.head.classList.toggle('bare', !n);
      d.rows.classList.toggle('bare', !n);
    }
  };
  for (const [k, label, lo, hi, step, d, , only] of card.knobs) {
    if (only && only !== v.call) continue;
    const place = lab.has(k) ? stage : parts.get(k) ?? main, host = inMode(k, place), hid = !!card.hide?.(k, v);
    if (rowsAt[k]) host.append(...rowsAt[k]);
    const strip = after.get(k);
    // A knob that counts names is a choice.
    if (dev && card.names?.[k]) {
      if (!hid || card.rehide) {
        const at = Math.round(+v[k]), list = card.names[k].map((/** @type {string} */ n, /** @type {number} */ i) => [String(i), n]), cuts = card.nameGroups?.[k];
        const groups = cuts ? cuts.map((/** @type {[string, number]} */ [name, from], /** @type {number} */ i) => ({ label: name, list: list.slice(from, cuts[i + 1]?.[1]) })) : [{ list }];
        const tips = card.nameTips?.[k] ?? card.fx?.nameTips?.[k];
        const line = devLine(label, [tips?.[at], card.tips?.[k]].filter(Boolean).join(' '), devChoice(label, groups, String(at), i => set({ [k]: +i, ...card.loads?.[k]?.[+i] }), i => tips?.[+i]));
        line.hidden = hid;
        if (card.hide) hideable.push({ k, els: [line] });
        host.append(line);
      }
      if (strip) host.append(strip);
      continue;
    }
    if (strip) host.append(strip);
    if (hid && !card.rehide) continue;
    /** @type {HTMLElement[]} */
    const mine = [];
    // A group heading stands over its first knob.
    const g = card.groups?.find((/** @type {[string, string | string[]]} */ x) => [x[1]].flat().includes(k));
    if (g) mine.push(el('h3', { className: 'wires', textContent: g[0], title: card.groupTips?.[g[0]] }));
    const names = card.names?.[k], unit = card.units?.[k] ?? card.fx?.units?.[k], own = card.fmt?.[k];
    // A root a toy drives or fixes follows the toy, so its knob is read-only.
    const lock = w ? (by[k] ? `\u2190 ${by[k].join(', ')}` : k in w.fixed ? 'Fixed' : '') : '';
    const s = slider({
      k, label, lo, hi, step, at: v, lock, tip: card.tips?.[k], check: card.checks?.includes(k),
      // A model's preset may set the lab's knobs too.
      def: lab.has(k) ? card.presets?.[v.call]?.[k] ?? d : rest[k],
      fmt: own ?? (names ? x => names[Math.round(+x)] ?? String(x) : unit ? x => (+x * unit[0]).toFixed(unit[2]) + unit[1] : plain(step)),
      moved: () => {
        const loads = card.loads?.[k];
        if (loads) { set(loads[Math.round(+v[k])] ?? {}); return; }
        if (card.rehide?.includes(k)) rehide();
        change();
      },
    });
    // Show Follow All after the first edit, without interrupting a drag.
    if (v.sel && card.ownKeys?.has(k) && !v.looks?.[v.sel]) {
      const finish = () => {
        if (s.row.isConnected && v.looks?.[v.sel]) set({});
      };
      s.row.addEventListener('change', finish);
      s.row.addEventListener('click', finish);
      s.row.addEventListener('keyup', finish);
    }
    knobs.set(k, { show: s.show, row: s.row });
    mine.push(s.row);
    // A wired card has its toy picker instead of ticks.
    // The Dev sheet shows the marks alone; the Toys tab has the toys that pass a number at run time.
    const under = card.wires ? [] : o.under(k, lo, hi).filter(e => !dev || e.classList.contains('ticks')), marks = [...marksOf(card, k)];
    if (rest[k] !== base[k] && !lab.has(k)) marks.push(['Module default', base[k]]);
    if (marks.length) {
      let ticks = under.find(e => e.classList.contains('ticks'));
      if (!ticks) under.unshift(ticks = el('div', { className: 'ticks' }));
      for (const [n, x] of marks) {
        const i = el('i', { className: 'preset', title: dev ? n : `${n} = ${+x.toFixed(4)}` });
        if (dev) i.addEventListener('click', () => { v[k] = x; s.show(); change(); });
        i.style.left = `${Math.min(1, Math.max(0, (x - lo) / (hi - lo))) * 100}%`;
        ticks.append(i);
      }
    }
    if (dev) for (const t of under.filter(e => e.classList.contains('ticks'))) s.row.append(t);
    mine.push(...under.filter(e => e.parentElement !== s.row));
    const word2 = lock || w?.free?.[k] && 'Free';
    if (word2) mine.push(el('p', { className: 'note lock', textContent: word2 }));
    for (const e of mine) e.hidden = hid;
    if (card.hide) hideable.push({ k, els: mine });
    host.append(...mine);
  }
  // A group with no row for the open model goes.
  for (const d of doors.splice(0)) { if (d.rows.querySelector('.sg-dev-row')) doors.push(d); else els.splice(els.indexOf(d.head), 2); }
  // The scene's own choice stands above the groups: Reset leaves it.
  for (const d of doors) {
    const keys = card.fx?.sections?.find((/** @type {any} */ x) => x[0] === d.name)?.[1];
    // A toy's own rows rest at that toy's numbers.
    if (w && !keys && d.name.startsWith(w.name)) resetRow(d.name, d.rows, Object.fromEntries(w.rows.map((/** @type {any[]} */ r) => [r[0], r[5]])), v.sem[v.call]);
    // A locked knob follows the toy.
    else resetRow(d.name, d.rows, neutralValues(card, (keys ?? [...lab].filter(k => !card.hide?.(k, v))).filter((/** @type {string} */ k) => held(k) && !(w && (by[k] || k in w.fixed))), v.call), v);
  }
  for (const m of card.modes ?? []) seenMode.set(`${o.id} ${m.by}`, v[m.by]);
  if (main.childElementCount > 1) els.push(main);
  if (bench.childElementCount > 1) els.push(bench);
  if (doors.length) {
    const at = kept(GROUP(o.id));
    openDoor(at === '' || doors.some(d => d.name === at) ? at ?? '' : doors[0].name);
    rehide();
  }

  /** The live numbers that the pinned figure drew last. */
  let shownLive = frame.live;
  /** Writes the run state, the numbers and a driven card's roots. */
  function update() {
    playName.textContent = frame.playing ? 'Pause' : 'Play';
    if (!dev) play.setAttribute('aria-pressed', String(frame.playing));
    note.textContent = frame.note;
    note.hidden = !frame.note;
    // The run clock reports fps separately. Keep the last weather reading.
    if (tuning && 'sky' in frame.live) sky = frame.live.sky;
    const current = v.sequence && sky ? { ...v, ...sky } : v;
    const rows = card.read?.(current, { live: frame.live, inst: frame.inst, w: o.view.clientWidth, h: o.view.clientHeight }) ?? [];
    read.replaceChildren(...rows.map((/** @type {[string, string, string, string?]} */ [a, n, z, tip]) => (dev ? el('span', { title: tip }, el('small', { textContent: a }), `${n}${z}`) : el('span', { title: tip }, a ? `${a} ` : '', ...(n ? [el('b', { textContent: n })] : []), z))));
    read.hidden = !rows.length;
    runRow.hidden = !acts.length && !rows.length && !frame.note;
    // Driven roots move with the toy's call: the knobs show what the shader got.
    if (w) for (const s of knobs.values()) s.show();
    if (tuning && v.sequence && frame.live.sky) {
      tuning.follow(v, frame.live.wet, sky);
      for (const k of tuning.driven) if (!tuning.manual(v, k)) knobs.get(k)?.show();
    } else if (tuning && frame.live.wet != null && !tuning.manual(v, 'wet')) {
      v.wet = frame.live.wet;
      knobs.get('wet')?.show();
    }
    extra?.update();
    if (card.pinned && shownLive !== frame.live) { shownLive = frame.live; redraw(); }
  }
  update();
  /** @param {string} name The group a link opens. */
  function reveal(name) {
    const d = doors.find(d => d.name === name);
    if (!d) return;
    if (d.rows.hidden) d.head.click();
    d.head.focus({ preventScroll: true });
    d.head.style.scrollMarginTop = `${runRow.offsetHeight + 8}px`;
    d.head.scrollIntoView({ block: 'start' });
  }
  return { els, update, follow, reveal };
}
