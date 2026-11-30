// ?lorem: placeholder articles in the annex, one style for each of five toys (Tom, 2026-11-30).
// They try the annex's long form with words and pictures. To be scrapped: delete this file and its hook in annex.js.

const WORDS = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua '
  + 'enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit '
  + 'voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit '
  + 'anim id est laborum curabitur pretium tincidunt lacus nunc vehicula auctor neque morbi viverra semper lorem integer facilisis '
  + 'vestibulum fermentum quam praesent mauris ornare sagittis pellentesque habitant tristique senectus netus malesuada fames turpis '
  + 'egestas phasellus volutpat donec suscipit felis aenean placerat porttitor maecenas ligula nibh vitae arcu').split(' ');

// The five toys and the style each one tries.
const STYLE = { trainride: 'essay', starchart: 'photo', pins: 'log', frietkot: 'qa', subway: 'notes' };
// Other toys' stills that stand in for a second and third picture.
const ALSO = { trainride: ['benelux', 'window'], starchart: ['observatory', 'galaxy'], pins: ['fidget', 'magnet'], frietkot: ['beer', 'broodsnijder'], subway: ['motorway', 'rain'] };

/** A seeded stream of numbers from 0 to 1, the same on every load. */
function stream(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Lorem text from a seeded stream: words, sentences, paragraphs and titles. */
function lorem(seed) {
  const r = stream(seed);
  const pick = () => WORDS[Math.floor(r() * WORDS.length)];
  const words = (n) => Array.from({ length: n }, pick);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const sentence = (a = 9, b = 18) => {
    const w = words(a + Math.floor(r() * (b - a)));
    // A comma after a third of the long sentences.
    if (w.length > 9 && r() < 0.4) w[Math.floor(w.length / 2)] += ',';
    return cap(w.join(' ')) + (r() < 0.08 ? '?' : '.');
  };
  // One sentence more than asked: blog paragraphs run long.
  const para = (a = 3, b = 6) => Array.from({ length: a + 1 + Math.floor(r() * (b - a)) }, () => sentence()).join(' ');
  const title = (a = 2, b = 5) => cap(words(a + Math.floor(r() * (b - a))).join(' '));
  return { sentence, para, title, words, r };
}

const img = (src, alt, cls = '') => `<img class="${cls}" src="${src}" alt="${alt}" loading="lazy" decoding="async">`;
const fig = (src, cap, cls = '') => `<figure class="axl-fig ${cls}">${img(src, cap)}<figcaption>${cap}</figcaption></figure>`;

/** The five article shapes; each takes the lorem source and the picture addresses. */
const BUILD = {
  // A magazine essay: hero, standfirst, drop cap, pull quote, two pictures side by side.
  essay: (L, P) => `
    <article class="axl axl-essay">
      ${fig(P.still, L.sentence(6, 10), 'axl-hero')}
      <p class="axl-kicker">${L.title(1, 3)}</p>
      <h2>${L.title(3, 6)}</h2>
      <p class="axl-stand">${L.sentence(16, 24)} ${L.sentence(10, 16)}</p>
      <p class="axl-drop">${L.para(5, 7)}</p>
      <p>${L.para()}</p>
      <blockquote>${L.sentence(10, 16)}</blockquote>
      <p>${L.para()}</p>
      ${fig(P.card, L.sentence(8, 12))}
      <h3>${L.title()}</h3>
      <p>${L.para(4, 7)}</p>
      <p>${L.para()}</p>
      <div class="axl-pair">${fig(P.also[0], L.sentence(4, 7))}${fig(P.also[1], L.sentence(4, 7))}</div>
      <h3>${L.title()}</h3>
      <p>${L.para(4, 7)}</p>
      <p>${L.para(3, 5)}</p>
      <p class="axl-end">${L.para(2, 4)}</p>
    </article>`,
  // A photo essay: big pictures lead, short text between, a strip of three at the end.
  photo: (L, P) => `
    <article class="axl axl-photo">
      <h2>${L.title(2, 4)}</h2>
      <p class="axl-stand">${L.sentence(14, 22)}</p>
      ${fig(P.still, L.sentence(10, 16), 'axl-wide')}
      <p>${L.para(4, 6)}</p>
      <p>${L.para(3, 5)}</p>
      ${fig(P.also[0], L.sentence(10, 16), 'axl-wide')}
      <p>${L.para(4, 6)}</p>
      <div class="axl-crop">${img(P.still, '', 'axl-c1')}<p>${L.para(3, 5)}</p></div>
      ${fig(P.also[1], L.sentence(10, 16), 'axl-wide')}
      <h3>${L.title()}</h3>
      <p>${L.para(4, 6)}</p>
      <p>${L.para(3, 5)}</p>
      <p>${L.para(3, 5)}</p>
      <div class="axl-strip">${[P.card, P.still, P.also[0]].map((s, i) => fig(s, `${String(i + 1).padStart(2, '0')}. ${L.title(1, 3)}`)).join('')}</div>
      <p>${L.para(3, 5)}</p>
    </article>`,
  // A build log: a meta row, numbered parts, a spec table, a figure, code and a checklist.
  log: (L, P) => `
    <article class="axl axl-log">
      <p class="axl-meta"><span>Build notes</span><span>v0.${1 + Math.floor(L.r() * 9)}</span><span>${L.words(2).join(' ')}</span></p>
      <h2>${L.title(3, 5)}</h2>
      <p class="axl-stand">${L.sentence(14, 20)}</p>
      ${[1, 2, 3, 4].map(n => `
        <section class="axl-part">
          <h3><span>0${n}</span>${L.title()}</h3>
          <p>${L.para(4, 6)}</p>
          ${n === 1 ? `<table class="axl-spec"><tbody>${Array.from({ length: 6 }, () => `<tr><th>${L.title(1, 3)}</th><td>${L.words(2 + Math.floor(L.r() * 4)).join(' ')}</td></tr>`).join('')}</tbody></table>` : ''}
          ${n === 2 ? fig(P.still, `Fig. 1. ${L.sentence(6, 10)}`) : ''}
          ${n === 3 ? `<pre class="axl-code">${Array.from({ length: 7 }, (_, i) => `${String(i + 1).padStart(2, ' ')}  ${L.words(1)[0]}(${L.words(2).join(', ')}) ${L.r() < 0.5 ? '{' : '//'} ${L.words(3).join(' ')}`).join('\n')}</pre>` : ''}
          ${n === 4 ? `<ul class="axl-check">${Array.from({ length: 5 }, (_, i) => `<li class="${i < 3 ? 'on' : ''}">${L.sentence(5, 9)}</li>`).join('')}</ul>` : ''}
          <p>${L.para(3, 5)}</p>
        </section>`).join('')}
      <div class="axl-pair">${fig(P.also[0], `Fig. 2. ${L.sentence(4, 7)}`)}${fig(P.card, `Fig. 3. ${L.sentence(4, 7)}`)}</div>
    </article>`,
  // An interview: an intro, a fact box at the side, questions and answers, a picture between.
  qa: (L, P) => `
    <article class="axl axl-qa">
      <p class="axl-kicker">In conversation</p>
      <h2>${L.title(3, 6)}</h2>
      <p class="axl-stand">${L.sentence(16, 24)}</p>
      <aside class="axl-facts"><h4>At a glance</h4><dl>${Array.from({ length: 5 }, () => `<dt>${L.title(1, 2)}</dt><dd>${L.words(2 + Math.floor(L.r() * 3)).join(' ')}</dd>`).join('')}</dl>${img(P.also[0], '')}</aside>
      <p>${L.para(4, 6)}</p>
      ${Array.from({ length: 7 }, (_, i) => `
        <p class="axl-q">${L.sentence(8, 14).replace(/\.$/, '?')}</p>
        <p>${L.para(i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 6 : 4)}</p>
        ${i === 2 ? fig(P.still, L.sentence(8, 12), 'axl-wide') : ''}
        ${i === 5 ? `<blockquote>${L.sentence(10, 14)}</blockquote>` : ''}`).join('')}
      ${fig(P.also[1], L.sentence(6, 10))}
    </article>`,
  // Field notes: dated entries, notes in the margin, taped photos.
  notes: (L, P) => `
    <article class="axl axl-notes">
      <h2>${L.title(2, 4)}</h2>
      <p class="axl-stand">${L.sentence(12, 18)}</p>
      ${Array.from({ length: 6 }, (_, i) => `
        <section class="axl-entry">
          <p class="axl-when">Day ${i + 1} <i>/</i> ${String(5 + Math.floor(L.r() * 18)).padStart(2, '0')}:${String(Math.floor(L.r() * 60)).padStart(2, '0')}</p>
          <div class="axl-entry-body">
            <p>${L.para(3, 5)}</p>
            ${i === 1 ? `<figure class="axl-tape">${img(P.still, '')}<figcaption>${L.sentence(4, 7)}</figcaption></figure>` : ''}
            ${i === 4 ? `<figure class="axl-tape axl-tilt">${img(P.also[0], '')}<figcaption>${L.sentence(4, 7)}</figcaption></figure>` : ''}
            <p>${L.para(2, 4)}</p>
          </div>
          <aside class="axl-margin">${L.sentence(4, 8)}</aside>
        </section>`).join('')}
      <div class="axl-pair">${fig(P.also[1], L.sentence(4, 6))}${fig(P.card, L.sentence(4, 6))}</div>
    </article>`,
};

const CSS = `
.about .axl { --axl-w: 720px; margin: var(--ax-gap) auto 0; max-width: var(--axl-w); font: 400 17px/1.65 "B612", var(--sans); color: var(--fg); }
.about .axl h2 { margin: 0.2em 0 0.3em; font: 800 clamp(28px, 4vw, 44px)/1.02 var(--ax-slab); letter-spacing: -0.01em; text-transform: uppercase; text-wrap: balance; }
.about .axl h3 { margin: 1.8em 0 0.5em; font: 800 20px/1.2 var(--ax-slab); letter-spacing: 0.04em; text-transform: uppercase; color: var(--ax-ink); }
.about .axl p { margin: 0 0 1.05em; }
.about .axl img { display: block; width: 100%; height: auto; background: oklch(0.2 0.01 275); }
.about .axl-fig { margin: 1.6em 0; }
.about .axl-fig figcaption { margin-top: 8px; font: 500 13px/1.45 "B612", var(--sans); color: var(--muted); }
.about .axl-kicker { margin: 0 !important; font: 800 12px/1 var(--ax-slab); letter-spacing: 0.16em; text-transform: uppercase; color: var(--ax-ink); }
.about .axl-stand { font-size: 21px; line-height: 1.45; color: var(--muted); text-wrap: pretty; }
.about .axl blockquote { margin: 1.6em 0; padding: 0.2em 0 0.2em 0.9em; border-left: 4px solid var(--ax-ink); font: 700 clamp(22px, 2.6vw, 30px)/1.25 var(--ax-slab); letter-spacing: -0.01em; text-wrap: balance; }
.about .axl-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.about .axl-pair .axl-fig { margin: 1.2em 0; }
.about .axl-pair img { aspect-ratio: 4 / 3; object-fit: cover; }
/* Essay: a hero wider than the text, a drop cap, a quiet close. */
.about .axl-essay .axl-hero { margin: 0 calc((min(1040px, 100%) - var(--axl-w)) / -2) 1.4em; }
.about .axl-essay .axl-hero img { aspect-ratio: 21 / 9; object-fit: cover; }
.about .axl-drop::first-letter { float: left; margin: 0.08em 0.1em 0 0; font: 800 4.2em/0.8 var(--ax-slab); color: var(--ax-ink); }
.about .axl-end::after { content: " \\25A0"; color: var(--ax-ink); }
/* Photo essay: wide pictures, a cropped detail beside text, a strip of three. */
.about .axl-photo .axl-wide { margin-left: calc((min(1040px, 100%) - var(--axl-w)) / -2); margin-right: calc((min(1040px, 100%) - var(--axl-w)) / -2); }
.about .axl-photo .axl-wide img { aspect-ratio: 16 / 9; object-fit: cover; }
.about .axl-crop { display: grid; grid-template-columns: 2fr 3fr; gap: 20px; align-items: start; margin: 1.4em 0; }
.about .axl-c1 { aspect-ratio: 3 / 4; object-fit: cover; object-position: 30% 50%; }
.about .axl-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.about .axl-strip img { aspect-ratio: 1; object-fit: cover; }
/* Build log: mono labels, numbered parts, a spec table, code, a checklist. */
.about .axl-meta { display: flex; gap: 14px; font: 700 12px/1 var(--ax-slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.about .axl-meta span:first-child { color: var(--ax-ink); }
.about .axl-part { border-top: 1px dotted color-mix(in oklch, var(--fg) 30%, transparent); margin-top: 1.6em; }
.about .axl-part h3 span { margin-right: 0.6em; color: var(--muted); }
.about .axl-spec { width: 100%; margin: 1em 0 1.4em; border-collapse: collapse; font-size: 15px; }
.about .axl-spec th, .about .axl-spec td { padding: 7px 0; border-bottom: 1px solid color-mix(in oklch, var(--fg) 14%, transparent); text-align: left; vertical-align: top; }
.about .axl-spec th { width: 38%; font: 700 12px/1.6 var(--ax-slab); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.about .axl-code { margin: 1em 0 1.4em; padding: 14px 16px; overflow-x: auto; background: oklch(0.16 0.012 275); border-left: 3px solid var(--ax-ink); font: 500 13px/1.6 var(--ax-slab); color: color-mix(in oklch, var(--fg) 85%, transparent); }
.about .axl-check { margin: 1em 0 1.4em; padding: 0; list-style: none; }
.about .axl-check li { position: relative; padding-left: 1.8em; margin-bottom: 0.5em; color: var(--muted); }
.about .axl-check li::before { content: ""; position: absolute; left: 0; top: 0.35em; width: 0.9em; height: 0.9em; border: 2px solid var(--muted); }
.about .axl-check li.on { color: var(--fg); }
.about .axl-check li.on::before { background: var(--ax-ink); border-color: var(--ax-ink); }
/* Interview: a fact box at the side, bold questions. */
.about .axl-facts { float: right; width: 15em; margin: 0.3em -14em 1em 1.6em; padding: 14px 16px; background: oklch(0.17 0.012 275); font-size: 14px; }
.about .axl-facts h4 { margin: 0 0 8px; font: 800 12px/1 var(--ax-slab); letter-spacing: 0.14em; text-transform: uppercase; color: var(--ax-ink); }
.about .axl-facts dl { margin: 0 0 12px; display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; }
.about .axl-facts dt { font: 700 11px/1.7 var(--ax-slab); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.about .axl-facts dd { margin: 0; }
.about .axl-q { margin-top: 1.5em !important; font: 700 19px/1.4 var(--ax-slab); color: var(--ax-ink); }
.about .axl-q::before { content: "Q. "; color: var(--muted); }
.about .axl-qa .axl-wide img { aspect-ratio: 16 / 9; object-fit: cover; }
/* Field notes: dated entries, margin notes, taped and tilted photos. */
.about .axl-entry { position: relative; display: grid; grid-template-columns: 7.5em 1fr; gap: 0 24px; margin-top: 1.6em; }
.about .axl-when { grid-column: 1; font: 800 13px/1.5 var(--ax-slab); letter-spacing: 0.08em; text-transform: uppercase; color: var(--ax-ink); }
.about .axl-when i { font-style: normal; color: var(--muted); }
.about .axl-entry-body { grid-column: 2; }
.about .axl-margin { position: absolute; right: -15em; top: 0.2em; width: 12em; font: italic 500 14px/1.4 "B612", var(--sans); color: var(--muted); border-left: 2px solid var(--ax-ink); padding-left: 10px; }
.about .axl-tape { position: relative; width: 78%; margin: 1.4em auto 1.6em; padding: 10px 10px 30px; background: oklch(0.93 0.01 85); transform: rotate(-1.2deg); box-shadow: 0 8px 24px oklch(0 0 0 / 0.4); }
.about .axl-tape.axl-tilt { transform: rotate(1.6deg); }
.about .axl-tape::before { content: ""; position: absolute; left: 40%; top: -12px; width: 22%; height: 24px; background: oklch(0.9 0.05 95 / 0.6); transform: rotate(2deg); }
.about .axl-tape figcaption { position: absolute; left: 12px; right: 12px; bottom: 6px; font: 500 13px/1.3 "B612", var(--sans); color: oklch(0.3 0.02 60); }
@media (max-width: 1160px) {
  .about .axl-facts { float: none; width: auto; margin: 1.4em 0; }
  .about .axl-margin { position: static; width: auto; grid-column: 2; margin: 0.4em 0 0; }
}
@media (max-width: 720px) {
  .about .axl-essay .axl-hero, .about .axl-photo .axl-wide { margin-left: 0; margin-right: 0; }
  .about .axl-entry { grid-template-columns: 1fr; }
  .about .axl-entry-body, .about .axl-margin { grid-column: 1; }
  .about .axl-crop { grid-template-columns: 1fr; }
}`;

/**
 * Puts a placeholder article in the annex in place of its one line, for the five toys in STYLE.
 * @param {HTMLElement} about The annex's section.
 * @param {string} id The toy's id.
 */
export function fillLorem(about, id) {
  const style = STYLE[/** @type {keyof typeof STYLE} */ (id)];
  const slot = about.querySelector('.ax-empty');
  if (!style || !slot) return;
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.append(css);
  const at = (p) => new URL(p, import.meta.url).href;
  const P = { still: at(`stills/${id}.webp`), card: at(`cards/${id}.jpg`), also: ALSO[/** @type {keyof typeof ALSO} */ (id)].map(t => at(`stills/${t}.webp`)) };
  // Each toy keeps its own words on every load.
  const seed = [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  const box = document.createElement('div');
  box.innerHTML = BUILD[style](lorem(seed), P);
  slot.replaceWith(/** @type {Element} */ (box.firstElementChild));
}
