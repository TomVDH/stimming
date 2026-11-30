// The annex: the page under a toy's stage.
// Plan: docs/plans/annex.md. Every toy gets the same annex (Tom, 2026-11-30).
// Transition: Flash wave. Title: Intro, again. Body: one line, until a toy has copy.

import { motionToggle } from './motion.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);
// A toy with no copy shows one of these; a new one each time the annex opens.
const LINES = [
  'Musings are always around the corner somewhere....',
  'A little backstory is on its way. It took the scenic route.',
  'Words will live here. Sometimes soon. But not yet.',
  'The musings are still putting their shoes on.',
  'There is a story behind this one. It is behind schedule too.',
  'Musings arrive when they arrive. Today they did not.',
  'A backstory was seen in the area. It did not stop.',
  'This space is saved for a thought that is not finished.',
  'Soon, a few lines about how this came to be. Soon is a wide word.',
  'The musings are in the post.',
  'Somebody meant to write something here. Somebody still means to.',
  'A small history will turn up here, unannounced, one of these days.',
  'Nothing to read yet. Plenty to press, up there.',
  'The backstory is being remembered as we speak.',
  'Musings pending. Do not hold your breath; do go and play.',
  'One day this page will say how it all started. Not this day.',
  'The story is short. Writing it down takes longer.',
  'Thoughts were had. They have not been written down.',
  'A few words are due here. They are fashionably late.',
  'Come back sometime. The musings may have landed. Or not.',
];
// The per-toy attribution list is hidden for now (Tom, 2026-11-30). True shows it again.
const SHOW_ATTR = false;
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

  // PREVIEW ONLY: ?divider=1..4 shows one of four dividers, for Tom's pick. The losers go after it.
  const dividerPick = new URLSearchParams(location.search).get('divider') || '1';
  let at = Math.floor(Math.random() * LINES.length);
  about.innerHTML = `<div class="ax-col">
    <div class="ax-top">
      <button class="ax-play" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>Back to toy</button>
    </div>
    <header class="ax-title">
      <span class="ax-badge" aria-hidden="true"><span class="ax-emblem"></span></span>
      <h1 id="toy-name">${esc(name)}</h1>
      ${toy.nl ? `<p class="ax-nl" lang="nl"><b>${esc(toy.nl)}</b>${toy.ipa ? `<span>/${esc(toy.ipa)}/</span>` : ''}</p>` : ''}
      <div class="ax-aside">
        <p class="ax-series" hidden><span class="ax-ser-icon" aria-hidden="true"></span><span class="ax-ser-name"></span></p>
          ${toy.tag || toy.tagNl ? `<p class="ax-tag">${toy.tag ? `<span>${esc(toy.tag)}</span>` : ''}${toy.tagNl ? `<span>${esc(toy.tagNl)}</span>` : ''}</p>` : ''}
      </div>
    </header>
    <hr class="ax-rule" data-k="${esc(dividerPick)}">
    <div class="ax-pair" hidden></div>
    <section class="ax-empty"><p>${LINES[at]}</p></section>
    <section class="ax-attr" aria-labelledby="ax-attr-h" hidden>
      <h2 id="ax-attr-h">Attributions</h2>
      <ul></ul>
    </section>
    <footer class="ax-foot">
      <div class="ax-credit">
        <div class="ax-meta-foot">
        <span><svg class="ax-cl" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3"/><path d="M6.4 5.7a3.1 3.1 0 1 1 0 4.6"/></svg>2026 · GPL-3.0</span><i>/</i>
        <a href="${esc(new URL('credits/', new URL(home, location.href)).href)}">Attributions</a><i>/</i>
        <button class="ax-motion" type="button">Reduced motion</button>
        </div>
        <span class="ax-sig" tabindex="0" aria-label="yet another onnøzelaer concoction">
          <span class="ax-sig-label" aria-hidden="true">
            <span class="ax-sig-pre">yet another...</span>
            <span class="ax-sig-main">${[...'onnøzelaer'].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('')}</span>
            <span class="ax-sig-post">concoction.</span>
          </span>
        </span>
      </div>
    </footer>
  </div>`;
  about.style.setProperty('--ax-ink', ink);
  if (emblem) about.style.setProperty('--ax-emblem', `url("${emblem}")`);

  // series.json names the toy's series.
  if (toy.series) {
    fetch(new URL('../series.json', import.meta.url)).then(r => r.json()).then(all => {
      const el = /** @type {HTMLElement} */ (about.querySelector('.ax-series'));
      const ser = all?.[toy.series];
      if (!ser?.name) return;
      /** @type {HTMLElement} */ (el.querySelector('.ax-ser-name')).textContent = ser.name;
      el.hidden = false;
      // The series icon comes from the icon sheet's own module.
      import(new URL('./series/shots.js', import.meta.url).href).then(m => {
        /** @type {HTMLElement} */ (el.querySelector('.ax-ser-icon')).innerHTML = m.shotIcon(toy.series, ser.icon, { tilt: 'Dutch', frame: 'Hex ring', line: 'Series', c: ser.color });
      }).catch(() => {});
    }).catch(() => {});
  }

  // The menu's maker's mark comes from the menu page itself.
  const menu = new URL(home, location.href);
  fetch(menu).then(r => r.text()).then(html => {
    const mark = new DOMParser().parseFromString(html, 'text/html').querySelector('footer.credit .onno');
    if (mark) about.querySelector('.ax-sig')?.append(document.importNode(mark, true));
  }).catch(() => {});

  // The music: one piece to play beside the toy (Tom, 2026-11-30).
  // It comes from the toy's annex.json: `pairing: { title, artist, spotify, apple, youtube }`.
  // Only `title` and `artist` must be there; a missing link becomes a search for the piece.
  // An Apple Music song link also brings the cover and a 30 second preview, played by the page's own control.
  /** @type {HTMLAudioElement | null} */
  let pairAudio = null;
  let pairAsked = false;
  const loadPair = () => {
    if (pairAsked) return;
    pairAsked = true;
    fetch(new URL(`../${id}/annex.json`, import.meta.url)).then(r => (r.ok ? r.json() : null)).then(ax => {
      const pr = ax?.pairing;
      if (!pr?.title || !pr?.artist) return;
      const box = /** @type {HTMLElement} */ (about.querySelector('.ax-pair'));
      const q = encodeURIComponent(`${pr.title} ${pr.artist}`);
      const links = [
        ['Spotify', pr.spotify || `https://open.spotify.com/search/${q}`],
        ['Apple Music', pr.apple || `https://music.apple.com/us/search?term=${q}`],
        ['YouTube', pr.youtube || `https://www.youtube.com/results?search_query=${q}`],
      ];
      // A drawn wave stands for the piece: 56 bars, the same for the same title each time.
      let seed = 0;
      for (const ch of `${pr.title}${pr.artist}`) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
      const bars = Array.from({ length: 56 }, (_, n) => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        // The bars swell and fall in three slow waves, so it reads as sound, not as noise.
        const swell = 0.35 + 0.65 * Math.abs(Math.sin((n / 56) * Math.PI * 3 + 0.6));
        const tall = Math.max(2, Math.round((4 + (seed / 4294967296) * 16) * swell));
        return `<rect x="${n * 4}" y="${(22 - tall) / 2}" width="2" height="${tall}"/>`;
      }).join('');
      const wave = `<svg viewBox="0 0 222 22" width="222" height="22" aria-hidden="true">${bars}</svg>`;
      box.innerHTML = `<span class="ax-pair-cover" hidden></span>
        <div class="ax-pair-body">
          <p class="ax-pair-line"><i>Audioscape</i><b>${esc(pr.title)}</b><span>${esc(pr.artist)}</span></p>
          <div class="ax-pair-ctl">
            <button type="button" class="ax-pair-play" aria-pressed="false" hidden><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg><span>Play</span></button>
            <span class="ax-bars">${wave}<span class="ax-bars-on">${wave}</span></span>
            <span class="ax-pair-links">${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${l}</a>`).join('')}</span>
          </div>
        </div>`;
      box.hidden = false;
      // Apple's public lookup gives the cover and the preview for the song's id.
      const song = /[?&]i=(\d+)/.exec(pr.apple || '')?.[1];
      if (!song) return;
      fetch(`https://itunes.apple.com/lookup?id=${song}`).then(r => r.json()).then(d => {
        const hit = d?.results?.[0];
        if (!hit) return;
        const cover = /** @type {HTMLElement} */ (box.querySelector('.ax-pair-cover'));
        if (hit.artworkUrl100) {
          const im = new Image();
          im.alt = '';
          im.loading = 'lazy';
          im.src = String(hit.artworkUrl100).replace('100x100bb', '300x300bb');
          cover.append(im);
          cover.hidden = false;
        }
        if (!hit.previewUrl) return;
        const btn = /** @type {HTMLButtonElement} */ (box.querySelector('.ax-pair-play'));
        const word = /** @type {HTMLElement} */ (btn.querySelector('span'));
        const audio = new Audio();
        audio.preload = 'none';
        audio.src = hit.previewUrl;
        pairAudio = audio;
        const show = () => {
          const on = !audio.paused && !audio.ended;
          btn.setAttribute('aria-pressed', String(on));
          word.textContent = on ? 'Pause' : 'Play';
        };
        // The wave fills with the toy's ink as the preview runs.
        audio.addEventListener('timeupdate', () => box.style.setProperty('--pp', String(audio.duration ? audio.currentTime / audio.duration : 0)));
        for (const ev of ['play', 'pause', 'ended']) audio.addEventListener(ev, show);
        audio.addEventListener('ended', () => box.style.setProperty('--pp', '0'));
        btn.addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
        btn.setAttribute('aria-label', `Play a preview of ${pr.title}`);
        btn.hidden = false;
      }).catch(() => {});
    }).catch(() => {});
  };

  // The site's reduced motion toggle (Tom, 2026-11-30).
  motionToggle(/** @type {HTMLButtonElement} */ (about.querySelector('.ax-motion')));

  // The toy's own attributions come from the public credits page, so the two never differ.
  // A row counts when its "Used in" list names this toy.
  const creditsUrl = new URL('credits/', menu);
  let attrAsked = false;
  const loadAttr = () => {
    if (attrAsked || !SHOW_ATTR) return;
    attrAsked = true;
    fetch(creditsUrl).then(r => r.text()).then(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const mine = String(name).toLowerCase();
      const rows = [...doc.querySelectorAll('article.cr')].filter(cr => {
        const used = [...cr.querySelectorAll('dl.meta dt')].find(dt => dt.textContent?.trim() === 'Used in')?.nextElementSibling?.textContent || '';
        return used.split(',').some(u => { const t = u.trim().toLowerCase(); return t === mine || t.startsWith(`${mine} (`); });
      });
      if (!rows.length) return;
      const box = /** @type {HTMLElement} */ (about.querySelector('.ax-attr'));
      const list = /** @type {HTMLElement} */ (box.querySelector('ul'));
      for (const cr of rows) {
        const link = cr.querySelector('h3 a'), lic = [...cr.querySelectorAll('dl.meta dt')].find(dt => dt.textContent?.trim() === 'Licence')?.nextElementSibling;
        const li = document.createElement('li');
        const what = document.createElement(link ? 'a' : 'span');
        what.className = 'ax-attr-what';
        what.textContent = cr.querySelector('h3')?.textContent?.trim() || '';
        if (link) /** @type {HTMLAnchorElement} */ (what).href = new URL(link.getAttribute('href') || '', creditsUrl).href;
        // The maker and the full notice stay on the credits page; here, the name and the licence.
        const licence = document.createElement('span');
        licence.className = 'ax-attr-lic';
        licence.textContent = (lic?.textContent?.trim() || '').split(',')[0];
        li.append(what, licence);
        list.append(li);
      }
      box.hidden = false;
    }).catch(() => {});
  };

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
  let travel = 1, lastP = -1, ticking = false, waveTimer = 0, read = false, once = false;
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
  // The name's size comes from the emblem: the two names together are as tall as it (Tom, 2026-11-30).
  // A name too long for its line shrinks to fit, down to a floor; under the floor it wraps.
  // It never grows past the emblem's measure: an earlier grow-to-fill rule is gone on Tom's word.
  const NAME_MIN = 24;
  const fitName = () => {
    const h1 = /** @type {HTMLElement | null} */ (about.querySelector('.ax-title h1'));
    if (!h1) return;
    h1.style.fontSize = '';
    h1.classList.add('ax-fit');
    // The name's line ends where the motto's column starts, or at the right gutter.
    const title = /** @type {HTMLElement} */ (h1.parentElement), tag = title.querySelector('.ax-aside');
    const gap = parseFloat(getComputedStyle(title).columnGap) || 0;
    const tagLeft = tag ? tag.getBoundingClientRect().left : 0;
    const end = tag && tagLeft > h1.getBoundingClientRect().left ? tagLeft - gap : title.getBoundingClientRect().right;
    const room = end - h1.getBoundingClientRect().left;
    const wide = h1.scrollWidth, full = parseFloat(getComputedStyle(h1).fontSize);
    if (room <= 0 || !wide || wide <= room) return;
    const size = Math.floor(full * room / wide * 0.99);
    if (size >= NAME_MIN) h1.style.fontSize = `${size}px`;
    else { h1.style.fontSize = `${NAME_MIN}px`; h1.classList.remove('ax-fit'); }
  };
  const measure = () => {
    clearTimeout(waveTimer);
    seq.forEach(clearTimeout);
    seq = [];
    root.classList.toggle('ax-rm', RM.matches);
    // The stage's own top is where it holds while the wave runs.
    const wasRead = root.classList.contains('ax-read');
    root.classList.add('ax-read');
    fitName();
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

  // The menu's rainbow cloud rises from the annex's foot (Tom, 2026-11-30).
  // The shader is the menu's own: it is read from shared/menu/dial.js, so the two stay one.
  /** @type {null | { wake(): void }} */
  let cloud = null;
  let cloudAsked = false;
  const startCloud = async () => {
    if (cloudAsked) { cloud?.wake(); return; }
    cloudAsked = true;
    try {
      const [src, glk] = await Promise.all([
        fetch(new URL('./menu/dial.js', import.meta.url)).then(r => r.text()),
        import(new URL('./gl.js', import.meta.url).href),
      ]);
      const fs = /const FOOT_MESH_FS = `([\s\S]*?)`;/.exec(src)?.[1];
      if (!fs) return;
      const canvas = Object.assign(document.createElement('canvas'), { className: 'ax-cloud' });
      canvas.setAttribute('aria-hidden', 'true');
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
      if (!gl) return;
      about.prepend(canvas);
      const P = (await glk.linked(gl, { mesh: glk.program(gl, glk.TRI_VS, fs) }, { limit: 500, wait: () => new Promise(r => setTimeout(r, 16)) })).mesh;
      const vao = gl.createVertexArray();
      // The field runs on for this long after the last pointer move.
      const TAIL = 2600, SCALE = 0.4;
      const ptr = { x: 0.5, y: 0.2 }, want = { x: 0.5, y: 0.2 };
      let time = Math.random() * 40, stir = 0, until = 0, last = 0, running = false, gone = false;
      const paint = () => {
        const r = canvas.getBoundingClientRect();
        const w = Math.max(2, Math.round(r.width * SCALE)), h = Math.max(2, Math.round(r.height * SCALE));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        gl.useProgram(P.p);
        gl.uniform2f(P.u.uRes, w, h);
        gl.uniform2f(P.u.uPtr, ptr.x, ptr.y);
        // No dial stands here, so the cloud has no hollow.
        gl.uniform3f(P.u.uDial, 0, 0, 0);
        gl.uniform4f(P.u.uBox, r.left, r.top, r.width || 1, r.height || 1);
        gl.uniform1f(P.u.uTime, time);
        gl.uniform1f(P.u.uStir, stir);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        glk.tri(gl, null, vao);
      };
      const step = (/** @type {number} */ now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const awake = now < until;
        stir += ((awake ? 1 : 0) - stir) * (1 - Math.exp(-dt * 2.2));
        time += dt * (0.25 + 0.75 * stir);
        ptr.x += (want.x - ptr.x) * (1 - Math.exp(-dt * 4));
        ptr.y += (want.y - ptr.y) * (1 - Math.exp(-dt * 4));
        paint();
        // The loop stops when the field rests, the annex closes or the tab hides.
        if ((awake || stir > 0.01) && read && !gone && !document.hidden) requestAnimationFrame(step);
        else running = false;
      };
      const wake = () => {
        if (gone || RM.matches || !read) return;
        until = performance.now() + TAIL;
        if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
      };
      about.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        want.x = (e.clientX - r.left) / r.width;
        want.y = 1 - (e.clientY - r.top) / r.height;
        wake();
      }, { passive: true });
      glk.onContextLoss(canvas, { lost() { gone = true; }, restored() { gone = false; paint(); } });
      canvas.classList.add('on');
      cloud = { wake };
      paint();
      wake();
    } catch { /* The annex stands without its cloud. */ }
  };

  /** Shows the annex. With `play`, the emblem sharpens first and the title lands. @param {boolean} play */
  const open = play => {
    read = true;
    once = true;
    if (play) {
      // A new line each time the annex opens, never the same twice in a row.
      at = (at + 1 + Math.floor(Math.random() * (LINES.length - 1))) % LINES.length;
      const line = about.querySelector('.ax-empty p');
      if (line) line.textContent = LINES[at];
    }
    const show = () => {
      root.classList.add('ax-read');
      root.classList.toggle('ax-play', play);
      startCloud();
      loadAttr();
      loadPair();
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
    once = false;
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
    // The transition plays once for each page load; after that the page scrolls plainly both ways (Tom, 2026-11-30).
    else if (p < 1 && read && !once) close();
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
  // The page cannot scroll to the annex until the intro has gone (Tom, 2026-11-30).
  if (document.querySelector('.intro')) {
    root.classList.add('ax-hold');
    const mo = new MutationObserver(() => {
      if (document.querySelector('.intro')) return;
      mo.disconnect();
      root.classList.remove('ax-hold');
      measure();
      drive();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  css.addEventListener('load', () => { measure(); drive(); }, { once: true });
  if (emblem) {
    const im = new Image();
    im.addEventListener('load', () => { img = im; measure(); drive(); }, { once: true });
    im.src = emblem;
  }
  measure();
  drive();
}
