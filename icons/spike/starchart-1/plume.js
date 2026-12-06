// Icon candidate: Star Chart, Plume. A dark ice moon, lit from behind, vents jets into space.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 116], R = 54;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const POLE = [C[0], C[1] - R];
const at = (a, r = R) => [C[0] + r * Math.cos(a * DEG), C[1] + r * Math.sin(a * DEG)];
// The jets: limb angle, length, width at the tip, beat phase, lean.
const JETS = [[-115, 22, 6, 0.1, 6], [-104, 38, 11, 0.6, -3], [-99, 50, 6, 0.3, 5], [-90, 44, 13, 0.8, -6], [-85, 58, 7, 0.45, 2], [-75, 30, 10, 0.9, -8], [-67, 20, 6, 0.2, 4]];
// A jet is a long thin wedge, set square to the limb.
const jet = ([a, l, w, , lean], k, wk) => {
  const b = at(a), d = (a + lean) * DEG, n = [-Math.sin(d), Math.cos(d)], L = l * k, W = w * wk / 2;
  const t = [b[0] + L * Math.cos(d), b[1] + L * Math.sin(d)];
  const q = (p, s) => `${f(p[0] + n[0] * s)} ${f(p[1] + n[1] * s)}`;
  return `M${q(b, -0.7)}L${q(t, -W)}L${q(t, W)}L${q(b, 0.7)}Z`;
};
const arc = r => { const a = at(-172, r), b = at(-8, r); return `M${f(a[0])} ${f(a[1])}A${r} ${r} 0 0 1 ${f(b[0])} ${f(b[1])}`; };

export const markup = `<defs>
  <linearGradient id="scu-y" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="128"><stop offset="0.78" style="stop-color: #fff"/><stop offset="0.97" style="stop-color: #000"/></linearGradient>
  <mask id="scu-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#scu-y)"/></mask>
  <linearGradient id="scu-ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.85 0.03 220); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.85 0.03 220)"/><stop offset="1" style="stop-color: oklch(0.85 0.03 220); stop-opacity: 0"/></linearGradient>
  <radialGradient id="scu-haze" gradientUnits="userSpaceOnUse" cx="${POLE[0]}" cy="${POLE[1]}" r="70"><stop offset="0" style="stop-color: oklch(0.6 0.05 220); stop-opacity: 0.4"/><stop offset="0.5" style="stop-color: oklch(0.35 0.04 230); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.2 0.02 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scu-bloom" class="bloom" gradientUnits="userSpaceOnUse" r="40"><stop offset="0" style="stop-color: oklch(0.97 0.03 90); stop-opacity: 0.55"/><stop offset="0.4" style="stop-color: oklch(0.85 0.04 210); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.6 0.04 220); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scu-jet" gradientUnits="userSpaceOnUse" cx="${POLE[0]}" cy="${POLE[1] + 6}" r="62"><stop offset="0" style="stop-color: oklch(0.97 0.03 210); stop-opacity: 0.95"/><stop offset="0.45" style="stop-color: oklch(0.9 0.04 215); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.8 0.04 220); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scu-halo" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${R + 12}"><stop offset="${f(R / (R + 12))}" style="stop-color: oklch(0.85 0.04 215); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.6 0.04 220); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scu-rim" class="rimlit" gradientUnits="userSpaceOnUse" r="60"><stop offset="0" style="stop-color: #fff"/><stop offset="0.5" style="stop-color: oklch(0.9 0.04 210); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.8 0.04 220); stop-opacity: 0.05"/></radialGradient>
  <radialGradient id="scu-body" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1] - 20}" r="${R + 10}"><stop offset="0" style="stop-color: oklch(0.08 0.01 250)"/><stop offset="0.8" style="stop-color: oklch(0.12 0.015 240)"/><stop offset="1" style="stop-color: oklch(0.22 0.025 225)"/></radialGradient>
  <clipPath id="scu-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
</defs>
<circle cx="${POLE[0]}" cy="${POLE[1]}" r="70" fill="url(#scu-haze)"/>
<!-- The parent world's rings, edge on, far behind: a hairline across the dark. -->
<path d="M0 34L128 26" stroke="url(#scu-ring)" stroke-width="2.4" opacity="0.06"/>
<path d="M0 34L128 26" stroke="url(#scu-ring)" stroke-width="0.5" opacity="0.32"/>
<circle cx="22" cy="18" r="0.7" fill="oklch(0.95 0.03 220)" opacity="0.5"/>
<circle cx="110" cy="48" r="0.6" fill="oklch(0.95 0.03 220)" opacity="0.4"/>
<ellipse class="bloomer" rx="44" ry="30" fill="url(#scu-bloom)"/>
<!-- The vapour the jets leave hangs over the vents. -->
<ellipse cx="${POLE[0] + 2}" cy="${POLE[1] - 18}" rx="30" ry="22" fill="url(#scu-jet)" class="vapour" opacity="0.18"/>
<!-- Each jet is a wide faint fan and a thin bright core: no blur. -->
<g class="jets">${JETS.map((_, i) => `<path class="jet" data-i="${i}" data-wk="1" fill="url(#scu-jet)" opacity="0.3"/><path class="jet" data-i="${i}" data-wk="0.2" fill="url(#scu-jet)" opacity="0.75"/>`).join('')}</g>
<g mask="url(#scu-fade)">
  <circle cx="${C[0]}" cy="${C[1]}" r="${R + 12}" fill="url(#scu-halo)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scu-body)"/>
  <!-- The cracks the jets rise from, and old ridges, catch a little light. -->
  <g clip-path="url(#scu-clip)" fill="none" stroke="oklch(0.7 0.04 215)" stroke-linecap="round">
    <path d="M44 68Q56 64 70 66T88 70" stroke-width="0.6" opacity="0.22"/>
    <path d="M40 75Q55 70 72 72T92 77" stroke-width="0.5" opacity="0.16"/>
    <path d="M46 83Q60 79 76 81" stroke-width="0.5" opacity="0.1"/>
    <path d="M24 96Q34 90 30 82" stroke-width="0.4" opacity="0.07"/>
    <path d="M100 94Q94 88 98 80" stroke-width="0.4" opacity="0.07"/>
  </g>
  <!-- The rim, lit from behind: a soft band, a thin line, a faint second ring. -->
  <path d="${arc(R)}" fill="none" stroke="url(#scu-rim)" stroke-width="4" opacity="0.28"/>
  <path d="${arc(R)}" fill="none" stroke="url(#scu-rim)" stroke-width="0.9"/>
  <path d="${arc(R + 3)}" fill="none" stroke="url(#scu-rim)" stroke-width="0.5" opacity="0.25"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const jets = [...svg.querySelectorAll('.jet')], rim = svg.querySelector('.rimlit');
  const bloom = svg.querySelector('.bloom'), bloomer = svg.querySelector('.bloomer'), vapour = svg.querySelector('.vapour');
  // vent: the jets' force. sun: the hidden sun, left to right. live: the beat. run: one beat.
  const REST = { vent: 0.45, sun: 0, live: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const a = -90 + 38 * st.sun, h = at(a, R + 2), b = at(a, R + 14);
    rim.setAttribute('cx', f(h[0])); rim.setAttribute('cy', f(h[1]));
    bloom.setAttribute('cx', f(b[0])); bloom.setAttribute('cy', f(b[1]));
    bloomer.setAttribute('cx', f(b[0])); bloomer.setAttribute('cy', f(b[1]));
    bloomer.setAttribute('opacity', f(0.55 + 0.45 * st.vent));
    vapour.setAttribute('opacity', f(0.1 + 0.16 * st.vent));
    jets.forEach(e => {
      const j = JETS[+e.dataset.i];
      const beat = 1 + 0.1 * st.live * Math.sin(2 * Math.PI * (st.run + j[3]));
      e.setAttribute('d', jet(j, (0.55 + 0.45 * st.vent) * beat, +e.dataset.wk));
      // Jets near the hidden sun scatter the most light.
      const near = 1 - Math.min(1, Math.abs(j[0] - a) / 70);
      e.setAttribute('opacity', f((+e.dataset.wk < 1 ? 0.7 : 0.22) * (0.45 + 0.35 * st.vent + 0.35 * near)));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer moves the hidden sun along the limb.
  const aim = p => p && tw({ sun: clamp((p[0] - C[0]) / 50, -1, 1) }, 2.4, 'power2.inOut');
  let beat = null;
  return {
    enter(p) {
      tw({ vent: 1, live: 1 }, 2.6, 'power1.inOut');
      // One loop is one beat of every jet, so it joins up.
      beat ??= gsap.fromTo(st, { run: 0 }, { run: 1, duration: 5, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      // The beat stops once the jets have settled.
      gsap.to(st, { ...REST, duration: 2.8, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { beat?.kill(); beat = null; } });
    },
  };
}
