// Icon candidate: Star Chart, Fade. A brown dwarf never lights; it hides the stars and slowly cools.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [62, 66], R = 30;
const f = n => +n.toFixed(2);
// A fixed scatter in 0..1, so every draw shows the same stars.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
const STARS = Array.from({ length: 70 }, (_, i) => [f(-10 + hash(i) * 148), f(-10 + hash(i + 300) * 148), f(0.3 + hash(i + 600) ** 3 * 0.9), f(0.25 + 0.6 * hash(i + 900))]);

export const markup = `<defs>
  <radialGradient id="sc5f-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.75" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sc5f-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sc5f-x)"/></mask>
  <linearGradient id="sc5f-band" x1="0" y1="1" x2="1" y2="0"><stop offset="0.2" style="stop-color: oklch(0.4 0.06 320); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.45 0.07 330); stop-opacity: 0.4"/><stop offset="0.8" style="stop-color: oklch(0.4 0.06 300); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sc5f-body" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${R}"><stop offset="0" style="stop-color: oklch(0.2 0.06 25)"/><stop offset="0.7" style="stop-color: oklch(0.1 0.03 20)"/><stop offset="1" style="stop-color: oklch(0.06 0.015 15)"/></radialGradient>
  <radialGradient id="sc5f-heat" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${R}"><stop offset="0" style="stop-color: oklch(0.45 0.14 30); stop-opacity: 0.7"/><stop offset="0.6" style="stop-color: oklch(0.32 0.12 22); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.2 0.08 15); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sc5f-belt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.05 0.01 20); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.05 0.01 20); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.05 0.01 20); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sc5f-halo" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${R + 8}"><stop offset="${f(R / (R + 8))}" style="stop-color: oklch(0.4 0.12 20); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.3 0.08 15); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc5f-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
</defs>
<!-- The sky behind: a faint band of the galaxy and its stars. -->
<g mask="url(#sc5f-fade)">
  <g class="sky">
    <rect x="-20" y="-20" width="168" height="168" fill="url(#sc5f-band)"/>
    ${STARS.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.95 0.03 230)" opacity="${o}"/>`).join('')}
  </g>
</g>
<!-- The failed star: a dark disc, warm only deep inside. -->
<circle class="halo" cx="${C[0]}" cy="${C[1]}" r="${R + 8}" fill="url(#sc5f-halo)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sc5f-body)"/>
<g clip-path="url(#sc5f-clip)">
  <circle class="heat" cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sc5f-heat)"/>
  <!-- Soft dark belts of cloud cross its face. -->
  <rect class="belt" data-k="1" x="${C[0] - R - 8}" y="${C[1] - 14}" width="${2 * R + 16}" height="9" fill="url(#sc5f-belt)"/>
  <rect class="belt" data-k="-0.7" x="${C[0] - R - 8}" y="${C[1] + 2}" width="${2 * R + 16}" height="12" fill="url(#sc5f-belt)" opacity="0.8"/>
</g>
<circle class="rim" cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="oklch(0.5 0.14 22)" stroke-width="0.6" opacity="0.35"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sky = svg.querySelector('.sky'), belts = [...svg.querySelectorAll('.belt')], heat = svg.querySelector('.heat'), halo = svg.querySelector('.halo'), rim = svg.querySelector('.rim');
  // h: the warmth left in it. px, py: our sidestep against the far stars. b: hover. run: the belts' sway, in loops.
  const REST = { h: 0.2, px: 0, py: 0, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const w = Math.sin(2 * Math.PI * st.run) * st.b;
    belts.forEach(e => e.setAttribute('transform', `translate(${f(7 * w * +e.dataset.k)} 0)`));
    sky.setAttribute('transform', `translate(${f(st.px)} ${f(st.py)})`);
    heat.setAttribute('opacity', f(0.3 + 0.7 * st.h * (1 + 0.2 * Math.sin(4 * Math.PI * st.run) * st.b)));
    halo.setAttribute('opacity', f(0.4 + 0.6 * st.h));
    rim.setAttribute('opacity', f(0.2 + 0.35 * st.h));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The far stars slide a little against the near dark disc.
  const aim = p => p && tw({ px: clamp((C[0] - p[0]) * 0.12, -8, 8), py: clamp((C[1] - p[1]) * 0.12, -8, 8) }, 2.6, 'power2.inOut');
  let glow = null, sway = null;
  return {
    enter(p) {
      glow?.kill();
      tw({ b: 1 }, 2, 'power1.inOut');
      sway ??= gsap.to(st, { run: '+=1', duration: 8, ease: 'none', repeat: -1, onUpdate: paint });
      // A last warmth wells up, then slowly cools away.
      glow = gsap.timeline({ onUpdate: paint }).to(st, { h: 1, duration: 1.6, ease: 'power2.out' }).to(st, { h: 0.45, duration: 5, ease: 'power1.inOut' });
      aim(p);
    },
    move: aim,
    leave() {
      glow?.kill(); glow = null;
      sway?.kill(); sway = null;
      // The sway scales with b, so it calms as b falls.
      tw({ ...REST }, 3, 'power2.inOut');
    },
  };
}
