// Menu icon: Star Chart. One brilliant star, its light split into long spikes.
// The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The spikes: angle, reach, base width. Three long lines through the star, one short cross line.
const SPIKES = [[90, 1, 4.4], [30, 1, 4.4], [150, 1, 4.4], [0, 0.5, 3.2]];
// One spike line: a long thin diamond through the star.
const spike = (a, L, w) => {
  const d = [Math.cos(a * DEG), Math.sin(a * DEG)], n = [-d[1], d[0]];
  const p = (u, v) => `${f(C[0] + d[0] * u + n[0] * v)} ${f(C[1] + d[1] * u + n[1] * v)}`;
  return `M${p(L, 0)}L${p(0, w)}L${p(-L, 0)}L${p(0, -w)}Z`;
};
export const markup = `<defs>
  <radialGradient id="starchart-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0" style="stop-color: oklch(0.55 0.05 240); stop-opacity: 0.4"/><stop offset="0.45" style="stop-color: oklch(0.32 0.04 250); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="starchart-spike" class="sg" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="60"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.04 230); stop-opacity: 0.85"/><stop offset="0.7" style="stop-color: oklch(0.85 0.06 240); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.75 0.06 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="starchart-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.03 220); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.85 0.06 235); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.7 0.06 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="starchart-gal"><stop offset="0" style="stop-color: oklch(0.9 0.05 70); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.6 0.06 40); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#starchart-haze)"/>
<!-- The spikes: each a wide faint band and a thin bright line. -->
<g class="spikes">${SPIKES.map((s, i) => `<path class="sp" data-i="${i}" data-w="2.6" fill="url(#starchart-spike)" opacity="0.22"/><path class="sp" data-i="${i}" data-w="0.8" fill="url(#starchart-spike)" opacity="0.95"/>`).join('')}</g>
<circle class="halo" cx="${C[0]}" cy="${C[1]}" r="52" fill="url(#starchart-star)" opacity="0.5"/>
<circle class="glow" cx="${C[0]}" cy="${C[1]}" r="30" fill="url(#starchart-star)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="7" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce, toys } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sps = [...svg.querySelectorAll('.sp')], glow = svg.querySelector('.glow'), halo = svg.querySelector('.halo'), sg = svg.querySelector('.sg');
  // roll: the turn of the spikes. b: the star's light. run: the shimmer, in loops.
  const REST = { roll: 0, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const L = 56 + 8 * st.b, T = 2 * Math.PI * st.run;
    // Each spike shimmers on its own beat; the shimmer scales with the light.
    sps.forEach(e => {
      const i = +e.dataset.i, [a, k, w] = SPIKES[i], s = 1 + 0.14 * st.b * Math.sin(T * (i + 2) + i * 1.7);
      e.setAttribute('d', spike(a + st.roll, L * k * s, w * +e.dataset.w));
    });
    sg.setAttribute('r', f(L));
    glow.setAttribute('r', f(30 + 6 * st.b * (1 + 0.15 * Math.sin(T * 3))));
    halo.setAttribute('opacity', f(0.5 + 0.3 * st.b));
  };
  paint();
  if (reduce) return (toys.starchart = { enter() {}, move() {}, leave() {} });
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The spikes turn a little after the pointer, as the telescope rolls.
  const aim = p => p && tw({ roll: clamp((p[0] - C[0]) * 0.3, -16, 16) }, 2.6, 'power2.inOut');
  let shimmer = null;
  return (toys.starchart = {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      // Whole beats per loop, so each loop joins the next.
      shimmer ??= gsap.to(st, { run: '+=1', duration: 6, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      shimmer?.kill(); shimmer = null;
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  });
}
