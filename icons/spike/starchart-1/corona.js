// Icon candidate: Star Chart, Corona. A total eclipse: a black moon, a white crown, one bead of sun.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 62], R = 30, RM = R + 0.8;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// A fixed scatter in 0..1, so every draw shows the same rays.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Rays: angle, length and width. Two long plumes lie along the equator.
const RAYS = Array.from({ length: 56 }, (_, i) => {
  const a = i * 360 / 56 + (hash(i) - 0.5) * 5;
  const plume = Math.max(0, Math.cos((a + 22) * DEG)) ** 6 * 30 + Math.max(0, Math.cos((a - 162) * DEG)) ** 6 * 34;
  return [a, 6 + plume + hash(i + 99) * 10, 0.7 + hash(i + 7) * 1.6];
});
// One ray: a thin filament from the limb, bent a little off the radius.
const ray = ([a, l], k) => {
  const p = (t, r) => `${f(C[0] + r * Math.cos(t * DEG))} ${f(C[1] + r * Math.sin(t * DEG))}`;
  const L = l * k, bend = Math.sin(2 * a * DEG) * 4;
  return `M${p(a, R - 1)}Q${p(a + bend * 0.4, R + L * 0.5)} ${p(a + bend, R + L)}`;
};

export const markup = `<defs>
  <linearGradient id="sco-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.4"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sco-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: oklch(0.7 0.03 240); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.7 0.03 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sco-moon" cx="0.4" cy="0.36" r="0.75"><stop offset="0" style="stop-color: oklch(0.14 0.012 250)"/><stop offset="1" style="stop-color: oklch(0.05 0.006 260)"/></radialGradient>
  <radialGradient id="sco-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0.4" style="stop-color: oklch(0.6 0.03 240); stop-opacity: 0.3"/><stop offset="0.75" style="stop-color: oklch(0.4 0.03 250); stop-opacity: 0.1"/><stop offset="1" style="stop-color: oklch(0.3 0.02 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sco-ray" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="68"><stop offset="0.42" style="stop-color: oklch(0.98 0.02 230); stop-opacity: 0.9"/><stop offset="0.62" style="stop-color: oklch(0.9 0.04 230); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.8 0.05 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sco-inner" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${R + 10}"><stop offset="0.72" style="stop-color: #fff; stop-opacity: 0.95"/><stop offset="0.82" style="stop-color: oklch(0.97 0.03 220); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.9 0.04 230); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sco-bead"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.98 0.04 95); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.9 0.08 85); stop-opacity: 0"/></radialGradient>
</defs>
<circle class="haze" cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#sco-haze)"/>
<!-- The crown: a soft glow, then many thin rays that fade outward. -->
<circle class="crown" cx="${C[0]}" cy="${C[1]}" r="68" fill="url(#sco-ray)" opacity="0.18"/>
<g fill="none" stroke="url(#sco-ray)" stroke-linecap="round">${RAYS.map((q, i) => `<path class="ray" data-i="${i}" stroke-width="${f(q[2])}" opacity="${f(0.22 + hash(i + 3) * 0.3)}"/>`).join('')}</g>
<circle class="inner" cx="${C[0]}" cy="${C[1]}" r="${R + 10}" fill="url(#sco-inner)"/>
<!-- The sun shows only as a sliver where the moon slips aside. -->
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="oklch(0.99 0.02 95)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R + 0.5}" fill="none" stroke="oklch(0.72 0.17 10)" stroke-width="1.4" opacity="0.85"/>
<g class="moon">
  <circle r="${RM}" fill="url(#sco-moon)"/>
  <circle r="${RM}" fill="url(#sco-lit)"/>
  <circle r="${RM}" fill="none" stroke="url(#sco-rim)" stroke-width="2"/>
</g>
<g class="bead">
  <circle class="glow" r="10" fill="url(#sco-bead)"/>
  <ellipse class="flare" rx="20" ry="1.2" fill="url(#sco-bead)"/>
  <circle r="1.8" fill="#fff"/>
</g>
<!-- One far planet shows in the dark sky, for scale. -->
<circle cx="106" cy="104" r="4" fill="url(#sco-bead)" opacity="0.5"/>
<circle cx="106" cy="104" r="1.1" fill="oklch(0.98 0.03 90)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rays = [...svg.querySelectorAll('.ray')], moon = svg.querySelector('.moon');
  const bead = svg.querySelector('.bead'), glow = svg.querySelector('.glow'), flare = svg.querySelector('.flare');
  const inner = svg.querySelector('.inner'), haze = svg.querySelector('.haze');
  // ox, oy: the moon's slip off centre. crown: the streamers' reach. run: the shimmer, in loops.
  const REST = { ox: -1.2, oy: 1.2, crown: 0.75 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // Each ray shimmers on its own beat; the shimmer scales with the crown.
    const h = (st.crown - 0.75) * 4, T = 2 * Math.PI * st.run;
    rays.forEach(e => { const i = +e.dataset.i; e.setAttribute('d', ray(RAYS[i], st.crown * (1 + 0.08 * h * Math.sin(T * (1 + i % 3) + hash(i + 50) * 6.28)))); });
    moon.setAttribute('transform', `translate(${f(C[0] + st.ox)} ${f(C[1] + st.oy)})`);
    // The bead sits on the sun's edge, opposite the moon's slip.
    const m = Math.hypot(st.ox, st.oy) || 1, ux = -st.ox / m, uy = -st.oy / m;
    bead.setAttribute('transform', `translate(${f(C[0] + R * ux)} ${f(C[1] + R * uy)})`);
    const b = clamp((m - 1) / 3, 0, 1);
    glow.setAttribute('r', f(6 + 8 * b));
    flare.setAttribute('rx', f(10 + 16 * b));
    flare.setAttribute('opacity', f(0.5 + 0.5 * b));
    inner.setAttribute('opacity', f(0.75 + 0.25 * (st.crown - 0.75) * 4));
    haze.setAttribute('opacity', f(0.7 + 0.3 * (st.crown - 0.75) * 4));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The bead turns to the pointer: the moon slips away from it.
  const aim = p => {
    if (!p) return;
    const dx = p[0] - C[0], dy = p[1] - C[1], d = Math.hypot(dx, dy) || 1;
    tw({ ox: -dx / d * 3.4, oy: -dy / d * 3.4 }, 2.2);
  };
  let loop = null;
  return {
    enter(p) {
      tw({ crown: 1 }, 2.6, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 12, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p || [96, 30]);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.4, 'power2.inOut');
    },
  };
}
