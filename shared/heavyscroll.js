// Heavy scroll for the whole project (Tom, 2026-11-30: "slower more heavier GSAP scroll").
// A wheel turn eases the scroller under the pointer to its target with GSAP.
// The scroller is the page, or a panel that scrolls on its own, such as the menu's grid.
// The real scroll position moves, so sticky parts, scroll events and the annex's entry work as before.
// Keys, the scrollbar and touch keep the browser's own scroll.
// This file has no static import, so it runs from stim.js and from the menu alike.
(() => {
  // The importmap's URL, so a page that already uses GSAP loads it once.
  const GSAP_URL = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/+esm';
  // How long a wheel turn takes to settle, and its ease: slow, with weight.
  const DURATION = 1.2, EASE = 'power3.out';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  /** @type {any} */
  let gsap = null;

  /** @typedef {{ proxy: { y: number }, to: (y: number) => void, target: number, moving: boolean }} Lane */
  /** @type {WeakMap<Element, Lane>} */
  const lanes = new WeakMap();

  /** The element the wheel scrolls: the nearest panel that scrolls, else the page. @param {EventTarget | null} t */
  const scrollerOf = t => {
    for (let el = /** @type {Element | null} */ (t instanceof Element ? t : null); el && el !== document.body && el !== root; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
    }
    // A page that does not scroll itself has no lane.
    if (getComputedStyle(root).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden') return null;
    return root;
  };
  const posOf = (/** @type {Element} */ el) => (el === root ? scrollY : el.scrollTop);
  const maxOf = (/** @type {Element} */ el) => (el === root ? root.scrollHeight - innerHeight : el.scrollHeight - el.clientHeight);

  const laneOf = (/** @type {Element} */ el) => {
    let lane = lanes.get(el);
    if (lane) return lane;
    const proxy = { y: posOf(el) };
    /** @type {Lane} */
    const made = { proxy, target: proxy.y, moving: false, to: () => {} };
    made.to = gsap.quickTo(proxy, 'y', {
      duration: DURATION, ease: EASE,
      onUpdate: () => {
        if (lanes.get(el) !== made) return;
        // A page that locks ends this glide; the next wheel turn starts a new one.
        if (el === root && root.classList.contains('ax-lock')) { made.moving = false; lanes.delete(el); return; }
        made.moving = true; if (el === root) scrollTo(0, proxy.y); else el.scrollTop = proxy.y;
      },
      onComplete: () => { made.moving = false; },
    });
    lanes.set(el, made);
    return made;
  };
  /** @type {Lane[]} */
  const all = [];

  addEventListener('wheel', e => {
    if (!gsap || RM.matches || e.defaultPrevented || e.ctrlKey || e.shiftKey) return;
    // A sideways turn and a page that holds still keep the browser's own way.
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || root.classList.contains('ax-lock')) return;
    const el = scrollerOf(e.target);
    if (!el) return;
    const lane = laneOf(el);
    if (!all.includes(lane)) all.push(lane);
    // A line or page delta becomes pixels.
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    // A scroll from elsewhere (keys, the scrollbar, the annex's walk) resets the start.
    if (!lane.moving) { lane.proxy.y = posOf(el); lane.target = lane.proxy.y; }
    const next = Math.min(Math.max(0, maxOf(el)), Math.max(0, lane.target + dy));
    // At an end the turn goes to the browser, so an outer scroller can take it.
    if (next === lane.target) return;
    lane.target = next;
    e.preventDefault();
    lane.to(next);
  }, { passive: false });

  // Keys and the scrollbar take the scroll back at once.
  const release = () => all.forEach(l => { l.moving = false; });
  addEventListener('keydown', release);
  addEventListener('pointerdown', release);

  // GSAP loads when the page is idle; until then the wheel scrolls as the browser does.
  const load = () => {
    const w = /** @type {any} */ (window);
    if (w.gsap) { gsap = w.gsap; return; }
    import(GSAP_URL).then(m => { gsap = m.gsap || m.default; }).catch(() => {});
  };
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 });
  else setTimeout(load, 600);
})();
