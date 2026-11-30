// The site's reduced motion setting.
// The system's setting always counts. This adds a visitor's own choice, kept in storage.
// shared/motion-boot.js applies the choice: matchMedia, CSS and the shell's reduced() then all say "reduce".
import './motion-boot.js';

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
  // A calm glyph, one word and a 1/0 switch (Tom, 2026-11-30).
  // The lit digit is the state; the other one is dim.
  const dim = '<span style="opacity: 0.35">', lit = '<span>';
  // The glyph: a wave that settles into a flat line.
  const calm = '<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 8c1.6-5 3.4-5 5 0s3.4 5 5 0c.9-2.6 1.9-3 3-1.6M17.5 8H22"/></svg>';
  btn.innerHTML = `${calm}<span>Calm</span><span aria-hidden="true">${on ? lit : dim}1</span>/${on ? dim : lit}0</span></span>`;
  btn.querySelector('svg')?.setAttribute('style', 'width: 2.6em; height: 1.7em; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;');
  btn.style.gap = '0.6em';
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', 'Reduced motion');
  btn.title = sys ? 'Reduced motion is on: your system asks for it.' : `Reduced motion is ${on ? 'on' : 'off'}.`;
  if (sys) { btn.disabled = true; return; }
  btn.addEventListener('click', () => setMotion(!on));
}
