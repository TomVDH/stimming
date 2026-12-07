// Icon candidate: Galaxy, Swarm. A spiral made of loose stars; the pointer is its well.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 20 110 88' };

const C = [64, 64], N = 150, RMAX = 56, TILT = 0.76;
const f = n => +n.toFixed(2);
const TAU = Math.PI * 2;
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Stars: radius, angle, size, colour. Two log-spiral arms round a small bulge.
const STARS = Array.from({ length: N }, (_, i) => {
  if (i < 26) return [f(2 + 9 * hash(i + 1)), f(TAU * hash(i + 2)), f(2.4 + 1.6 * hash(i + 3)), 'g'];
  const s = Math.pow(hash(i + 4), 0.85), r = (8 + (RMAX - 8) * s) * (1 + (hash(i + 5) - 0.5) * 0.12);
  const a = (i % 2) * Math.PI + Math.log(r / 8) / 0.5 + (hash(i + 6) - 0.5) * 0.55;
  return [f(r), f(a), f(1.6 + 1.8 * hash(i + 7) * (1 - 0.4 * s)), s < 0.45 ? 'v' : 'c'];
});

export const markup = `<defs>
  <radialGradient id="gx2s-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.45 0.09 290); stop-opacity: 0.45"/><stop offset="0.6" style="stop-color: oklch(0.3 0.06 270); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2s-g"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.93 0.07 85); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.8 0.09 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2s-v"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.82 0.14 305); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.7 0.16 305); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2s-c"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.88 0.11 200); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.78 0.12 200); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2s-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.95 0.06 85); stop-opacity: 0.9"/><stop offset="0.6" style="stop-color: oklch(0.75 0.12 300); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.6 0.14 300); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse cx="64" cy="64" rx="64" ry="50" fill="url(#gx2s-haze)"/>
<circle class="core" r="20" fill="url(#gx2s-core)"/>
<g>${STARS.map(([, , s, c], i) => `<circle class="st" data-i="${i}" r="${s}" fill="url(#gx2s-${c})"/>`).join('')}</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'galaxy');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stars = [...svg.querySelectorAll('.st')], core = svg.querySelector('.core');
  // ox, oy: the well's pull off centre. b: the light. run: the turn, in loops.
  const REST = { ox: 0, oy: 0, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const T = TAU * st.run;
    core.setAttribute('cx', f(C[0] + st.ox)); core.setAttribute('cy', f(C[1] + st.oy));
    core.setAttribute('r', f(20 + 5 * st.b));
    stars.forEach(e => {
      const [r, a] = STARS[+e.dataset.i], ang = a - T;
      // Inner stars follow the well; outer stars trail behind it.
      const k = 1 - 0.8 * Math.min(1, r / RMAX);
      e.setAttribute('cx', f(C[0] + r * Math.cos(ang) + st.ox * k));
      e.setAttribute('cy', f(C[1] + r * Math.sin(ang) * TILT + st.oy * k));
      e.setAttribute('opacity', f(0.6 + 0.4 * st.b));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer drags the well; the spiral shears after it.
  const aim = p => p && tw({ ox: clamp((p[0] - C[0]) * 0.3, -14, 14), oy: clamp((p[1] - C[1]) * 0.3, -11, 11) }, 2.4, 'power2.inOut');
  let turn = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      turn ??= gsap.to(st, { run: '+=1', duration: 36, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      turn?.kill(); turn = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
      tw({ run: st.run + 0.012 }, 2.6);
    },
  };
}
