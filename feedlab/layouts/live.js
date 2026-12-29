// The live menu's motion, once, for every direction. A direction only keeps these habits:
// - a toy is an element with data-id that holds <img src=iconOf(id)> or <img src=stillOf(id)>;
// - the toy in hand has the class is-held, or aria-current="true";
// - the wordmark is kit.mark(), and the name in hand is .ly-title.
import { calm } from './base.js';
import { makeTv } from './tv.js';

const ICON = /\/(?:icons\/static|favicons)\/([a-z0-9]+)\.(?:svg|png)/, STILL = /\/stills\/([a-z0-9]+)\.webp/;
const idOf = (img, re) => re.exec(img.src)?.[1] ?? (re === ICON && img.closest('[data-id="carpark"]') && STILL.test(img.src) && img.clientWidth < 140 ? 'carpark' : undefined);
const HELD = ':is(.is-held, [aria-current="true"])', IDLE = 15000;

/* ---------- a live part that stands exactly over a picture ---------- */

// The picture keeps its place in the layout; the part copies its box and hides it.
function follow(part, img) {
  const s = getComputedStyle(img), p = part.style, set = (k, v) => { if (p[k] !== v) p[k] = v; };
  if (part.previousSibling !== img) img.after(part);
  set('position', 'absolute'); set('left', `${img.offsetLeft}px`); set('top', `${img.offsetTop}px`); set('width', `${img.offsetWidth}px`); set('height', `${img.offsetHeight}px`);
  for (const k of ['translate', 'transform', 'scale', 'rotate', 'zIndex', 'clipPath']) set(k, s[k]);
  set('margin', '0'); set('maxWidth', 'none'); set('pointerEvents', 'none'); set('right', 'auto'); set('bottom', 'auto');
  img.classList.add('ly-under');
}
const lift = (part) => { const img = part.previousSibling; if (img?.classList?.contains('ly-under')) img.classList.remove('ly-under'); part.remove(); };

/* ---------- icons ---------- */

const made = new Map();
let mount = null;
// One live drawing per toy, kept for the next time.
const iconFor = (id) => { if (!made.has(id)) { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.classList.add('ly-live'); svg.style.visibility = 'hidden'; document.body.append(svg); mount ??= import('../../shared/menu/icons/mount.js'); made.set(id, mount.then((m) => m.mountIcon(svg, id)).then((api) => { svg.remove(); svg.style.visibility = ''; return { svg, api }; }).catch(() => { svg.remove(); return null; })); } return made.get(id); };

/* ---------- pictures ---------- */

let over = null, own = null;
const tvOver = () => { if (!over) { over = makeTv(); if (over) over.canvas.className = 'ly-film'; } return over; };
let asleep = false;
// Draws a toy's moving picture for a direction that has its own canvas.
export function movie(id, w, h, paint, signal, place) {
  own ??= makeTv(); if (!own) return null;
  signal?.addEventListener('abort', () => own.stop(), { once: true });
  own.show(id, w, h, { ...place, onPaint: paint });
  return own.canvas;
}

/* ---------- the entrance ---------- */

// The live deal: a white box snaps on, the toy stands in it as a dark shape, then as itself.
function deal(items) {
  if (calm() || items.length < 4) return;
  const gap = Math.min(52, 1000 / items.length);
  items.forEach((el, i) => { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.style.setProperty('--at', `${Math.round(i * gap)}ms`); el.classList.add('ly-deal'); });
  setTimeout(() => items.forEach((el) => el.classList.remove('ly-deal')), items.length * gap + 700);
}
// The menu's own logo wave, from its own sheet.
export function boot(root, signal) {
  if (calm()) return Promise.resolve();
  return new Promise((done) => {
    const box = document.createElement('div'); box.className = 'ly-boot';
    const tilt = [-8, 6, -3, 4, -5, 7, -4, 3, -6], lift = [0.02, -0.04, 0.03, -0.02, 0.04, -0.05, 0.01, -0.03, 0.02];
    box.innerHTML = `<div class="sm-boot is-in"><span class="sm-boot-mark">${[...document.querySelectorAll('#title .l')].map((l, i) => `<span style="--i:${i};--c:${l.style.getPropertyValue('--c')};--w:${l.style.getPropertyValue('--w')};--r:${tilt[i] ?? 0}deg;--y:${lift[i] ?? 0}em">${l.textContent}</span>`).join('')}</span></div>`;
    root.append(box); const b = box.firstChild; let over = false;
    const end = () => { if (over) return; over = true; box.remove(); done(); };
    const out = () => { b.className = 'sm-boot is-out'; setTimeout(end, 600); };
    const t = setTimeout(() => { b.classList.add('is-wave'); b.querySelector('.sm-boot-mark').lastChild.addEventListener('animationend', out, { once: true }); }, 900);
    // A click or a key goes straight in.
    const skip = () => { clearTimeout(t); end(); };
    box.addEventListener('pointerdown', skip, { signal }); addEventListener('keydown', skip, { signal, once: true }); signal.addEventListener('abort', skip, { once: true });
  });
}

/* ---------- the wordmark ---------- */

// One wordmark for the whole visit: the menu's own module gives its letters their fidgets.
let word = null;
async function letters(root) {
  const slot = root.querySelector('.title'); if (!slot || slot === word) return;
  if (!word) { word = slot; word.id = 'title'; await gsapIn(); if (window.gsap) await import('../../shared/menu/wordmark.js'); return; }
  word.className = slot.className; slot.replaceWith(word);
}
const script = (src) => new Promise((ok, no) => { const s = Object.assign(document.createElement('script'), { src, onload: ok, onerror: no }); document.head.append(s); });
let gsapReady = null;
export const gsapIn = () => gsapReady ??= (async () => { const at = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/'; if (!window.gsap) await script(`${at}gsap.min.js`); if (!window.MorphSVGPlugin) await script(`${at}MorphSVGPlugin.min.js`); window.gsap.registerPlugin(window.MorphSVGPlugin); window.gsap.ticker.fps(30); })().catch(() => {});

/* ---------- the engine ---------- */

export function animate(root, page, signal) {
  letters(root);
  if (calm()) return;
  const icons = new Map(), seen = new WeakSet(); let hover = null, idle = 0, due = 0, film = null, stopped = false;
  const wantIcons = () => {
    const want = new Set();
    for (const img of root.querySelectorAll(`${HELD} img, img${HELD}`)) if (idOf(img, ICON) && img.offsetWidth) want.add(img);
    if (hover?.isConnected && hover.offsetWidth) want.add(hover);
    return want;
  };
  // The picture in hand: the one marked data-movie, or the largest still on view.
  const wantFilm = () => {
    let best = null, area = 180 * 180;
    for (const img of root.querySelectorAll('img')) {
      if (!idOf(img, STILL)) continue;
      const r = img.getBoundingClientRect(), a = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * (img.closest(`[data-movie], ${HELD}`) ? 4 : 1);
      if (a > area) { best = img; area = a; }
    }
    return best;
  };
  const scan = () => {
    due = 0; if (stopped) return;
    const want = asleep ? new Set() : wantIcons();
    for (const [img, it] of icons) if (!want.has(img)) { icons.delete(img); it.gone = true; if (it.svg) { it.api.leave(); lift(it.svg); } }
    for (const img of want) if (!icons.has(img)) {
      const it = {}; icons.set(img, it);
      // A quick pass over a toy mounts nothing.
      setTimeout(async () => { if (it.gone) return; const got = await iconFor(idOf(img, ICON)); if (it.gone || !got || !img.isConnected || got.svg.isConnected) return; Object.assign(it, got); follow(it.svg, img); it.api.enter(it.p ? it.api.local(it.p) : null); }, 90);
    }
    const img = wantFilm();
    if (img && tvOver()) {
      film = img; const s = getComputedStyle(img), [x, y] = s.objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      over.show(idOf(img, STILL), img.offsetWidth, img.offsetHeight, { x, y }).then(() => { if (!stopped && film === img && img.isConnected) follow(over.canvas, img); });
    } else if (film) { film = null; lift(over.canvas); over.stop(); }
    // New toys on the page come in by the deal.
    const fresh = [...root.querySelectorAll('[data-id]')].filter((el) => !seen.has(el) && !el.closest('.ly-text, .ly-also') && el.querySelector(':scope > img') && !el.closest('[data-no-deal]'));
    fresh.forEach((el) => seen.add(el)); if (page === 'menu') deal(fresh.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }));
  };
  const soon = () => { due ||= setTimeout(scan, 34); };
  new MutationObserver((list) => { if (list.some((m) => m.type === 'attributes' ? !m.target.classList.contains('ly-live') : [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && !n.matches?.('.ly-live, .ly-film')))) soon(); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-current', 'src'] });
  // While something is live, it follows its picture at the menu's 30 fps.
  const sync = () => { if (stopped) return; for (const [img, it] of icons) if (it.svg && img.isConnected) follow(it.svg, img); if (film?.isConnected && over.canvas.isConnected) follow(over.canvas, film); };
  gsapIn().then(() => { if (!stopped) window.gsap?.ticker.add(beat); });
  const beat = () => sync();
  const rest = () => { asleep = true; over?.sleep(true); own?.sleep(true); scan(); window.gsap?.ticker.sleep?.(); };
  const awake = () => { clearTimeout(idle); idle = setTimeout(rest, IDLE); if (asleep) { asleep = false; over?.sleep(false); own?.sleep(false); window.gsap?.ticker.wake?.(); soon(); } };
  for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart']) addEventListener(n, awake, { signal, passive: true, capture: true });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const box = e.target.closest?.('[data-id], a'), img = e.target.matches?.('img') ? e.target : box && [...box.querySelectorAll('img')].find((i) => idOf(i, ICON)), next = img && idOf(img, ICON) ? img : null;
    if (next !== hover) { hover = next; soon(); }
    for (const it of icons.values()) { it.p = e; if (it.svg) it.api.move(it.api.local(e)); }
  }, { signal });
  addEventListener('scroll', soon, { signal, passive: true });
  signal.addEventListener('abort', () => { stopped = true; clearTimeout(idle); clearTimeout(due); window.gsap?.ticker.remove(beat); for (const it of icons.values()) { it.gone = true; if (it.svg) { it.api.leave(); lift(it.svg); } } if (over) { lift(over.canvas); over.stop(); } }, { once: true });
  asleep = false; awake(); scan();
}
