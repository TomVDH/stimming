// Icon candidate: Star Chart, Eta Carinae. Two vast dust lobes, lit by one hidden star.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], OFF = 29, RA = 30, RB = 21;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// An ellipse at distance d along axis a, as a path; points turn, so the light stays fixed.
const lobe = (a, d, ra, rb) => {
  const r = a * DEG, cs = Math.cos(r), sn = Math.sin(r);
  const cx = C[0] + d * cs, cy = C[1] + d * sn;
  const pts = Array.from({ length: 48 }, (_, i) => {
    const t = i / 48 * Math.PI * 2, x = ra * Math.cos(t), y = rb * Math.sin(t);
    // The waist end pinches, so each lobe meets the star narrow.
    const pinch = 1 - 0.6 * Math.max(0, -Math.cos(t) * Math.sign(d)) ** 3;
    return [cx + x * cs - y * pinch * sn, cy + x * sn + y * pinch * cs];
  });
  return 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
};

export const markup = `<defs>
  <linearGradient id="sce-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.55"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sce-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.25"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-near" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="62"><stop offset="0" style="stop-color: oklch(0.92 0.08 80)"/><stop offset="0.3" style="stop-color: oklch(0.72 0.13 58)"/><stop offset="0.7" style="stop-color: oklch(0.48 0.11 45)"/><stop offset="1" style="stop-color: oklch(0.3 0.07 38)"/></radialGradient>
  <radialGradient id="sce-far" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="62"><stop offset="0" style="stop-color: oklch(0.72 0.1 70)"/><stop offset="0.35" style="stop-color: oklch(0.5 0.1 50)"/><stop offset="1" style="stop-color: oklch(0.22 0.05 38)"/></radialGradient>
  <radialGradient id="sce-skirt"><stop offset="0" style="stop-color: oklch(0.85 0.1 72); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.55 0.11 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-haze"><stop offset="0" style="stop-color: oklch(0.72 0.12 62); stop-opacity: 0.45"/><stop offset="0.55" style="stop-color: oklch(0.45 0.1 45); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.3 0.06 38); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-cell"><stop offset="0" style="stop-color: oklch(0.96 0.07 85); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.9 0.1 75); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sce-dust"><stop offset="0" style="stop-color: oklch(0.2 0.05 35); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.22 0.05 35); stop-opacity: 0"/></radialGradient>
  <clipPath id="sce-clip"><path class="clip"/></clipPath>
  <radialGradient id="sce-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.96 0.05 90); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.85 0.12 75); stop-opacity: 0"/></radialGradient>
</defs>
<circle class="haze" cx="${C[0]}" cy="${C[1]}" r="62" fill="url(#sce-haze)"/>
<!-- A faint outer shell of older ejecta. -->
<path class="shell" fill="none" stroke="oklch(0.8 0.09 65)" stroke-width="1" opacity="0.14"/>
<path class="far" fill="url(#sce-far)"/>
<path class="far" fill="url(#sce-lit)" opacity="0.5"/>
<g class="skirt">
  <ellipse rx="44" ry="3.6" fill="url(#sce-skirt)"/>
  <ellipse class="line" rx="30" ry="0.7" fill="oklch(0.95 0.07 85)" opacity="0.45"/>
</g>
<path class="near" fill="url(#sce-near)"/>
<!-- Bright knots near the waist and a dark cap, clipped to the near lobe. -->
<g clip-path="url(#sce-clip)"><g class="mottle">
  <circle cx="${OFF - 4}" cy="-7" r="12" fill="url(#sce-cell)"/>
  <circle cx="${OFF + 7}" cy="8" r="9" fill="url(#sce-cell)" opacity="0.75"/>
  <ellipse cx="${OFF + 24}" cy="0" rx="14" ry="${RB}" fill="url(#sce-dust)"/>
</g></g>
<path class="near" fill="url(#sce-lit)"/>
<path class="near" fill="none" stroke="url(#sce-rim)" stroke-width="2" stroke-linejoin="round"/>
<circle class="star" cx="${C[0]}" cy="${C[1]}" r="14" fill="url(#sce-star)"/>
<circle class="ring2" cx="${C[0]}" cy="${C[1]}" r="6.5" fill="none" stroke="oklch(0.97 0.05 88)" stroke-width="0.8" opacity="0.35"/>
<circle cx="${C[0]}" cy="${C[1]}" r="2.6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const fars = [...svg.querySelectorAll('.far')], nears = [...svg.querySelectorAll('.near')];
  const skirt = svg.querySelector('.skirt'), line = svg.querySelector('.line');
  const clip = svg.querySelector('.clip'), mottle = svg.querySelector('.mottle');
  const shell = svg.querySelector('.shell'), ring2 = svg.querySelector('.ring2');
  const star = svg.querySelector('.star'), haze = svg.querySelector('.haze');
  // a: the axis, pointing to the near lobe. up: the star's flare. run: the drift, in loops.
  const REST = { a: 118, up: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const n = lobe(st.a, OFF, RA, RB), b = lobe(st.a, -OFF, RA * 0.96, RB * 0.96);
    nears.forEach(p => p.setAttribute('d', n));
    fars.forEach(p => p.setAttribute('d', b));
    clip.setAttribute('d', n);
    // The knots turn with the lobe and drift outward on enter.
    // While lit, the knots and dust drift slowly inside the lobe.
    const T = 2 * Math.PI * st.run, dx = 3 * st.up + 2.5 * st.up * Math.sin(T), dy = 1.5 * st.up * Math.sin(2 * T + 1);
    mottle.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.a)}) translate(${f(dx)} ${f(dy)})`);
    shell.setAttribute('d', lobe(st.a, OFF + 4, RA + 7, RB + 6) + lobe(st.a, -OFF - 4, RA + 6, RB + 5));
    shell.setAttribute('opacity', f(0.12 + 0.14 * st.up));
    line.setAttribute('opacity', f(0.4 + 0.4 * st.up));
    ring2.setAttribute('opacity', f(0.3 + 0.35 * st.up));
    skirt.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.a + 90)})`);
    star.setAttribute('r', f(14 + 8 * st.up));
    haze.setAttribute('opacity', f(0.7 + 0.3 * st.up));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The near lobe swings slowly toward the pointer, within a quarter turn of rest.
  const aim = p => {
    if (!p) return;
    let t = Math.atan2(p[1] - C[1], p[0] - C[0]) / DEG;
    while (t - REST.a > 180) t -= 360;
    while (t - REST.a < -180) t += 360;
    tw({ a: Math.max(REST.a - 50, Math.min(REST.a + 50, t)) }, 2.2);
  };
  let loop = null;
  return {
    enter(p) {
      tw({ up: 1 }, 2.4, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 14, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.4, 'power2.inOut');
    },
  };
}
