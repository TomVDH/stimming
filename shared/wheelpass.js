// Shares the wheel between a toy and the page under it.
// The page keeps every turn the toy does not prevent.
// shared/heavyscroll.js then scrolls the page.

const RM = matchMedia('(prefers-reduced-motion: reduce)');

/** A short rainbow glow at the foot says the page goes on. */
function footCue() {
  const cue = document.createElement('div');
  cue.setAttribute('aria-hidden', 'true');
  // The dial's three hues, as in shared/pagechrome.css, brighter and domed.
  // Three soft domes overlap, so no edge shows between hues.
  const dome = (/** @type {number} */ x, /** @type {number} */ h, /** @type {string} */ hue) => `radial-gradient(30% ${h}% at ${x}% 100%,oklch(${hue}/.85),oklch(${hue}/.35) 50%,oklch(${hue}/0))`;
  cue.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;height:150px;z-index:30;pointer-events:none;opacity:0;border-radius:0 0 18px 18px;mix-blend-mode:screen';
  cue.style.background = [dome(30, 85, '.62 .23 328'), dome(50, 100, '.72 .14 205'), dome(70, 85, '.72 .19 42')].join(',');
  document.body.append(cue);
  let lit = false;
  /** @type {Animation | undefined} */
  let run;
  return (/** @type {boolean} */ on) => {
    if (on === lit) return;
    lit = on;
    run?.cancel();
    if (on) run = cue.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.7, 1] }, 3600);
  };
}

/**
 * Gives a toy the wheel over `el`.
 * `turn` gets the turn in pixels.
 * It returns false when the toy is at its limit.
 * A new gesture at the limit goes to the page.
 * A Ctrl turn or a pinch always stays with the toy.
 * @param {HTMLElement} el
 * @param {(dy: number, e: WheelEvent) => boolean} turn
 * @param {{ pause?: number, atLimit?: () => boolean }} [options]
 * `pause` is in milliseconds.
 * `atLimit` says a turn down would leave the toy.
 * @returns {() => void} Call it when the zoom changes by any means.
 */
export function toyWheel(el, turn, { pause = 350, atLimit } = {}) {
  let last = 0, way = 0, mine = true;
  const rim = footCue();
  let watch = false;
  const show = () => {
    const intro = !!document.querySelector('.intro');
    rim(!intro && scrollY <= 1 && !!atLimit?.());
    // The rim waits until the intro leaves the page.
    if (!intro || watch) return;
    watch = true;
    const gone = new MutationObserver(() => {
      if (document.querySelector('.intro')) return;
      gone.disconnect();
      watch = false;
      show();
    });
    gone.observe(document.body, { childList: true, subtree: true });
  };
  addEventListener('scroll', show, { passive: true });
  show();
  el.addEventListener('wheel', e => {
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1);
    if (!dy) return;
    // A pinch is a Ctrl turn; the page would zoom, so the toy keeps it.
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); turn(dy, e); return; }
    // A gesture is one direction with no long gap.
    const fresh = e.timeStamp - last > pause || Math.sign(dy) !== way;
    last = e.timeStamp;
    way = Math.sign(dy);
    // A page that left the top keeps the wheel.
    if (fresh) mine = scrollY <= 1 && turn(dy, e);
    else if (mine) turn(dy, e);
    if (mine) e.preventDefault();
  }, { passive: false });
  return show;
}
