// The way back: a small glyph that lands the Signal Stim box with a row of links (Tom, 2026-11-30).
// Toy pages show it at the stage's top (shared/signal.js); other pages show it in their header (shared/pagechrome.js).
// It needs shared/signal.css, under an element with the class sg-ui.
import { markLetters } from './mark.js';
import { glyphSvg } from './glyphs.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const FRAME = 1000 / 30;
const fr = (n = 1) => new Promise(r => setTimeout(r, n * FRAME));
// The bar's first arrival: the box lands oversize, snaps to size and holds.
const LAND = [[0, 1.3, 1.3, 2], [0, 0.95, 0.95], [0, 1.03, 1.03], [0, 1, 1]];

/**
 * @typedef {{ text: string, href?: string, label?: string, cls?: string, onClick?: (e: MouseEvent) => void }} Part
 * A part with an href or onClick is a link; one with neither is the current page, held in the box.
 */

/** Builds the way back. @param {{ parts: Part[] }} o */
export function wayBack({ parts }) {
  const el = document.createElement('div');
  el.className = 'sg-home';
  // The parts' letters count on across all of them, so they share one stagger.
  let at = 0;
  const ESC = /** @type {Record<string, string>} */ ({ ' ': '&nbsp;', '<': '&lt;', '>': '&gt;', '&': '&amp;' });
  const letters = (/** @type {string} */ str) => [...str].map(ch => `<span style="--i: ${at++}">${ESC[ch] || ch}</span>`).join('');
  const box = document.createElement('i');
  box.className = 'sg-box';
  const mm = document.createElement('span');
  mm.className = 'sg-mm';
  parts.forEach((p, k) => {
    if (k) { const pipe = document.createElement('i'); pipe.className = 'sg-pipe'; pipe.setAttribute('aria-hidden', 'true'); pipe.innerHTML = letters('//'); mm.append(pipe); }
    const live = p.href || p.onClick;
    const a = document.createElement(live ? 'a' : 'span');
    a.className = `sg-go ${p.cls || ''} ${live ? '' : 'is-here'}`.trim();
    a.innerHTML = letters(p.text);
    if (p.href) a.setAttribute('href', p.href);
    else if (p.onClick) a.setAttribute('href', '#');
    if (p.label) a.setAttribute('aria-label', p.label);
    if (!live) a.setAttribute('aria-current', 'page');
    if (p.onClick) a.addEventListener('click', e => { e.preventDefault(); p.onClick?.(/** @type {MouseEvent} */ (e)); });
    mm.append(a);
  });
  mm.append(box);
  const mark = document.createElement('span');
  mark.className = 'mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = markLetters();
  const word = document.createElement('span');
  word.className = 'sg-word';
  // The wordmark has its own box, the width of the mark.
  const markBox = document.createElement('i');
  markBox.className = 'sg-box sg-box--mark';
  word.append(mark, mm, markBox);
  const glyph = document.createElement('i');
  glyph.className = 'sg-dia';
  glyph.innerHTML = glyphSvg();
  // The glyph has its own box, for the bar's arrival and exit beats.
  const glyphBox = document.createElement('i');
  glyphBox.className = 'sg-box sg-box--glyph';
  el.append(glyph, word, glyphBox);

  // It plays the bar's own beats, frame by frame at 30 fps.
  // The phase sets what shows: the glyph, the wordmark, or the links.
  let run = 0;
  const seq = async (/** @type {number[][]} */ list, /** @type {string} */ phase) => {
    const me = ++run;
    el.dataset.phase = phase;
    // Each phase has its own box; the other one stays open.
    const on = phase === 'mark' ? markBox : box, off = on === box ? markBox : box;
    off.style.setProperty('--sg-split', '50%');
    for (const [split, sx, sy, hold = 1] of list) {
      if (me !== run) return false;
      on.style.setProperty('--sg-split', `${split}%`);
      on.style.transform = sx === 1 && sy === 1 ? '' : `scale(${sx}, ${sy})`;
      await fr(hold);
    }
    return me === run;
  };
  // The wordmark plays once a page; later hovers land the links at once.
  let seen = false;
  const enter = async () => {
    if (RM.matches) { seq([[50, 1, 1]], 'menu'); el.toggleAttribute('data-landed', true); return; }
    // First the wordmark arrives as the bar does: the box lands, holds three frames and parts (Tom, 2026-11-30).
    // The wave starts at once; with its stagger it runs 36 frames, then the links come.
    if (!seen && !await seq([...LAND, [0, 1, 1, 3], [14, 1, 1], [32, 1, 1], [50, 1, 1, 27]], 'mark')) return;
    seen = true;
    // Then the links arrive as the bar does: the box lands, holds three frames, and parts over them.
    if (await seq([...LAND, [0, 1, 1, 3], [14, 1, 1], [32, 1, 1], [50, 1, 1]], 'menu')) el.toggleAttribute('data-landed', true);
  };
  // The bar's exit: the box drops to a line, then the line closes.
  const leave = async () => {
    el.toggleAttribute('data-landed', false);
    if (RM.matches || await seq([[0, 1, 0.3], [0, 1, 0.08], [0, 0.4, 0.08]], el.dataset.phase || '')) seq([[50, 1, 1]], '');
  };
  // The page's bar calls this each frame, so the glyph arrives and leaves with it (Tom, 2026-11-30).
  /** @type {any} */ (el).beat = (/** @type {number} */ split, /** @type {number} */ sx, /** @type {number} */ sy) => {
    glyphBox.style.setProperty('--sg-split', `${split}%`);
    glyphBox.style.transform = sx === 1 && sy === 1 ? '' : `scale(${sx}, ${sy})`;
  };
  // Touch has no hover: a tap opens the links and holds them.
  // A tap outside the way back closes them.
  let held = false, kind = '';
  el.addEventListener('pointerdown', e => { kind = e.pointerType; });
  el.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'touch') return void enter();
    if (!held) { held = true; enter(); }
  });
  el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !el.querySelector(':focus-visible')) leave(); });
  document.addEventListener('pointerdown', e => {
    if (held && !el.contains(/** @type {Node} */ (e.target))) { held = false; leave(); }
  }, true);
  // Keyboard focus on a link plays the sequence; Tab between links keeps it.
  el.addEventListener('focusin', () => { if (el.dataset.phase !== 'menu' && el.querySelector(':focus-visible')) enter(); });
  el.addEventListener('focusout', e => { if (!el.contains(/** @type {Node} */ (e.relatedTarget)) && !el.matches(':hover')) leave(); });
  // A click before the links land goes home at once.
  // A tap is left out: it opens the links first.
  el.addEventListener('click', e => {
    if (kind === 'touch' || el.dataset.phase === 'menu' || /** @type {Element} */ (e.target).closest('a')) return;
    const home = parts.find(p => p.href);
    if (home?.href) location.href = home.href;
  });
  return el;
}
