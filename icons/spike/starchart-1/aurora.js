// Icon candidate: Star Chart, Aurora. Curtains of light fold over the dark curve of a world.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const W = [64, 430], WR = 330, CAMP = 92;
const f = n => +n.toFixed(2);
// A fixed scatter in 0..1, so every draw shows the same rays.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
const ground = x => W[1] - Math.sqrt(WR * WR - (x - W[0]) ** 2);
const XS = Array.from({ length: 70 }, (_, i) => -6 + i * 2);
const RAYS = Array.from({ length: 46 }, (_, i) => [-4 + i * 2.9 + hash(i) * 2, 0.45 + 0.55 * hash(i + 50)]);
// One curtain: its lower edge folds and travels; its height swells in places.
const curtain = (y0, amp, hk) => ({
  base: (x, ph) => y0 + amp * Math.sin(0.055 * x + ph) + amp * 0.45 * Math.sin(0.12 * x - ph + 1),
  h: (x, ph, k) => hk * (28 + 16 * Math.sin(0.04 * x + 2 + ph) ** 2) * (0.7 + 0.3 * k),
});
const FRONT = curtain(84, 8, 1), BACK = curtain(66, 6, 0.75);
const sheet = (c, ph, k) => {
  const lo = XS.map(x => `${f(x)} ${f(c.base(x, ph))}`), hi = XS.map(x => `${f(x + 3)} ${f(c.base(x, ph) - c.h(x, ph, k))}`).reverse();
  return `M${lo.join('L')}L${hi.join('L')}Z`;
};
const edge = (c, ph, dy = 0) => 'M' + XS.map(x => `${f(x)} ${f(c.base(x, ph) + dy)}`).join('L');
// The rays lean a little, as the field lines do.
const rays = (c, ph, k) => RAYS.map(([x, r]) => { const b = c.base(x, ph); return `M${f(x)} ${f(b)}L${f(x + 3 * r)} ${f(b - c.h(x, ph, k) * r)}`; }).join('');

export const markup = `<defs>
  <linearGradient id="scw-x" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: #000"/><stop offset="0.14" style="stop-color: #fff"/><stop offset="0.86" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></linearGradient>
  <mask id="scw-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#scw-x)"/></mask>
  <linearGradient id="scw-sheet" gradientUnits="userSpaceOnUse" x1="0" y1="96" x2="0" y2="24"><stop offset="0" style="stop-color: oklch(0.88 0.12 160); stop-opacity: 0.65"/><stop offset="0.22" style="stop-color: oklch(0.8 0.11 165); stop-opacity: 0.32"/><stop offset="0.55" style="stop-color: oklch(0.62 0.09 290); stop-opacity: 0.08"/><stop offset="1" style="stop-color: oklch(0.5 0.08 300); stop-opacity: 0"/></linearGradient>
  <radialGradient id="scw-knot" class="knot" gradientUnits="userSpaceOnUse" r="46"><stop offset="0" style="stop-color: oklch(0.97 0.08 155)"/><stop offset="0.5" style="stop-color: oklch(0.86 0.12 160); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.8 0.11 165); stop-opacity: 0.25"/></radialGradient>
  <radialGradient id="scw-sky" gradientUnits="userSpaceOnUse" cx="64" cy="96" r="80"><stop offset="0" style="stop-color: oklch(0.4 0.06 170); stop-opacity: 0.35"/><stop offset="0.5" style="stop-color: oklch(0.25 0.04 220); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.15 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scw-lamp"><stop offset="0" style="stop-color: oklch(0.95 0.08 70)"/><stop offset="0.3" style="stop-color: oklch(0.85 0.12 60); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.7 0.12 50); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scw-ice" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="128"><stop offset="0" style="stop-color: oklch(0.18 0.03 180)"/><stop offset="0.25" style="stop-color: oklch(0.08 0.01 210)"/><stop offset="1" style="stop-color: oklch(0.05 0.005 230)"/></linearGradient>
</defs>
<circle class="sky" cx="64" cy="96" r="80" fill="url(#scw-sky)"/>
<circle cx="20" cy="16" r="0.7" fill="oklch(0.95 0.03 220)" opacity="0.5"/>
<circle cx="104" cy="12" r="0.6" fill="oklch(0.95 0.03 220)" opacity="0.45"/>
<circle cx="76" cy="22" r="0.5" fill="oklch(0.95 0.03 220)" opacity="0.4"/>
<g mask="url(#scw-fade)">
  <!-- A far curtain, fainter and higher, then the near one. -->
  <g class="back" opacity="0.45">
    <path class="sheet" fill="url(#scw-sheet)"/>
    <path class="rays" fill="none" stroke="url(#scw-sheet)" stroke-width="0.6"/>
    <path class="edge" fill="none" stroke="url(#scw-knot)" stroke-width="0.6" opacity="0.6"/>
  </g>
  <g class="front">
    <path class="sheet" fill="url(#scw-sheet)"/>
    <path class="rays" fill="none" stroke="url(#scw-sheet)" stroke-width="0.7"/>
    <!-- The lower edge burns brightest: a soft band, then a thin line. -->
    <path class="edge" data-dy="-2.5" fill="none" stroke="url(#scw-knot)" stroke-width="5" opacity="0.24"/>
    <path class="edge" fill="none" stroke="url(#scw-knot)" stroke-width="1.1"/>
  </g>
</g>
<!-- The world: dark ice, a faint glow along its edge where the light falls. -->
<circle cx="${W[0]}" cy="${W[1]}" r="${WR + 3}" fill="none" stroke="oklch(0.7 0.1 165)" stroke-width="5" opacity="0.06"/>
<circle cx="${W[0]}" cy="${W[1]}" r="${WR}" fill="url(#scw-ice)"/>
<circle class="shore" cx="${W[0]}" cy="${W[1]}" r="${WR}" fill="none" stroke="oklch(0.8 0.1 165)" stroke-width="0.5" opacity="0.35"/>
<!-- One camp on the horizon, for scale: a mast and a warm lamp. -->
<path d="M${CAMP} ${f(ground(CAMP) + 0.5)}V${f(ground(CAMP) - 7)}" stroke="oklch(0.06 0.005 230)" stroke-width="0.7"/>
<circle cx="${CAMP}" cy="${f(ground(CAMP) - 7)}" r="3" fill="url(#scw-lamp)" opacity="0.7"/>
<circle cx="${CAMP}" cy="${f(ground(CAMP) - 7)}" r="0.6" fill="oklch(0.95 0.08 70)"/>
<circle cx="${CAMP + 3}" cy="${f(ground(CAMP + 3) - 0.6)}" r="0.5" fill="oklch(0.9 0.1 70)" opacity="0.6"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const parts = [[svg.querySelector('.back'), BACK, 0.8], [svg.querySelector('.front'), FRONT, 0]];
  const knot = svg.querySelector('.knot'), sky = svg.querySelector('.sky'), shore = svg.querySelector('.shore');
  // k: the storm's strength. kx: where the curtain burns brightest. run: the drift, in loops.
  const REST = { k: 0, kx: 40 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const ph = 2 * Math.PI * st.run;
    parts.forEach(([g, c, o]) => {
      const p = ph + o;
      g.querySelector('.sheet').setAttribute('d', sheet(c, p, st.k));
      g.querySelector('.rays').setAttribute('d', rays(c, p, st.k));
      g.querySelectorAll('.edge').forEach(e => e.setAttribute('d', edge(c, p, +(e.dataset.dy || 0))));
    });
    knot.setAttribute('cx', f(st.kx)); knot.setAttribute('cy', f(FRONT.base(st.kx, ph)));
    parts[1][0].setAttribute('opacity', f(0.75 + 0.25 * st.k));
    sky.setAttribute('opacity', f(0.6 + 0.4 * st.k));
    shore.setAttribute('opacity', f(0.25 + 0.2 * st.k));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer moves the brightest fold along the curtain.
  const aim = p => p && tw({ kx: clamp(p[0], 14, 114) }, 2.4, 'power2.inOut');
  let drift = null;
  return {
    enter(p) {
      tw({ k: 1 }, 2.6, 'power1.inOut');
      // One loop is one full fold of the curtain, so it joins up.
      drift ??= gsap.to(st, { run: '+=1', duration: 14, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      drift?.kill(); drift = null;
      // The curtain drifts on to its rest fold and dims.
      tw({ ...REST, run: Math.ceil(st.run) }, 3.2, 'power2.out');
    },
  };
}
