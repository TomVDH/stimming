// Menu icon: Pencil sharpener, a yellow pencil in a metal block, with its curl.
// Hover turns the pencil; the curl drops and a new one grows.
// A moving pointer turns it faster.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 12 108 108' };

const f = n => +n.toFixed(2);
const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

// The curl leaves the blade here and winds round this centre.
const FROM = [50, 91], MID = [75, 96], TURNS = 1.7, STEPS = 48;
const R0 = Math.hypot(FROM[0] - MID[0], FROM[1] - MID[1]);
const A0 = Math.atan2(FROM[1] - MID[1], FROM[0] - MID[0]);
// The curl up to the grown part g; k pulls it in for the paint edge.
const curl = (g, k = 0) => {
  let d = '';
  const n = Math.max(2, Math.round(STEPS * g));
  for (let i = 0; i <= n; i++) {
    const t = (g * i) / n, a = A0 - t * TURNS * 2 * Math.PI, r = R0 * (1 - 0.62 * t) - k;
    d += `${i ? 'L' : 'M'}${f(MID[0] + r * Math.cos(a))} ${f(MID[1] + r * Math.sin(a))}`;
  }
  return d;
};
const ribbon = (cls, g) => `<g class="${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path class="wood" d="${curl(g)}" stroke="oklch(0.84 0.07 72)" stroke-width="10"/>
  <path class="paint" d="${curl(g, -4)}" stroke="oklch(0.82 0.16 85)" stroke-width="3.5"/>
</g>`;

// The pencil, in its own frame: it lies along x, into the block.
const WOOD = 'M-9 -6L14 -13Q19 -8.7 14 -4.3Q19 0 14 4.3Q19 8.7 14 13L-9 6Z';
const LACQUER = 'M14 -13L52 -13L52 13L14 13Q19 8.7 14 4.3Q19 0 14 -4.3Q19 -8.7 14 -13Z';
const FERRULE = 'M52 -13.5H61V13.5H52Z';
const RUBBER = 'M61 -13H66Q72 -13 72 -7V7Q72 13 66 13H61Z';
const BLOCK = 'M-38 -22H-10Q-6 -22 -6 -18V18Q-6 22 -10 22H-38Q-42 22 -42 18V-18Q-42 -22 -38 -22Z';

const part = (d, fill) => `<path d="${d}" fill="url(#shp-${fill})"/><path d="${d}" fill="url(#shp-lit)"/><path d="${d}" fill="none" stroke="url(#shp-rim)" stroke-width="2" stroke-linejoin="round"/>`;
const down = (id, a, b, c) => `<linearGradient id="shp-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: ${a}"/><stop offset="0.35" style="stop-color: ${b}"/><stop offset="1" style="stop-color: ${c}"/></linearGradient>`;
// The two corners between the faces of the pencil, at turn angle a.
const edges = a => [0, 1, 2, 3, 4, 5].map(i => a + (i * Math.PI) / 3).map(b => [13 * Math.sin(b), Math.cos(b)]);
const REST = 0.5;

export const markup = `<defs>
  <linearGradient id="shp-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="shp-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  ${down('yellow', 'oklch(0.86 0.15 90)', 'oklch(0.82 0.165 82)', 'oklch(0.62 0.13 68)')}
  ${down('wood', 'oklch(0.84 0.07 70)', 'oklch(0.9 0.055 78)', 'oklch(0.66 0.08 58)')}
  ${down('metal', 'oklch(0.8 0.012 90)', 'oklch(0.95 0.008 90)', 'oklch(0.52 0.016 80)')}
  ${down('brass', 'oklch(0.7 0.07 85)', 'oklch(0.9 0.08 90)', 'oklch(0.5 0.07 75)')}
  ${down('rubber', 'oklch(0.74 0.12 12)', 'oklch(0.78 0.11 14)', 'oklch(0.56 0.12 10)')}
  <filter id="shp-blur" x="-60%" y="-200%" width="220%" height="500%"><feGaussianBlur stdDeviation="2.8"/></filter>
</defs>
<ellipse cx="64" cy="118" rx="48" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#shp-blur)"/>
<g transform="translate(64 60) rotate(-35) translate(-15 0)">
  ${part(LACQUER, 'yellow')}
  <g stroke="oklch(0.56 0.12 68)" stroke-width="2.6" stroke-linecap="round">
    ${edges(REST).map(([y, c]) => `<path class="edge" d="M20 ${f(y)}H50" opacity="${c > 0.15 ? 0.75 : 0}"/>`).join('')}
  </g>
  ${part(WOOD, 'wood')}
  ${part(FERRULE, 'brass')}
  ${part(RUBBER, 'rubber')}
  ${part(BLOCK, 'metal')}
  <ellipse cx="-6.5" cy="0" rx="2.6" ry="9" fill="oklch(0.2 0.01 70)"/>
  <rect x="-37" y="-10" width="25" height="20" rx="3" fill="oklch(0.62 0.014 250)"/>
  <rect x="-37" y="7" width="25" height="3" fill="oklch(0.94 0.006 250)"/>
  <circle cx="-24.5" cy="-1.5" r="5.5" fill="oklch(0.88 0.008 250)"/>
  <path d="M-28 -5L-21 2" stroke="oklch(0.3 0.01 250)" stroke-width="2.4" stroke-linecap="round"/>
</g>
${ribbon('old', 0.02)}
${ribbon('new', 1)}`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'sharpener');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const edge = svg.querySelectorAll('.edge');
  const parts = cls => ({ g: svg.querySelector('.' + cls), wood: svg.querySelector(`.${cls} .wood`), paint: svg.querySelector(`.${cls} .paint`) });
  const now = parts('new'), old = parts('old');
  const st = { a: REST, grown: 1, fall: 1, boost: 0, live: false, on: false, last: 0, p: null };

  const lay = (c, g) => { c.wood.setAttribute('d', curl(g)); c.paint.setAttribute('d', curl(g, -4)); };
  const paint = () => {
    edges(st.a).forEach(([y, c], i) => {
      edge[i].setAttribute('d', `M20 ${f(y)}H50`);
      edge[i].setAttribute('opacity', c > 0.15 ? 0.75 : 0);
    });
    lay(now, st.grown);
    // The broken curl drops and fades.
    old.g.setAttribute('transform', `translate(${f(14 * st.fall)} ${f(34 * st.fall * st.fall)})`);
    old.g.setAttribute('opacity', f(1 - st.fall));
  };
  const breakOff = () => {
    lay(old, st.grown);
    st.fall = 0;
    st.grown = 0.04;
  };
  const tick = () => {
    const t = gsap.ticker.time, dt = Math.min(0.05, t - (st.last || t));
    st.last = t;
    const turn = st.live ? (2.4 + st.boost) * dt : 0;
    st.boost = ease(st.boost, 0, 3, dt);
    st.a += turn;
    st.fall = Math.min(1, st.fall + dt * 1.8);
    if (st.live) {
      st.grown += turn / 9;
      if (st.grown >= 1) { st.grown = 1; breakOff(); }
    } else {
      st.grown = ease(st.grown, 1, 5, dt);
    }
    paint();
    // The clock stops once the curl is whole again.
    if (!st.live && st.fall === 1 && st.grown > 0.995) {
      st.grown = 1;
      paint();
      gsap.ticker.remove(tick);
      st.on = false;
    }
  };
  paint();
  return {
    enter(p) {
      st.live = true;
      st.p = p;
      breakOff();
      if (st.on) return;
      st.on = true;
      st.last = 0;
      gsap.ticker.add(tick);
    },
    move(p) {
      if (p && st.p) st.boost = Math.min(8, st.boost + Math.hypot(p[0] - st.p[0], p[1] - st.p[1]) * 0.12);
      st.p = p;
    },
    leave() { st.live = false; },
  };
}
