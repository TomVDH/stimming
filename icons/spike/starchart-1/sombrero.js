// Icon candidate: Deep Field, Sombrero. A bright bulge in a nearly edge-on disc, crossed by a dark lane of dust.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], RX = 58, TILT = -9;
const f = n => +n.toFixed(2);

export const markup = `<defs>
  <radialGradient id="sc7b-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.5 0.06 70); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.16 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7b-bulge"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.95 0.05 85); stop-opacity: 0.95"/><stop offset="0.5" style="stop-color: oklch(0.84 0.08 75); stop-opacity: 0.8"/><stop offset="0.78" style="stop-color: oklch(0.7 0.08 65); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.55 0.06 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7b-disc"><stop offset="0.3" style="stop-color: oklch(0.85 0.06 80); stop-opacity: 0.5"/><stop offset="0.75" style="stop-color: oklch(0.8 0.07 75); stop-opacity: 0.45"/><stop offset="0.88" style="stop-color: oklch(0.88 0.05 80); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.75 0.06 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7b-dust"><stop offset="0.55" style="stop-color: oklch(0.12 0.03 40); stop-opacity: 0"/><stop offset="0.7" style="stop-color: oklch(0.14 0.03 40); stop-opacity: 0.9"/><stop offset="0.86" style="stop-color: oklch(0.16 0.03 45); stop-opacity: 0.85"/><stop offset="0.93" style="stop-color: oklch(0.85 0.05 80); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.7 0.05 70); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc7b-back" clipPathUnits="userSpaceOnUse"><rect x="-70" y="-40" width="140" height="40"/></clipPath>
  <clipPath id="sc7b-front" clipPathUnits="userSpaceOnUse"><rect x="-70" y="0" width="140" height="40"/></clipPath>
</defs>
<circle class="glow" cx="64" cy="64" r="64" fill="url(#sc7b-haze)" opacity="0.7"/>
<g class="gal" transform="translate(64 64) rotate(${TILT})">
  <ellipse class="dk" rx="${RX}" fill="url(#sc7b-disc)" clip-path="url(#sc7b-back)"/>
  <ellipse class="bulge" rx="40" ry="30" fill="url(#sc7b-bulge)"/>
  <ellipse class="dk" rx="${RX}" fill="url(#sc7b-disc)" clip-path="url(#sc7b-front)" opacity="0.6"/>
  <ellipse class="ln" rx="${RX - 2}" fill="url(#sc7b-dust)" clip-path="url(#sc7b-front)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gal = svg.querySelector('.gal'), disc = [...svg.querySelectorAll('.dk')], lane = svg.querySelector('.ln'), bulge = svg.querySelector('.bulge'), glow = svg.querySelector('.glow');
  // open: how far the disc opens toward us, in degrees. b: the light.
  const REST = { open: 9, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // A slow sway while hovered; it scales with the light.
    gal.setAttribute('transform', `translate(64 64) rotate(${f(TILT + 4 * Math.sin(2 * Math.PI * st.run) * st.b)})`);
    const ry = RX * Math.sin(st.open * Math.PI / 180);
    disc.forEach(e => e.setAttribute('ry', f(ry)));
    lane.setAttribute('ry', f(ry * 0.95));
    bulge.setAttribute('rx', f(40 + 6 * st.b)); bulge.setAttribute('ry', f(30 + 5 * st.b));
    glow.setAttribute('opacity', f(0.7 + 0.3 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer high or low tips the disc a little more open or edge on.
  const aim = p => p && tw({ open: clamp(9 + (C[1] - p[1]) * 0.25, 3, 22) }, 2.6, 'power2.inOut');
  let sway = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      sway ??= gsap.to(st, { run: '+=1', duration: 9, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      sway?.kill(); sway = null;
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  };
}
