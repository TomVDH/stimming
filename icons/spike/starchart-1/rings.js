// Icon candidate: Star Chart, Rings. J1407b: a vast ring system round a small world, crossing its star.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], TILT = -18;
const f = n => +n.toFixed(2);
// The ring bands: inner edge, outer edge, how thick. Gaps between them let the star through.
const BANDS = [[0.12, 0.4, 0.6], [0.48, 0.74, 0.7], [0.8, 0.97, 0.4]];
const stops = BANDS.map(([a, b, o]) => `<stop offset="${a}" style="stop-color: oklch(0.42 0.08 55); stop-opacity: 0"/><stop offset="${a + 0.06}" style="stop-color: oklch(0.42 0.08 55); stop-opacity: ${o}"/><stop offset="${b - 0.06}" style="stop-color: oklch(0.5 0.09 60); stop-opacity: ${o}"/><stop offset="${b}" style="stop-color: oklch(0.42 0.08 55); stop-opacity: 0"/>`).join('');

export const markup = `<defs>
  <radialGradient id="sc7j-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.5 0.08 70); stop-opacity: 0.4"/><stop offset="0.55" style="stop-color: oklch(0.28 0.04 60); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7j-glow"><stop offset="0.2" style="stop-color: oklch(0.95 0.06 85); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.82 0.11 70); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.65 0.1 55); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7j-star" cx="0.46" cy="0.44" r="0.56"><stop offset="0" style="stop-color: #fff"/><stop offset="0.5" style="stop-color: oklch(0.95 0.07 88)"/><stop offset="0.9" style="stop-color: oklch(0.8 0.12 70)"/><stop offset="1" style="stop-color: oklch(0.75 0.12 65); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7j-bands">${stops}</radialGradient>
</defs>
<circle cx="64" cy="64" r="64" fill="url(#sc7j-haze)"/>
<circle class="glow" cx="64" cy="64" r="40" fill="url(#sc7j-glow)"/>
<circle cx="64" cy="64" r="15" fill="url(#sc7j-star)"/>
<!-- The rings, far wider than the star; the world itself is a dark speck. -->
<g class="sys">
  <ellipse cx="0" cy="0" rx="58" ry="19" fill="url(#sc7j-bands)"/>
  <circle cx="0" cy="0" r="3.2" fill="oklch(0.12 0.02 50)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sys = svg.querySelector('.sys'), glow = svg.querySelector('.glow');
  // x: where the world stands against the star. b: the light. run: the drift, in loops.
  const REST = { x: 34, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The rings drift along their own plane, scaled by the light.
    const x = st.x + 4 * st.b * Math.sin(2 * Math.PI * st.run);
    const y = C[1] + x * Math.tan(TILT * Math.PI / 180);
    sys.setAttribute('transform', `translate(${f(C[0] + x)} ${f(y)}) rotate(${TILT})`);
    glow.setAttribute('r', f(40 + 8 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer slides the rings across the face of the star.
  const aim = p => p && tw({ x: clamp((p[0] - C[0]) * 0.6, -30, 30) }, 3, 'power2.inOut');
  let drift = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      drift ??= gsap.to(st, { run: '+=1', duration: 24, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      drift?.kill(); drift = null;
      tw({ ...REST }, 3, 'power2.inOut');
    },
  };
}
