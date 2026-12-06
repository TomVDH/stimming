// Icon candidate: Star Chart, Spikes. One brilliant star, its light split into long spikes.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The spikes: angle, reach, base width. Three long lines through the star, one short cross line.
const SPIKES = [[90, 1, 1.4], [30, 1, 1.4], [150, 1, 1.4], [0, 0.42, 1]];
// One spike line: a long thin diamond through the star.
const spike = (a, L, w) => {
  const d = [Math.cos(a * DEG), Math.sin(a * DEG)], n = [-d[1], d[0]];
  const p = (u, v) => `${f(C[0] + d[0] * u + n[0] * v)} ${f(C[1] + d[1] * u + n[1] * v)}`;
  return `M${p(L, 0)}L${p(0, w)}L${p(-L, 0)}L${p(0, -w)}Z`;
};
// A fixed scatter in 0..1, so every draw shows the same far sky.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

export const markup = `<defs>
  <radialGradient id="sc6s-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0" style="stop-color: oklch(0.55 0.05 240); stop-opacity: 0.4"/><stop offset="0.45" style="stop-color: oklch(0.32 0.04 250); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6s-spike" class="sg" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="60"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.95 0.04 230); stop-opacity: 0.7"/><stop offset="0.6" style="stop-color: oklch(0.85 0.06 240); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.75 0.06 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6s-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.97 0.03 220); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.85 0.06 235); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.7 0.06 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6s-gal"><stop offset="0" style="stop-color: oklch(0.9 0.05 70); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.6 0.06 40); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#sc6s-haze)"/>
<!-- The far sky: faint stars and a few small galaxies, for depth. -->
${Array.from({ length: 22 }, (_, i) => `<circle cx="${f(6 + hash(i) * 116)}" cy="${f(6 + hash(i + 40) * 116)}" r="${f(0.3 + hash(i + 80) * 0.5)}" fill="oklch(0.92 0.03 230)" opacity="${f(0.2 + 0.4 * hash(i + 120))}"/>`).join('')}
<ellipse cx="100" cy="98" rx="3.4" ry="1.2" transform="rotate(-30 100 98)" fill="url(#sc6s-gal)" opacity="0.55"/>
<ellipse cx="24" cy="30" rx="2.4" ry="1" transform="rotate(20 24 30)" fill="url(#sc6s-gal)" opacity="0.4"/>
<!-- The spikes: each a wide faint band and a thin bright line. -->
<g class="spikes">${SPIKES.map((s, i) => `<path class="sp" data-i="${i}" data-w="3.2" fill="url(#sc6s-spike)" opacity="0.16"/><path class="sp" data-i="${i}" data-w="1" fill="url(#sc6s-spike)" opacity="0.85"/>`).join('')}</g>
<circle class="halo" cx="${C[0]}" cy="${C[1]}" r="30" fill="url(#sc6s-star)" opacity="0.35"/>
<circle class="glow" cx="${C[0]}" cy="${C[1]}" r="11" fill="url(#sc6s-star)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="2.6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sps = [...svg.querySelectorAll('.sp')], glow = svg.querySelector('.glow'), halo = svg.querySelector('.halo'), sg = svg.querySelector('.sg');
  // roll: the turn of the spikes. b: the star's light.
  const REST = { roll: 0, b: 0 };
  const st = { ...REST };
  const paint = () => {
    const L = 40 + 20 * st.b;
    sps.forEach(e => {
      const [a, k, w] = SPIKES[+e.dataset.i];
      e.setAttribute('d', spike(a + st.roll, L * k, w * +e.dataset.w));
    });
    sg.setAttribute('r', f(L));
    glow.setAttribute('r', f(11 + 5 * st.b));
    halo.setAttribute('opacity', f(0.35 + 0.3 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The spikes turn a little after the pointer, as the telescope rolls.
  const aim = p => p && tw({ roll: clamp((p[0] - C[0]) * 0.3, -16, 16) }, 2.6, 'power2.inOut');
  return {
    enter(p) { tw({ b: 1 }, 2.2, 'power1.inOut'); aim(p); },
    move: aim,
    leave() { tw({ ...REST }, 2.6, 'power2.inOut'); },
  };
}
