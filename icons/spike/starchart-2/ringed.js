// Icon candidate: Star Chart, Ringed. A vast ringed giant; one hard sun throws its shadows.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '5 28 118 72' };

const C = [64, 64], R = 32, RI = 40, RO = 60;
const f = n => +n.toFixed(2);
// One ellipse path; the ring is two of them with the evenodd rule.
const oval = (r, k, dy = 0) => `M${C[0] - r} ${f(C[1] + dy)}A${r} ${f(r * k)} 0 1 0 ${C[0] + r} ${f(C[1] + dy)}A${r} ${f(r * k)} 0 1 0 ${C[0] - r} ${f(C[1] + dy)}Z`;
// One half of the ring: the back half draws behind the planet, the front half in front.
const half = side => `<g class="tilt"><g clip-path="url(#scr-${side})">
  <path class="ring" fill="url(#scr-ring)" fill-rule="evenodd"/>
  ${side === 'back' ? '<g class="cast" clip-path="url(#scr-band)"><g class="flat"><rect class="umbra" x="0" y="-30" width="80" height="60" fill="oklch(0.07 0.01 260)" opacity="0.82"/></g></g>' : ''}
  <path class="ring" fill="url(#scr-lit)" fill-rule="evenodd" opacity="0.5"/>
</g></g>`;

export const markup = `<defs>
  <linearGradient id="scr-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scr-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.3"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scr-body" class="bodyg" cx="0.36" cy="0.3" r="0.8"><stop offset="0" style="stop-color: oklch(0.92 0.04 85)"/><stop offset="0.5" style="stop-color: oklch(0.74 0.07 70)"/><stop offset="1" style="stop-color: oklch(0.46 0.07 52)"/></radialGradient>
  <radialGradient id="scr-ring" class="ringg" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${RO}">
    <stop offset="0.66" style="stop-color: oklch(0.7 0.05 70); stop-opacity: 0.35"/>
    <stop offset="0.72" style="stop-color: oklch(0.93 0.04 85); stop-opacity: 0.95"/>
    <stop offset="0.82" style="stop-color: oklch(0.86 0.06 78); stop-opacity: 0.9"/>
    <stop offset="0.84" style="stop-color: oklch(0.3 0.03 60); stop-opacity: 0.2"/>
    <stop offset="0.87" style="stop-color: oklch(0.3 0.03 60); stop-opacity: 0.2"/>
    <stop offset="0.89" style="stop-color: oklch(0.82 0.06 74); stop-opacity: 0.8"/>
    <stop offset="1" style="stop-color: oklch(0.62 0.06 60); stop-opacity: 0"/>
  </radialGradient>
  <radialGradient id="scr-haze" class="hazeg" gradientUnits="userSpaceOnUse" r="78"><stop offset="0" style="stop-color: oklch(0.84 0.08 78); stop-opacity: 0.55"/><stop offset="0.45" style="stop-color: oklch(0.58 0.08 60); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.32 0.05 45); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scr-belt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.38 0.06 50); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.38 0.06 50); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.38 0.06 50); stop-opacity: 0"/></linearGradient>
  <linearGradient id="scr-zone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.97 0.03 90); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.97 0.03 90); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.97 0.03 90); stop-opacity: 0"/></linearGradient>
  <clipPath id="scr-back"><rect x="-20" y="-20" width="168" height="84"/></clipPath>
  <clipPath id="scr-front"><rect x="-20" y="64" width="168" height="84"/></clipPath>
  <clipPath id="scr-band"><path class="band" clip-rule="evenodd"/></clipPath>
  <clipPath id="scr-ball"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
  <filter id="scr-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.8"/></filter>
  <filter id="scr-wide" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<rect class="haze" x="-10" y="-10" width="148" height="148" fill="url(#scr-haze)"/>
${half('back')}
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scr-body)"/>
<g clip-path="url(#scr-ball)">
  <g class="tilt" filter="url(#scr-soft)">
    <rect x="20" y="44" width="88" height="5" fill="url(#scr-zone)"/>
    <rect x="20" y="52" width="88" height="4" fill="url(#scr-belt)"/>
    <rect x="20" y="69" width="88" height="6" fill="url(#scr-belt)"/>
    <rect x="20" y="79" width="88" height="4" fill="url(#scr-zone)"/>
    <rect x="20" y="86" width="88" height="5" fill="url(#scr-belt)"/>
  </g>
  <g class="tilt"><path class="shade" fill="oklch(0.08 0.01 260)" fill-rule="evenodd" opacity="0.55" filter="url(#scr-soft)"/></g>
  <circle class="night" r="${R * 1.06}" fill="oklch(0.05 0.01 265)" opacity="0.94" filter="url(#scr-soft)"/>
</g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scr-lit)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#scr-rim)" stroke-width="2"/>
${half('front')}
<circle class="moon" r="2.2" fill="oklch(0.95 0.02 85)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const DEG = Math.PI / 180;
  const tilts = [...svg.querySelectorAll('.tilt')], rings = [...svg.querySelectorAll('.ring')];
  const ringg = svg.querySelector('.ringg'), hazeg = svg.querySelector('.hazeg'), band = svg.querySelector('.band');
  const flat = svg.querySelector('.flat'), umbra = svg.querySelector('.umbra'), shade = svg.querySelector('.shade');
  const bodyg = svg.querySelector('.bodyg'), night = svg.querySelector('.night'), moon = svg.querySelector('.moon'), haze = svg.querySelector('.haze');
  // sun: light angle in degrees. tilt: the ring's lean. k: how open the ring is. m: the moon on its orbit.
  const REST = { sun: -140, tilt: -16, k: 0.26, glow: 0, m: 152 };
  const st = { ...REST };
  const paint = () => {
    const rot = `rotate(${f(st.tilt)} ${C[0]} ${C[1]})`;
    tilts.forEach(g => g.setAttribute('transform', rot));
    const ring = oval(RO, st.k) + oval(RI, st.k);
    rings.forEach(p => p.setAttribute('d', ring));
    band.setAttribute('d', ring);
    ringg.setAttribute('gradientTransform', `translate(0 ${C[1]}) scale(1 ${f(st.k)}) translate(0 ${-C[1]})`);
    // The sun sets the light side, the night side and both cast shadows.
    const s = st.sun * DEG, rel = (st.sun - st.tilt) * DEG;
    const ux = Math.cos(s), uy = Math.sin(s);
    night.setAttribute('cx', f(C[0] - ux * R * 0.78)); night.setAttribute('cy', f(C[1] - uy * R * 0.78));
    bodyg.setAttribute('cx', f(0.5 + 0.3 * ux)); bodyg.setAttribute('cy', f(0.5 + 0.3 * uy));
    hazeg.setAttribute('cx', f(C[0] + ux * 34)); hazeg.setAttribute('cy', f(C[1] + uy * 34));
    haze.setAttribute('opacity', f(0.7 + 0.3 * st.glow));
    // The planet's shadow falls on the far ring, away from the sun.
    const psi = Math.atan2(-Math.abs(Math.sin(rel)) - 0.3, -Math.cos(rel)) / DEG;
    flat.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(1 ${f(st.k)}) rotate(${f(psi)})`);
    umbra.setAttribute('height', f(2 * R)); umbra.setAttribute('y', -R);
    // The ring's shadow lies across the disk, opposite the sun's height.
    shade.setAttribute('d', oval(RO - 4, st.k, -Math.sin(rel) * 9) + oval(RI + 2, st.k, -Math.sin(rel) * 9));
    const m = st.m * DEG, mx = (RO + 4) * Math.cos(m), my = (RO + 4) * st.k * Math.sin(m), t = st.tilt * DEG;
    moon.setAttribute('cx', f(C[0] + mx * Math.cos(t) - my * Math.sin(t)));
    moon.setAttribute('cy', f(C[1] + mx * Math.sin(t) + my * Math.cos(t)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  const near = (t, from) => {
    while (t - from > 180) t -= 360;
    while (t - from < -180) t += 360;
    return t;
  };
  // The pointer is the sun; the day side and the shadows swing to it.
  const aim = p => {
    if (!p) return;
    const dx = p[0] - C[0], dy = p[1] - C[1];
    if (dx * dx + dy * dy < 100) return;
    tw({ sun: near(Math.atan2(dy, dx) / DEG, st.sun) }, 2);
  };
  return {
    enter(p) {
      tw({ k: 0.32, glow: 1, m: REST.m + 26 }, 2.5, 'power1.inOut');
      aim(p);
    },
    move: aim,
    leave() {
      tw({ ...REST, sun: near(REST.sun, st.sun) }, 2.4, 'power2.inOut');
    },
  };
}
