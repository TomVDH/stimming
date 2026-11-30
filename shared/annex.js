// The annex: the page under a toy's stage.
// Plan: docs/plans/annex.md. Every toy gets the same annex (Tom, 2026-11-30).
// Transition: Flash wave. Title: Intro, again. Body: one line, until a toy has copy.

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);
const LINE = 'Musings are always around the corner somewhere....';
// One film frame at 30 frames a second.
const FRAME = 1000 / 30;

/**
 * @typedef {object} Wave
 * @property {number} cols
 * @property {number} rows
 * @property {number} cell
 * @property {number} w
 * @property {number} h
 * @property {Float32Array} th When each tile goes dark, as a scroll value.
 * @property {Uint8Array} cur
 * @property {Uint8Array} em Tiles under the emblem.
 * @property {Float64Array} until
 * @property {CanvasRenderingContext2D} ctx
 * @property {boolean} fresh
 * @property {number} n The emblem's side, in tiles.
 * @property {number} c0
 * @property {number} r0
 */

/**
 * Builds the annex in the page's `section.about` and runs its transition.
 * @param {string} id The toy's id.
 * @param {any} toy The toy's record in toys.json.
 * @param {string} home The menu address.
 */
export function mountAnnex(id, toy, home) {
  const about = /** @type {HTMLElement | null} */ (document.querySelector('section.about'));
  const main = /** @type {HTMLElement | null} */ (document.querySelector('main'));
  if (!about || !main || !toy) return;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('annex.css', import.meta.url).href;
  document.head.append(css);

  const stops = String(toy.accent || '').match(/oklch\([^)]*\)/g) || [];
  const ink = stops[0] || 'oklch(0.94 0.008 275)';
  const emblem = toy.emblem ? new URL(`../${toy.emblem}`, import.meta.url).href : '';
  const name = toy.name || id;

  about.innerHTML = `<div class="ax-col">
    <header class="ax-title">
      <span class="ax-badge" aria-hidden="true"><span class="ax-emblem"></span></span>
      <h1 id="toy-name">${esc(name)}</h1>
      ${toy.nl ? `<p class="ax-nl"><b>${esc(toy.nl)}</b>${toy.ipa ? ` /${esc(toy.ipa)}/` : ''}</p>` : ''}
      ${toy.tag || toy.tagNl ? `<p class="ax-tag">${toy.tag ? `<span>${esc(toy.tag)}</span>` : ''}${toy.tagNl ? `<span>${esc(toy.tagNl)}</span>` : ''}</p>` : ''}
      <p class="ax-series" hidden></p>
    </header>
    <section class="ax-empty"><p>${LINE}</p></section>
    <footer class="ax-foot">
      <a href="${esc(home)}">All toys</a><span></span>
      <button class="ax-play" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>Back to ${esc(name)}</button>
    </footer>
  </div>`;
  about.style.setProperty('--ax-ink', ink);
  if (emblem) about.style.setProperty('--ax-emblem', `url("${emblem}")`);

  // series.json names the toy's series.
  if (toy.series) {
    fetch(new URL('../series.json', import.meta.url)).then(r => r.json()).then(all => {
      const el = /** @type {HTMLElement} */ (about.querySelector('.ax-series'));
      const ser = all?.[toy.series];
      if (ser?.name) { el.textContent = ser.name; el.hidden = false; }
    }).catch(() => {});
  }

  const badge = /** @type {HTMLElement} */ (about.querySelector('.ax-badge'));
  about.querySelector('.ax-play')?.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
    /** @type {HTMLElement | null} */ (document.querySelector('.stage'))?.focus({ preventScroll: true });
  });

  const cv = document.createElement('canvas');
  cv.className = 'ax-wave';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);

  /** @type {Wave | null} */
  let wave = null;
  /** @type {HTMLImageElement | null} */
  let img = null;
  let travel = 1, lastP = -1, ticking = false, waveTimer = 0, read = false;
  /** @type {number[]} */
  let seq = [];
  const bg = getComputedStyle(document.body).backgroundColor || '#0b0c10';

  /** Samples the emblem to a square grid of n cells. @param {number} n */
  const sample = n => {
    const out = new Uint8Array(n * n);
    if (!img) return out;
    const k = n > 40 ? 2 : 4, oc = document.createElement('canvas');
    oc.width = oc.height = n * k;
    const o = /** @type {CanvasRenderingContext2D} */ (oc.getContext('2d'));
    o.drawImage(img, 0, 0, n * k, n * k);
    const px = o.getImageData(0, 0, n * k, n * k).data;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      let sum = 0;
      for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
        const i = ((r * k + y) * n * k + c * k + x) * 4;
        sum += ((px[i] * 0.2126 + px[i + 1] * 0.7152 + px[i + 2] * 0.0722) / 255) * (px[i + 3] / 255);
      }
      if (sum / (k * k) >= 0.45) out[r * n + c] = 1;
    }
    return out;
  };

  /** Measures the page and builds the tile grid. */
  const measure = () => {
    clearTimeout(waveTimer);
    seq.forEach(clearTimeout);
    seq = [];
    root.classList.toggle('ax-rm', RM.matches);
    // The stage's own top is where it holds while the wave runs.
    const wasRead = root.classList.contains('ax-read');
    root.classList.add('ax-read');
    const mainTop = main.getBoundingClientRect().top + scrollY;
    travel = Math.max(1, about.getBoundingClientRect().top + scrollY);
    root.classList.toggle('ax-read', wasRead);
    root.style.setProperty('--ax-top', `${Math.round(mainTop)}px`);
    wave = null;
    if (RM.matches) { lastP = -1; return; }

    const w = innerWidth, h = innerHeight;
    const cell = Math.max(34, Math.min(64, Math.round(w / 22)));
    const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), count = cols * rows;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const th = new Float32Array(count);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      // A fixed hash per tile makes the wave front ragged, the same each time.
      const x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
      th[r * cols + c] = 0.05 + ((rows - 1 - r) / Math.max(1, rows - 1)) * 0.58 + (x - Math.floor(x)) * 0.16;
    }
    // The emblem's block sits at the window's centre, on the tile grid.
    const n = Math.max(5, Math.round((Math.min(w, h) * 0.5) / cell));
    const c0 = Math.max(0, Math.floor((cols - n) / 2)), r0 = Math.max(0, Math.floor((rows - n) / 2));
    const em = new Uint8Array(count);
    if (img) {
      const g = sample(n);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (!g[r * n + c] || r0 + r >= rows || c0 + c >= cols) continue;
        const t = (r0 + r) * cols + c0 + c;
        em[t] = 1;
        // Emblem tiles go after the wave has passed.
        th[t] = 0.86 + ((th[t] * 7.13) % 1) * 0.08;
      }
    }
    wave = { cols, rows, cell, w, h, th, cur: new Uint8Array(count), em, until: new Float64Array(count), ctx, fresh: true, n, c0, r0 };

    // The title's emblem starts on the wave's block and steps to its place.
    const b = badge.getBoundingClientRect(), a = about.getBoundingClientRect();
    const size = b.width || 1;
    about.style.setProperty('--ex', `${Math.round(c0 * cell - (b.left - a.left) - a.left)}px`);
    about.style.setProperty('--ey', `${Math.round(r0 * cell - (b.top - a.top))}px`);
    about.style.setProperty('--es', String((n * cell) / size));
    lastP = -1;
  };

  /** Paints the tiles for scroll value p. A tile that changes is white for two frames. @param {number} p */
  const draw = p => {
    const wv = wave;
    if (!wv) return;
    const now = performance.now();
    const { cols, cell, th, cur, em, until, ctx } = wv;
    let next = Infinity;
    ctx.clearRect(0, 0, wv.w, wv.h);
    for (let i = 0; i < th.length; i++) {
      const t = p >= th[i] ? 1 : 0;
      if (t !== cur[i]) { cur[i] = t; if (!wv.fresh) until[i] = now + 2 * FRAME; }
      const flash = until[i] > now;
      if (flash) next = Math.min(next, until[i]);
      if (!flash && !t) continue;
      ctx.fillStyle = flash ? '#fff' : (em[i] ? ink : bg);
      // One pixel of overlap hides the seams between dark tiles.
      ctx.fillRect((i % cols) * cell, Math.floor(i / cols) * cell, cell + 1, cell + 1);
    }
    wv.fresh = false;
    clearTimeout(waveTimer);
    if (next < Infinity) waveTimer = setTimeout(() => draw(Math.max(0, lastP)), Math.max(16, next - now + 2));
  };

  /** Draws the emblem at a finer grid: each tile splits in `mul` parts a side. @param {number} mul */
  const sharpen = mul => {
    const wv = wave;
    if (!wv) return;
    const { ctx, cell, n, c0, r0 } = wv;
    const m = n * mul, s = cell / mul, g = sample(m);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, wv.w, wv.h);
    ctx.fillStyle = ink;
    for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) {
      if (g[r * m + c]) ctx.fillRect(c0 * cell + c * s, r0 * cell + r * s, s + 0.5, s + 0.5);
    }
  };

  /** Shows the annex. With `play`, the emblem sharpens first and the title lands. @param {boolean} play */
  const open = play => {
    read = true;
    const show = () => {
      root.classList.add('ax-read');
      root.classList.toggle('ax-play', play);
    };
    if (!play || !wave || !img) { show(); return; }
    clearTimeout(waveTimer);
    // The picture sharpens in three steps of three frames, then the real emblem takes over.
    sharpen(1);
    seq = [
      setTimeout(() => sharpen(2), 3 * FRAME),
      setTimeout(() => sharpen(4), 6 * FRAME),
      setTimeout(() => sharpen(8), 9 * FRAME),
      setTimeout(show, 12 * FRAME),
    ];
  };

  const close = () => {
    read = false;
    seq.forEach(clearTimeout);
    seq = [];
    root.classList.remove('ax-read', 'ax-play');
    if (wave) wave.fresh = true;
  };

  const drive = () => {
    ticking = false;
    const p = Math.min(1, Math.max(0, scrollY / travel));
    if (RM.matches) { lastP = p; return; }
    if (p >= 1 && !read) open(lastP >= 0 && lastP < 1);
    else if (p < 1 && read) close();
    const moved = p !== lastP;
    lastP = p;
    if (!read && moved) draw(p);
  };

  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(drive); }
  }, { passive: true });
  let sizeTimer = 0;
  const resize = () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => { measure(); drive(); }, 120); };
  addEventListener('resize', resize);
  RM.addEventListener('change', () => { close(); measure(); drive(); });

  root.classList.add('stim-annex');
  css.addEventListener('load', () => { measure(); drive(); }, { once: true });
  if (emblem) {
    const im = new Image();
    im.addEventListener('load', () => { img = im; measure(); drive(); }, { once: true });
    im.src = emblem;
  }
  measure();
  drive();
}
