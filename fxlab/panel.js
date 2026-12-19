// @ts-check
// The card panel: one layout for every FX lab card, built from its data in cards.js.
// Order: run, backend, the card's own rows, model, compare, module knobs, lab knobs.
import { marksOf } from './cards.js';
import { defaultValues, sidesOf, wiring } from './values.js';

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
function select(name, groups, at, act) {
  const s = el('select');
  s.setAttribute('aria-label', name);
  for (const g of groups) {
    const os = g.list.map(([k, n]) => new Option(n, k, false, k === at));
    s.append(...(g.label && os.length ? [el('optgroup', { label: g.label }, ...os)] : os));
  }
  s.addEventListener('change', () => act(s.value));
  return s;
}
/** As many places as the step has. @param {number} step */
const places = step => Math.max(0, Math.min(4, -Math.floor(Math.log10(step))));

const RUN_TIP = {
  play: 'Run or pause the card.', step: 'One frame on, while paused.',
  clear: 'Empty the picture and start again.', gust: 'Send a gust across.',
};
/** @type {[string, string][]} */
const BACKENDS = [['webgpu', 'WebGPU'], ['webgl2', 'WebGL2']];
const RUN_NAME = { step: 'Step', clear: 'Clear', gust: 'Gust' };

/**
 * Builds the panel for one card.
 * @param {PanelOpts} o
 */
export function cardPanel(o) {
  const { card, v, frame, cmp } = o;
  /** @type {HTMLElement[]} */
  const els = [];
  /** Each knob's row, by key. @type {Map<string, { show: () => void, row: HTMLElement }>} */
  const knobs = new Map();
  const base = defaultValues(card, v);
  const set = (/** @type {Values} */ patch) => { Object.assign(v, patch); o.rebuild(); o.change(); };

  /* ---------- run ---------- */
  const play = el('button', { type: 'button', title: card.tips?.play ?? RUN_TIP.play });
  play.addEventListener('click', () => frame.play(!frame.playing));
  const read = el('div', { className: 'read' }), note = el('p', { className: 'note' });
  const acts = (card.run ?? []).map((/** @type {'play' | 'step' | 'clear' | 'gust'} */ k) => (k === 'play' ? play : word(RUN_NAME[k], null, () => frame.act(k), card.tips?.[k] ?? RUN_TIP[k])));
  const runRow = line('Run', undefined, ...(acts.length ? [seg(acts)] : []), read, note);
  runRow.classList.add('pin');
  els.push(runRow);
  const follow = (/** @type {Values} */ patch) => {
    Object.assign(v, patch);
    for (const k of Object.keys(patch)) knobs.get(k)?.show();
  };

  /* ---------- backend ---------- */
  if (card.fx?.backends) {
    els.push(line('Backend', 'One effect, two renderers. The same knobs drive both.', seg(BACKENDS.map(([k, n]) =>
      word(n, v.backend === k, () => set({ backend: k }), `shared/${card.fx.backends[k]}`)))));
  }
  const extra = o.extra?.({ v, follow, change: o.change });
  if (extra) els.push(extra.el);

  /* ---------- model ---------- */
  if (card.chain) {
    els.push(line('Parts', 'Which parts of the post chain run on the picture.',
      seg(card.chain.map((/** @type {string} */ k) => word(o.nameOf(k), o.parts[k], () => { o.parts[k] = !o.parts[k]; o.rebuild(); o.change(); })))));
  }
  if (card.calls) {
    const pickCall = (/** @type {string} */ k) => set({ call: k, ...card.presets?.[k] });
    const label = card.callLabel ?? (card.wires || card.presets ? 'Toy' : 'Model');
    els.push(line(label, card.tips?.call, card.calls.length > 4
      ? select(label, [{ list: card.calls }], v.call, pickCall)
      : seg(card.calls.map((/** @type {[string, string]} */ [k, n]) => word(n, v.call === k, () => pickCall(k), card.callTips?.[k])))));
  }
  for (const p of card.picks ?? []) {
    els.push(line(p.label, p.tip, select(p.label, [{ list: p.list }], v[p.key], k => set({ [p.key]: k, ...p.loads?.[k] })), ...o.under(p.key, 0, 1)));
  }
  for (const [label, tip, list] of card.chips?.(v) ?? []) {
    els.push(line(label, tip, seg(list.map((/** @type {[string, boolean, Values, string]} */ [n, lit, patch, t]) => word(n, lit, () => set(patch), t)))));
  }

  /* ---------- compare ---------- */
  // One side alone has nothing to compare.
  const sides = sidesOf(card, o.audit, o.toyName), groups = [{ list: sides.plain }, { label: 'Toys', list: sides.toys }];
  if (sides.plain.length + sides.toys.length > 1) {
    const left = select('Left side', [{ list: [['', 'No compare']] }, ...groups], cmp.left ?? '', k => { cmp.left = k || null; if (!k) cmp.right = 'knobs'; o.rebuild(); o.change(); });
    const box = el('div', { className: 'pair' }, left);
    if (cmp.left) box.append(select('Right side', groups, cmp.right, k => { cmp.right = k; o.rebuild(); o.change(); }));
    els.push(line('Split', 'Two sides on one picture: the left pick, the right pick. Drag the line.', box));
  }

  /* ---------- knobs ---------- */
  const w = wiring(card, v), lab = new Set(card.lab ?? []);
  /** Which toy rows drive each root. @type {Record<string, string[]>} */
  const by = {};
  const main = el('section', { className: 'card' }, el('div', { className: 'head' }, el('span', { textContent: card.name }), el('small', { textContent: `shared/${card.file}` })));
  const bench = el('section', { className: 'card' }, el('div', { className: 'head' }, el('span', { textContent: 'Lab' }), el('small', { textContent: card.scene })));
  /**
   * @param {{ k: string, label: string, lo: number, hi: number, step: number, at: Values, def?: number, tip?: string, lock?: string, check?: boolean, fmt: (x: number) => string, moved: () => void }} r
   */
  function slider(r) {
    const name = el('span', { textContent: r.label, title: r.lock || r.tip }), out = el('output');
    const inp = el('input', { type: r.check ? 'checkbox' : 'range' });
    const row = el('label', { className: `row${r.check ? ' check' : ''}` }, name, inp, out);
    if (!r.check) Object.assign(inp, { min: r.lo, max: r.hi, step: r.step });
    if (r.tip) inp.title = r.tip;
    inp.disabled = !!r.lock;
    const show = () => {
      const x = r.at[r.k], off = !r.lock && r.def != null && Math.abs(x - r.def) > r.step / 2;
      if (r.check) inp.checked = !!x; else inp.value = x;
      out.textContent = r.fmt(x);
      row.classList.toggle('moved', off);
      // A moved knob's name is its reset button.
      name.tabIndex = off ? 0 : -1;
      if (off) { name.setAttribute('role', 'button'); name.setAttribute('aria-label', `Reset ${r.label}`); } else { name.removeAttribute('role'); name.removeAttribute('aria-label'); }
    };
    inp.addEventListener('input', () => { r.at[r.k] = r.check ? +inp.checked : +inp.value; show(); r.moved(); });
    const reset = (/** @type {Event} */ e) => { e.preventDefault(); if (!row.classList.contains('moved')) return; r.at[r.k] = r.def; show(); r.moved(); };
    name.addEventListener('click', reset);
    name.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') reset(e); });
    show();
    return { row, show };
  }
  const plain = (/** @type {number} */ step) => (/** @type {number} */ x) => (+x).toFixed(places(step));

  // A wired module: the toy's own rows first, each with its formulas; the roots follow.
  if (w) {
    main.append(el('h3', { className: 'wires', textContent: `${w.name} controls` }));
    const sv = v.sem[v.call];
    for (const [k, label, lo, hi, step, def] of w.rows) {
      main.append(slider({ k, label, lo, hi, step, def, at: sv, fmt: plain(step), moved: o.change }).row);
      // The note names the roots this row moves; a root of its own name needs none.
      const ws = w.wires.filter((/** @type {any[]} */ x) => x[1] === k);
      const names = ws.map((/** @type {any[]} */ x) => card.knobs.find((/** @type {any[]} */ q) => q[0] === x[0])?.[1] ?? x[0]).filter((/** @type {string} */ n) => n !== label);
      if (names.length) main.append(el('p', { className: 'note wire', textContent: `\u2192 ${names.join(', ')}` }));
      // The maths stays one click away.
      const maths = ws.map((/** @type {any[]} */ x) => x[2]).filter(Boolean);
      if (maths.length) main.append(el('details', { className: 'maths' }, el('summary', { textContent: 'Maths' }), el('div', { textContent: maths.join('\n') })));
      for (const x of ws) (by[x[0]] ??= []).push(label);
    }
    main.append(el('h3', { className: 'wires', textContent: 'Module settings' }));
  }
  /** Rows and headings a knob may hide. @type {{ k: string, els: HTMLElement[] }[]} */
  const hideable = [];
  const rehide = () => { for (const h of hideable) for (const e of h.els) e.hidden = !!card.hide?.(h.k, v); };
  for (const [k, label, lo, hi, step, d, , only] of card.knobs) {
    if (only && only !== v.call) continue;
    const host = lab.has(k) ? bench : main, hid = !!card.hide?.(k, v);
    if (hid && !card.rehide) continue;
    /** @type {HTMLElement[]} */
    const mine = [];
    // A group heading stands over its first knob.
    const g = card.groups?.find((/** @type {[string, string | string[]]} */ x) => [x[1]].flat().includes(k));
    if (g) mine.push(el('h3', { className: 'wires', textContent: g[0], title: card.groupTips?.[g[0]] }));
    const names = card.names?.[k], unit = card.units?.[k];
    // A root a toy drives or fixes follows the toy, so its knob is read-only.
    const lock = w ? (by[k] ? `\u2190 ${by[k].join(', ')}` : k in w.fixed ? 'Fixed' : '') : '';
    const s = slider({
      k, label, lo, hi, step, at: v, lock, tip: card.tips?.[k], check: card.checks?.includes(k),
      // A model's preset may set the lab's knobs too.
      def: lab.has(k) ? card.presets?.[v.call]?.[k] ?? d : base[k],
      fmt: names ? x => names[Math.round(+x)] ?? String(x) : unit ? x => (+x * unit[0]).toFixed(unit[2]) + unit[1] : plain(step),
      moved: () => {
        const loads = card.loads?.[k];
        if (loads) { set(loads[Math.round(+v[k])] ?? {}); return; }
        if (card.rehide?.includes(k)) rehide();
        o.change();
      },
    });
    knobs.set(k, { show: s.show, row: s.row });
    mine.push(s.row);
    // A wired card has its toy picker instead of ticks.
    const under = card.wires ? [] : o.under(k, lo, hi), marks = marksOf(card, k);
    if (marks.length) {
      let ticks = under.find(e => e.classList.contains('ticks'));
      if (!ticks) under.unshift(ticks = el('div', { className: 'ticks' }));
      for (const [n, x] of marks) {
        const i = el('i', { className: 'preset', title: `${n} = ${+x.toFixed(4)}` });
        i.style.left = `${Math.min(1, Math.max(0, (x - lo) / (hi - lo))) * 100}%`;
        ticks.append(i);
      }
    }
    mine.push(...under);
    const word2 = lock || w?.free?.[k] && 'Free';
    if (word2) mine.push(el('p', { className: 'note lock', textContent: word2 }));
    for (const e of mine) e.hidden = hid;
    if (card.hide) hideable.push({ k, els: mine });
    host.append(...mine);
  }
  if (main.childElementCount > 1) els.push(main);
  if (bench.childElementCount > 1) els.push(bench);

  /** Writes the run state, the numbers and a driven card's roots. */
  function update() {
    play.textContent = frame.playing ? 'Pause' : 'Play';
    play.setAttribute('aria-pressed', String(frame.playing));
    note.textContent = frame.note;
    note.hidden = !frame.note;
    const rows = card.read?.(v, { live: frame.live, inst: frame.inst, w: o.view.clientWidth, h: o.view.clientHeight }) ?? [];
    read.replaceChildren(...rows.map((/** @type {[string, string, string, string?]} */ [a, n, z, tip]) => el('span', { title: tip }, a ? `${a} ` : '', ...(n ? [el('b', { textContent: n })] : []), z)));
    read.hidden = !rows.length;
    runRow.hidden = !acts.length && !rows.length && !frame.note;
    // Driven roots move with the toy's call: the knobs show what the shader got.
    if (w) for (const s of knobs.values()) s.show();
    extra?.update();
  }
  update();
  return { els, update, follow };
}
