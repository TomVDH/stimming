// Icon candidate: Deep Field, Hoag. Hoag's Object: a gold core, a dark gap, and a ring of young blue stars all round.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], RR = 44;
const f = n => +n.toFixed(2);
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The ring's knots: angle, reach, size, pink or blue.
const KNOTS = Array.from({ length: 40 }, (_, i) => [f((i + 0.9 * hash(i)) / 40 * 360), f(RR + (hash(i + 30) - 0.5) * 13), f(3.5 + 5.5 * hash(i + 60)), hash(i + 90) > 0.8 ? 1 : 0]);

export const markup = `<defs>
  <radialGradient id="sc7h-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.4 0.06 240); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.16 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7h-band" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${RR + 14}"><stop offset="0.62" style="stop-color: oklch(0.6 0.1 245); stop-opacity: 0"/><stop offset="0.76" style="stop-color: oklch(0.72 0.11 240); stop-opacity: 0.45"/><stop offset="0.86" style="stop-color: oklch(0.65 0.11 245); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.5 0.1 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7h-k0"><stop offset="0" style="stop-color: oklch(0.92 0.06 230); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.75 0.1 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7h-k1"><stop offset="0" style="stop-color: oklch(0.85 0.12 350); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.7 0.14 350); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7h-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.93 0.08 85); stop-opacity: 0.95"/><stop offset="0.6" style="stop-color: oklch(0.8 0.1 70); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.7 0.08 60); stop-opacity: 0"/></radialGradient>
</defs>
<circle class="glow" cx="64" cy="64" r="64" fill="url(#sc7h-haze)" opacity="0.7"/>
<g class="gal">
  <circle r="${RR + 14}" fill="url(#sc7h-band)"/>
  <g class="ring">${KNOTS.map(([a, r, s, k]) => { const t = a * Math.PI / 180; return `<circle cx="${f(Math.cos(t) * r)}" cy="${f(Math.sin(t) * r)}" r="${s}" fill="url(#sc7h-k${k})"/>`; }).join('')}</g>
</g>
<circle class="core" cx="64" cy="64" r="20" fill="url(#sc7h-core)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gal = svg.querySelector('.gal'), ring = svg.querySelector('.ring'), core = svg.querySelector('.core'), glow = svg.querySelector('.glow');
  // run: the ring's turn, in turns. tip: our tilt off face-on. b: the light.
  const REST = { tip: 0.9, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    gal.setAttribute('transform', `translate(64 64) rotate(-30) scale(1 ${f(st.tip)}) rotate(30)`);
    ring.setAttribute('transform', `rotate(${f(360 * st.run)})`);
    core.setAttribute('r', f(20 + 4 * st.b));
    glow.setAttribute('opacity', f(0.7 + 0.3 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer high or low tips the ring off face-on.
  const aim = p => p && tw({ tip: clamp(0.9 - Math.abs(p[1] - C[1]) / 140, 0.55, 0.95) }, 2.6, 'power2.inOut');
  let turn = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      turn ??= gsap.to(st, { run: '+=1', duration: 40, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      turn?.kill(); turn = null;
      tw({ ...REST, run: st.run + 0.01 }, 2.6, 'power2.out');
    },
  };
}
