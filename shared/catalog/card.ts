// Catalog kit: the card. It shows when the zoom settles on the full view.
// Star Chart's finished card (Tom, 2026-12-06); the toy gives its values as options.
// Three styles; Dev picks one.
// intro: the name flashes in a white box and opens, as the intro's title does.
// Then the type and the facts wipe on behind a white bar, a line at a time.
// stamp: the name sits in a white box with a hard offset shadow.
// caption: Frietkot's typed camcorder caption.
// It stands in the view's open sky: setView names the view.
import { fmtRatio } from './format.js';
import { sizeMark } from './marks.js';
import { veil } from './veil.js';
import type { CardStyle, CatalogFact, CatalogView, Compare, PlaceStyle } from './types.js';

export const CARD_STYLES: [CardStyle, string][] = [['intro', 'Intro'], ['stamp', 'Stamp'], ['caption', 'Caption']];

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// The card holds this long after its last line, in ms.
const HOLD = 6000;
// One film frame at the menu's 30 fps, in ms.
const FRAME = 1000 / 30;
// The i hint comes on this long after the card's last line, in ms.
const TIP_AFTER = 700;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, text?: string | null) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

export interface CardOptions {
  stage: HTMLElement;
  // The row keys the card keeps, in the fact's own order.
  rows: string[];
  // How the type line shows the place.
  place?: PlaceStyle;
  // The body every object stands beside; null draws no size chart.
  compare?: Compare | null;
  // The row the size chart stands for; the card drops it when the chart shows.
  compareRow?: string;
  // The chart on top of the card, at a side of S px.
  figure?: (id: string, S: number) => Element | null;
  // A row the figure stands in instead, under that row's value (Tom, 2026-12-08); none keeps it on top.
  figureRow?: string;
  // 'title' stands the figure under the name block, a soft rule between it and the readouts (Tom, 2026-12-08).
  // 'side' sets two columns: the words on the left, the figure and the size chart on the right.
  figureAt?: 'top' | 'title' | 'side';
  // With figureAt 'title' or 'side', a row whose value becomes the figure's caption and leaves the readouts.
  figureCaption?: string;
  // 'rows' puts the size chart in the compare row's place among the readouts; the default keeps it under the name.
  sizeAt?: 'title' | 'rows' | 'side';
  // The name's colour when the fact gives none.
  ink?: () => string;
  // A mark before the name, such as a planet's symbol, in the name's colour.
  symbol?: (id: string) => Element | null;
  // True dims and blurs the stage under the card.
  shade?: () => boolean;
}

type Parts = { name: HTMLElement; lines: HTMLElement[] };

export function makeCard(o: CardOptions) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('card.css', import.meta.url).href;
  document.head.append(link);

  let box: HTMLDivElement | null = null, view: CatalogView = 'full';
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  function stop() { for (const t of timers) clearTimeout(t); timers.clear(); }
  // Removes the card at once.
  function clear() { stop(); box?.remove(); box = null; veil(o.stage, 'card', false); }
  // Fades the card out, as when the view leaves the full view.
  function fade() {
    if (!box) return;
    stop();
    const el = box;
    el.classList.add('out');
    veil(o.stage, 'card', false);
    later(() => { if (box === el) clear(); }, 1400);
  }

  // Puts the object's symbol in the name line, when it has one.
  // Returns the node the name's text goes in.
  function named(p: HTMLElement, c: CatalogFact): HTMLElement {
    const s = o.symbol?.(c.id);
    if (!s) return p;
    s.classList.add('c-sym');
    s.setAttribute('aria-hidden', 'true');
    p.append(s);
    return p.appendChild(h('span'));
  }

  // The intro and stamp parts: few lines, no box.
  // One left edge: the figure, the name and type, the size chart, then the numbers.
  function build(root: HTMLElement, c: CatalogFact): Parts {
    const names = h('div', 'c-txt');
    const name = h('p', 'c-name');
    named(name, c).append(c.name);
    const type = h('p', 'c-type', c.type);
    if (c.place) type.append(' ', h('i', null, o.place === 'slash' ? `/ ${c.place}` : `(${c.place})`));
    const latin = c.latin ? h('p', 'c-latin', c.latin) : null;
    const sky = o.figure?.(c.id, 72) ?? null;
    sky?.classList.add('c-mark');
    const rowA = h('div', 'c-tier c-tier--names');
    rowA.append(names);

    // The compare body beside the object stands under the name and type.
    const sizeOn = !!o.compare && c.compare != null;
    let size: HTMLElement | null = null, chart: SVGSVGElement | null = null;
    const rowS = h('div', 'c-tier c-tier--size');
    if (o.compare && c.compare != null) {
      chart = sizeMark(c.compare, 28, 72);
      chart.classList.add('c-mark');
      size = h('p', 'c-size');
      // A drawn glyph stands in the text at cap height, in the card's ink.
      const g = o.compare.glyph;
      if (typeof g === 'string') size.append(g);
      else { const m = g(); m.classList.add('c-glyph'); size.append(m); }
      size.append(` 1 : ${fmtRatio(c.compare)}`);
      rowS.append(chart, size);
    }
    const sizeInRows = sizeOn && o.sizeAt === 'rows', sizeSide = sizeOn && o.sizeAt === 'side';
    const stack: (HTMLElement | null)[] = [name, type, sizeOn && !sizeInRows && !sizeSide ? rowS : null, latin];
    names.append(...stack.filter((el): el is HTMLElement => !!el));
    // A stack of readouts in their notation; a quiet label names each.
    const line = h('p', 'c-line');
    let caption: HTMLElement | null = null;
    for (const [k, v] of c.rows) {
      const s = h('span');
      s.dataset.k = k;
      if (k === o.compareRow && sizeOn) {
        if (!sizeInRows) continue;
        // The size chart as a readout: the label, then the chart and the ratio.
        const val = h('span', 'c-v c-v--size');
        val.append(rowS);
        s.append(h('span', 'c-gl', k), val);
        line.append(s);
        continue;
      }
      if (k === o.figureCaption && sky && (o.figureAt === 'title' || o.figureAt === 'side')) { caption = h('p', 'c-cap', v); continue; }
      const val = h('span', 'c-v', v);
      // The figure stands under its row's value.
      if (sky && k === o.figureRow) { sky.classList.add('c-mark--row'); val.append(sky); }
      s.append(h('span', 'c-gl', k), val);
      line.append(s);
    }
    const rowN = h('div', 'c-tier c-tier--nums');
    rowN.append(line);

    // The figure stands on top.
    const underTitle = !!sky && o.figureAt === 'title' && !o.figureRow;
    if (underTitle) sky.classList.add('c-mark--title');
    const rule = underTitle && line.childElementCount ? h('hr', 'c-rule') : null;
    const top: (Element | null)[] = [o.figureRow || underTitle ? null : sky, rowA, underTitle ? sky : null, underTitle ? caption : null, rule, line.childElementCount ? rowN : null];
    if (o.figureAt === 'side' && !o.figureRow) {
      // Two columns: the name block and the readouts, then the charts with their captions.
      const main = h('div', 'c-col'), side = h('div', 'c-col c-col--charts');
      main.append(rowA); if (line.childElementCount) main.append(rowN);
      if (sky) { sky.classList.add('c-mark--side'); side.append(sky); }
      if (caption) side.append(caption);
      if (sizeSide) side.append(rowS);
      root.classList.add('cat-card--cols');
      root.append(main, side);
    } else root.append(...top.filter((el): el is Element => !!el));
    // The charts fade in a beat after the card starts.
    for (const m of [sky, chart]) if (m && !RM.matches) { m.classList.add('is-shut'); later(() => m.classList.remove('is-shut'), 300); }
    return { name, lines: [type, sizeInRows || sizeSide ? null : size, latin, caption, sizeSide ? size : null, line.childElementCount ? line : null].filter((el): el is HTMLElement => !!el) };
  }

  // Intro: the name flashes white, then opens; each line wipes on behind a bar.
  function intro({ name, lines }: Parts) {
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
  function stamp({ name, lines }: Parts) {
    [name, ...lines].forEach(el => el.classList.add('is-shut'));
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-land'); }, 0);
    let at = 6 * FRAME;
    for (const el of lines) { later(() => el.classList.remove('is-shut'), at); at += 2 * FRAME; }
    later(fade, at + HOLD);
    return at;
  }
  // The caption's lines: the name, the type and formal name, then rows padded so values line up.
  const captionLines = (c: CatalogFact): [string, string][] => [
    [c.name, 'e1'],
    ...[c.type, c.latin].filter((t): t is string => !!t).map((t): [string, string] => [t, 'e2']),
    ...c.rows.map(([k, v]): [string, string] => [`${k.padEnd(11)}${v}`, 'e2 e3']),
  ];
  // Caption: each line types on in the monospace face, the name slowly and the facts fast.
  // done runs when the last line has typed on.
  function caption(root: HTMLElement, c: CatalogFact, done: () => void) {
    const cl = captionLines(c), text = cl.map(([t]) => t);
    // The name types on after its symbol.
    const lines = cl.map(([, cls], i) => { const p = root.appendChild(h('p', cls)); return i ? p : named(p, c); });
    const cur = h('span', 'cur', '█');
    let li = 0, ci = 0;
    const type = (): void => {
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
    // Plays the card for one object.
    // again: the i key opened it, so the hint says press i again.
    show(fact: CatalogFact, style: CardStyle = 'intro', again = false) {
      const keep = new Set(o.rows);
      const c: CatalogFact = { ...fact, rows: fact.rows.filter(([k]) => keep.has(k)) };
      clear();
      const root = h('div', `cat-card cat-card--${style}`);
      box = root;
      const ink = fact.colour || o.ink?.().trim() || '';
      if (ink) root.style.setProperty('--cat-acc', ink);
      root.dataset.view = view;
      root.setAttribute('aria-hidden', 'true');
      o.stage.append(root);
      veil(o.stage, 'card', !!o.shade?.());
      // The i key's hint stands under the facts on every card.
      // It comes on a little after the card's last line.
      const tip = h('p', 'c-hint');
      tip.append(h('kbd', null, 'I'), h('span', null, again ? 'again for the article' : 'for the article'));
      const open = () => tip.classList.remove('is-shut');
      if (style === 'caption') {
        if (RM.matches) {
          captionLines(c).forEach(([t, cls], i) => { const p = root.appendChild(h('p', cls)); (i ? p : named(p, c)).append(t); });
          later(fade, HOLD);
        }
        else caption(root, c, open);
        root.append(tip);
      } else {
        const parts = build(root, c);
        root.append(tip);
        if (RM.matches) later(fade, HOLD);
        else { const end = style === 'stamp' ? stamp(parts) : intro(parts); later(open, end + TIP_AFTER); }
      }
      if (!RM.matches) tip.classList.add('is-shut');
    },
    fade,
    clear,
    // Names the view, so the card stands in its open sky.
    setView(v: CatalogView) { view = v; if (box) box.dataset.view = v; },
    // True while the card stands on the stage, before it fades.
    isOpen: () => !!box && !box.classList.contains('out'),
  };
}

export type Card = ReturnType<typeof makeCard>;
