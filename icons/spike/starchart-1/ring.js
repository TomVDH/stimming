// Icon candidate: Star Chart, Ring. The Ring Nebula: a dying star's shell, seen end on as a glowing ring.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], RX = 40, RY = 31;
const f = n => +n.toFixed(2);
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Knots in the ring: angle, reach, size, light.
const KNOTS = Array.from({ length: 14 }, (_, i) => [f((i + 0.6 * hash(i)) / 14 * 360), f(0.86 + 0.14 * hash(i + 40)), f(7 + 6 * hash(i + 80)), f(0.35 + 0.4 * hash(i + 120))]);

export const markup = `<defs>
  <radialGradient id="sc7r-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.4 0.06 200); stop-opacity: 0.35"/><stop offset="0.6" style="stop-color: oklch(0.26 0.04 230); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7r-ring"><stop offset="0" style="stop-color: oklch(0.55 0.1 220); stop-opacity: 0.3"/><stop offset="0.42" style="stop-color: oklch(0.7 0.11 190); stop-opacity: 0.55"/><stop offset="0.62" style="stop-color: oklch(0.86 0.13 110); stop-opacity: 0.95"/><stop offset="0.78" style="stop-color: oklch(0.72 0.16 45); stop-opacity: 0.85"/><stop offset="0.9" style="stop-color: oklch(0.55 0.17 25); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.45 0.14 20); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7r-knot"><stop offset="0" style="stop-color: oklch(0.88 0.12 90); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.7 0.15 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7r-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.05 225); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 235); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="64" cy="64" r="64" fill="url(#sc7r-haze)"/>
<g class="neb">
  <ellipse class="ring" cx="64" cy="64" rx="${RX}" ry="${RY}" fill="url(#sc7r-ring)"/>
  <g class="knots">${KNOTS.map(([a, k, r, o]) => { const t = a * Math.PI / 180; return `<circle cx="${f(64 + Math.cos(t) * RX * 0.66 * k)}" cy="${f(64 + Math.sin(t) * RY * 0.66 * k)}" r="${r}" fill="url(#sc7r-knot)" opacity="${o}"/>`; }).join('')}</g>
</g>
<circle class="glow" cx="64" cy="64" r="5" fill="url(#sc7r-core)" opacity="0.6"/>
<circle class="dwarf" cx="64" cy="64" r="1.4" fill="#fff" opacity="0.7"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), neb = q('.neb'), glow = q('.glow'), dwarf = q('.dwarf');
  const knots = [...q('.knots').children];
  // b: the light. a: the ring's turn. s: its squash as we look along the barrel. run: the boil, in loops.
  const REST = { b: 0, a: -12, s: 1 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const k = 1 + 0.07 * st.b;
    neb.setAttribute('transform', `rotate(${f(st.a)} 64 64) translate(64 64) scale(${f(k)} ${f(k * st.s)}) translate(-64 -64)`);
    neb.setAttribute('opacity', f(0.85 + 0.15 * st.b));
    glow.setAttribute('r', f(5 + 5 * st.b)); glow.setAttribute('opacity', f(0.6 + 0.4 * st.b));
    dwarf.setAttribute('opacity', f(0.7 + 0.3 * st.b));
    // Each gas knot boils on its own beat, scaled by the light.
    const T = 2 * Math.PI * st.run;
    knots.forEach((e, i) => {
      const [, , r, o] = KNOTS[i], w = st.b * Math.sin(T * (1 + i % 2) + i * 2.3);
      e.setAttribute('r', f(r * (1 + 0.08 * w))); e.setAttribute('opacity', f(o * (1 + 0.3 * w)));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the ring and tips it a little off end on.
  const aim = p => p && tw({ a: clamp(-12 + (p[0] - C[0]) * 0.3, -30, 6), s: clamp(1 - Math.abs(p[1] - C[1]) / 220, 0.75, 1) }, 2.6, 'power2.inOut');
  let boil = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.4, 'power1.inOut');
      boil ??= gsap.to(st, { run: '+=1', duration: 12, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      boil?.kill(); boil = null;
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  };
}
