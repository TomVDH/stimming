// Icon candidate: Star Chart, Hypernova. A giant star tears apart and fires two beams across the sky.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [62, 66];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The torn envelope: a lumpy edge, never a clean circle.
const blob = (R, s = 0) => 'M' + Array.from({ length: 72 }, (_, i) => {
  const t = i * 5 * DEG, r = R * (1 + 0.07 * Math.sin(3 * t + 1 + s) + 0.05 * Math.sin(7 * t + 2 - s) + 0.03 * Math.sin(11 * t + s));
  return `${f(C[0] + r * Math.cos(t))} ${f(C[1] + r * Math.sin(t))}`;
}).join('L') + 'Z';
// One beam: a thin cone from the core; w is its half angle.
const beam = (a, L, w) => {
  const p = (t, r) => `${f(C[0] + r * Math.cos(t * DEG))} ${f(C[1] + r * Math.sin(t * DEG))}`;
  return [0, 180].map(o => `M${p(a + o - 40, 0.8)}L${p(a + o - w, L)}L${p(a + o + w, L)}L${p(a + o + 40, 0.8)}Z`).join('');
};

export const markup = `<defs>
  <radialGradient id="sc5h-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.72" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sc5h-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sc5h-x)"/></mask>
  <radialGradient id="sc5h-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="66"><stop offset="0" style="stop-color: oklch(0.55 0.1 45); stop-opacity: 0.45"/><stop offset="0.45" style="stop-color: oklch(0.32 0.06 35); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.18 0.03 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5h-cloud" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="21"><stop offset="0" style="stop-color: oklch(0.97 0.05 85)"/><stop offset="0.25" style="stop-color: oklch(0.82 0.13 60); stop-opacity: 0.9"/><stop offset="0.6" style="stop-color: oklch(0.55 0.15 38); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.32 0.1 28); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sc5h-lane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.1 0.03 30); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.1 0.03 30); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.1 0.03 30); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sc5h-veil" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="40"><stop offset="0.4" style="stop-color: oklch(0.6 0.12 40); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.4 0.08 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5h-beam" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="86"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.93 0.05 230); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.8 0.08 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5h-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.96 0.04 220); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 240); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc5h-clip"><path d="${blob(18)}"/></clipPath>
</defs>
<g mask="url(#sc5h-fade)">
  <circle cx="${C[0]}" cy="${C[1]}" r="66" fill="url(#sc5h-haze)"/>
  <!-- Shells the star threw off before: faint, ragged. -->
  <path class="veil" d="${blob(30, 2)}" fill="url(#sc5h-veil)"/>
  <path d="${blob(30, 2)}" fill="none" stroke="oklch(0.7 0.12 40)" stroke-width="0.4" opacity="0.14"/>
  <!-- The beams: a wide faint cone and a thin hard one. -->
  <path class="beam" data-w="3.2" fill="url(#sc5h-beam)" opacity="0.18"/>
  <path class="beam" data-w="0.7" fill="url(#sc5h-beam)" opacity="0.9"/>
</g>
<g class="cloud">
  <path d="${blob(18)}" fill="url(#sc5h-cloud)"/>
  <!-- A dark lane of dust girdles the star, square to the beams. -->
  <g clip-path="url(#sc5h-clip)">
    <rect class="lane" x="${C[0] - 30}" y="${C[1] - 5}" width="60" height="10" fill="url(#sc5h-lane)"/>
  </g>
</g>
<circle class="core" cx="${C[0]}" cy="${C[1]}" r="7" fill="url(#sc5h-core)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="1.4" fill="#fff"/>
<!-- One far galaxy, for scale. -->
<g transform="translate(104 26) rotate(-20)"><ellipse rx="4" ry="1.3" fill="url(#sc5h-core)" opacity="0.5"/><circle r="0.6" fill="#fff" opacity="0.8"/></g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const beams = [...svg.querySelectorAll('.beam')], lanes = [...svg.querySelectorAll('.lane')];
  const cloud = svg.querySelector('.cloud'), core = svg.querySelector('.core');
  // a: the beams' axis, in degrees. fire: how far the beams reach. b: the blast's light. run: the flicker, in loops.
  const REST = { a: -34, fire: 0, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The beams and core flicker after the blast; the flicker scales with fire.
    const T = 2 * Math.PI * st.run, fl = st.fire * (0.6 * Math.sin(2 * T + 0.4) + 0.4 * Math.sin(3 * T + 2.1));
    const L = 22 + 62 * st.fire + 4 * fl;
    beams.forEach(e => e.setAttribute('d', beam(st.a, L, +e.dataset.w)));
    // The dust lane lies square to the beams.
    lanes.forEach(e => e.setAttribute('transform', `rotate(${f(st.a + 90)} ${C[0]} ${C[1]})`));
    cloud.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${f(1 + 0.12 * st.fire)}) translate(${-C[0]} ${-C[1]})`);
    core.setAttribute('r', f(7 + 9 * st.b + 1.2 * fl));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The beams swing to the pointer; either end may point at it.
  const aim = p => {
    if (!p) return;
    let a = Math.atan2(p[1] - C[1], p[0] - C[0]) / DEG;
    if (a > 90) a -= 180;
    if (a < -90) a += 180;
    tw({ a: clamp(a, -80, 80) }, 2.8, 'power2.inOut');
  };
  let blast = null, loop = null;
  return {
    enter(p) {
      blast?.kill();
      // The light peaks as the beams break out, then holds lower.
      blast = gsap.timeline({ onUpdate: paint })
        .to(st, { fire: 1, duration: 2.4, ease: 'power3.out' })
        .to(st, { b: 1, duration: 0.5, ease: 'power2.out' }, 0)
        .to(st, { b: 0.35, duration: 2.2, ease: 'power2.inOut' }, 0.5);
      // Whole beats per loop, so each loop joins the next.
      loop ??= gsap.to(st, { run: '+=1', duration: 7, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      blast?.kill(); blast = null;
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
