// The annex: the page under a toy's stage.
// Plan: docs/plans/annex.md. Every toy gets the same annex (Tom, 2026-11-30).
// Transition: Flash wave. Title: Intro, again. Body: one line, until a toy has copy.

import { pageFoot } from './pagefoot.js';
import { GLYPHS, PICK } from './glyphs.js';
import { techHTML, TAG_NAME } from './access.js';
import { parseAnnexMarkdown, renderAnnexHTML, toggleDevUrl } from './annex-content.js';

export { toggleDevUrl };

// The annex keeps the browser's own frame calls: while the toy is held, the page's are stopped.
const raf = window.requestAnimationFrame.bind(window);
const caf = window.cancelAnimationFrame.bind(window);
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
// The white flash boxes in the title's entrance are back on (Tom, 2026-11-30). False takes them off.
const FLASH = true;
// The tech line under the names is off (Tom, 2026-11-30: "take off the tech badge or row"). True shows it again.
const SHOW_TECH = false;
// The tech tag at the head of that line. True shows it with the line.
const SHOW_TAG = false;
// The per-toy attribution list is on trial (Tom, 2026-11-30). False hides it again.
const SHOW_ATTR = true;
// The label over a toy's song: one of these, picked at random (Tom, 2026-11-30). The first three are his.
const TUNES = [
  'Thought this was a fitting song',
  'Made me think of this',
  'Somehow connected',
  'Goes well with this one',
  'A song for this toy',
  'Heard this, thought of that',
  'Put this on',
  'Loosely related',
  'Listen along',
  'One for the headphones',
  'Same energy',
  'This one came to mind',
  'Play this next to it',
];
// Short forms for the long licence names on the credits page, so the ledger stays tight (Tom, 2026-11-30).
// The full name stays on the credits page and shows as the tooltip.
const LICENCE_SHORT = /** @type {Record<string, string>} */ ({
  'GSAP Standard License': 'GSAP SL',
  'SIL Open Font License 1.1': 'OFL 1.1',
  'Open Government Licence – Vancouver 1.0': 'OGL Vancouver',
  'Per source; Open Government Licence – Canada for CDEM': 'Per source',
  'Symbols: CC BY-SA 4.0. Font: SIL OFL 1.1.': 'CC BY-SA 4.0',
  'Not stated; the songs are under copyright': 'Not stated',
  'Modellicentie voor gratis hergebruik': 'Modellicentie',
  "Each file's own: public domain": 'Public domain',
  'Swiss federal open data': 'Open data',
  'swisstopo open data': 'Open data',
  'Used with permission': 'Permission',
  'Published formulas': 'Published',
});
// The three services' marks, as 24 x 24 paths, from Simple Icons 13.21.0 (CC0 1.0). The marks are their owners' trademarks.
const MARKS = {
  'Spotify': 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z',
  'Apple Music': 'M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.045-1.773-.6-1.943-1.536a1.88 1.88 0 011.038-2.022c.323-.16.67-.25 1.018-.324.378-.082.758-.153 1.134-.24.274-.063.457-.23.51-.516a.904.904 0 00.02-.193c0-1.815 0-3.63-.002-5.443a.725.725 0 00-.026-.185c-.04-.15-.15-.243-.304-.234-.16.01-.318.035-.475.066-.76.15-1.52.303-2.28.456l-2.325.47-1.374.278c-.016.003-.032.01-.048.013-.277.077-.377.203-.39.49-.002.042 0 .086 0 .13-.002 2.602 0 5.204-.003 7.805 0 .42-.047.836-.215 1.227-.278.64-.77 1.04-1.434 1.233-.35.1-.71.16-1.075.172-.96.036-1.755-.6-1.92-1.544-.14-.812.23-1.685 1.154-2.075.357-.15.73-.232 1.108-.31.287-.06.575-.116.86-.177.383-.083.583-.323.6-.714v-.15c0-2.96 0-5.922.002-8.882 0-.123.013-.25.042-.37.07-.285.273-.448.546-.518.255-.066.515-.112.774-.165.733-.15 1.466-.296 2.2-.444l2.27-.46c.67-.134 1.34-.27 2.01-.403.22-.043.442-.088.663-.106.31-.025.523.17.554.482.008.073.012.148.012.223.002 1.91.002 3.822 0 5.732z',
  'YouTube': 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
};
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
  // The annex wears the reading roles (stimming-0smy).
  const rd = document.createElement('link');
  rd.rel = 'stylesheet';
  rd.href = new URL('reading.css', import.meta.url).href;
  document.head.append(rd);
  about.dataset.rd = '';

  // A toy that keeps the wheel at the top gets the Shift + scroll hint.
  // The hint waits for the turn to end, since a wheel clears a shown line.
  /** @type {Promise<import('./nudge.js').Nudge> | null} */
  let hint = null;
  let kept = 0;
  // A visitor who already turns with Shift needs no hint.
  let shifted = false;
  addEventListener('wheel', e => { if (e.shiftKey) shifted = true; }, { passive: true, capture: true });
  addEventListener('wheel', e => {
    if (!e.isTrusted || !e.defaultPrevented || e.shiftKey || e.ctrlKey || e.metaKey || scrollY > 1) return;
    // Only a turn on the toy counts, not one on a sheet or strip.
    const on = e.target instanceof Element ? e.target : null;
    if (!on?.closest('.stage') || on.closest('.sg-bar, .sg-sheet')) return;
    clearTimeout(kept);
    kept = window.setTimeout(async () => {
      // A page that moved took the turn itself.
      if (shifted || scrollY > 1 || document.querySelector('.intro')) return;
      hint ??= import('./nudge.js').then(m => m.nudge('scroll-shift', 'for more', { glyph: 'shift + scroll', when: 'event', learnt: ['wheel'], learn: w => /** @type {WheelEvent} */ (w).shiftKey }));
      (await hint).show();
    }, 450);
  }, { passive: true });

  // A toy that keeps the wheel shows the hint 2 s after the intro (Tom, 2026-12-14).
  // The list comes from shared/heavyscroll.js; a part of the bar or a sheet does not count.
  const keeps = () => (/** @type {EventTarget[]} */ (/** @type {any} */ (window).__stimWheel || [])).some(t => t === window || t === document || t === document.body
    || (t instanceof Element && !!t.closest('.stage') && !t.closest('.sg-bar, .sg-sheet')));
  const early = async () => {
    if (shifted || scrollY > 1 || !keeps()) return;
    hint ??= import('./nudge.js').then(m => m.nudge('scroll-shift', 'for more', { glyph: 'shift + scroll', when: 'event', learnt: ['wheel'], learn: w => /** @type {WheelEvent} */ (w).shiftKey }));
    (await hint).show();
  };
  setTimeout(() => {
    const intro = document.querySelector('.intro');
    if (!intro) { early(); return; }
    // The intro is clear when its root leaves the page.
    const watch = new MutationObserver(() => {
      if (intro.isConnected) return;
      watch.disconnect();
      setTimeout(early, 2000);
    });
    watch.observe(document.body, { childList: true, subtree: true });
  }, 2000);

  const stops = String(toy.accent || '').match(/oklch\([^)]*\)/g) || [];
  const ink = stops[0] || 'oklch(0.94 0.008 275)';
  const emblem = toy.emblem ? new URL(`../${toy.emblem}`, import.meta.url).href : '';
  const name = toy.name || id;

  let at = Math.floor(Math.random() * LINES.length);
  about.innerHTML = `<div class="ax-col">
    <div class="ax-top">
      <button class="ax-play" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>Back to toy</button>
    </div>
    <header class="ax-title">
      <span class="ax-badge" aria-hidden="true"><span class="ax-emblem"></span></span>
      <div class="ax-names">
        <h1 id="toy-name">${esc(name)}</h1>
        ${toy.nl ? `<p class="ax-nl" lang="nl"><b>${esc(toy.nl)}</b>${toy.ipa ? `<span>/${esc(toy.ipa)}/</span>` : ''}</p>` : ''}
        <p class="ax-tech" hidden></p>
      </div>
      <div class="ax-aside">
        <p class="ax-series" hidden><span class="ax-ser-icon" aria-hidden="true"></span><span class="ax-ser-name"></span></p>
          ${toy.tag || toy.tagNl ? `<p class="ax-tag">${toy.tag ? `<span>${esc(toy.tag)}</span>` : ''}${toy.tagNl ? `<span>${esc(toy.tagNl)}</span>` : ''}</p>` : ''}
      </div>
    </header>
    <hr class="ax-rule">
    <div class="ax-pair" hidden></div>
    <section class="ax-empty"><p>${LINES[at]}</p></section>
    <section class="ax-attr" aria-labelledby="ax-attr-h" hidden>
      <h2 id="ax-attr-h">Attributions</h2>
      <ul></ul>
    </section>
    <div class="ax-fleuron" aria-hidden="true"></div>
    <div class="ax-foot-slot"></div>
  </div>`;
  about.style.setProperty('--ax-ink', ink);
  if (emblem) about.style.setProperty('--ax-emblem', `url("${emblem}")`);
  // ?lorem: placeholder articles for five toys, to try a long annex (Tom, 2026-11-30; to be scrapped).
  if (new URLSearchParams(location.search).has('lorem')) import(new URL('./annex-lorem.js', import.meta.url).href).then(m => m.fillLorem(about, id)).catch(() => {});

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

  let bodyAsked = false;
  const loadBody = () => {
    if (bodyAsked) return;
    bodyAsked = true;
    fetch(new URL(`../${id}/annex.json`, import.meta.url)).then(r => (r.ok ? r.json() : null)).then(ax => {
      /** @type {import('./annex-content.js').AnnexBlock[]} */
      let blocks = [];
      let legacy = false;
      if (typeof ax?.markdown === 'string') blocks = parseAnnexMarkdown(ax.markdown);
      else if (Array.isArray(ax?.body)) blocks = ax.body;
      else {
        legacy = true;
        if (Array.isArray(ax?.idea)) blocks.push({ h: 'Idea' }, ...ax.idea.map((/** @type {string} */ p) => ({ p })));
        if (Array.isArray(ax?.how)) blocks.push({ h: 'How it works' }, ...ax.how.map((/** @type {string} */ p) => ({ p })));
      }
      // Pop field's mock article uses the toy's still as its placeholder picture.
      if (legacy && id === 'pop' && blocks.length) blocks.splice(2, 0, { img: 'still', alt: `${name} on the Stimming shelf`, caption: 'A still from Pop field.' });
      if (!blocks.length) return;
      const article = document.createElement('article');
      article.className = 'ax-article';
      const columns = Math.max(1, Math.min(4, Number(ax?.columns) || 1));
      if (columns > 1) article.style.setProperty('--ax-cols', String(columns));
      article.innerHTML = renderAnnexHTML(blocks, new URL(`../${id}/`, import.meta.url).href, new URL(`stills/${id}.webp`, import.meta.url).href);
      about.querySelector('.ax-empty')?.replaceWith(article);
    }).catch(() => {});
  };

  // The music: up to four pieces to play beside the toy.
  // It comes from `pairings`; old `pairing` records still work.
  // Only `title` and `artist` must be there; a missing link becomes a search for the piece.
  // An Apple Music song link also brings the cover and a 30 second preview, played by the page's own control.
  /** @type {HTMLAudioElement | null} */
  let pairAudio = null;
  let pairAsked = false;
  const loadPair = () => {
    if (pairAsked) return;
    pairAsked = true;
    fetch(new URL(`../${id}/annex.json`, import.meta.url)).then(r => (r.ok ? r.json() : null)).then(ax => {
      const candidates = Array.isArray(ax?.pairings) ? ax.pairings : ax?.pairing ? [ax.pairing] : [];
      const songs = candidates.filter(pr => pr?.title && pr?.artist).slice(0, 4);
      if (!songs.length) return;
      const box = /** @type {HTMLElement} */ (about.querySelector('.ax-pair'));
      // A drawn wave stands for the piece: 56 bars, the same for the same title each time.
      let index = 0, request = 0;
      const render = () => {
        const run = ++request;
        pairAudio?.pause();
        pairAudio = null;
        box.style.setProperty('--pp', '0');
        const pr = songs[index];
        const q = encodeURIComponent(`${pr.title} ${pr.artist}`);
        const links = [
          ['Spotify', pr.spotify || `https://open.spotify.com/search/${q}`],
          ['Apple Music', pr.apple || `https://music.apple.com/us/search?term=${q}`],
          ['YouTube', pr.youtube || `https://www.youtube.com/results?search_query=${q}`],
        ];
        let seed = 0;
        for (const ch of `${pr.title}${pr.artist}`) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
        const bars = Array.from({ length: 56 }, (_, n) => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const swell = 0.35 + 0.65 * Math.abs(Math.sin((n / 56) * Math.PI * 3 + 0.6));
          const tall = Math.max(2, Math.round((4 + (seed / 4294967296) * 16) * swell));
          return `<rect x="${n * 4}" y="${(22 - tall) / 2}" width="2" height="${tall}"/>`;
        }).join('');
        const wave = `<svg viewBox="0 0 222 22" width="222" height="22" aria-hidden="true">${bars}</svg>`;
        const nav = songs.length > 1 ? `<div class="ax-pair-nav" role="group" aria-label="Song suggestions">
          <button type="button" data-step="-1" aria-label="Previous song"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 2 4 6l4 4"/></svg></button>
          <span aria-live="polite">${index + 1} / ${songs.length}</span>
          <button type="button" data-step="1" aria-label="Next song"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2 4 4-4 4"/></svg></button>
        </div>` : '';
        box.innerHTML = `<div class="ax-pair-head"><p class="ax-pair-lab">${TUNES[Math.floor(Math.random() * TUNES.length)]}</p>${nav}</div>
          <div class="ax-pair-row"><span class="ax-pair-cover" hidden></span>
          <div class="ax-pair-body">
            <p class="ax-pair-line" aria-live="polite"><b>${esc(pr.title)}</b><span>${esc(pr.artist)}</span></p>
            <div class="ax-pair-ctl">
              <button type="button" class="ax-pair-play" aria-pressed="false" hidden><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg><span>Play</span></button>
              <span class="ax-bars">${wave}<span class="ax-bars-on">${wave}</span></span>
              <span class="ax-pair-links">${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARKS[/** @type {keyof typeof MARKS} */ (l)]}"/></svg></a>`).join('')}</span>
            </div>
          </div></div>`;
        box.querySelectorAll('.ax-pair-nav button').forEach(button => button.addEventListener('click', () => {
          index = (index + Number(button.getAttribute('data-step')) + songs.length) % songs.length;
          render();
        }));
        // A link opens the service's app when available, then falls back to its web page.
        const sp = /open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)/.exec(pr.spotify || '');
        const apps = {
          Spotify: sp ? `spotify:${sp[1]}:${sp[2]}` : `spotify:search:${q}`,
          'Apple Music': /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? String(links[1][1]).replace(/^https:/, 'music:') : '',
        };
        box.querySelectorAll('.ax-pair-links a').forEach(el => {
          const link = /** @type {HTMLAnchorElement} */ (el);
          const app = apps[/** @type {keyof typeof apps} */ (link.getAttribute('aria-label') || '')];
          if (!app) return;
          link.dataset.app = app;
          link.addEventListener('click', e => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            let gone = false;
            const left = () => { gone = true; };
            addEventListener('blur', left, { once: true });
            location.href = app;
            setTimeout(() => {
              removeEventListener('blur', left);
              if (!gone && !document.hidden) window.open(link.href, '_blank', 'noopener');
            }, 900);
          });
        });
        box.hidden = false;
        const song = /[?&]i=(\d+)/.exec(pr.apple || '')?.[1];
        if (!song) return;
        fetch(`https://itunes.apple.com/lookup?id=${song}`).then(r => r.json()).then(d => {
          if (run !== request) return;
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
            if (run !== request) return;
            const on = !audio.paused && !audio.ended;
            btn.setAttribute('aria-pressed', String(on));
            word.textContent = on ? 'Pause' : 'Play';
          };
          audio.addEventListener('timeupdate', () => {
            if (run === request) box.style.setProperty('--pp', String(audio.duration ? audio.currentTime / audio.duration : 0));
          });
          for (const ev of ['play', 'pause', 'ended']) audio.addEventListener(ev, show);
          audio.addEventListener('ended', () => { if (run === request) box.style.setProperty('--pp', '0'); });
          btn.addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
          btn.setAttribute('aria-label', `Play a preview of ${pr.title}`);
          btn.hidden = false;
        }).catch(() => {});
      };
      render();
    }).catch(() => {});
  };

  // The Stimmings wordmark stands over the foot's left part (Tom, 2026-11-30).
  // It is the shell's own mark, so the letters, weights and tilts stay true.
  const shellMark = document.querySelector('.sg-home .mark');
  const word = /** @type {HTMLElement | null} */ (about.querySelector('.ax-word'));
  if (shellMark && word) { word.append(shellMark.cloneNode(true)); word.hidden = false; }

  // The fleuron is the page's glyph, the same one as the way back (Tom, 2026-11-30).
  // A pointer steps it through other glyphs, one every 0.9 s; it returns on leave.
  {
    const host = /** @type {HTMLElement} */ (about.querySelector('.ax-fleuron'));
    host.innerHTML = '<svg viewBox="0 0 16 16"><path/></svg>';
    const p = /** @type {SVGPathElement} */ (host.querySelector('path'));
    const show = (/** @type {number} */ i) => p.setAttribute('d', GLYPHS[i]);
    show(PICK);
    let turn = 0, at = PICK;
    const next = () => { at = (at + 1 + Math.floor(Math.random() * (GLYPHS.length - 1))) % GLYPHS.length; show(at); };
    host.addEventListener('pointerenter', () => { if (RM.matches) return; next(); clearInterval(turn); turn = setInterval(next, 900); });
    host.addEventListener('pointerleave', () => { clearInterval(turn); at = PICK; show(PICK); });
  }

  // The site's reduced motion toggle (Tom, 2026-11-30).
  // The foot is the menu dial's own footer, as on every page (shared/pagefoot.js; Tom, 2026-11-30).
  // The annex keeps its own cloud, so the footer brings none.
  about.querySelector('.ax-foot-slot')?.replaceWith(pageFoot({ home: new URL(home, location.href).href, cloud: false }));

  // The tech line, under the names: the house tech tag, then what the toy is built on (Tom, 2026-11-30).
  // The tag and the renderer's name come from toys.json; the libraries join when the credits page is read.
  const techEl = /** @type {HTMLElement} */ (about.querySelector('.ax-tech'));
  const built = [TAG_NAME[toy.tech?.tier] || '', toy.sound ? 'Tone.js' : ''].filter(Boolean);
  const showTech = () => {
    if (!SHOW_TECH) return;
    const tag = SHOW_TAG ? techHTML(toy.tech) : '';
    if (!tag && !built.length) return;
    techEl.innerHTML = `${tag}${[...new Set(built)].map(n => `<span>${esc(n)}</span>`).join('<i>/</i>')}`;
    techEl.hidden = false;
  };
  showTech();

  // The toy's own attributions come from the public credits page, so the two never differ.
  // A row counts when its "Used in" list names this toy.
  const creditsUrl = new URL('credits/', menu);
  let attrAsked = false;
  const loadAttr = () => {
    if (attrAsked) return;
    attrAsked = true;
    fetch(creditsUrl).then(r => r.text()).then(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const mine = String(name).toLowerCase();
      const rows = [...doc.querySelectorAll('article.cr')].filter(cr => {
        const used = [...cr.querySelectorAll('dl.meta dt')].find(dt => dt.textContent?.trim() === 'Used in')?.nextElementSibling?.textContent || '';
        return used.split(',').some(u => { const t = u.trim().toLowerCase(); return t === mine || t.startsWith(`${mine} (`); });
      });
      // The code libraries among them join the tech line.
      for (const cr of rows) if (cr.closest('#code')) built.push(cr.querySelector('h3')?.textContent?.trim() || '');
      showTech();
      if (!rows.length || !SHOW_ATTR) return;
      const box = /** @type {HTMLElement} */ (about.querySelector('.ax-attr'));
      const list = /** @type {HTMLElement} */ (box.querySelector('ul'));
      for (const cr of rows) {
        const link = cr.querySelector('h3 a'), lic = [...cr.querySelectorAll('dl.meta dt')].find(dt => dt.textContent?.trim() === 'Licence')?.nextElementSibling;
        const li = document.createElement('li');
        const what = document.createElement(link ? 'a' : 'span');
        what.className = 'ax-attr-what';
        what.textContent = cr.querySelector('h3')?.textContent?.trim() || '';
        if (link) /** @type {HTMLAnchorElement} */ (what).href = new URL(link.getAttribute('href') || '', creditsUrl).href;
        // A ledger row: the name with its version, a dotted leader, then the owner and the licence.
        const ver = document.createElement('span');
        ver.className = 'ax-attr-ver';
        ver.textContent = /\b\d+\.\d+(?:\.\d+)?\b/.exec(cr.querySelector('.note')?.textContent || '')?.[0] || '';
        const by = document.createElement('span');
        by.className = 'ax-attr-by';
        // The owner, short: the first name given, and "et al." for "and contributors".
        const owner = (cr.querySelector('.by')?.textContent?.trim() || '').replace(/^(by|©)\s+/i, '');
        by.textContent = owner.split(',')[0].replace(/ and contributors$/i, ' et al.');
        by.title = owner;
        const licence = document.createElement('span');
        licence.className = 'ax-attr-lic';
        const full = (lic?.textContent?.trim() || '').split(',')[0];
        licence.textContent = LICENCE_SHORT[full] || full.replace(/\s*\(.*$/, '');
        licence.title = lic?.textContent?.trim() || '';
        li.append(what, ver, by, licence);
        list.append(li);
      }
      box.hidden = false;
    }).catch(() => {});
  };

  const badge = /** @type {HTMLElement} */ (about.querySelector('.ax-badge'));
  // Five emblem clicks inside 2 s toggle ?dev and reload into dev mode.
  /** @type {number[]} */
  const devClicks = [];
  badge.addEventListener('click', () => {
    const now = performance.now();
    while (devClicks.length && now - devClicks[0] > 2000) devClicks.shift();
    devClicks.push(now);
    if (devClicks.length < 5) return;
    devClicks.length = 0;
    const next = toggleDevUrl(location.href);
    if (RM.matches) { location.assign(next.url); return; }
    badge.classList.add('ax-dev-hit');
    setTimeout(() => location.assign(next.url), 160);
  });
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
    const title = /** @type {HTMLElement} */ (h1.closest('.ax-title')), tag = title.querySelector('.ax-aside');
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
    // The first scroll down stops at the annex's top while the entry has yet to play.
    // The stop is the entry's own trigger point, so the scroll never rests short of it.
    if (!once && !RM.matches) root.dataset.axStop = String(Math.ceil(travel));
    root.classList.toggle('ax-read', wasRead);
    root.style.setProperty('--ax-top', `${Math.round(mainTop)}px`);
    wave = null;
    detail = 0;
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
        // Emblem tiles finish before the scroll-driven sharpening starts.
        th[t] = 0.72 + ((th[t] * 7.13) % 1) * 0.08;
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

  let detail = 0;

  /** Paints the tiles for scroll value p. A tile that changes is white for two frames. @param {number} p */
  const draw = p => {
    const wv = wave;
    if (!wv) return;
    detail = 0;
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
    if (next < Infinity) waveTimer = setTimeout(() => { if (!detail) draw(Math.max(0, lastP)); }, Math.max(16, next - now + 2));
  };

  /** Draws the emblem at a finer grid: each tile splits in `mul` parts a side. @param {number} mul */
  const sharpen = mul => {
    const wv = wave;
    if (!wv) return;
    detail = mul;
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
        if ((awake || stir > 0.01) && read && !gone && !document.hidden) raf(step);
        else running = false;
      };
      const wake = () => {
        if (gone || RM.matches || !read) return;
        until = performance.now() + TAIL;
        if (!running) { running = true; last = performance.now(); raf(step); }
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

  // The parts below the title in view at entry enter as Star Chart's article lines do (Tom, 2026-11-30).
  // Each is a white bar for two frames, then its text; one part every two frames.
  // The parts below the fold come in out of the menu's grainy blur as they scroll into view.
  let linesDone = false;
  const lineList = () => {
    const out = [];
    for (const el of about.querySelectorAll('.ax-col > :not(.ax-top, .ax-title)')) {
      if (/** @type {HTMLElement} */ (el).hidden) continue;
      // An article enters part by part; any other block enters whole.
      if (el.matches('article')) out.push(...el.children);
      else out.push(el);
    }
    return /** @type {HTMLElement[]} */ (out);
  };
  const shutLines = () => {
    if (linesDone || RM.matches) return;
    lineList().forEach(el => el.classList.add('ax-shut'));
  };
  const runLines = () => {
    if (linesDone || RM.matches) { unlock(); return; }
    linesDone = true;
    // A part that loaded late joins the list here.
    const all = lineList();
    const inView = (/** @type {HTMLElement} */ el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const now = all.filter(inView), later = all.filter(el => !inView(el));
    now.forEach((el, k) => {
      el.classList.add('ax-shut');
      setTimeout(() => { el.classList.remove('ax-shut'); el.classList.add('ax-wipe'); }, k * 2 * FRAME);
      setTimeout(() => el.classList.remove('ax-wipe'), (k + 1) * 2 * FRAME);
    });
    later.forEach(el => { el.classList.remove('ax-shut'); el.classList.add('ax-fade'); });
    // The page lets go when the last part in view has entered.
    setTimeout(unlock, (now.length + 1) * 2 * FRAME);
    // A part shows once its top passes the view's foot, so a fast jump past it still shows it.
    let left = later, tick = false;
    const check = () => {
      tick = false;
      const foot = innerHeight * 0.92;
      left = left.filter(el => { if (el.getBoundingClientRect().top >= foot) return true; el.classList.add('ax-in'); return false; });
      if (!left.length) removeEventListener('scroll', onScroll);
    };
    const onScroll = () => { if (!tick) { tick = true; raf(check); } };
    addEventListener('scroll', onScroll, { passive: true });
    check();
  };

  // The page holds still from the annex's arrival until its title and the parts in view have entered (Tom, 2026-11-30).
  // The root stops scrolling; the gutter stays, so nothing shifts. A safety timer always lets go.
  let lockSafe = 0;
  // The page rests on the annex's top while it is held, however far the last scroll ran (Tom, 2026-11-30).
  const lock = () => { root.classList.add('ax-lock'); scrollTo(0, Math.ceil(travel)); clearTimeout(lockSafe); lockSafe = setTimeout(unlock, 8000); };
  const unlock = () => { clearTimeout(lockSafe); root.classList.remove('ax-lock'); };

  // The live menu icon takes the flat emblem's place once the emblem has landed (Tom, 2026-11-30).
  // It is the menu's own icon (shared/menu/icons/mount.js), live under the pointer.
  // A toy with no icon module keeps the flat emblem.
  /** @type {Promise<any> | null} */
  let liveIcon = null;
  let iconLive = false, iconUntil = 0;
  const prepIcon = () => (liveIcon ??= (async () => {
    const host = document.createElement('span');
    host.className = 'ax-live';
    host.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    host.append(svg);
    badge.append(host);
    try {
      const { mountIcon } = await import(new URL('./menu/icons/mount.js', import.meta.url).href);
      const icon = await mountIcon(svg, id);
      // GSAP's ticker may wait in the hold's list; a wake makes it ask for frames again, now through the pass.
      host.addEventListener('pointerenter', e => { if (RM.matches) return; iconLive = true; /** @type {any} */ (window).gsap?.ticker.wake(); icon.enter(icon.local(e)); });
      host.addEventListener('pointermove', e => { if (!RM.matches) icon.move(icon.local(e)); });
      host.addEventListener('pointerleave', () => { iconLive = false; iconUntil = performance.now() + 2000; icon.leave(); });
      return icon;
    } catch { host.remove(); return null; }
  })());
  const showIcon = () => prepIcon().then(icon => { if (icon) badge.classList.add('ax-live-on'); });

  /** Shows the annex. With `play`, the emblem sharpens first and the title lands. @param {boolean} play */
  const open = play => {
    read = true;
    once = true;
    delete root.dataset.axStop;
    // The page lets go when the emblem is in its place; the lines enter while it scrolls.
    if (play && !RM.matches) { lock(); setTimeout(unlock, 400); }
    // The icon loads while the crush runs, so the swap does not wait.
    prepIcon();
    if (play) {
      // A new line each time the annex opens, never the same twice in a row.
      at = (at + 1 + Math.floor(Math.random() * (LINES.length - 1))) % LINES.length;
      const line = about.querySelector('.ax-empty p');
      if (line) line.textContent = LINES[at];
    }
    const show = () => {
      hold();
      shutLines();
      // The lines start when the title has landed: 0.733 s, the same as the entry's hide.
      // Its own timer: a resize clears seq and must not leave the lines shut.
      if (play) setTimeout(runLines, 733);
      else runLines();
      root.classList.add('ax-read');
      // The emblem steps to its place in 0.4 s; then the live icon stands in.
      if (play) setTimeout(showIcon, 400); else showIcon();
      root.classList.toggle('ax-play', play);
      startCloud();
      loadAttr();
      loadBody();
      loadPair();
    };
    if (!play || !wave || !img || detail === 8) { show(); return; }
    clearTimeout(waveTimer);
    // A direct jump keeps the timed sharpening as its fallback.
    const HOLD = 8;
    sharpen(1);
    seq = [
      setTimeout(() => sharpen(2), HOLD * FRAME),
      setTimeout(() => sharpen(4), 2 * HOLD * FRAME),
      setTimeout(() => sharpen(8), 3 * HOLD * FRAME),
      setTimeout(show, 4 * HOLD * FRAME),
    ];
  };

  // The toy is held while the annex is open: its frames wait, its sound stops, and a blur covers the stage.
  // A click on the stage resumes it where it stopped, with no reload, so the song preview plays on (Tom, 2026-11-30).
  const stage = /** @type {HTMLElement | null} */ (document.querySelector('.stage'));
  const pageRaf = window.requestAnimationFrame;
  let held = false;
  /** @type {FrameRequestCallback[]} */
  let waiting = [];
  /** @type {AudioContext[]} */
  let hushed = [];
  /** @type {HTMLMediaElement[]} */
  let stopped = [];
  /** @type {HTMLButtonElement | null} */
  let veil = null;
  const resume = () => {
    if (!held) return;
    held = false;
    window.requestAnimationFrame = pageRaf;
    // The frames the toy asked for while held run on the next frame.
    const due = waiting;
    waiting = [];
    due.forEach(cb => raf(cb));
    hushed.forEach(c => c.resume?.().catch?.(() => {}));
    hushed = [];
    stopped.forEach(m => m.play?.().catch?.(() => {}));
    stopped = [];
    veil?.remove();
    veil = null;
    root.classList.remove('ax-held');
    stage?.focus({ preventScroll: true });
  };
  const hold = () => {
    if (held || !stage) return;
    held = true;
    // A frame the toy asks for from now on waits in a list until the toy resumes.
    // The live menu icon's frames pass while the pointer is on it, and for 2 s after, so it can settle.
    window.requestAnimationFrame = cb => (iconLive || performance.now() < iconUntil ? raf(cb) : (waiting.push(cb), 0));
    /** @type {any} */ (window).__stimAudio?.forEach((/** @type {AudioContext} */ c) => {
      if (c.state === 'running') { hushed.push(c); c.suspend?.().catch?.(() => {}); }
    });
    // The page's own audio and video stop; the annex's song preview is not on the page, so it plays on.
    document.querySelectorAll('audio, video').forEach(el => {
      const m = /** @type {HTMLMediaElement} */ (el);
      if (!m.paused) { stopped.push(m); m.pause(); }
    });
    veil = document.createElement('button');
    veil.type = 'button';
    veil.className = 'ax-veil';
    veil.setAttribute('aria-label', `Resume ${name}`);
    veil.innerHTML = '<span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>Resume</span>';
    veil.addEventListener('click', resume);
    // The veil lies over the stage's frame, above the bar's layers, so nothing takes its click.
    (stage.closest('.stim-frame') || stage).append(veil);
    root.classList.add('ax-held');
  };

  const close = () => {
    read = false;
    once = false;
    seq.forEach(clearTimeout);
    seq = [];
    root.classList.remove('ax-read', 'ax-play');
    detail = 0;
    if (wave) wave.fresh = true;
  };

  // The carried finish (Tom, 2026-12-14): past four fifths, the page walks itself to the annex.
  // The pace is steady, so the four pixel sizes play on time.
  // `ax-carry` holds the wheel's glide meanwhile (shared/heavyscroll.js).
  let carry = 0, carryAt = 0;
  const endCarry = () => { caf(carry); carry = 0; root.classList.remove('ax-carry'); };
  const startCarry = () => {
    root.classList.add('ax-carry');
    // The last fifth takes 0.9 s.
    const end = Math.ceil(travel), pace = travel * 0.2 / 900;
    let y = scrollY, t0 = performance.now();
    carryAt = y;
    const step = (/** @type {number} */ t) => {
      // A scroll the walk did not make takes the page back.
      if (Math.abs(scrollY - carryAt) > 2) { endCarry(); return; }
      y = Math.min(end, y + pace * Math.min(50, Math.max(0, t - t0)));
      t0 = t;
      scrollTo(0, y);
      carryAt = scrollY;
      if (y < end) carry = raf(step); else endCarry();
    };
    carry = raf(step);
  };
  // A turn up ends the walk.
  addEventListener('wheel', e => { if (carry && (e.deltaY || e.deltaX) < 0) endCarry(); }, { passive: true, capture: true });

  const drive = () => {
    ticking = false;
    const p = Math.min(1, Math.max(0, scrollY / travel));
    if (!RM.matches && !read && !carry && p >= 0.8 && p < 1 && lastP >= 0 && p > lastP) startCarry();
    // With reduced motion there is no wave; the toy is held once its stage has left the screen.
    if (RM.matches) { lastP = p; if (p >= 1) { if (!read) open(false); else hold(); } return; }
    const moved = p !== lastP;
    if (p >= 1 && !read) {
      const play = lastP >= 0 && lastP < 1;
      // A scrubbed arrival already owns its sharpening; finish it at once.
      if (play && detail) sharpen(8);
      open(play);
    }
    // After a resume, the toy is held again each time the annex is reached.
    else if (p >= 1 && read) hold();
    // The transition plays once for each page load; after that the page scrolls plainly both ways (Tom, 2026-11-30).
    else if (p < 1 && read && !once) close();
    if (!read && p < 1 && moved) {
      // The last fifth of the scroll scrubs all four pixel sizes.
      const level = p >= 0.94 ? 4 : p >= 0.88 ? 2 : p >= 0.82 ? 1 : 0;
      if (level !== detail) { if (level) sharpen(level); else draw(p); }
      else if (!detail) draw(p);
    }
    lastP = p;
  };

  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; raf(drive); }
  }, { passive: true });

  // The bar's About key walks the page down at a steady pace, so the wave runs its full course (Tom, 2026-11-30).
  // It catches the click before the bar's own jump. Reduced motion goes straight down.
  let walk = 0;
  document.addEventListener('click', e => {
    const key = /** @type {Element} */ (e.target).closest?.('.sg-about');
    if (!key) return;
    e.stopPropagation();
    e.preventDefault();
    const end = Math.ceil(travel) + 2, from = scrollY;
    const land = () => {
      const head = /** @type {HTMLElement | null} */ (about.querySelector('h1'));
      if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
    };
    caf(walk);
    if (RM.matches || from >= end) { scrollTo(0, Math.max(from, end)); land(); return; }
    // About 1.4 s for a full screen of travel, eased at both ends.
    const ms = 1400 * Math.min(1, (end - from) / Math.max(1, travel)), t0 = performance.now();
    const step = (/** @type {number} */ t) => {
      const k = Math.min(1, (t - t0) / ms), e2 = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      scrollTo(0, from + (end - from) * e2);
      if (k < 1) walk = raf(step);
      else land();
    };
    walk = raf(step);
  }, true);
  // A wheel or a touch during the walk hands the page back to the visitor.
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => caf(walk), { passive: true });
  let sizeTimer = 0;
  const resize = () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => { measure(); drive(); }, 120); };
  addEventListener('resize', resize);
  RM.addEventListener('change', () => { close(); measure(); drive(); });

  root.classList.add('stim-annex');
  root.classList.toggle('ax-flash', FLASH);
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
