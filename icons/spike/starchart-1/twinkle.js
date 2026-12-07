// Icon candidate: Star Chart, Twinkle. A bright star low over a dark horizon, flickering through the air.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const X = 64, Y0 = 50, GROUND = 98;
const f = n => +n.toFixed(2);
const TAU = 2 * Math.PI;
// The hills: a soft dark line across the foot of the tile.
const HILLS = `M-4 ${GROUND + 6}C18 ${GROUND - 4} 34 ${GROUND - 2} 50 ${GROUND + 2}S84 ${GROUND - 8} 104 ${GROUND - 2}S124 ${GROUND + 2} 132 ${GROUND}V132H-4Z`;
// One colour layer of the star: name, colour.
const TINTS = [['w', 'oklch(0.95 0.03 230)'], ['b', 'oklch(0.78 0.13 240)'], ['r', 'oklch(0.72 0.17 30)']];

export const markup = `<defs>
  <linearGradient id="sc6w-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" style="stop-color: oklch(0.3 0.05 250); stop-opacity: 0"/><stop offset="0.75" style="stop-color: oklch(0.36 0.06 245); stop-opacity: 0.45"/><stop offset="0.82" style="stop-color: oklch(0.48 0.06 60); stop-opacity: 0.4"/></linearGradient>
  <linearGradient id="sc6w-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.14 0.015 260)"/><stop offset="1" style="stop-color: oklch(0.08 0.01 260)"/></linearGradient>
  ${TINTS.map(([k, c]) => `<radialGradient id="sc6w-${k}"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: ${c}; stop-opacity: 0.85"/><stop offset="0.55" style="stop-color: ${c}; stop-opacity: 0.22"/><stop offset="1" style="stop-color: ${c}; stop-opacity: 0"/></radialGradient>`).join('')}
</defs>
<!-- The thick air low over the land. -->
<rect x="0" y="0" width="128" height="128" fill="url(#sc6w-sky)"/>
<g class="star">
  ${TINTS.map(([k]) => `<circle class="tint" data-k="${k}" r="36" fill="url(#sc6w-${k})"/>`).join('')}
  <ellipse class="flare" rx="34" ry="2.4" fill="url(#sc6w-w)"/>
  <circle class="core" r="6" fill="#fff"/>
</g>
<path d="${HILLS}" fill="url(#sc6w-land)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const star = svg.querySelector('.star'), tints = [...svg.querySelectorAll('.tint')], flare = svg.querySelector('.flare'), core = svg.querySelector('.core');
  // a: how hard it twinkles. y: how high it stands. run: the flicker, in loops.
  const REST = { a: 0, y: Y0 };
  const st = { ...REST, run: 0 };
  // A loose flicker: whole-number beats, so each loop joins the next.
  const wob = (k, ph) => 0.5 * Math.sin(TAU * (k * st.run + ph)) + 0.3 * Math.sin(TAU * (2 * k + 3) * st.run + ph * 5) + 0.2 * Math.sin(TAU * (5 * k + 4) * st.run + ph * 9);
  const paint = () => {
    // Low stars shine through more air, so they twinkle more.
    const air = st.a * (0.6 + 0.4 * clamp((st.y - 36) / 36, 0, 1));
    const n = wob(3, 0) * air, cb = wob(5, 0.3) * air, cr = wob(4, 0.7) * air;
    star.setAttribute('transform', `translate(${f(X + 0.8 * wob(7, 0.5) * air)} ${f(st.y)}) scale(${f(1 + 0.16 * n)})`);
    tints.forEach(e => {
      const k = e.dataset.k;
      e.setAttribute('opacity', f(k === 'w' ? 1 - 0.35 * Math.abs(cb + cr) : clamp(k === 'b' ? cb : cr, 0, 1) * 1.4));
    });
    flare.setAttribute('rx', f(34 * (1 + 0.25 * n)));
    core.setAttribute('r', f(6 * (1 + 0.12 * n)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer lifts the star or sinks it toward the hills.
  const aim = p => p && tw({ y: clamp(Y0 + (p[1] - 64) * 0.3, 40, 72) }, 2.6, 'power2.inOut');
  let flicker = null;
  return {
    enter(p) {
      tw({ a: 1 }, 1.6, 'power1.inOut');
      flicker ??= gsap.to(st, { run: '+=1', duration: 6, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flicker?.kill(); flicker = null;
      // The flicker scales with a, so it calms as a falls.
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  };
}
