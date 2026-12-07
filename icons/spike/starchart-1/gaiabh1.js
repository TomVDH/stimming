// Icon candidate: Star Chart, Gaia BH1. A sun-like star circles a dark mass that shows only as a void.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const H = [72, 54], RV = 22, RR = 25, ORB = 46, RS = 16;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// An arc of radius r round the mass, centred on angle a, w degrees wide.
const arc = (a, w, r = RR) => {
  const p = t => [H[0] + r * Math.cos(t * DEG), H[1] + r * Math.sin(t * DEG)];
  const [p1, p2] = [p(a - w / 2), p(a + w / 2)];
  return `M${f(p1[0])} ${f(p1[1])}A${r} ${r} 0 0 1 ${f(p2[0])} ${f(p2[1])}`;
};
// One stroke of bent light: its arc, width, base opacity and colour.
const bent = (cls, w, o, c) => `<path class="${cls}" data-o="${o}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;

export const markup = `<defs>
  <linearGradient id="scg-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scg-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.36"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scg-star" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.97 0.06 92)"/><stop offset="0.5" style="stop-color: oklch(0.84 0.14 80)"/><stop offset="0.85" style="stop-color: oklch(0.64 0.15 60)"/><stop offset="1" style="stop-color: oklch(0.48 0.13 50)"/></radialGradient>
  <radialGradient id="scg-cell"><stop offset="0" style="stop-color: oklch(0.99 0.05 95); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.92 0.1 85); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scg-spot"><stop offset="0" style="stop-color: oklch(0.45 0.12 50); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.5 0.12 55); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scg-glow"><stop offset="0.45" style="stop-color: oklch(0.88 0.12 80); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.6 0.12 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scg-haze" gradientUnits="userSpaceOnUse" cx="${H[0]}" cy="${H[1]}" r="62"><stop offset="0.3" style="stop-color: oklch(0.42 0.06 70); stop-opacity: 0.42"/><stop offset="0.65" style="stop-color: oklch(0.3 0.04 60); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.2 0.02 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scg-void" cx="0.42" cy="0.38" r="0.7"><stop offset="0" style="stop-color: oklch(0.12 0.01 270)"/><stop offset="0.75" style="stop-color: oklch(0.04 0.004 270)"/><stop offset="1" style="stop-color: oklch(0.03 0.004 270)"/></radialGradient>
  <radialGradient id="scg-ring"><stop offset="0.58" style="stop-color: oklch(0.9 0.08 80); stop-opacity: 0"/><stop offset="0.68" style="stop-color: oklch(0.92 0.08 82); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.7 0.1 65); stop-opacity: 0"/></radialGradient>
  <clipPath id="scg-clip"><circle r="${RS}"/></clipPath>
</defs>
<circle cx="${H[0]}" cy="${H[1]}" r="62" fill="url(#scg-haze)" class="haze"/>
<!-- The mass shows only as a void, rings of bent light and their glow. -->
<circle class="glow" cx="${H[0]}" cy="${H[1]}" r="${RR + 12}" fill="url(#scg-ring)" opacity="0.4"/>
<circle cx="${H[0]}" cy="${H[1]}" r="${RV}" fill="url(#scg-void)"/>
<circle cx="${H[0]}" cy="${H[1]}" r="${RV + 0.8}" fill="none" stroke="oklch(0.97 0.05 88)" stroke-width="1.2" opacity="0.8"/>
<!-- The thin ring is two strokes, not a blur: a moving blur flickers. -->
<circle class="ring" data-o="0.12" cx="${H[0]}" cy="${H[1]}" r="${RR}" fill="none" stroke="oklch(0.9 0.06 80)" stroke-width="5"/>
<circle class="ring" data-o="0.35" cx="${H[0]}" cy="${H[1]}" r="${RR}" fill="none" stroke="oklch(0.9 0.06 80)" stroke-width="1"/>
${bent('image', 7, 0.16, 'oklch(0.92 0.1 82)')}
${bent('image', 3, 0.55, 'oklch(0.95 0.09 85)')}
${bent('image', 1.1, 0.85, 'oklch(0.99 0.03 95)')}
${bent('twin', 2, 0.4, 'oklch(0.95 0.08 85)')}
<circle class="halo" r="${RS * 1.9}" fill="url(#scg-glow)"/>
<g class="sun">
  <circle r="${RS}" fill="url(#scg-star)"/>
  <g clip-path="url(#scg-clip)"><g class="cells">
    <circle cx="-5" cy="-5" r="8" fill="url(#scg-cell)"/>
    <circle cx="6" cy="4" r="6" fill="url(#scg-cell)" opacity="0.7"/>
    <ellipse cx="2" cy="9" rx="7" ry="2.6" fill="url(#scg-spot)"/>
  </g></g>
  <circle r="${RS}" fill="url(#scg-lit)"/>
  <circle r="${RS}" fill="none" stroke="url(#scg-rim)" stroke-width="2"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const sun = svg.querySelector('.sun'), halo = svg.querySelector('.halo'), cells = svg.querySelector('.cells');
  const images = [...svg.querySelectorAll('.image')], twins = [...svg.querySelectorAll('.twin')];
  const rings = [...svg.querySelectorAll('.ring')], haze = svg.querySelector('.haze'), glow = svg.querySelector('.glow');
  // a: the star's place on its orbit round the mass. bend: how bright the lensed light is. run: the sway, in loops.
  const REST = { a: 138, bend: 0 };
  const st = { ...REST, run: 0 };
  const lift = e => e.setAttribute('opacity', f(+e.dataset.o * (0.7 + 0.5 * st.bend)));
  const paint = () => {
    // While lit, the star sways a little along its orbit; the images follow.
    const a = st.a + 5 * st.bend * Math.sin(2 * Math.PI * st.run);
    const r = a * DEG, x = H[0] + ORB * Math.cos(r), y = H[1] + ORB * Math.sin(r);
    sun.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
    halo.setAttribute('cx', f(x)); halo.setAttribute('cy', f(y));
    cells.setAttribute('transform', `translate(${f(st.bend * 3)} ${f(-st.bend * 2)})`);
    // The main bent image shows on the far side of the mass.
    const d = arc(a + 180, 46 + 30 * st.bend);
    images.forEach(e => { e.setAttribute('d', d); lift(e); });
    // A faint second image hugs the void on the star's side.
    const t = arc(a, 22 + 14 * st.bend, RV + 2.6);
    twins.forEach(e => { e.setAttribute('d', t); lift(e); });
    rings.forEach(lift);
    haze.setAttribute('opacity', f(0.75 + 0.25 * st.bend));
    glow.setAttribute('opacity', f(0.4 + 0.45 * st.bend));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leads the star round its orbit, on the lower left.
  const aim = p => {
    if (!p) return;
    let t = (Math.atan2(p[1] - H[1], p[0] - H[0]) / DEG + 360) % 360;
    // Angles past the far side wrap, so the star never jumps across.
    if (t > 297.5) t -= 360;
    tw({ a: Math.max(80, Math.min(215, t)) }, 2.4);
  };
  let loop = null;
  return {
    enter(p) {
      tw({ bend: 1 }, 2.2, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 18, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.4, 'power2.inOut');
    },
  };
}
