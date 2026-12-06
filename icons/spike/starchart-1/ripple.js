// Icon candidate: Star Chart, Ripple. Two dead stars circle close; space ripples out from them.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], K = 0.62, TILT = -12, RMAX = 60;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The wave: two spiral arms from the pair, turned by ph, one gap apart per half turn.
const spiral = (ph, gap, side) => {
  const top = (RMAX - 4) / gap * Math.PI;
  // About 28 points per half turn keep the curve smooth.
  const n = Math.ceil(top / Math.PI * 28);
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const th = i / n * top, r = 4 + gap * th / Math.PI, a = th + ph + side * Math.PI;
    return [r * Math.cos(a), r * Math.sin(a) * K];
  });
  return 'M' + pts.map(q => `${f(q[0])} ${f(q[1])}`).join('L');
};
const arm = (w, o) => [0, 1].map(side => `<path class="wave" data-side="${side}" data-o="${o}" fill="none" stroke="url(#scr-fade)" stroke-width="${w}" stroke-linecap="round"/>`).join('');

export const markup = `<defs>
  <radialGradient id="scr-haze"><stop offset="0" style="stop-color: oklch(0.55 0.06 240); stop-opacity: 0.45"/><stop offset="0.5" style="stop-color: oklch(0.35 0.05 250); stop-opacity: 0.15"/><stop offset="1" style="stop-color: oklch(0.22 0.03 255); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scr-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.96 0.04 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scr-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${RMAX}" gradientTransform="scale(1 ${K})"><stop offset="0" style="stop-color: oklch(0.95 0.04 230)"/><stop offset="0.6" style="stop-color: oklch(0.88 0.05 235); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.8 0.06 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scr-well"><stop offset="0" style="stop-color: oklch(0.04 0.006 260)"/><stop offset="0.6" style="stop-color: oklch(0.08 0.01 255); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.1 0.01 255); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse class="haze" cx="${C[0]}" cy="${C[1]}" rx="64" ry="54" fill="url(#scr-haze)"/>
<circle cx="22" cy="30" r="0.8" fill="oklch(0.95 0.03 230)" opacity="0.6"/>
<circle cx="108" cy="96" r="0.7" fill="oklch(0.95 0.03 230)" opacity="0.5"/>
<circle cx="100" cy="24" r="0.6" fill="oklch(0.95 0.03 230)" opacity="0.5"/>
<g transform="translate(${C[0]} ${C[1]}) rotate(${TILT})">
  <!-- Each wave is a soft wide stroke and a thin bright one: no blur. -->
  ${arm(3.6, 0.14)}
  ${arm(0.9, 0.55)}
  <ellipse rx="20" ry="${f(20 * K)}" fill="url(#scr-well)"/>
  <g class="pair">
    <circle class="glow" data-s="1" r="7" fill="url(#scr-star)"/>
    <circle class="glow" data-s="-1" r="7" fill="url(#scr-star)"/>
    <circle class="dot" data-s="1" r="1.6" fill="#fff"/>
    <circle class="dot" data-s="-1" r="1.4" fill="#fff"/>
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const waves = [...svg.querySelectorAll('.wave')], stars = [...svg.querySelectorAll('.glow, .dot')];
  const haze = svg.querySelector('.haze');
  // close: how near the pair are. run: one beat of the waves. glow: the light.
  const REST = { close: 0, glow: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // The closer pair circle faster and the waves crowd in.
    const gap = 9 - 4 * st.close, d = 7 - 3.5 * st.close;
    // The pattern turns with the pair, so the arms run outward.
    const ph = (30 - 360 * st.run) * DEG;
    waves.forEach(e => {
      e.setAttribute('d', spiral(ph, gap, +e.dataset.side));
      e.setAttribute('opacity', f(+e.dataset.o * (0.6 + 0.6 * st.glow)));
    });
    const a = ph;
    stars.forEach(e => {
      const s = +e.dataset.s;
      e.setAttribute('cx', f(s * d * Math.cos(a))); e.setAttribute('cy', f(s * d * K * Math.sin(a)));
    });
    haze.setAttribute('opacity', f(0.75 + 0.25 * st.glow));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer near the centre pulls the pair closer.
  const aim = p => p && tw({ close: clamp(1 - Math.hypot(p[0] - C[0], p[1] - C[1]) / 60, 0, 1) }, 2.4);
  let run = null;
  return {
    enter(p) {
      tw({ glow: 1 }, 2.2, 'power1.inOut');
      // One loop is one turn of the pair and the arms, so it joins up.
      run ??= gsap.fromTo(st, { run: 0 }, { run: 1, duration: 4, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      // The waves settle once the light has faded.
      gsap.to(st, { ...REST, duration: 2.4, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { run?.kill(); run = null; } });
    },
  };
}
