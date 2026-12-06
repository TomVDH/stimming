// Icon candidate: Star Chart, Shield. A world's magnetic field turns the wind of its sun aside.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const P = [72, 64], RP = 8, TILT = -14;
const f = n => +n.toFixed(2);
// The hollow the field holds open: blunt toward the sun, drawn out behind.
const NOSE = d => -(15 + 30 * d);
const hollow = d => {
  const n = NOSE(d);
  const pts = Array.from({ length: 25 }, (_, i) => { const y = -60 + i * 5; return `${f(P[0] + n + 0.02 * y * y)} ${f(P[1] + y)}`; });
  return `M${pts.join('L')}L200 124L200 4Z`;
};
const bow = d => hollow(d).split('L200')[0];

export const markup = `<defs>
  <radialGradient id="sck-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.74" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sck-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sck-x)"/></mask>
  <!-- The wind lights everything but the hollow; its edge is soft. -->
  <mask id="sck-hollow" maskUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168">
    <rect x="-20" y="-20" width="168" height="168" fill="#fff"/>
    <path class="hollow" fill="#000"/>
    <path class="rim" fill="none" stroke="#000" stroke-width="12" opacity="0.35"/>
    <path class="rim" fill="none" stroke="#000" stroke-width="5" opacity="0.6"/>
  </mask>
  <radialGradient id="sck-wind" gradientUnits="userSpaceOnUse" cx="-24" cy="58" r="150"><stop offset="0" style="stop-color: oklch(0.88 0.08 80); stop-opacity: 0.85"/><stop offset="0.45" style="stop-color: oklch(0.6 0.07 65); stop-opacity: 0.42"/><stop offset="1" style="stop-color: oklch(0.35 0.04 55); stop-opacity: 0.1"/></radialGradient>
  <radialGradient id="sck-bow" gradientUnits="userSpaceOnUse" cx="${P[0] - 30}" cy="${P[1]}" r="60"><stop offset="0" style="stop-color: oklch(0.95 0.06 85)"/><stop offset="0.6" style="stop-color: oklch(0.85 0.07 75); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.7 0.06 65); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-world" cx="0.28" cy="0.42" r="0.8"><stop offset="0" style="stop-color: oklch(0.6 0.04 230)"/><stop offset="0.3" style="stop-color: oklch(0.24 0.04 240)"/><stop offset="1" style="stop-color: oklch(0.07 0.01 250)"/></radialGradient>
  <linearGradient id="sck-rim" x1="0" y1="0.5" x2="1" y2="0.5"><stop offset="0" style="stop-color: oklch(0.97 0.04 85); stop-opacity: 0.8"/><stop offset="0.5" style="stop-color: oklch(0.97 0.04 85); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sck-pole"><stop offset="0" style="stop-color: oklch(0.9 0.12 160)"/><stop offset="1" style="stop-color: oklch(0.75 0.12 165); stop-opacity: 0"/></radialGradient>
</defs>
<g mask="url(#sck-fade)">
  <!-- The sun's wind, lit, with a dark hollow where the field holds it off. -->
  <rect class="wind" x="-20" y="-20" width="168" height="168" fill="url(#sck-wind)" mask="url(#sck-hollow)"/>
  <!-- Where the wind piles up on the field, it glows. -->
  <path class="glow" data-o="0.12" fill="none" stroke="url(#sck-bow)" stroke-width="12"/>
  <path class="glow" data-o="0.3" fill="none" stroke="url(#sck-bow)" stroke-width="4"/>
</g>
<!-- The world, lit from the sun's side, with faint light at its poles. -->
<g transform="translate(${P[0]} ${P[1]}) rotate(${TILT})">
  <circle class="pole" cy="${-RP}" r="4" fill="url(#sck-pole)"/>
  <circle class="pole" cy="${RP}" r="4" fill="url(#sck-pole)"/>
</g>
<circle cx="${P[0]}" cy="${P[1]}" r="${RP}" fill="url(#sck-world)"/>
<circle cx="${P[0]}" cy="${P[1]}" r="${RP}" fill="none" stroke="url(#sck-rim)" stroke-width="1"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hol = svg.querySelector('.hollow'), rims = [...svg.querySelectorAll('.rim')], glows = [...svg.querySelectorAll('.glow')];
  const wind = svg.querySelector('.wind'), poles = [...svg.querySelectorAll('.pole')];
  // d: how far the field holds the wind off. on: the light.
  const REST = { d: 0.5, on: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The wind gusts on the field while hovered.
    const g = st.d + (0.06 * Math.sin(2 * Math.PI * st.run) + 0.03 * Math.sin(4 * Math.PI * st.run + 1)) * st.on;
    const h = hollow(g), b = bow(g);
    hol.setAttribute('d', h);
    rims.forEach(e => e.setAttribute('d', b));
    glows.forEach(e => { e.setAttribute('d', b); e.setAttribute('opacity', f(+e.dataset.o * (0.7 + 0.6 * st.on))); });
    wind.setAttribute('opacity', f(0.8 + 0.2 * st.on));
    poles.forEach(e => e.setAttribute('opacity', f(0.25 + 0.5 * st.on)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer on the sun side presses the wind harder; the field gives way.
  const aim = p => p && tw({ d: clamp((p[0] - 20) / 90, 0, 1) }, 2.4, 'power2.inOut');
  let loop = null;
  return {
    enter(p) {
      tw({ on: 1 }, 2.2, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 12, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
