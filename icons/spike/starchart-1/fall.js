// Icon candidate: Star Chart, Fall. A red giant fails to explode; it falls in and a black hole is left.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const H = [64, 64], RS = 30, RH = 8;
const f = n => +n.toFixed(2);
// A fixed scatter in 0..1, so every draw shows the same stars.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
const STARS = Array.from({ length: 64 }, (_, i) => [-8 + hash(i) * 144, -8 + hash(i + 300) * 144, f(0.3 + hash(i + 600) ** 3 * 0.9), f(0.25 + 0.6 * hash(i + 900))]);

export const markup = `<defs>
  <radialGradient id="sc5k-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.75" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sc5k-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sc5k-x)"/></mask>
  <radialGradient id="sc5k-giant" cx="0.46" cy="0.44" r="0.56"><stop offset="0" style="stop-color: oklch(0.7 0.14 45)"/><stop offset="0.45" style="stop-color: oklch(0.5 0.15 33)"/><stop offset="0.8" style="stop-color: oklch(0.3 0.12 25)"/><stop offset="0.94" style="stop-color: oklch(0.22 0.09 22); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.28 0.1 22); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5k-halo"><stop offset="0.3" style="stop-color: oklch(0.5 0.14 30); stop-opacity: 0.55"/><stop offset="0.6" style="stop-color: oklch(0.38 0.1 28); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.3 0.08 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5k-ring"><stop offset="0.5" style="stop-color: oklch(0.9 0.06 60); stop-opacity: 0"/><stop offset="0.66" style="stop-color: oklch(0.95 0.05 70); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.7 0.08 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5k-puff"><stop offset="0.5" style="stop-color: oklch(0.7 0.12 40); stop-opacity: 0"/><stop offset="0.85" style="stop-color: oklch(0.75 0.12 45); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.6 0.1 35); stop-opacity: 0"/></radialGradient>
</defs>
<g mask="url(#sc5k-fade)">
  <g class="sky">${STARS.map(([, , r, o], i) => `<circle class="st" data-i="${i}" r="${r}" fill="oklch(0.95 0.03 230)" opacity="${o}"/>`).join('')}</g>
  <circle class="puff" cx="${H[0]}" cy="${H[1]}" r="40" fill="url(#sc5k-puff)" opacity="0"/>
</g>
<!-- The giant: dim, red and vast. -->
<circle class="halo" cx="${H[0]}" cy="${H[1]}" r="${RS * 2}" fill="url(#sc5k-halo)"/>
<circle class="giant" cx="${H[0]}" cy="${H[1]}" r="${RS}" fill="url(#sc5k-giant)"/>
<!-- What is left: a shadow with a thin bent ring of light. -->
<circle class="ring" cx="${H[0]}" cy="${H[1]}" r="${RH * 1.9}" fill="url(#sc5k-ring)" opacity="0"/>
<circle class="hole" cx="${H[0]}" cy="${H[1]}" r="0" fill="oklch(0.02 0.005 260)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stars = [...svg.querySelectorAll('.st')], giant = svg.querySelector('.giant'), halo = svg.querySelector('.halo');
  const ring = svg.querySelector('.ring'), hole = svg.querySelector('.hole'), puff = svg.querySelector('.puff');
  // dead: how far the star has fallen in. p: the faint last outburst. ox, oy: our sidestep. run: the drift, in loops.
  const REST = { dead: 0, p: 0, ox: 0, oy: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const d = st.dead, e = 14 * d, T = 2 * Math.PI * st.run;
    // Once the hole is left, the far stars drift slowly round behind it.
    const sx = st.ox + 3 * d * Math.sin(T), sy = st.oy + 3 * d * (Math.cos(T) - 1);
    // Starlight bends round the hole: each star is pushed out from it.
    stars.forEach(el => {
      const [x0, y0] = STARS[+el.dataset.i], x = x0 + sx - H[0], y = y0 + sy - H[1], r = Math.hypot(x, y) || 1, k = (r + e * e / r) / r;
      el.setAttribute('cx', f(H[0] + x * k)); el.setAttribute('cy', f(H[1] + y * k));
    });
    giant.setAttribute('r', f(RS * (1 - d) + 2 * d));
    giant.setAttribute('opacity', f(1 - d));
    halo.setAttribute('r', f(RS * 2 * (1 - 0.7 * d)));
    halo.setAttribute('opacity', f(1 - d));
    ring.setAttribute('opacity', f(d));
    hole.setAttribute('r', f(RH * d));
    puff.setAttribute('r', f(24 + 30 * st.p));
    puff.setAttribute('opacity', f(Math.sin(Math.PI * st.p) * 0.9));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The far stars slide a little behind the hole as we move.
  const aim = p => p && tw({ ox: clamp((H[0] - p[0]) * 0.08, -5, 5), oy: clamp((H[1] - p[1]) * 0.08, -5, 5) }, 2.6, 'power2.inOut');
  let fall = null, loop = null;
  return {
    enter(p) {
      fall?.kill();
      // The star falls in; a faint shell puffs off, and the dark is left.
      fall = gsap.timeline({ onUpdate: paint })
        .to(st, { dead: 1, duration: 3.2, ease: 'power2.in' })
        .fromTo(st, { p: 0 }, { p: 1, duration: 2.6, ease: 'power1.out' }, 2.6);
      loop ??= gsap.to(st, { run: '+=1', duration: 20, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      fall?.kill(); fall = null;
      loop?.kill(); loop = null;
      // A puff past its peak runs on out; it never flares twice.
      tw({ ...REST, p: st.p > 0.5 ? 1 : 0 }, 3, 'power2.inOut');
    },
  };
}
