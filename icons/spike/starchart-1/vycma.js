// Icon candidate: Star Chart, VY Canis Majoris. A colossal red star, half lost in its own dust.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 46;
const f = n => +n.toFixed(2);
// An arc round the star at radius r, from angle a to b in degrees.
const arc = (r, a, b) => {
  const p = t => `${f(C[0] + r * Math.cos(t * Math.PI / 180))} ${f(C[1] + r * Math.sin(t * Math.PI / 180))}`;
  return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`;
};

export const markup = `<defs>
  <linearGradient id="scv-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.55"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scv-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.22"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-body" cx="0.4" cy="0.38" r="0.66"><stop offset="0" style="stop-color: oklch(0.8 0.14 55)"/><stop offset="0.4" style="stop-color: oklch(0.6 0.19 35)"/><stop offset="0.8" style="stop-color: oklch(0.42 0.16 28)"/><stop offset="1" style="stop-color: oklch(0.28 0.11 25)"/></radialGradient>
  <radialGradient id="scv-haze"><stop offset="0.5" style="stop-color: oklch(0.5 0.17 30); stop-opacity: 0.45"/><stop offset="0.75" style="stop-color: oklch(0.35 0.12 28); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.2 0.06 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-dust"><stop offset="0" style="stop-color: oklch(0.08 0.02 30); stop-opacity: 1"/><stop offset="0.65" style="stop-color: oklch(0.1 0.03 30); stop-opacity: 0.88"/><stop offset="1" style="stop-color: oklch(0.14 0.03 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-edge"><stop offset="0.6" style="stop-color: oklch(0.7 0.16 45); stop-opacity: 0"/><stop offset="0.85" style="stop-color: oklch(0.72 0.15 48); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.6 0.15 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-cell"><stop offset="0" style="stop-color: oklch(0.88 0.12 65); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.8 0.14 55); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scv-cool"><stop offset="0" style="stop-color: oklch(0.3 0.12 28); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.32 0.12 28); stop-opacity: 0"/></radialGradient>
  <clipPath id="scv-disc"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
  <clipPath id="scv-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R + 10}"/></clipPath>
</defs>
<circle class="haze" cx="${C[0]}" cy="${C[1]}" r="${R + 18}" fill="url(#scv-haze)"/>
<g class="body">
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scv-body)"/>
  <!-- A few giant convection cells: hot rising, cool sinking. -->
  <g clip-path="url(#scv-disc)"><g class="cells">
    <circle cx="44" cy="46" r="24" fill="url(#scv-cell)"/>
    <circle cx="72" cy="38" r="15" fill="url(#scv-cell)" opacity="0.7"/>
    <circle cx="62" cy="62" r="13" fill="url(#scv-cool)"/>
    <circle cx="34" cy="76" r="12" fill="url(#scv-cool)" opacity="0.8"/>
  </g></g>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scv-lit)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#scv-rim)" stroke-width="2"/>
</g>
<!-- The star's thin outer air is two strokes, not a blur. -->
<circle class="air" data-o="0.06" cx="${C[0]}" cy="${C[1]}" r="${R + 4}" fill="none" stroke="oklch(0.75 0.15 45)" stroke-width="4"/>
<circle class="air" data-o="0.14" cx="${C[0]}" cy="${C[1]}" r="${R + 4}" fill="none" stroke="oklch(0.8 0.13 50)" stroke-width="0.8"/>
<!-- The star's own dust: three big soft clouds that merge into one veil. -->
<g clip-path="url(#scv-clip)"><g class="veil">
  <ellipse cx="86" cy="84" rx="44" ry="38" fill="url(#scv-dust)"/>
  <ellipse cx="56" cy="106" rx="34" ry="22" fill="url(#scv-dust)"/>
  <ellipse cx="106" cy="54" rx="24" ry="32" fill="url(#scv-dust)"/>
  <path d="${arc(R + 2, 20, 75)}" fill="none" stroke="oklch(0.7 0.15 42)" stroke-width="1.2" stroke-linecap="round" opacity="0.35"/>
  <path d="${arc(R + 7, 40, 110)}" fill="none" stroke="oklch(0.65 0.14 40)" stroke-width="1" stroke-linecap="round" opacity="0.25"/>
</g></g>
<!-- Light scatters off the veil's edge, a soft warm lining. -->
<circle class="lining" cx="${C[0]}" cy="${C[1]}" r="${R + 6}" fill="url(#scv-edge)" opacity="0.5"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const veil = svg.querySelector('.veil'), body = svg.querySelector('.body');
  const haze = svg.querySelector('.haze'), lining = svg.querySelector('.lining');
  const cells = svg.querySelector('.cells'), air = [...svg.querySelectorAll('.air')];
  // vx, vy: the veil's drift. s: the star's slow swell. glow: the haze.
  const REST = { vx: 0, vy: 0, s: 1, glow: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The dust veil drifts in a slow loop while hovered.
    const w = 2 * Math.PI * st.run;
    veil.setAttribute('transform', `translate(${f(st.vx + 2.5 * Math.sin(w) * st.glow)} ${f(st.vy + 1.8 * Math.sin(2 * w) * st.glow)})`);
    body.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${f(st.s)}) translate(${-C[0]} ${-C[1]})`);
    haze.setAttribute('opacity', f(0.7 + 0.3 * st.glow));
    lining.setAttribute('opacity', f(0.4 + 0.4 * st.glow));
    // The cells shift a little as the star brightens.
    cells.setAttribute('transform', `translate(${f(3 * st.glow)} ${f(2 * st.glow)})`);
    air.forEach(e => e.setAttribute('opacity', f(+e.dataset.o * (0.8 + 0.6 * st.glow))));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer pushes the veil away, so more of the star shows near it.
  const aim = p => p && tw({ vx: clamp(-(p[0] - C[0]) * 0.18, -10, 10) + 4, vy: clamp(-(p[1] - C[1]) * 0.18, -10, 10) + 4 }, 2.4);
  let loop = null;
  return {
    enter(p) {
      tw({ s: 1.03, glow: 1 }, 2.6, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 24, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p || [44, 44]);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  };
}
