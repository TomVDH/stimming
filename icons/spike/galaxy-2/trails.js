// Icon candidate: Galaxy, Trails. Stars on long-exposure orbits round one heavy well.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 26 110 76' };

const C = [64, 64], M = 18;
const f = n => +n.toFixed(2);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
// Orbits: radius, head angle, turns per loop, colour. Inner orbits run faster.
const ORBITS = [[16, 0.4, 4, 'a'], [24, 2.6, 3, 'a'], [32, 4.4, 2, 'b'], [41, 1.3, 2, 'b'], [50, 3.5, 1, 'c'], [58, 5.6, 1, 'c']];

export const markup = `<defs>
  <radialGradient id="gx2t-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.45 0.09 290); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.3 0.06 270); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2t-a"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.82 0.14 305); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.7 0.16 305); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2t-b"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.85 0.1 255); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.72 0.12 255); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2t-c"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.88 0.11 200); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.78 0.12 200); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2t-well"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.92 0.08 230); stop-opacity: 0.9"/><stop offset="0.55" style="stop-color: oklch(0.7 0.15 295); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.55 0.15 300); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse cx="64" cy="64" rx="64" ry="46" fill="url(#gx2t-haze)"/>
<g>${ORBITS.map(([, , , c], j) => Array.from({ length: M }, (_, m) => `<circle class="dt" data-j="${j}" data-m="${m}" fill="url(#gx2t-${c})"/>`).join('')).join('')}</g>
<circle class="wg" cx="64" cy="64" r="22" fill="url(#gx2t-well)"/>
<circle cx="64" cy="64" r="6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'galaxy');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dots = [...svg.querySelectorAll('.dt')], wg = svg.querySelector('.wg');
  // tilt: how open the orbit plane is. roll: its turn. b: the light, which lengthens the trails.
  const REST = { tilt: 0.5, roll: -16, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const cr = Math.cos(st.roll * DEG), sr = Math.sin(st.roll * DEG), L = 1.7 + 0.9 * st.b;
    dots.forEach(e => {
      const j = +e.dataset.j, m = +e.dataset.m, [r, a0, k] = ORBITS[j];
      // Each trail runs back from its head along the orbit.
      const a = a0 + TAU * k * st.run - m * L / M, x = r * Math.cos(a), y = r * Math.sin(a) * st.tilt, w = 1 - m / M;
      e.setAttribute('cx', f(C[0] + x * cr - y * sr)); e.setAttribute('cy', f(C[1] + x * sr + y * cr));
      e.setAttribute('r', f(1.2 + 3 * w));
      // The far side of each orbit, behind the well, is dimmer.
      e.setAttribute('opacity', f(Math.pow(w, 1.3) * (0.6 + 0.4 * (0.5 + 0.5 * Math.sin(a)))));
    });
    wg.setAttribute('r', f(22 + 5 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer high or low opens the plane; left or right rolls it.
  const aim = p => p && tw({ tilt: clamp(0.5 + (C[1] - p[1]) * 0.006, 0.3, 0.75), roll: clamp(-16 + (p[0] - C[0]) * 0.2, -28, -4) }, 2.6, 'power2.inOut');
  let loop = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.4, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 30, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
      tw({ run: st.run + 0.01 }, 2.6);
    },
  };
}
