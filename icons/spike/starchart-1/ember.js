// Icon candidate: Star Chart, Ember. The last star, cooling to black in an empty dark.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [60, 68], R = 26;
const f = n => +n.toFixed(2);
// A fixed scatter in 0..1, so every draw shows the same crust.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Seams: some edges of an uneven three-way mesh, so plates join into floes.
const SEAMS = (() => {
  const P = (i, j) => [C[0] + (i + (j & 1) * 0.5) * 10 + (hash(i * 31 + j) - 0.5) * 7, C[1] + j * 8.7 + (hash(i * 17 + j * 7 + 5) - 0.5) * 7];
  const seg = (a, b) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
  const out = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const a = P(i, j), o = j & 1;
    if (hash(i * 7 + j * 13) > 0.45) out.push(seg(a, P(i + 1, j)));
    if (hash(i * 11 + j * 3 + 2) > 0.45) out.push(seg(a, P(i + o - 1, j + 1)));
    if (hash(i * 5 + j * 19 + 9) > 0.45) out.push(seg(a, P(i + o, j + 1)));
  }
  return out.join('');
})();

export const markup = `<defs>
  <linearGradient id="scm-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.85 0.1 50); stop-opacity: 0.45"/><stop offset="0.5" style="stop-color: oklch(0.85 0.1 50); stop-opacity: 0"/></linearGradient>
  <radialGradient id="scm-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: oklch(0.8 0.12 50); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.8 0.12 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-body" cx="0.44" cy="0.42" r="0.6"><stop offset="0" style="stop-color: oklch(0.3 0.1 32)"/><stop offset="0.6" style="stop-color: oklch(0.17 0.05 28)"/><stop offset="1" style="stop-color: oklch(0.08 0.02 25)"/></radialGradient>
  <radialGradient id="scm-halo"><stop offset="0.4" style="stop-color: oklch(0.45 0.16 30); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.25 0.08 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0" style="stop-color: oklch(0.28 0.06 30); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.15 0.02 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-cell"><stop offset="0" style="stop-color: oklch(0.72 0.18 45); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.55 0.18 35); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-hot"><stop offset="0" style="stop-color: oklch(0.9 0.13 70); stop-opacity: 0.85"/><stop offset="0.4" style="stop-color: oklch(0.7 0.18 45); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.55 0.17 35); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-world" cx="0.15" cy="0.85" r="0.9"><stop offset="0" style="stop-color: oklch(0.5 0.12 35)"/><stop offset="0.45" style="stop-color: oklch(0.14 0.02 30)"/><stop offset="1" style="stop-color: oklch(0.06 0.01 30)"/></radialGradient>
  <clipPath id="scm-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
</defs>
<circle class="haze" cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#scm-haze)"/>
<circle class="halo" cx="${C[0]}" cy="${C[1]}" r="${R * 2}" fill="url(#scm-halo)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scm-body)"/>
<g clip-path="url(#scm-clip)">
  <!-- Slow cells still glow under a crust that is going dark. -->
  <g class="cells">
    <circle cx="${C[0] - 8}" cy="${C[1] - 9}" r="12" fill="url(#scm-cell)"/>
    <circle cx="${C[0] + 10}" cy="${C[1] + 4}" r="9" fill="url(#scm-cell)" opacity="0.7"/>
    <circle cx="${C[0] - 4}" cy="${C[1] + 12}" r="8" fill="url(#scm-cell)" opacity="0.6"/>
  </g>
  <!-- Glowing seams split the dark crust: a soft band, then a bright line. -->
  <g class="seams" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <path d="${SEAMS}" stroke="oklch(0.62 0.19 38)" stroke-width="2.6" opacity="0.3"/>
    <path d="${SEAMS}" stroke="oklch(0.85 0.15 60)" stroke-width="0.7" opacity="0.7"/>
  </g>
  <circle class="hot" r="14" fill="url(#scm-hot)"/>
</g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scm-lit)"/>
<circle class="rim" cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#scm-rim)" stroke-width="2"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R + 2.4}" fill="none" stroke="oklch(0.55 0.15 35)" stroke-width="0.7" opacity="0.25"/>
<!-- One dead world, lit only on the side that faces the ember. -->
<circle cx="102" cy="32" r="3.6" fill="url(#scm-world)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hot = svg.querySelector('.hot'), cells = svg.querySelector('.cells'), seams = svg.querySelector('.seams');
  const halo = svg.querySelector('.halo'), haze = svg.querySelector('.haze');
  // heat: the glow the pointer stirs. b: one slow breath. hx, hy: the hot side.
  const REST = { heat: 0.2, b: 0, hx: -6, hy: -6 };
  const st = { ...REST };
  const paint = () => {
    const h = st.heat * (0.75 + 0.25 * st.b);
    hot.setAttribute('cx', f(C[0] + st.hx)); hot.setAttribute('cy', f(C[1] + st.hy));
    hot.setAttribute('opacity', f(0.15 + 0.85 * h));
    hot.setAttribute('r', f(10 + 8 * h));
    cells.setAttribute('opacity', f(0.35 + 0.65 * h));
    seams.setAttribute('opacity', f(0.45 + 0.55 * h));
    halo.setAttribute('opacity', f(0.3 + 0.6 * h));
    haze.setAttribute('opacity', f(0.7 + 0.3 * h));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The ember glows hottest on the side nearest the pointer, as if breathed on.
  const aim = p => p && tw({ hx: clamp((p[0] - C[0]) * 0.3, -12, 12), hy: clamp((p[1] - C[1]) * 0.3, -12, 12) }, 2.4);
  let breath = null;
  return {
    enter(p) {
      tw({ heat: 1 }, 2.6, 'power1.inOut');
      breath ??= gsap.to(st, { b: 1, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      // The breath stops once the glow has died down.
      gsap.to(st, { heat: REST.heat, hx: REST.hx, hy: REST.hy, duration: 2.8, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { breath?.kill(); breath = null; st.b = 0; } });
    },
  };
}
