// Icon candidate: Star Chart, Transit. A swollen red giant; one small world crosses it.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 50;

export const markup = `<defs>
  <linearGradient id="sct-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sct-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.3"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sct-body" cx="0.45" cy="0.42" r="0.62"><stop offset="0" style="stop-color: oklch(0.86 0.13 70)"/><stop offset="0.45" style="stop-color: oklch(0.66 0.19 42)"/><stop offset="0.85" style="stop-color: oklch(0.44 0.16 30)"/><stop offset="1" style="stop-color: oklch(0.3 0.11 25)"/></radialGradient>
  <radialGradient id="sct-halo"><stop offset="0.55" style="stop-color: oklch(0.6 0.18 38); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.35 0.12 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sct-cell"><stop offset="0" style="stop-color: oklch(0.95 0.08 85); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.85 0.12 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sct-band"><stop offset="0" style="stop-color: oklch(0.12 0.03 30); stop-opacity: 0.5"/><stop offset="0.6" style="stop-color: oklch(0.12 0.03 30); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.12 0.03 30); stop-opacity: 0"/></radialGradient>
  <clipPath id="sct-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
</defs>
<circle class="halo" cx="${C[0]}" cy="${C[1]}" r="${R + 12}" fill="url(#sct-halo)"/>
<g class="star">
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sct-body)"/>
  <g clip-path="url(#sct-clip)">
    <g class="cells">
      <circle cx="46" cy="52" r="20" fill="url(#sct-cell)"/>
      <circle cx="80" cy="76" r="17" fill="url(#sct-cell)" opacity="0.7"/>
    </g>
    <!-- The smoke is soft by gradient: a blur that moves flickers. -->
    <g class="smoke">
      <ellipse cx="64" cy="87.5" rx="74" ry="5" fill="url(#sct-band)"/>
      <ellipse cx="64" cy="102" rx="74" ry="7" fill="url(#sct-band)"/>
    </g>
  </g>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sct-lit)"/>
  <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#sct-rim)" stroke-width="2"/>
</g>
<circle class="world" r="3.4" fill="oklch(0.08 0.01 30)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const star = svg.querySelector('.star'), halo = svg.querySelector('.halo');
  const cells = svg.querySelector('.cells'), smoke = svg.querySelector('.smoke'), world = svg.querySelector('.world');
  // x: the world on its chord. s: the star's swell. drift: the cells and smoke.
  const REST = { x: 84, s: 1, drift: 0, glow: 0.7 };
  const st = { ...REST, run: 0 };
  // The world crosses on a shallow tilted chord.
  const chord = x => C[1] - 10 + (x - C[0]) * 0.18;
  const paint = () => {
    const o = `${C[0]} ${C[1]}`;
    star.setAttribute('transform', `translate(${o}) scale(${f(st.s)}) translate(${-C[0]} ${-C[1]})`);
    halo.setAttribute('opacity', f(st.glow));
    halo.setAttribute('r', f((R + 12) * st.s));
    // The surface churns slowly while hovered.
    const w = 2 * Math.PI * st.run;
    cells.setAttribute('transform', `translate(${f(st.drift * (6 + 2 * Math.sin(w)))} ${f(st.drift * (-3 + 2 * Math.cos(w)))})`);
    smoke.setAttribute('transform', `translate(${f(st.drift * (-10 + 3 * Math.sin(w)))} 0)`);
    world.setAttribute('cx', f(st.x));
    world.setAttribute('cy', f(chord(st.x)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer pulls the world along its chord; it moves at a heavy pace.
  const aim = p => p && tw({ x: clamp(p[0], C[0] - R + 8, C[0] + R - 8) }, 1.8);
  let loop = null;
  return {
    enter(p) {
      tw({ s: 1.04, glow: 1, drift: 1 }, 2.6, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 18, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.2, 'power2.inOut');
    },
  };
}
