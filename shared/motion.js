// The site's reduced motion setting.
// The system's setting always counts. This adds a visitor's own choice, kept in storage.
// shared/motion-boot.js applies the choice: matchMedia, CSS and the shell's reduced() then all say "reduce".
import './motion-boot.js';
import { installUIFrameRate } from './ui-motion.js';
installUIFrameRate();

const KEY = 'stimming.motion';
/** @type {(q: string) => MediaQueryList} */
const real = /** @type {any} */ (window).__stimMotionReal || window.matchMedia.bind(window);

/** True when the visitor chose reduced motion on this site. */
export const motionChosen = () => { try { return localStorage.getItem(KEY) === 'reduce'; } catch { return false; } };
/** True when the system asks for reduced motion. */
export const motionSystem = () => real('(prefers-reduced-motion: reduce)').matches;

/**
 * Stores the choice and loads the page again, so every part reads it from the start.
 * @param {boolean} reduce
 */
export function setMotion(reduce) {
  try { if (reduce) localStorage.setItem(KEY, 'reduce'); else localStorage.removeItem(KEY); } catch { return; }
  location.reload();
}

/**
 * Makes a button the site's reduced motion toggle.
 * The system's setting wins: the button then shows On and cannot be changed.
 * @param {HTMLButtonElement} btn
 */
export function motionToggle(btn) {
  const sys = motionSystem(), on = sys || motionChosen();
  // The access motion glyph, one word and a 1/0 switch (Tom, 2026-11-30).
  // The lit digit is the state: 1 is full motion, 0 is reduced motion.
  const dim = '<span style="opacity: 0.35">';
  // The glyph: the view, and a circle gesture beside it (accesslab/glyphs.js g-motion).
  const glyph = '<svg viewBox="0 0 24 16" aria-hidden="true"><rect x="2.5" y="4" width="8.5" height="8" rx="1"/><path d="M18.2 4.5a3.5 3.5 0 1 1-3.03 1.75M13.1 7l2.07-.75.38 2.17"/></svg>';
  const d1 = on ? dim : '<span class="is-lit">', d0 = on ? '<span class="is-lit">' : dim;
  btn.innerHTML = `${glyph}<span>Motion</span><span class="mo-sw" aria-hidden="true">${d1}1</span><span class="mo-sl">/</span>${d0}0</span></span>`;
  btn.querySelector('svg')?.setAttribute('style', 'width: 27px; height: 18px; flex: none; overflow: visible; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round;');
  btn.style.gap = '0.6em';
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', 'Reduced motion');
  btn.title = sys ? 'Reduced motion is on: your system asks for it.' : `Reduced motion is ${on ? 'on' : 'off'}.`;
  if (sys) { btn.disabled = true; return; }
  btn.addEventListener('click', () => setMotion(!on));
}
