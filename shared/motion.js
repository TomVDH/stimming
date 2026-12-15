// The site's Access switch.
// On, it runs the site in reduced motion (Tom, 2026-12-06).
// Its label is "Reduced UI Motion"; the pre-play gates are parked (Tom, 2026-12-14; shared/access.js).
// The system's reduced motion setting always counts too.
// shared/motion-boot.js applies it: matchMedia, CSS and the shell's reduced() then all say "reduce".
import './motion-boot.js';
import { installUIFrameRate } from './ui-motion.js';
installUIFrameRate();

const KEY = 'stimming.access';
/** @type {(q: string) => MediaQueryList} */
const real = /** @type {any} */ (window).__stimMotionReal || window.matchMedia.bind(window);

/** True when the visitor turned on the Access switch. */
export const motionChosen = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };
/** True when the system asks for reduced motion. */
export const motionSystem = () => real('(prefers-reduced-motion: reduce)').matches;

/**
 * Stores the Access switch and loads the page again, so every part reads it from the start.
 * @param {boolean} on
 */
export function setAccess(on) {
  try { if (on) localStorage.setItem(KEY, 'on'); else localStorage.removeItem(KEY); } catch { return; }
  location.reload();
}
/** The old name: Broodsnijder's review still calls it. */
export const setMotion = setAccess;

/** The universal access figure in a ring: "the little guy" (Tom, 2026-12-06). */
export const ACCESS_GLYPH = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><circle cx="8" cy="4.3" r="1.15" fill="currentColor" stroke="none"/><path d="M4.3 6.4h7.4M8 6.4v2.9M5.9 12.4 8 9.3l2.1 3.1"/></svg>';

/**
 * Makes a button the site's Access switch.
 * @param {HTMLButtonElement} btn
 */
export function accessToggle(btn) {
  const on = motionChosen();
  // The glyph, one word and a 1/0 switch; the lit digit is the state.
  const dim = '<span style="opacity: 0.35">';
  const d1 = on ? '<span class="is-lit">' : dim, d0 = on ? dim : '<span class="is-lit">';
  btn.innerHTML = `${ACCESS_GLYPH}<span>Reduced UI Motion</span><span class="mo-sw" aria-hidden="true">${d1}1</span><span class="mo-sl">/</span>${d0}0</span></span>`;
  btn.querySelector('svg')?.setAttribute('style', 'width: 18px; height: 18px; flex: none; overflow: visible; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round;');
  btn.style.gap = '0.6em';
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', 'Reduced UI Motion');
  btn.title = `Reduced UI motion is ${on ? 'on' : 'off'}.`;
  btn.addEventListener('click', () => setAccess(!on));
}
