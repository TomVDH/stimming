// Catalog kit, version 1: Planetarium's article until it moves to article.ts.
// Ported from Star Chart's article; only the star values are options.
// The second i opens it; i, Escape or its close hint shuts it.
// It speaks the card's language: no box, the name flashes, each line wipes on.
// It stands in the view's open sky, as the card does: setView names the view.
import type { ArticleText, CatalogFact, CatalogView, OtherName, Photo, PlaceStyle } from './types.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// One film frame at 30 fps, in ms.
const FRAME = 1000 / 30;

// The 4 x 4 Bayer matrix, as thresholds from 0 to 1.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
// One dither dot spans this many CSS pixels, so the pattern reads as a print.
const DOT = 2;

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, text?: string | null) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

// A photo in the article: dithered until a pointer or focus reaches it.
// The dots take the object's colour. A tap toggles it on touch.
// The dither is drawn once, when the image loads.
function figure(ph: Photo, ink: string, base: string) {
  const fig = h('figure', 'a-inline');
  fig.tabIndex = 0;
  const img = h('img');
  img.alt = ph.alt ?? '';
  img.decoding = 'async';
  const dots = h('canvas', 'a-dots');
  dots.setAttribute('aria-hidden', 'true');
  const frame = h('div', 'a-frame');
  frame.append(img, dots);
  fig.append(frame, h('figcaption', null, ph.credit));
  img.addEventListener('load', () => {
    // The frame is 16:10 and covers; the column may not be laid out yet, so 340 px stands in.
    const w = Math.max(1, Math.round((img.clientWidth || 340) / DOT)), hh = Math.round(w * 10 / 16);
    dots.width = w; dots.height = hh;
    const g = dots.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    const iw = img.naturalWidth, ih = img.naturalHeight, k = Math.min(iw / 16, ih / 10);
    g.drawImage(img, (iw - 16 * k) / 2, (ih - 10 * k) / 2, 16 * k, 10 * k, 0, 0, w, hh);
    const d = g.getImageData(0, 0, w, hh), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      const p = i >> 2, x = p % w, y = (p / w) | 0;
      // Luminance, lifted, so the dark sky keeps a few dots and the bright limb fills.
      const l = ((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255) ** 0.8;
      const on = l > BAYER[(y & 3) * 4 + (x & 3)];
      px[i] = px[i + 1] = px[i + 2] = 255;
      px[i + 3] = on ? 255 : 0;
    }
    g.putImageData(d, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = ink;
    g.fillRect(0, 0, w, hh);
  }, { once: true });
  // Both loads share one CORS mode, so the swap reuses the cached copy.
  img.crossOrigin = 'anonymous';
  img.src = new URL(ph.src, base).href;
  // The large copy streams in once the photo nears view.
  // The small local file stays as the dither source and the fallback.
  const full = ph.full;
  if (full) {
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const big = new Image();
      big.decoding = 'async';
      big.referrerPolicy = 'no-referrer';
      // CORS keeps the canvas clean if the dither draws from it.
      big.crossOrigin = 'anonymous';
      big.addEventListener('load', () => { img.src = big.src; }, { once: true });
      big.src = full;
    }, { rootMargin: '200px' });
    io.observe(fig);
  }
  fig.addEventListener('click', () => fig.classList.toggle('is-open'));
  return fig;
}

export interface ArticleOptions {
  stage: HTMLElement;
  // Loads the article text once, off the cold load.
  load: () => Promise<ArticleText>;
  // The folder that photo paths start from.
  base: string;
  // How the type line shows the place.
  place?: PlaceStyle;
  // The name's colour when the fact gives none.
  ink?: () => string;
  // The toy's name, for the console.
  toy: string;
}

export function makeArticle(o: ArticleOptions) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('article-v1.css', import.meta.url).href;
  document.head.append(link);

  let TEXT: ArticleText | null = null, loading: Promise<ArticleText> | null = null;
  // Loads the article text once; the page calls it in idle time.
  const load = () => (loading ||= o.load().then(m => (TEXT = m)));

  let box: HTMLElement | null = null, shown: string | null = null, view: CatalogView = 'full', ro: ResizeObserver | null = null;
  // A press before the text has loaded waits for it; a new press or close drops it.
  let waiting = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  function close() {
    waiting = 0;
    ro?.disconnect(); ro = null;
    if (!box) return;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    const el = box;
    box = null; shown = null;
    if (RM.matches) { el.remove(); return; }
    // It leaves in three film frames.
    el.classList.add('out');
    setTimeout(() => el.remove(), 3 * FRAME + 20);
  }

  // Opens the article for one object: the card's lines, every fact row, the text and the source.
  function open(c: CatalogFact) {
    close();
    if (!TEXT) {
      const k = waiting = Math.random() + 1;
      load().then(() => { if (waiting === k) open(c); }, err => { waiting = 0; console.warn(`${o.toy}: article text`, err); });
      return;
    }
    const a = TEXT.ARTICLES[c.id];
    const root = h('aside', 'cat-art');
    box = root;
    root.dataset.view = view;
    const ink = c.colour || o.ink?.().trim() || '#fff';
    root.style.setProperty('--cat-acc', ink);
    root.setAttribute('aria-label', `${c.name}: article`);
    // The stage's taps and drags stay off the article.
    for (const ev of ['pointerdown', 'wheel']) root.addEventListener(ev, e => e.stopPropagation());
    const lines: HTMLElement[] = [];
    if (a?.photo) {
      const fig = h('figure', 'a-photo');
      const img = h('img');
      img.src = new URL(a.photo.src, o.base).href;
      img.alt = a.photo.alt ?? '';
      img.decoding = 'async';
      fig.append(img, h('figcaption', null, a.photo.credit));
      root.append(fig);
      lines.push(fig);
    }
    const name = h('h2', 'a-name', c.name);
    // The type, then the place in brackets or after a slash.
    const type = h('p', 'a-type', c.type);
    if (c.place) type.append(' ', h('i', null, o.place === 'slash' ? `/ ${c.place}` : `(${c.place})`));
    root.append(name, type);
    lines.push(type);
    if (c.latin) { const latin = h('p', 'a-latin', c.latin); root.append(latin); lines.push(latin); }
    // The text scrolls inside its own column when it runs long.
    const body = h('div', 'a-body');
    // Every fact heads the column, so a long list scrolls with the text.
    if (c.rows.length) {
      const facts = h('div', 'a-facts');
      // Each row enters on its own beat.
      for (const [k, v] of c.rows) {
        const r = h('p', 'a-row');
        r.dataset.k = k;
        r.append(h('span', 'a-k', k), h('span', 'a-v', v));
        facts.append(r);
        lines.push(r);
      }
      body.append(facts);
    }
    // Fun facts stand with the facts, above the text.
    if (a?.fun?.length) {
      const head = h('h3', 'a-head', 'Fun facts');
      const list = h('ol', 'a-fun');
      for (const f of a.fun) list.append(h('li', null, f));
      body.append(head, list);
      lines.push(head, list);
    }
    const paras = (a?.text ?? '').split('\n\n').filter(Boolean);
    paras.forEach((para, k) => {
      const p = h('p', 'a-text', para);
      body.append(p);
      lines.push(p);
      // A photo stands after the paragraph its entry names.
      for (const ph of a?.photos ?? []) {
        if (ph.after !== k) continue;
        const fig = figure(ph, ink, o.base);
        body.append(fig);
        lines.push(fig);
      }
    });
    // Other names stand below the text.
    // Each name: the culture, the name, its own script, then its meaning.
    if (a?.names?.length) {
      const head = h('h3', 'a-head', 'Other names');
      const list = h('div', 'a-facts a-names');
      for (const [who, word, script, means] of a.names) {
        const v = h('span', 'a-v');
        v.append(h('b', null, word));
        if (script) v.append(h('span', 'a-script', script));
        if (means) v.append(h('span', 'a-mean', means));
        const r = h('p', 'a-row');
        r.append(h('span', 'a-k', who), v);
        list.append(r);
      }
      body.append(head, list);
      lines.push(head, list);
    }
    // The source closes the text, before the eggs.
    if (c.wiki) {
      const src = h('p', 'a-src');
      const at = h('a', null, 'Wikipedia ↗');
      at.href = c.wiki; at.target = '_blank'; at.rel = 'noopener';
      src.append(h('span', 'a-k', 'Source'), at);
      body.append(src);
      lines.push(src);
    }
    // The object's eggs stand in their own section, after the source.
    // Each egg: what to do, what it is, then its background.
    const eggs = TEXT.EGG_TEXT?.[c.id] ?? [];
    if (eggs.length) {
      const head = h('h3', 'a-head', eggs.length > 1 ? 'Easter eggs' : 'Easter egg');
      body.append(head);
      lines.push(head);
      for (const egg of eggs) {
        const title = h('h4', 'a-egg', egg.name);
        const rows = h('div', 'a-facts');
        for (const [k, v] of [['Do', egg.how], ['What', egg.what]]) {
          const r = h('p', 'a-row');
          r.append(h('span', 'a-k', k), h('span', 'a-v', v));
          rows.append(r);
        }
        const bg = h('p', 'a-text', egg.background);
        body.append(title, rows, bg);
        lines.push(title, rows, bg);
      }
    }
    root.append(body);
    // The close hint is a button too, so a pointer can shut the article.
    const shut = h('button', 'a-hint');
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Close the article');
    shut.append(h('kbd', null, 'I'), 'close');
    shut.addEventListener('click', close);
    root.append(shut);
    lines.push(shut);
    // Every line hides before mounting, so the fade's layout read never flashes the full article.
    if (!RM.matches) [name, ...lines].forEach(el => el.classList.add('is-shut'));
    o.stage.append(root);
    // The edge fades clear whenever the column rests at an end.
    const syncFade = () => {
      body.classList.toggle('is-top', body.scrollTop <= 2);
      body.classList.toggle('is-end', body.scrollTop + body.clientHeight >= body.scrollHeight - 2);
    };
    body.addEventListener('scroll', syncFade, { passive: true });
    ro = new ResizeObserver(syncFade);
    ro.observe(body);
    syncFade();
    shown = c.id;
    if (RM.matches) return;
    // The name flashes in a white box, then each line wipes on behind a white bar, as the card's do.
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-flash'); }, 0);
    later(() => name.classList.remove('is-flash'), 7 * FRAME);
    let at = 11 * FRAME;
    for (const el of lines) {
      later(() => { el.classList.remove('is-shut'); el.classList.add('is-wipe'); }, at);
      later(() => el.classList.remove('is-wipe'), at + 3 * FRAME);
      at += 3 * FRAME;
    }
  }

  return {
    open, close, load,
    isOpen: () => !!box || !!waiting,
    get shown() { return shown; },
    // The object's other names, or none while the text loads.
    names: (id: string): OtherName[] => TEXT?.ARTICLES[id]?.names ?? [],
    // Names the view, so the article stands in its open sky.
    setView(v: CatalogView) { view = v; if (box) box.dataset.view = v; },
  };
}

export type Article = ReturnType<typeof makeArticle>;
