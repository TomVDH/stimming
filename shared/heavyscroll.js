// Heavy scroll for the whole project (Tom, 2026-11-30: "slower more heavier GSAP scroll").
// The scroller under the pointer follows the wheel's target, slow and with weight.
// Each frame closes a share of the gap, so a stream of wheel events never restarts the motion.
// The annex holds the page's frame calls for the toy, so this keeps the real one from the start.
// The real scroll position moves, so sticky parts, scroll events and the annex's entry work as before.
// Keys, the scrollbar and touch keep the browser's own scroll.
// Shift and the wheel scroll the page over any toy (Tom, 2026-12-13: "one size fits all").
// This file has no import, so it runs from stim.js and from the menu alike.
(() => {
  // How fast the gap closes, per second: lower is heavier.
  const PULL = 7;
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const frame = window.requestAnimationFrame.bind(window);

  /** @typedef {{ el: Element, y: number, to: number, at: number }} Glide */
  /** @type {Map<Element, Glide>} */
  const glides = new Map();
  let running = false, last = 0;

  /** The element the wheel scrolls: the nearest panel that scrolls, else the page. @param {EventTarget | null} t */
  const scrollerOf = t => {
    for (let el = /** @type {Element | null} */ (t instanceof Element ? t : null); el && el !== document.body && el !== root; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
    }
    // A page that does not scroll itself has no glide.
    if (getComputedStyle(root).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden') return null;
    return root;
  };
  const posOf = (/** @type {Element} */ el) => (el === root ? scrollY : el.scrollTop);
  const maxOf = (/** @type {Element} */ el) => (el === root ? root.scrollHeight - innerHeight : el.scrollHeight - el.clientHeight);

  const step = (/** @type {number} */ now) => {
    // A long stall counts as one slow frame, so the page never leaps.
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const share = 1 - Math.exp(-PULL * dt);
    for (const g of glides.values()) {
      // A glide gives way at once: to a page that locks, and to any scroll it did not make.
      // The annex's own walk to its top (`ax-carry`) counts as a lock.
      if ((g.el === root && (root.classList.contains('ax-lock') || root.classList.contains('ax-carry'))) || Math.abs(posOf(g.el) - g.at) > 2) { glides.delete(g.el); continue; }
      // The glide keeps its own exact position, since the browser may round what it shows.
      g.y += (g.to - g.y) * share;
      const done = Math.abs(g.to - g.y) < 0.5;
      if (done) g.y = g.to;
      if (g.el === root) scrollTo({ top: g.y, behavior: 'instant' }); else g.el.scrollTop = g.y;
      g.at = posOf(g.el);
      if (done) glides.delete(g.el);
    }
    running = glides.size > 0;
    if (running) frame(step);
  };

  /** Glides the scroller under the wheel. @param {WheelEvent} e @param {number} raw */
  const turn = (e, raw) => {
    const el = scrollerOf(e.target);
    if (!el) return;
    // The annex walks the page to its top: a turn down waits, a turn up ends the walk.
    if (el === root && root.classList.contains('ax-carry')) { e.preventDefault(); return; }
    const here = posOf(el), old = glides.get(el);
    const live = old && Math.abs(here - old.at) <= 2 ? old : null;
    // A turn adds to a glide that still runs; else it starts from where the page is.
    // A turn the other way starts from here, so the page answers at once.
    const base = live && Math.sign(live.to - here) === Math.sign(raw) ? live.to : here;
    // A line or page delta becomes pixels.
    const dy = raw * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    // Until the annex has played, a turn on the page stops at its top (`data-ax-stop`, shared/annex.js).
    // So nothing runs past it and has to jump back.
    // The annex gives the stop: its own trigger point, measured in the layout it opens in.
    // A top read here mid-transition lies a few pixels short, and the entry then never plays.
    const annex = el === root && 'axStop' in root.dataset ? document.querySelector('section.about') : null;
    const stop = annex ? Number(root.dataset.axStop) || Math.ceil(annex.getBoundingClientRect().top + scrollY) : 0;
    const end = here < stop ? Math.min(stop, maxOf(el)) : maxOf(el);
    const to = Math.min(Math.max(0, end), Math.max(0, base + dy));
    // At an end the turn goes to the browser, so an outer scroller can take it.
    // While a glide runs, or at the annex's first stop, the turn is held, so nothing runs past.
    if (to === base) { if (live || (annex && dy > 0 && here >= stop - 2)) e.preventDefault(); return; }
    e.preventDefault();
    // Reduced motion moves the page at once, to the same stop.
    if (RM.matches) { if (el === root) scrollTo({ top: to, behavior: 'instant' }); else el.scrollTop = to; return; }
    if (live) live.to = to;
    else glides.set(el, { el, y: here, to, at: here });
    if (!running) { running = true; last = performance.now(); frame(step); }
  };

  addEventListener('wheel', e => {
    if (RM.matches || e.defaultPrevented || e.ctrlKey || e.shiftKey) return;
    // A sideways turn and a page that holds still keep the browser's own way.
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || root.classList.contains('ax-lock')) return;
    turn(e, e.deltaY);
  }, { passive: false });

  /** True inside a strip that scrolls sideways: Shift steers it. @param {EventTarget | null} t */
  const sideways = t => {
    for (let el = t instanceof Element ? t : null; el && el !== document.body; el = el.parentElement) {
      const ox = getComputedStyle(el).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 1) return true;
    }
    return false;
  };
  // The window sees the event first, so no toy hears a Shift turn.
  addEventListener('wheel', e => {
    // The menu and other pages with no stage keep Shift for themselves.
    if (!e.shiftKey || e.ctrlKey || e.metaKey || !document.querySelector('.stage') || sideways(e.target)) return;
    e.stopPropagation();
    // Shift also stops a sideways scroll.
    e.preventDefault();
    // Some browsers move a Shift turn onto the sideways axis.
    const raw = e.deltaY || e.deltaX;
    if (!raw || root.classList.contains('ax-lock')) return;
    turn(e, raw);
  }, { passive: false, capture: true });

  // Keys, a press and a touch take the scroll back at once.
  const release = () => glides.clear();
  for (const type of ['keydown', 'pointerdown', 'touchstart']) addEventListener(type, release, { passive: true });

  // Each part that can keep the wheel is noted from here on.
  // The annex reads the list, to show the Shift + scroll line early (shared/annex.js).
  /** @type {EventTarget[]} */
  const keepers = (/** @type {any} */ (window).__stimWheel = []);
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (/** @type {string} */ type, /** @type {any} */ fn, /** @type {any} */ opts) {
    if (type === 'wheel') {
      // A bare call has no `this`: it means the window.
      const on = this ?? window;
      const passive = opts && typeof opts === 'object' ? opts.passive : undefined;
      // The window, document and body listen passive unless told; an element does not.
      const page = on === window || on === document || on === document.body || on === root;
      if (passive === false || (passive === undefined && !page)) keepers.push(on);
    }
    return add.call(this, type, fn, opts);
  };
})();
