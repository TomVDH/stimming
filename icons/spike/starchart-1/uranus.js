// Icon candidate: Planetarium, Uranus. The pale world on its side: its pole faces us, its faint rings stand upright.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 30, RX = 54, P = [-4, -3];
const f = n => +n.toFixed(2);
const TAU = 2 * Math.PI;
// Pale storms round the pole: reach from the pole, start turn, size.
const STORMS = [[10, 0, 9], [17, 0.3, 7], [22, 0.62, 8], [13, 0.8, 6]];

export const markup = `<defs>
  <radialGradient id="sc7u-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.4" style="stop-color: oklch(0.55 0.07 200); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.2 0.02 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7u-ring"><stop offset="0.66" style="stop-color: oklch(0.8 0.04 210); stop-opacity: 0"/><stop offset="0.74" style="stop-color: oklch(0.82 0.04 210); stop-opacity: 0.4"/><stop offset="0.8" style="stop-color: oklch(0.8 0.04 210); stop-opacity: 0.08"/><stop offset="0.88" style="stop-color: oklch(0.85 0.04 205); stop-opacity: 0.55"/><stop offset="0.96" style="stop-color: oklch(0.8 0.04 210); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7u-disc" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.9 0.06 195)"/><stop offset="0.6" style="stop-color: oklch(0.78 0.08 200)"/><stop offset="0.9" style="stop-color: oklch(0.5 0.08 215)"/><stop offset="1" style="stop-color: oklch(0.32 0.06 230)"/></radialGradient>
  <radialGradient id="sc7u-storm"><stop offset="0" style="stop-color: oklch(0.96 0.04 190); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.96 0.04 190); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc7u-clip"><circle cx="64" cy="64" r="${R}"/></clipPath>
  <clipPath id="sc7u-back" clipPathUnits="userSpaceOnUse"><rect x="-70" y="-70" width="140" height="70"/></clipPath>
  <clipPath id="sc7u-front" clipPathUnits="userSpaceOnUse"><rect x="-70" y="0" width="140" height="70"/></clipPath>
</defs>
<circle class="glow" cx="64" cy="64" r="64" fill="url(#sc7u-haze)" opacity="0.7"/>
<g class="rings" transform="translate(64 64)">
  <ellipse class="rg" rx="${RX}" ry="26" fill="url(#sc7u-ring)" clip-path="url(#sc7u-back)"/>
</g>
<circle cx="64" cy="64" r="${R}" fill="url(#sc7u-disc)"/>
<g clip-path="url(#sc7u-clip)">${STORMS.map((s, i) => `<ellipse class="sm" data-i="${i}" rx="${s[2]}" ry="${f(s[2] * 0.6)}" fill="url(#sc7u-storm)"/>`).join('')}</g>
<g class="rings" transform="translate(64 64)">
  <ellipse class="rg" rx="${RX}" ry="26" fill="url(#sc7u-ring)" clip-path="url(#sc7u-front)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rings = [...svg.querySelectorAll('.rings')], storms = [...svg.querySelectorAll('.sm')], glow = svg.querySelector('.glow');
  // a: the rings' lean. run: the spin round the pole, in turns. b: the light.
  const REST = { a: -72, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    rings.forEach(e => e.setAttribute('transform', `translate(64 64) rotate(${f(st.a)})`));
    // The world turns round the pole that faces us.
    storms.forEach(e => {
      const [r, t0] = STORMS[+e.dataset.i], t = TAU * (t0 + st.run);
      e.setAttribute('transform', `translate(${f(C[0] + P[0] + r * Math.cos(t))} ${f(C[1] + P[1] + r * Math.sin(t))}) rotate(${f(t * 180 / Math.PI + 90)})`);
    });
    glow.setAttribute('opacity', f(0.7 + 0.3 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leans the rings a little either way.
  const aim = p => p && tw({ a: clamp(-72 + (p[0] - C[0]) * 0.25, -86, -58) }, 2.6, 'power2.inOut');
  let spin = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      spin ??= gsap.to(st, { run: '+=1', duration: 10, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      spin?.kill(); spin = null;
      tw({ ...REST, run: st.run + 0.03 }, 2.6, 'power2.out');
    },
  };
}
