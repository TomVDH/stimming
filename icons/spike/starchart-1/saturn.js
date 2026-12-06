// Icon candidate: Planetarium, Saturn. The banded gold world in its broad rings.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 25, RX = 58, TILT = -16;
const f = n => +n.toFixed(2);
// The rings, inside to out: offset, light. The dim gap is the Cassini Division.
const RING = [[0.5, 0], [0.56, 0], [0.6, 0.3], [0.64, 0.85], [0.78, 0.95], [0.81, 0.2], [0.84, 0.2], [0.87, 0.75], [0.95, 0.6], [0.99, 0]];
// The bands on the world, top to bottom.
const BANDS = [[0, 'oklch(0.72 0.07 75)'], [0.2, 'oklch(0.86 0.08 85)'], [0.32, 'oklch(0.76 0.09 70)'], [0.42, 'oklch(0.9 0.07 88)'], [0.55, 'oklch(0.8 0.1 72)'], [0.66, 'oklch(0.88 0.08 85)'], [0.8, 'oklch(0.74 0.09 68)'], [1, 'oklch(0.68 0.07 70)']];

export const markup = `<defs>
  <radialGradient id="sc7s-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.42 0.06 80); stop-opacity: 0.35"/><stop offset="0.6" style="stop-color: oklch(0.26 0.03 250); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7s-ring">${RING.map(([o, a]) => `<stop offset="${o}" style="stop-color: oklch(0.88 0.06 85); stop-opacity: ${a}"/>`).join('')}</radialGradient>
  <linearGradient id="sc7s-bands" x1="0" y1="0" x2="0" y2="1">${BANDS.map(([o, c]) => `<stop offset="${o}" style="stop-color: ${c}"/>`).join('')}</linearGradient>
  <radialGradient id="sc7s-shade" class="shade" cx="0.36" cy="0.34" r="0.75"><stop offset="0.35" style="stop-color: #000; stop-opacity: 0"/><stop offset="0.8" style="stop-color: oklch(0.12 0.02 60); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.08 0.01 60); stop-opacity: 0.9"/></radialGradient>
  <radialGradient id="sc7s-glow"><stop offset="0.45" style="stop-color: oklch(0.85 0.08 80); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.7 0.08 70); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc7s-back" clipPathUnits="userSpaceOnUse"><rect x="-70" y="-40" width="140" height="40"/></clipPath>
  <clipPath id="sc7s-front" clipPathUnits="userSpaceOnUse"><rect x="-70" y="0" width="140" height="40"/></clipPath>
</defs>
<circle cx="64" cy="64" r="64" fill="url(#sc7s-haze)"/>
<circle class="glow" cx="64" cy="64" r="${R * 1.7}" fill="url(#sc7s-glow)" opacity="0.5"/>
<g transform="translate(64 64) rotate(${TILT})">
  <ellipse class="rg" rx="${RX}" fill="url(#sc7s-ring)" clip-path="url(#sc7s-back)"/>
  <!-- The world's shadow falls across the rings behind it. -->
  <ellipse class="shadow" cx="${R * 0.7}" rx="${R * 0.9}" fill="oklch(0.08 0.01 60)" opacity="0.7" clip-path="url(#sc7s-back)"/>
  <circle r="${R}" fill="url(#sc7s-bands)"/>
  <circle r="${R}" fill="url(#sc7s-shade)"/>
  <ellipse class="rg" rx="${RX}" fill="url(#sc7s-ring)" clip-path="url(#sc7s-front)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgs = [...svg.querySelectorAll('.rg')], shadow = svg.querySelector('.shadow'), glow = svg.querySelector('.glow');
  // open: how far the rings open toward us, in degrees. b: the light. run: the nod, in loops.
  const REST = { open: 15, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The rings nod open and shut, scaled by the light.
    const open = st.open + 2 * st.b * Math.sin(2 * Math.PI * st.run);
    const ry = RX * Math.sin(open * Math.PI / 180);
    rgs.forEach(e => e.setAttribute('ry', f(ry)));
    shadow.setAttribute('ry', f(ry * 0.55)); shadow.setAttribute('cy', f(-ry * 0.25));
    glow.setAttribute('opacity', f(0.5 + 0.5 * st.b));
    rgs.forEach(e => e.setAttribute('opacity', f(0.85 + 0.15 * st.b)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer high or low opens the rings or closes them edge on.
  const aim = p => p && tw({ open: clamp(15 + (C[1] - p[1]) * 0.25, 4, 27) }, 2.6, 'power2.inOut');
  let nod = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      nod ??= gsap.to(st, { run: '+=1', duration: 20, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      nod?.kill(); nod = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
