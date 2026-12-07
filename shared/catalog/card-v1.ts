// Catalog kit, version 1: Planetarium's card until it moves to card.ts.
// Ported from Star Chart's star card; only the star values are options.
// Three styles; Dev picks one.
// intro: the name flashes in a white box and opens, as the intro's title does.
// Then the type and the facts wipe on behind a white bar, a line at a time.
// stamp: the name sits in a white box with a hard offset shadow.
// caption: Frietkot's typed camcorder caption.
// It stands in the view's open sky: setView names the view.
import { compareLayout, fmtRatio, MARK } from './format.js';
import type { CardStyle, CatalogFact, CatalogView, Compare, FigureMark, OtherName, PlaceStyle } from './types.js';

export const CARD_STYLES: [CardStyle, string][] = [['intro', 'Intro'], ['stamp', 'Stamp'], ['caption', 'Caption']];

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// The card holds this long after its last line, in ms.
const HOLD = 6000;
// One film frame at the menu's 30 fps, in ms.
const FRAME = 1000 / 30;
// The i hint comes on this long after the card's last line, in ms.
const TIP_AFTER = 700;
const NS = 'http://www.w3.org/2000/svg';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, text?: string | null) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

export interface CardOptions {
  stage: HTMLElement;
  // The body every object stands beside; null draws no compare mark.
  compare: Compare | null;
  // The row keys the card keeps, in the fact's own order.
  rows: string[];
  // How the type line shows the place.
  place?: PlaceStyle;
  // The figure slot over the card, beside the compare mark.
  figure?: (id: string) => FigureMark | null;
  // Other names; the card shows one at random.
  alt?: (id: string) => OtherName[];
  // The name's colour when the fact gives none.
  ink?: () => string;
}

type Shown = CatalogFact & { alt: OtherName | null };

export function makeCard(o: CardOptions) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('card-v1.css', import.meta.url).href;
  document.head.append(link);

  let box: HTMLDivElement | null = null, view: CatalogView = 'full';
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  function stop() { for (const t of timers) clearTimeout(t); timers.clear(); }
  // Removes the card at once.
  function clear() { stop(); box?.remove(); box = null; }
  // Fades the card out, as when the view leaves the full view.
  function fade() {
    if (!box) return;
    stop();
    const el = box;
    el.classList.add('out');
    later(() => { if (box === el) clear(); }, 1400);
  }

  // The type, then the place in brackets or after a slash.
  function typeLine(cls: string, c: Shown) {
    const type = h('p', cls, c.type);
    if (c.place) type.append(' ', h('i', null, o.place === 'slash' ? `/ ${c.place}` : `(${c.place})`));
    return type;
  }

  // The intro and stamp parts: the name, the type, the formal name, then label and value rows.
  function build(root: HTMLElement, c: Shown) {
    const name = h('p', 'c-name', c.name);
    const type = typeLine('c-type', c);
    const latin = c.latin ? h('p', 'c-latin', c.latin) : null;
    // One other name, its culture as the label.
    let alt: HTMLElement | null = null;
    if (c.alt) {
      const [who, word, script] = c.alt, v = h('span', 'c-v');
      v.append(h('b', null, word));
      if (script) v.append(h('span', 'c-script', script));
      alt = h('p', 'c-alt');
      alt.append(h('span', 'c-k', who), v);
    }
    const rows = c.rows.map(([k, v]) => {
      const r = h('p', 'c-row');
      r.dataset.k = k;
      r.append(h('span', 'c-k', k), h('span', 'c-v', v));
      return r;
    });
    const facts = h('div', 'c-facts');
    facts.append(...rows);
    const lines = [type, latin, alt, ...rows].filter((el): el is HTMLElement => !!el);
    root.append(...[name, type, latin, alt, facts].filter((el): el is HTMLElement => !!el));
    return { name, lines };
  }

  // Intro: the name flashes white, then opens; each line wipes on behind a bar.
  function intro({ name, lines }: { name: HTMLElement; lines: HTMLElement[] }) {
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
  function stamp({ name, lines }: { name: HTMLElement; lines: HTMLElement[] }) {
    [name, ...lines].forEach(el => el.classList.add('is-shut'));
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-land'); }, 0);
    let at = 6 * FRAME;
    for (const el of lines) { later(() => el.classList.remove('is-shut'), at); at += 2 * FRAME; }
    later(fade, at + HOLD);
    return at;
  }
  // The caption's lines: the name, the type and formal name, then rows padded so values line up.
  const captionLines = (c: Shown): [string, string][] => [
    [c.name, 'e1'],
    ...[c.place ? `${c.type} ${o.place === 'slash' ? `/ ${c.place}` : `(${c.place})`}` : c.type, c.latin]
      .filter((t): t is string => !!t).map((t): [string, string] => [t, 'e2']),
    ...(c.alt ? [[`${c.alt[0].padEnd(11)}${c.alt[1]}`, 'e2 e3'] as [string, string]] : []),
    ...c.rows.map(([k, v]): [string, string] => [`${k.padEnd(11)}${v}`, 'e2 e3']),
  ];
  // Caption: each line types on in the monospace face, the name slowly and the facts fast.
  // done runs when the last line has typed on.
  function caption(root: HTMLElement, c: Shown, done: () => void) {
    const cl = captionLines(c), text = cl.map(([t]) => t);
    const lines = cl.map(([, cls]) => root.appendChild(h('p', cls)));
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

  // The compare body beside the object at their true ratio, above the card.
  // The compare body always stands at the left and counts as 1.
  function compareMark(cmp: Compare, k: number) {
    const L = compareLayout(k), MID = MARK.H / 2;
    const el = h('div', 'c-cmp');
    const svg = document.createElementNS(NS, 'svg');
    const circle = (cx: number, r: number, cls: string) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', String(cx)); c.setAttribute('cy', String(MID)); c.setAttribute('r', String(r));
      c.setAttribute('class', cls);
      svg.append(c);
    };
    circle(L.ref.x, L.ref.r, 'c-cmp-ref');
    circle(L.obj.x, L.obj.r, 'c-cmp-obj' + (L.obj.arc ? ' is-arc' : ''));
    svg.setAttribute('width', String(L.width)); svg.setAttribute('height', String(MARK.H));
    svg.setAttribute('viewBox', `0 0 ${L.width} ${MARK.H}`);
    const key = h('span', 'c-mark-k');
    if (typeof cmp.glyph === 'string') key.append(cmp.glyph);
    else key.append(cmp.glyph.cloneNode(true));
    key.append(` 1 : ${fmtRatio(k)}`);
    key.setAttribute('aria-label', `${cmp.name} 1 to ${fmtRatio(k)}`);
    el.append(svg, key);
    return el;
  }
  // The toy's figure, captioned in the label voice.
  function figureMark(id: string) {
    const f = o.figure?.(id);
    if (!f) return null;
    const el = h('div', 'c-fig');
    el.append(f.node);
    if (f.label) el.append(h('span', 'c-mark-k', f.label));
    return el;
  }

  return {
    /**
     * Plays the card for one object.
     * again: the i key opened it, so the hint says press i again.
     */
    show(fact: CatalogFact, style: CardStyle = 'intro', again = false) {
      // A random other name each time the card shows.
      const names = o.alt?.(fact.id) ?? [];
      const keep = new Set(o.rows);
      const c: Shown = { ...fact, alt: names.length ? names[Math.floor(Math.random() * names.length)] : null, rows: fact.rows.filter(([k]) => keep.has(k)) };
      clear();
      const root = h('div', `cat-card cat-card--${style}`);
      box = root;
      const ink = fact.colour || o.ink?.().trim() || '';
      if (ink) root.style.setProperty('--cat-acc', ink);
      root.dataset.view = view;
      root.setAttribute('aria-hidden', 'true');
      o.stage.append(root);
      // The compare mark and the figure appear a beat after the card starts.
      const marks = [o.compare && fact.compare != null ? compareMark(o.compare, fact.compare) : null, figureMark(fact.id)].filter((el): el is HTMLDivElement => !!el);
      if (marks.length) {
        const above = h('div', 'c-above');
        above.append(...marks);
        root.append(above);
        if (!RM.matches) { above.classList.add('is-shut'); later(() => above.classList.remove('is-shut'), 300); }
      }
      // The i key's hint stands under the facts on every card.
      // It comes on a little after the card's last line.
      const tip = h('p', 'c-hint');
      tip.append(h('kbd', null, 'I'), again ? 'again for the article' : 'for the article');
      const open = () => tip.classList.remove('is-shut');
      if (style === 'caption') {
        if (RM.matches) { for (const [t, cls] of captionLines(c)) root.append(h('p', cls, t)); later(fade, HOLD); }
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
