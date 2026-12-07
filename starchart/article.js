// Star catalog: the article, a short read on the object (Tom, 2026-11-24).
// The second i opens it; i, Escape or its close hint shuts it.
// The text is our own, its facts checked against the Wikipedia article it links.
// It speaks the card's language (Tom, 2026-11-24): no box, the name flashes, each line wipes on.
// It stands in the view's open sky, as the card does: setView names the view.

import { skyMark, fmtRatio } from './marks.js';

// One solar radius, in km.
const R_SUN_KM = 695700;
// A length in km, to two figures, in words past a million.
const fmtKm = km => {
  for (const [n, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (km >= n) return `${+(km / n).toPrecision(2)} ${w} km`;
  return `${(+km.toPrecision(2)).toLocaleString('en')} km`;
};
// The diameter and the width against the Sun, read from the radius row.
// A range or a black hole's horizon takes no diameter row.
const KM = { 'R☉': R_SUN_KM, km: 1, ly: 9.4607e12 };
function sizeRows(radius) {
  const m = /^(?:about )?([\d.,]+) (R☉|km|ly)$/.exec(radius);
  if (!m) return [];
  const km = parseFloat(m[1].replace(/,/g, '')) * KM[m[2]], about = radius.startsWith('about') ? 'about ' : '';
  const rows = [['diameter', about + fmtKm(2 * km)]];
  if (km !== R_SUN_KM) rows.push(['size', `${fmtRatio(km / R_SUN_KM)} × the Sun's width`]);
  return rows;
}

// The article text loads after the first frame, off the cold load.
let TEXT = null, loading = null;
/** Loads the article text once; the page calls it in idle time. */
export function loadArticles() {
  return (loading ||= import('./articles.js').then(m => (TEXT = m)));
}

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// One film frame at 30 fps, in ms.
const FRAME = 1000 / 30;

// The 4 x 4 Bayer matrix, as thresholds from 0 to 1.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
// One dither dot spans this many CSS pixels, so the pattern reads as a print.
const DOT = 2;

const h = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

// A photo in the article: dithered until a pointer or focus reaches it (Tom, 2026-11-24).
// The dots take the star's colour, as the bar does (Tom, 2026-11-25).
// A tap toggles it on touch. The dither is drawn once, when the image loads.
function figure(ph, ink) {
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
    const g = /** @type {CanvasRenderingContext2D} */ (dots.getContext('2d', { willReadFrequently: true }));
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
  img.src = new URL(ph.src, import.meta.url).href;
  // The Commons copy streams in once the photo nears view (Tom, 2026-11-25).
  // The small local file stays as the dither source and the fallback.
  if (ph.full) {
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const big = new Image();
      big.decoding = 'async';
      big.referrerPolicy = 'no-referrer';
      // CORS keeps the canvas clean if the dither draws from it.
      big.crossOrigin = 'anonymous';
      big.addEventListener('load', () => { img.src = big.src; }, { once: true });
      big.src = ph.full;
    }, { rootMargin: '200px' });
    io.observe(fig);
  }
  fig.addEventListener('click', () => fig.classList.toggle('is-open'));
  return fig;
}

/**
 * Builds the article on the stage.
 * @param {{ stage: HTMLElement }} o
 */
export function makeArticle(o) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('article.css', import.meta.url).href;
  document.head.append(link);

  let box = null, shown = null, view = 'full', ro = null;
  // A press before the text has loaded waits for it; a new press or close drops it.
  let waiting = 0;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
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

  /**
   * @param {string} id The object's id.
   * @param {{ name: string, type: string, latin?: string | null, rows?: [string, string][], wiki: string | null }} c The card's lines, every fact row, and the source.
   * @param {{ k: number } | null} sun The object's radius in R☉, or null on the Sun.
   */
  function open(id, c, sun = null) {
    close();
    if (!TEXT) {
      const k = waiting = Math.random() + 1;
      loadArticles().then(() => { if (waiting === k) open(id, c, sun); }, err => { waiting = 0; console.warn('Star Chart: article text', err); });
      return;
    }
    const a = TEXT.ARTICLES[id];
    box = h('aside', 'sl-art');
    box.dataset.view = view;
    // The bar holds the star's colour as its target; the article takes it at once.
    const ui = (o.stage.closest('.stim-frame') || o.stage.parentElement)?.querySelector('.sg-ui');
    const ink = ui?.style.getPropertyValue('--sc-acc').trim() || '#fff';
    box.style.setProperty('--sc-acc', ink);
    box.setAttribute('aria-label', `${c.name}: article`);
    // The stage's taps and drags stay off the article.
    for (const ev of ['pointerdown', 'wheel']) box.addEventListener(ev, e => e.stopPropagation());
    const lines = [];
    // The whole article scrolls in one column, so the top scrolls out (Tom, 2026-12-06).
    const body = h('div', 'a-body');
    if (a?.photo) {
      const fig = h('figure', 'a-photo');
      const img = h('img');
      img.src = new URL(a.photo.src, import.meta.url).href;
      img.alt = a.photo.alt ?? '';
      img.decoding = 'async';
      fig.append(img, h('figcaption', null, a.photo.credit));
      body.append(fig);
      lines.push(fig);
    }
    // Few parts, no section heads, no labels in caps (Tom, 2026-12-06: minimal).
    const sky = skyMark(id, 88);
    if (sky) { sky.classList.add('a-sky'); body.append(sky); lines.push(sky); }
    const name = h('h2', 'a-name', c.name);
    // The kind, then the spectral class in brackets (Tom, 2026-12-06).
    const type = h('p', 'a-type', c.type);
    const spec = c.rows?.find(([k]) => k === 'spectral class')?.[1];
    if (spec) type.append(' ', h('i', null, `(${spec})`));
    body.append(name, type);
    lines.push(type);
    if (c.latin) { const latin = h('p', 'a-latin', c.latin); body.append(latin); lines.push(latin); }
    // The facts: a quiet label and a value, no rules.
    // The article reads the size out in full; the graph stays on the card (Tom, 2026-12-06).
    const rows = (c.rows ?? []).filter(([k]) => k !== 'spectral class').flatMap(row => (row[0] === 'radius' ? [row, ...sizeRows(row[1])] : [row]));
    if (rows.length) {
      const facts = h('dl', 'a-facts');
      // Each row wipes on alone: its label and value as one line.
      for (const [k, v] of rows) { const dt = h('dt', null, k), dd = h('dd', null, v); facts.append(dt, dd); lines.push([dt, dd]); }
      body.append(facts);
    }
    // A quiet label names each section (Tom, 2026-12-06).
    const label = t => { const l = h('p', 'a-label', t); body.append(l); lines.push(l); };
    // Fun facts stand with the facts, above the text (Tom, 2026-12-06).
    if (a?.fun?.length) label('Fun facts');
    // Each fact hangs off its number, 01, 02, in the slab face.
    (a?.fun ?? []).forEach((f, k) => {
      const p = h('p', 'a-fun');
      p.append(h('span', 'a-num', String(k + 1).padStart(2, '0')), h('span', null, f));
      body.append(p);
      lines.push(p);
    });
    const paras = (a?.text ?? '').split('\n\n').filter(Boolean);
    if (paras.length) label('About');
    paras.forEach((para, k) => {
      const p = h('p', 'a-text', para);
      body.append(p);
      lines.push(p);
      // A photo stands after the paragraph its entry names.
      for (const ph of a?.photos ?? []) {
        if (ph.after !== k) continue;
        const fig = figure(ph, ink);
        body.append(fig);
        lines.push(fig);
      }
    });
    // The object's eggs close the text (Tom, 2026-11-25).
    // Each egg: its name, what to do in the slab face, what it does, then its story.
    if (TEXT.EGG_TEXT[id]?.length) label('Easter eggs');
    for (const egg of TEXT.EGG_TEXT[id] ?? []) {
      // Each egg is one group; its name wears the star's ink.
      const box = h('div', 'a-eggbox');
      const parts = [h('p', 'a-egg', egg.name), h('p', 'a-how', egg.how), h('p', 'a-what', egg.what), h('p', 'a-story', egg.background)];
      box.append(...parts);
      body.append(box);
      lines.push(box, ...parts);
    }
    // Other names close the article (Tom, 2026-12-06).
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
    // The Wikipedia link always stands last (Tom, 2026-12-06).
    if (c.wiki) {
      const src = h('p', 'a-src');
      const at = h('a', null, 'Wikipedia ↗');
      at.href = c.wiki; at.target = '_blank'; at.rel = 'noopener';
      src.append(at);
      body.append(src);
      lines.push(src);
    }
    box.append(body);
    // The close hint is a button too, so a pointer can shut the article.
    const shut = h('button', 'a-hint');
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Close the article');
    shut.append(h('kbd', null, 'I'), 'close');
    shut.addEventListener('click', close);
    box.append(shut);
    lines.push(shut);
    // Hide every line before mounting so syncFade()'s layout read never flashes the full article.
    // A line is one element, or a group that wipes on together.
    if (!RM.matches) [name, ...lines.flat()].forEach(el => el.classList.add('is-shut'));
    o.stage.append(box);
    // Clear the edge fades whenever the column rests at an end.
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
    open, close,
    isOpen: () => !!box || !!waiting,
    get shown() { return shown; },
    /** Names the view, so the article stands in its open sky: long, wide, full or far. */
    setView(v) { view = v; if (box) box.dataset.view = v; },
  };
}
