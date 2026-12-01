// The icon kit: the helpers every menu icon draws with.
// GSAP is the cdnjs UMD 3.13.0 build on window; mount.js loads it when a page has none.
// Each icon module calls context(svg, id) and draws into that svg only.

export const NS = 'http://www.w3.org/2000/svg';
export const TAU = Math.PI * 2;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
export const d = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
export const ring = (n, r, rot = -Math.PI / 2, cx = 64, cy = 64) =>
  Array.from({ length: n }, (_, k) => [cx + r * Math.cos(rot + (k * TAU) / n), cy + r * Math.sin(rot + (k * TAU) / n)]);
export const polar = fn => Array.from({ length: 120 }, (_, k) => {
  const a = (k / 120) * TAU, r = fn(a);
  return [64 + r * Math.sin(a), 64 - r * Math.cos(a)];
});

// The kit for icons from the icon galleries: helpers, the light, a hook.
// Gradient stops take OKLCH by style, as in the galleries.
const makeKit = (gsap, $, toys) => {
  const f = n => +n.toFixed(2);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  const poly = pts => 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
  const stops = s => s.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('');
  const lg = (id, s, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops(s)}</linearGradient>`;
  const rg = (id, s, a = 'cx="0.5" cy="0.5" r="0.5"') => `<radialGradient id="${id}" ${a}>${stops(s)}</radialGradient>`;
  // A radial gradient in the art's own units.
  const rgU = (id, s, cx, cy, r) => rg(id, s, `gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"`);
  const blur = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
  // The menu's shared light: a rim and a soft top-left glint.
  const light = u => lg(`${u}rim`, [[0, '#fff', 0.62], [0.5, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"') + rg(`${u}lit`, [[0, '#fff', 0.38], [1, '#fff', 0]], 'cx="0.32" cy="0.26" r="0.7"');
  // A body: the gradient, then the lit glint, then a rim 2 wide.
  const body = (d, u, fill, extra = '') => `<path d="${d}" fill="url(#${u}${fill})"${extra}/><path d="${d}" fill="url(#${u}lit)"/><path d="${d}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
  // A tick that runs only while the icon moves.
  const clock = fn => {
    let on = false;
    const tick = () => fn(gsap.ticker.time);
    return { start() { if (!on) { on = true; gsap.ticker.add(tick); } }, stop() { if (on) { on = false; gsap.ticker.remove(tick); } } };
  };
  // A fixed hash: the same detail on every load.
  const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // One hook serves the main shelf and the Lab.
  // The Lab passes no pointer, so the tile maps the pointer here.
  // With no pointer, a demo path moves the icon.
  const hook = (id, c, demo) => {
    const tile = $(id), svg = tile.querySelector('svg');
    let live = false, tw = null;
    const calm = () => { tw?.kill(); tw = null; };
    const h = {
      enter(p) {
        live = true; c.enter(p);
        if (p || !demo) return;
        const o = { a: 0 };
        tw = gsap.to(o, { a: TAU, duration: demo.period, repeat: -1, ease: 'none', onUpdate: () => c.move(demo.at(o.a)) });
      },
      // The pointer takes over from the demo.
      move(p) { if (!p) return; calm(); c.move(p); },
      leave() { live = false; calm(); c.leave(); },
      play() { h.enter(null); return { kill() {} }; },
      rest() { h.leave(); },
    };
    toys[id] = h;
    if (!reduce) tile.addEventListener('pointermove', e => {
      if (!live || !tile.closest('.lab') || e.pointerType === 'touch') return;
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      h.move([v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height]);
    });
  };
  return { f, clamp, lerp, lerp2, poly, lg, rg, rgU, blur, light, body, clock, hash, hook };
};

// Everything one icon needs, scoped to its own svg.
// The host is the menu tile, or the svg's parent on another page.
// $(own id) gives the host, so host.querySelector('svg') finds the art.
// Other ids resolve inside the svg first, then in the document.
// $$ and $1 read '#<own id> ' at the start of a selector as the host.
export function context(svg, id) {
  const gsap = window.gsap;
  const host = svg.closest('.toy') ?? svg.parentElement;
  const own = new RegExp(`^#${id}(?=[\\s.>:\\[]|$)`);
  const $ = k => (k === id ? host : svg.querySelector(`#${CSS.escape(k)}`) ?? document.getElementById(k));
  const $$ = sel => host.querySelectorAll(sel.replace(own, ':scope'));
  const $1 = sel => host.querySelector(sel.replace(own, ':scope'));
  const toys = {};
  const loop = (o = {}) => gsap.timeline({ repeat: -1, ...o });
  // A hover loop that settles when the pointer leaves.
  const hoverLoop = (build, settle) => {
    let tl = null;
    return { enter() { if (!tl) tl = build(); }, move() {}, leave() { tl?.kill(); tl = null; settle(); } };
  };
  return { gsap, NS, TAU, reduce, el, d, ring, polar, $, $$, $1, toys, loop, hoverLoop, kit: makeKit(gsap, $, toys) };
}
