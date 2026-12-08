// Catalog kit: the article, a short read on the object.
// Star Chart's finished article (Tom, 2026-12-06); the toy gives its values as options.
// The second i opens it; i, Escape or its close hint shuts it.
// It speaks the card's language: no box, the name flashes, each line wipes on.
// It stands in the view's open sky, as the card does: setView names the view.
import { veil } from './veil.js';
import type { ArticleText, CatalogFact, CatalogView, Photo, PlaceStyle } from './types.js';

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

// The source link names its site: Wikipedia, NASA, else the bare host.
function sourceName(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host.endsWith('wikipedia.org')) return 'Wikipedia';
  if (host.endsWith('nasa.gov')) return 'NASA';
  return host;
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
  // The chart on top of the article, at a side of S px.
  figure?: (id: string, S: number) => Element | null;
  // The name's colour when the fact gives none.
  ink?: () => string;
  // The toy's name, for the console.
  toy: string;
  // True dims and blurs the stage under the article.
  shade?: () => boolean;
}

export function makeArticle(o: ArticleOptions) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('article.css', import.meta.url).href;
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
    veil(o.stage, 'article', false);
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
    const id = c.id, a = TEXT.ARTICLES[id], eggs = TEXT.EGG_TEXT?.[id] ?? [];
    const root = h('aside', 'cat-art');
    box = root;
    root.dataset.view = view;
    const ink = c.colour || o.ink?.().trim() || '#fff';
    root.style.setProperty('--cat-acc', ink);
    root.setAttribute('aria-label', `${c.name}: article`);
    // The stage's taps and drags stay off the article.
    for (const ev of ['pointerdown', 'wheel']) root.addEventListener(ev, e => e.stopPropagation());
    // A line is one element, or a group that wipes on together.
    const lines: (Element | Element[])[] = [];
    // The whole article scrolls in one column, so the top scrolls out.
    const body = h('div', 'a-body');
    if (a?.photo) {
      const fig = h('figure', 'a-photo');
      const img = h('img');
      img.src = new URL(a.photo.src, o.base).href;
      img.alt = a.photo.alt ?? '';
      img.decoding = 'async';
      fig.append(img, h('figcaption', null, a.photo.credit));
      body.append(fig);
      lines.push(fig);
    }
    const sky = o.figure?.(id, 88) ?? null;
    if (sky) { sky.classList.add('a-sky'); body.append(sky); lines.push(sky); }
    const name = h('h2', 'a-name', c.name);
    // The type, then the place in brackets or after a slash.
    const type = h('p', 'a-type', c.type);
    if (c.place) type.append(' ', h('i', null, o.place === 'slash' ? `/ ${c.place}` : `(${c.place})`));
    body.append(name, type);
    lines.push(type);
    if (c.latin) { const latin = h('p', 'a-latin', c.latin); body.append(latin); lines.push(latin); }
    // The facts: a quiet label and a value, no rules.
    if (c.rows.length) {
      const facts = h('dl', 'a-facts');
      // Each row wipes on alone: its label and value as one line.
      for (const [k, v] of c.rows) { const dt = h('dt', null, k), dd = h('dd', null, v); facts.append(dt, dd); lines.push([dt, dd]); }
      body.append(facts);
    }
    // A section head names each section.
    const label = (t: string) => { const l = h('p', 'a-label', t); body.append(l); lines.push(l); };
    // Fun facts stand with the facts, above the text.
    if (a?.fun?.length) label('Fun facts');
    // Each fact hangs off its number, 01, 02, in the slab face.
    (a?.fun ?? []).forEach((f, k) => {
      const p = h('p', 'a-fun');
      p.append(h('span', 'a-num', String(k + 1).padStart(2, '0')), h('span', null, f));
      body.append(p);
      lines.push(p);
    });
    // A photo with after -1 stands after the fun facts, before About (Tom, 2026-12-08: 'the source photo goes between fun facts and intro').
    for (const ph of a?.photos ?? []) {
      if (ph.after !== -1) continue;
      const fig = figure(ph, ink, o.base);
      body.append(fig);
      lines.push(fig);
    }
    const paras = (a?.text ?? '').split('\n\n').filter(Boolean);
    if (paras.length) label('About');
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
    // The object's eggs close the text.
    // Each egg: its name, what to do in the slab face, what it does, then its story.
    if (eggs.length) label('Easter eggs');
    for (const egg of eggs) {
      // Each egg is one group; its name wears the object's ink.
      const group = h('div', 'a-eggbox');
      const parts = [h('p', 'a-egg', egg.name), h('p', 'a-how', egg.how), h('p', 'a-what', egg.what), h('p', 'a-story', egg.background)];
      group.append(...parts);
      body.append(group);
      lines.push(group, ...parts);
    }
    // Other names close the article.
    // Each name: the original script large, the romanisation beside it, the culture in brackets.
    // Three groups, a hairline before each after the first: own scripts, other names, catalogue codes.
    if (a?.names?.length) {
      label('Other names');
      const list = h('ul', 'a-names');
      const real = a.names.filter(([, word]) => !/\d/.test(word));
      const codes = a.names.filter(([, word]) => /\d/.test(word)).map(([, word]) => word);
      const groups = [real.filter(n => n[2]), real.filter(n => !n[2])];
      for (const group of groups) {
        group.forEach(([who, word, script, means], i) => {
          const li = h('li', i === 0 && list.childElementCount ? 'a-nm a-grp' : 'a-nm');
          const orig = h('span', 'a-orig', script || word);
          orig.dir = 'auto';
          li.append(orig);
          if (script) li.append(' ', h('span', 'a-rom', word));
          li.append(' ', h('span', 'a-who', `(${who})`));
          if (means) li.append(h('span', 'a-means', means));
          list.append(li);
          lines.push(li);
        });
      }
      if (codes.length) {
        const li = h('li', list.childElementCount ? 'a-nm a-grp a-codes' : 'a-nm a-codes');
        li.append(h('span', 'a-rom', codes.join(', ')), ' ', h('span', 'a-who', '(catalogues)'));
        list.append(li);
        lines.push(li);
      }
      body.append(list);
    }
    // The source link always stands last.
    if (c.wiki) {
      const src = h('p', 'a-src');
      const at = h('a', null, `${sourceName(c.wiki)} ↗`);
      at.href = c.wiki; at.target = '_blank'; at.rel = 'noopener';
      src.append(at);
      body.append(src);
      lines.push(src);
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
    if (!RM.matches) [name, ...lines.flat()].forEach(el => el.classList.add('is-shut'));
    o.stage.append(root);
    veil(o.stage, 'article', !!o.shade?.());
    // The edge fades clear whenever the column rests at an end.
    const syncFade = () => {
      body.classList.toggle('is-top', body.scrollTop <= 2);
      body.classList.toggle('is-end', body.scrollTop + body.clientHeight >= body.scrollHeight - 2);
    };
    body.addEventListener('scroll', syncFade, { passive: true });
    ro = new ResizeObserver(syncFade);
    ro.observe(body);
    syncFade();
    shown = id;
    if (RM.matches) return;
    // The name flashes in a white box, then each line wipes on behind a white bar, as the card's do.
    later(() => { name.classList.remove('is-shut'); name.classList.add('is-flash'); }, 0);
    later(() => name.classList.remove('is-flash'), 7 * FRAME);
    let at = 11 * FRAME;
    for (const line of lines) {
      const els = [line].flat();
      later(() => els.forEach(el => { el.classList.remove('is-shut'); el.classList.add('is-wipe'); }), at);
      later(() => els.forEach(el => el.classList.remove('is-wipe')), at + 3 * FRAME);
      at += 3 * FRAME;
    }
  }

  return {
    open, close, load,
    isOpen: () => !!box || !!waiting,
    get shown() { return shown; },
    // Names the view, so the article stands in its open sky.
    setView(v: CatalogView) { view = v; if (box) box.dataset.view = v; },
  };
}

export type Article = ReturnType<typeof makeArticle>;
