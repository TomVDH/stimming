// Icon candidate: Star Chart, Last Breath. A sun-like star sheds its shells round a small white core.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [62, 64];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// A fixed scatter in 0..1, so every draw shows the same knots.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Dense knots of gas sit on the inside of the shell.
const KNOTS = Array.from({ length: 46 }, (_, i) => {
  const a = hash(i) * 360 * DEG, r = 21 + hash(i + 50) * 6;
  return [f(r * Math.cos(a)), f(r * Math.sin(a)), f(0.8 + hash(i + 90) * 1.4), f(0.25 + 0.5 * hash(i + 130))];
});

export const markup = `<defs>
  <radialGradient id="sc5l-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="66"><stop offset="0" style="stop-color: oklch(0.4 0.05 200); stop-opacity: 0.35"/><stop offset="0.5" style="stop-color: oklch(0.25 0.04 220); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.15 0.02 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5l-shell"><stop offset="0" style="stop-color: oklch(0.72 0.08 200); stop-opacity: 0.22"/><stop offset="0.5" style="stop-color: oklch(0.75 0.09 190); stop-opacity: 0.32"/><stop offset="0.7" style="stop-color: oklch(0.78 0.12 60); stop-opacity: 0.55"/><stop offset="0.84" style="stop-color: oklch(0.6 0.16 30); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.4 0.12 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5l-outer"><stop offset="0.62" style="stop-color: oklch(0.5 0.12 25); stop-opacity: 0"/><stop offset="0.82" style="stop-color: oklch(0.55 0.13 25); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.4 0.1 20); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5l-knot"><stop offset="0" style="stop-color: oklch(0.85 0.1 60)"/><stop offset="1" style="stop-color: oklch(0.6 0.14 35); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5l-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.05 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 240); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="66" fill="url(#sc5l-haze)"/>
<circle cx="104" cy="22" r="0.7" fill="oklch(0.95 0.03 220)" opacity="0.5"/>
<circle cx="18" cy="104" r="0.6" fill="oklch(0.95 0.03 220)" opacity="0.4"/>
<!-- The shells: an older faint one outside, the bright one, and its knots. -->
<g class="neb">
  <ellipse rx="54" ry="54" fill="url(#sc5l-outer)"/>
  <ellipse rx="34" ry="34" fill="url(#sc5l-shell)"/>
  <g class="knots">${KNOTS.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sc5l-knot)" opacity="${o}"/>`).join('')}</g>
</g>
<!-- What is left of the star: a small, hot, white core. -->
<circle class="glow" cx="${C[0]}" cy="${C[1]}" r="7" fill="url(#sc5l-core)"/>
<ellipse cx="${C[0]}" cy="${C[1]}" rx="11" ry="0.6" fill="url(#sc5l-core)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="1.3" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const neb = svg.querySelector('.neb'), glow = svg.querySelector('.glow'), knots = svg.querySelector('.knots');
  // a: the shell's turn. k: its squash, as seen from an angle. grow: its slow spread and light.
  // run: the knots' drift round the shell, in turns.
  const REST = { a: -28, k: 0.78, grow: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const s = 1 + 0.1 * st.grow;
    neb.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.a)}) scale(${f(s)} ${f(s * st.k)})`);
    neb.setAttribute('opacity', f(0.8 + 0.2 * st.grow));
    knots.setAttribute('opacity', f(0.7 + 0.3 * st.grow));
    // The gas knots drift slowly round inside the shell.
    knots.setAttribute('transform', `rotate(${f(360 * st.run)})`);
    glow.setAttribute('r', f(7 + 3 * st.grow));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the shell; nearer the middle, we see it more face on.
  const aim = p => p && tw({
    a: clamp(-28 + (p[0] - C[0]) * 0.5, -60, 4),
    k: clamp(1 - Math.hypot(p[0] - C[0], p[1] - C[1]) / 220, 0.7, 0.96),
  }, 2.8, 'power2.inOut');
  let loop = null;
  return {
    enter(p) {
      tw({ grow: 1 }, 3.2, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 40, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      // The drift eases to a stop; it does not snap back.
      tw({ ...REST, run: st.run + 0.01 }, 3, 'power2.out');
    },
  };
}
