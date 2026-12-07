// Star catalog: the star card. It shows when the zoom settles on the full star.
// Three styles (Tom, 2026-11-24); Dev picks one.
// intro: the name flashes in a white box and opens, as the intro's title does;
// the type and the facts wipe on behind a white bar, a line at a time.
// stamp: the name sits in a white box with a hard offset shadow.
// caption: Frietkot's typed camcorder caption.
// It stands in the view's open sky (Tom, 2026-11-24): setView names the view.

import { sizeMark, skyMark, fmtRatio } from './marks.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// The card holds this long after its last line, in ms.
const HOLD = 6000;
// One film frame at the menu's 30 fps, in ms.
const FRAME = 1000 / 30;
// The i hint comes on this long after the card's last line, in ms.
const TIP_AFTER = 700;
export const CARD_STYLES = [['intro', 'Intro'], ['stamp', 'Stamp'], ['caption', 'Caption']];
// The card keeps four facts; the article holds them all (Tom, 2026-11-25, 2026-12-06).
const CARD_ROWS = new Set(['distance', 'mass', 'radius', 'catalogue']);

const h = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * Builds the star card on the stage.
 * @param {{ stage: HTMLElement }} o
 */
export function makeCard(o) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('card.css', import.meta.url).href;
  document.head.append(link);

  let box = null, view = 'full';
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  function stop() { for (const t of timers) clearTimeout(t); timers.clear(); }
  // Removes the card at once.
  function clear() { stop(); box?.remove(); box = null; }
  // Fades the card out, as when the view leaves the full star.
  function fade() {
    if (!box) return;
    stop();
    const el = box;
    el.classList.add('out');
    later(() => { if (box === el) clear(); }, 1400);
  }

  // The intro and stamp parts: few lines, no labels (Tom, 2026-12-06: minimal).
  // One left edge: the constellation, the name and class, the size graph, then the numbers.
  function build(c, sun) {
    const names = h('div', 'c-txt');
    const name = h('p', 'c-name', c.name);
    // The kind, then the spectral class in brackets (Tom, 2026-12-06).
    const type = h('p', 'c-type', c.type);
    if (c.spec) type.append(' ', h('i', null, `(${c.spec})`));
    const latin = c.latin ? h('p', 'c-latin', c.latin) : null;
    const sky = skyMark(c.id, 72);
    sky?.classList.add('c-mark');
    const rowA = h('div', 'c-tier c-tier--names');
    rowA.append(names);

    // Our Sun beside the object stands under the name and class (Tom, 2026-12-06).
    let size = null, chart = null;
    const rowS = h('div', 'c-tier c-tier--size');
    if (sun) {
      chart = sizeMark(sun.k, 28, 72);
      chart.classList.add('c-mark');
      size = h('p', 'c-size', `☉ 1 : ${fmtRatio(sun.k)}`);
      rowS.append(chart, size);
    }
    names.append(...[name, type, sun ? rowS : null, latin].filter(Boolean));
    // A stack of readouts in their notation; a quiet label names each (Tom, 2026-12-06).
    const line = h('p', 'c-line');
    for (const [k, v] of c.rows) {
      if (k === 'radius' && sun) continue;
      const s = h('span');
      s.dataset.k = k;
      s.append(h('span', 'c-gl', k), h('span', 'c-v', v));
      line.append(s);
    }
    const rowN = h('div', 'c-tier c-tier--nums');
    rowN.append(line);

    // The constellation stands on top (Tom, 2026-12-06).
    box.append(...[sky, rowA, line.childElementCount ? rowN : null].filter(Boolean));
    // The charts fade in a beat after the card starts.
    for (const m of [sky, chart]) if (m && !RM.matches) { m.classList.add('is-shut'); later(() => m.classList.remove('is-shut'), 300); }
    return { name, lines: [type, size, latin, line.childElementCount ? line : null].filter(Boolean) };
  }

  // Intro: the name flashes white, then opens; each line wipes on behind a bar.
  function intro({ name, lines }) {
    [name, ...lines].forEach(el => el.classList.add('is-shut'));
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-flash'); }, 0);
    later(() => name.classList.remove('is-flash'), 7 * FRAME);
    let at = 11 * FRAME;
    for (const el of lines) {
      later(() => { el.classList.remove('is-shut'); el.classList.add('is-wipe'); }, at);
      later(() => el.classList.remove('is-wipe'), at + 3 * FRAME);
      at += 3 * FRAME;
    }
    later(fade, at + HOLD);
    return at;
  }
  // Stamp: the box lands in three frames, then the lines come on.
  function stamp({ name, lines }) {
    [name, ...lines].forEach(el => el.classList.add('is-shut'));
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-land'); }, 0);
    let at = 6 * FRAME;
    for (const el of lines) { later(() => el.classList.remove('is-shut'), at); at += 2 * FRAME; }
    later(fade, at + HOLD);
    return at;
  }
  // The caption's lines: the name, the type and formal name, then rows padded so values line up.
  const captionLines = c => [
    [c.name, 'e1'], ...[c.type, c.latin].filter(Boolean).map(t => [t, 'e2']),
    ...c.rows.map(([k, v]) => [`${k.padEnd(11)}${v}`, 'e2 e3']),
  ];
  // Caption: each line types on in the monospace face, the name slowly and the facts fast.
  // done runs when the last line has typed on.
  function caption(c, done) {
    const cl = captionLines(c), text = cl.map(([t]) => t);
    const lines = cl.map(([, cls]) => box.appendChild(h('p', cls)));
    const cur = h('span', 'cur', '█');
    let li = 0, ci = 0;
    const type = () => {
      lines[li].textContent = text[li].slice(0, ++ci);
      lines[li].append(cur);
      if (ci < text[li].length) return later(type, li === 0 ? 40 + Math.random() * 30 : 14 + Math.random() * 10);
      if (++li < lines.length) { ci = 0; return later(type, li === 1 ? 260 : 90); }
      later(() => cur.remove(), 1600);
      later(done, TIP_AFTER);
      later(fade, HOLD);
    };
    type();
  }

  return {
    /**
     * @param {{ name: string, type: string, latin: string | null, rows: [string, string][] }} c
     * @param {string} style One of CARD_STYLES.
     * @param {{ k: number } | null} sun The object's radius in R☉ beside our Sun, or null on the Sun.
     * @param {boolean} again The i key opened it: the hint says press i again.
     */
    show(c, style = 'intro', sun = null, again = false) {
      const spec = c.rows.find(([k]) => k === 'spectral class')?.[1] ?? null;
      // The card names the object by its Latin name only; the article holds the rest (Tom, 2026-12-06).
      c = { ...c, spec, rows: c.rows.filter(([k]) => CARD_ROWS.has(k)) };
      clear();
      box = h('div', `sl-card sl-card--${style}`);
      // The card takes the bar's star colour, as the article does.
      const ui = (o.stage.closest('.stim-frame') || o.stage.parentElement)?.querySelector('.sg-ui');
      const ink = ui?.style.getPropertyValue('--sc-acc').trim();
      if (ink) box.style.setProperty('--sc-acc', ink);
      box.dataset.view = view;
      box.setAttribute('aria-hidden', 'true');
      o.stage.append(box);
      // The i key's hint stands under the facts on every card (Tom, 2026-11-24).
      // It comes on a little after the card's last line.
      const tip = h('p', 'c-hint');
      tip.append(h('kbd', null, 'I'), h('span', null, again ? 'again for the article' : 'for the article'));
      const open = () => tip.classList.remove('is-shut');
      if (style === 'caption') {
        if (RM.matches) { for (const [t, cls] of captionLines(c)) box.append(h('p', cls, t)); later(fade, HOLD); }
        else caption(c, open);
        box.append(tip);
      } else {
        const parts = build(c, sun);
        box.append(tip);
        if (RM.matches) later(fade, HOLD);
        else { const end = style === 'stamp' ? stamp(parts) : intro(parts); later(open, end + TIP_AFTER); }
      }
      if (!RM.matches) tip.classList.add('is-shut');
    },
    fade,
    clear,
    /** Names the view, so the card stands in its open sky: long, wide, full or far. */
    setView(v) { view = v; if (box) box.dataset.view = v; },
    /** True while the card stands on the stage, before it fades. */
    isOpen: () => !!box && !box.classList.contains('out'),
  };
}
