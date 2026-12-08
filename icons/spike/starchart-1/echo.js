// Icon candidate: Star Chart, Echo. V838 Monocerotis: one flash of a red star lights the dust round it, shell by shell.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R0 = 8, R1 = 60;
const f = n => +n.toFixed(2);
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The dust: lumps at fixed places, laid in loose swirls round the star.
const DUST = Array.from({ length: 52 }, (_, i) => {
  const r = R0 + 4 + (R1 - R0 - 4) * Math.sqrt(hash(i)), t = hash(i + 100) * 2 * Math.PI + r * 0.035;
  return [f(C[0] + Math.cos(t) * r), f(C[1] + Math.sin(t) * r * 0.9), f(r), f(8 + 7 * hash(i + 200)), f(5 + 4 * hash(i + 300)), f(t * 180 / Math.PI + 90), r < 24 ? 0 : r < 42 ? 1 : 2];
});
const TINTS = ['oklch(0.92 0.05 220)', 'oklch(0.75 0.1 195)', 'oklch(0.66 0.14 45)'];

export const markup = `<defs>
  <radialGradient id="sc7e-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.36 0.05 40); stop-opacity: 0.35"/><stop offset="0.6" style="stop-color: oklch(0.24 0.04 250); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 250); stop-opacity: 0"/></radialGradient>
  ${TINTS.map((c, i) => `<radialGradient id="sc7e-d${i}"><stop offset="0" style="stop-color: ${c}; stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: ${c}; stop-opacity: 0.35"/><stop offset="1" style="stop-color: ${c}; stop-opacity: 0"/></radialGradient>`).join('')}
  <radialGradient id="sc7e-shell"><stop offset="0.6" style="stop-color: oklch(0.8 0.08 200); stop-opacity: 0"/><stop offset="0.8" style="stop-color: oklch(0.85 0.08 200); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.7 0.1 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7e-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.8 0.15 35); stop-opacity: 0.9"/><stop offset="0.6" style="stop-color: oklch(0.6 0.18 28); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.5 0.16 25); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="64" cy="64" r="64" fill="url(#sc7e-haze)"/>
<circle class="shell" cx="64" cy="64" fill="url(#sc7e-shell)"/>
<g class="dust">${DUST.map(([x, y, , rx, ry, a, k], i) => `<ellipse class="du" data-i="${i}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="url(#sc7e-d${k})"/>`).join('')}</g>
<circle class="glow" cx="64" cy="64" r="13" fill="url(#sc7e-star)"/>
<circle cx="64" cy="64" r="2.6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dust = svg.querySelector('.dust'), shell = svg.querySelector('.shell'), lumps = [...svg.querySelectorAll('.du')], glow = svg.querySelector('.glow');
  // u: how far out the flash has run, 0 to 1. a: the swirl's turn. b: the light.
  const REST = { u: 0.42, a: 0, b: 0 };
  const st = { ...REST };
  const paint = () => {
    // The flash lights the dust it reaches now; it fades in at the star and out at the edge.
    const R = R0 + (R1 - R0) * st.u, amp = Math.sin(Math.PI * st.u);
    lumps.forEach(e => {
      const r = DUST[+e.dataset.i][2], d = (r - R) / 9;
      e.setAttribute('opacity', f(0.16 + 0.84 * amp * Math.exp(-d * d)));
    });
    shell.setAttribute('r', f(R * 1.25)); shell.setAttribute('opacity', f(amp));
    dust.setAttribute('transform', `rotate(${f(st.a)} 64 64)`);
    glow.setAttribute('r', f(13 + 5 * st.b * (1 - st.u)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the swirl a little.
  const aim = p => p && tw({ a: clamp((p[0] - C[0]) * 0.2, -10, 10) }, 2.6, 'power2.inOut');
  let flash = null;
  return {
    enter(p) {
      tw({ b: 1 }, 1.6, 'power1.inOut');
      // Each loop is a new flash, running out through the dust.
      flash ??= gsap.fromTo(st, { u: 0 }, { u: 1, duration: 5, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flash?.kill(); flash = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
