// Icon candidate: Star Chart, First Light. The first star burns a clear bubble in the dark fog.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const S = [52, 62];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// Shafts of light leak out through gaps in the fog: angle, length, width.
const RAYS = [[-150, 58, 5], [-104, 44, 3.5], [-62, 62, 6], [-18, 52, 4], [28, 66, 5.5], [74, 46, 3.5], [128, 56, 4.5], [176, 40, 3]];
const shaft = ([a, l, w], k) => {
  const p = (t, r) => `${f(S[0] + r * Math.cos(t * DEG))} ${f(S[1] + r * Math.sin(t * DEG))}`;
  return `M${p(a - 1, 4)}L${p(a - w / 2, l * k)}L${p(a + w / 2, l * k)}L${p(a + 1, 4)}Z`;
};

export const markup = `<defs>
  <radialGradient id="scf-fog" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.3 0.03 215); stop-opacity: 0.95"/><stop offset="0.7" style="stop-color: oklch(0.24 0.03 220); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.18 0.02 225); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scf-bank"><stop offset="0" style="stop-color: oklch(0.36 0.03 210); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.3 0.03 215); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scf-deep"><stop offset="0" style="stop-color: oklch(0.12 0.02 230); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.14 0.02 230); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scf-hole" class="hole" gradientUnits="userSpaceOnUse" cx="${S[0]}" cy="${S[1]}" r="24"><stop offset="0.7" style="stop-color: #000"/><stop offset="1" style="stop-color: #fff"/></radialGradient>
  <mask id="scf-clear" maskUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168"><rect x="-20" y="-20" width="168" height="168" fill="url(#scf-hole)"/></mask>
  <radialGradient id="scf-front"><stop offset="0.66" style="stop-color: oklch(0.9 0.06 200); stop-opacity: 0"/><stop offset="0.78" style="stop-color: oklch(0.92 0.06 200); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.8 0.07 210); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scf-ray" gradientUnits="userSpaceOnUse" cx="${S[0]}" cy="${S[1]}" r="66"><stop offset="0" style="stop-color: oklch(0.96 0.04 210); stop-opacity: 0.9"/><stop offset="0.4" style="stop-color: oklch(0.88 0.05 210); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.8 0.05 215); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scf-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.96 0.05 220); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.8 0.1 230); stop-opacity: 0"/></radialGradient>
</defs>
<!-- The fog of the young universe; the star clears a bubble in it. -->
<g mask="url(#scf-clear)">
  <circle cx="64" cy="64" r="64" fill="url(#scf-fog)"/>
  <ellipse cx="92" cy="40" rx="34" ry="22" fill="url(#scf-bank)"/>
  <ellipse cx="34" cy="98" rx="30" ry="18" fill="url(#scf-bank)" opacity="0.8"/>
  <ellipse cx="96" cy="94" rx="28" ry="24" fill="url(#scf-deep)"/>
  <ellipse cx="26" cy="34" rx="24" ry="18" fill="url(#scf-deep)" opacity="0.8"/>
</g>
<!-- The light leaks out in shafts, lit by the fog it crosses. -->
<g class="rays">${RAYS.map((_, i) => `<path class="ray" data-i="${i}" fill="url(#scf-ray)" opacity="0.22"/>`).join('')}</g>
<!-- The front, where the fog lights up: a glow band, a soft stroke, a thin line. -->
<circle class="front" r="30" fill="url(#scf-front)"/>
<circle class="edge" data-o="0.14" fill="none" stroke="oklch(0.92 0.05 205)" stroke-width="5"/>
<circle class="edge" data-o="0.5" fill="none" stroke="oklch(0.95 0.04 205)" stroke-width="0.9"/>
<circle class="glow" cx="${S[0]}" cy="${S[1]}" r="12" fill="url(#scf-star)"/>
<ellipse cx="${S[0]}" cy="${S[1]}" rx="18" ry="0.9" fill="url(#scf-star)"/>
<circle cx="${S[0]}" cy="${S[1]}" r="2.2" fill="#fff"/>
<!-- One more first star, far off, for scale. -->
<circle cx="104" cy="28" r="5" fill="none" stroke="oklch(0.9 0.05 205)" stroke-width="0.6" opacity="0.35"/>
<circle cx="104" cy="28" r="3" fill="url(#scf-star)" opacity="0.7"/>
<circle cx="104" cy="28" r="0.8" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hole = svg.querySelector('.hole'), front = svg.querySelector('.front'), glow = svg.querySelector('.glow');
  const edges = [...svg.querySelectorAll('.edge')], rays = [...svg.querySelectorAll('.ray')];
  // r: the bubble's reach. ox, oy: where it breaks out fastest. lit: the light. run: the flicker, in loops.
  const REST = { r: 20, ox: 0, oy: 0, lit: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const x = S[0] + st.ox, y = S[1] + st.oy;
    hole.setAttribute('cx', f(x)); hole.setAttribute('cy', f(y)); hole.setAttribute('r', f(st.r * 1.25));
    front.setAttribute('cx', f(x)); front.setAttribute('cy', f(y)); front.setAttribute('r', f(st.r * 1.28));
    edges.forEach(e => {
      e.setAttribute('cx', f(x)); e.setAttribute('cy', f(y)); e.setAttribute('r', f(st.r));
      e.setAttribute('opacity', f(+e.dataset.o * (0.7 + 0.6 * st.lit)));
    });
    // Each shaft waxes and wanes on its own beat, as fog drifts across.
    const T = 2 * Math.PI * st.run;
    rays.forEach(e => {
      const i = +e.dataset.i, w = st.lit * Math.sin(T * (1 + i % 3) + i * 2.3);
      e.setAttribute('d', shaft(RAYS[i], 0.75 + 0.25 * st.lit + 0.06 * w));
      e.setAttribute('opacity', f(0.16 + 0.16 * st.lit + 0.1 * w));
    });
    glow.setAttribute('r', f(11 + 5 * st.lit));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The bubble breaks out fastest toward the pointer.
  const aim = p => p && tw({ ox: clamp((p[0] - S[0]) * 0.12, -6, 6), oy: clamp((p[1] - S[1]) * 0.12, -6, 6) }, 2.6);
  let loop = null;
  return {
    enter(p) {
      tw({ r: 30, lit: 1 }, 3.2, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 14, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 3, 'power2.inOut');
    },
  };
}
