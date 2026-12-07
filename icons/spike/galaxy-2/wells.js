// Icon candidate: Galaxy, Wells. Two heavy wells, each with its swarm, and stars round both.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '6 26 116 76' };

const C = [64, 64], N = 100, TILT = 0.62;
const f = n => +n.toFixed(2);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Stars: well (0 violet, 1 cyan, 2 both), orbit radius, phase, turns per loop, size.
const STARS = Array.from({ length: N }, (_, i) => {
  const w = i < 30 ? 0 : i < 58 ? 1 : 2;
  const r = w < 2 ? 7 + 19 * hash(i + 3) : 36 + 22 * hash(i + 7);
  // Inner stars run faster, in whole turns, so each loop joins the next.
  const k = w < 2 ? Math.min(4, Math.max(1, Math.round(3 * Math.pow(10 / r, 1.5)))) : 1;
  return [w, f(r), f(TAU * hash(i + 11)), k, f(2 + 2.4 * hash(i + 19))];
});
const FILL = ['v', 'c', 'w'];

export const markup = `<defs>
  <radialGradient id="gx2w-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.45 0.09 290); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.3 0.06 270); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.18 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2w-v"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.82 0.14 305); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.7 0.16 305); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2w-c"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.88 0.11 200); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.78 0.12 200); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2w-w"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.92 0.05 250); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.8 0.06 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2w-gv"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.86 0.12 305); stop-opacity: 0.85"/><stop offset="0.55" style="stop-color: oklch(0.68 0.17 305); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.55 0.15 300); stop-opacity: 0"/></radialGradient>
  <radialGradient id="gx2w-gc"><stop offset="0" style="stop-color: #fff"/><stop offset="0.2" style="stop-color: oklch(0.92 0.09 200); stop-opacity: 0.85"/><stop offset="0.55" style="stop-color: oklch(0.78 0.12 205); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.6 0.1 210); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse cx="64" cy="64" rx="64" ry="46" fill="url(#gx2w-haze)"/>
<circle class="wg" data-k="0" r="24" fill="url(#gx2w-gv)"/>
<circle class="wg" data-k="1" r="22" fill="url(#gx2w-gc)"/>
<g>${STARS.map(([w, , , , s], i) => `<circle class="st" data-i="${i}" r="${s}" fill="url(#gx2w-${FILL[w]})"/>`).join('')}</g>
<circle class="wc" data-k="0" r="5.5" fill="#fff"/>
<circle class="wc" data-k="1" r="5" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'galaxy');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stars = [...svg.querySelectorAll('.st')], glows = [...svg.querySelectorAll('.wg')], cores = [...svg.querySelectorAll('.wc')];
  // gap: the wells' distance. b: the light. px, py, g: the pointer's well and its pull.
  const REST = { gap: 40, b: 0, g: 0 };
  const st = { ...REST, px: 64, py: 64, run: 0 };
  const paint = () => {
    // The wells circle each other once a loop.
    const phi = -25 * DEG + TAU * st.run, h = st.gap / 2;
    const W = [[C[0] + h * Math.cos(phi), C[1] + h * Math.sin(phi) * TILT], [C[0] - h * Math.cos(phi), C[1] - h * Math.sin(phi) * TILT]];
    W.forEach((p, k) => {
      glows[k].setAttribute('cx', f(p[0])); glows[k].setAttribute('cy', f(p[1]));
      glows[k].setAttribute('r', f((k ? 22 : 24) + 5 * st.b));
      cores[k].setAttribute('cx', f(p[0])); cores[k].setAttribute('cy', f(p[1]));
    });
    stars.forEach(e => {
      const [w, r, ph, k] = STARS[+e.dataset.i], o = w < 2 ? W[w] : C, a = ph + TAU * k * st.run;
      let x = o[0] + r * Math.cos(a), y = o[1] + r * Math.sin(a) * TILT;
      // The pointer is a third well: near stars lean toward it.
      const dx = st.px - x, dy = st.py - y, pull = st.g * Math.exp(-(dx * dx + dy * dy) / 700);
      x += dx * pull; y += dy * pull;
      e.setAttribute('cx', f(x)); e.setAttribute('cy', f(y));
      // The near side of each orbit is brighter.
      e.setAttribute('opacity', f((0.55 + 0.45 * (0.5 + 0.5 * Math.sin(a))) * (0.7 + 0.3 * st.b)));
    });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  const aim = p => p && tw({ px: clamp(p[0], 8, 120), py: clamp(p[1], 20, 108) }, 1.6, 'power2.out');
  let loop = null;
  return {
    // The wells close in and the swarms start to run.
    enter(p) {
      tw({ b: 1, gap: 28, g: 0.35 }, 3, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 24, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
      tw({ run: st.run + 0.01 }, 2.6);
    },
  };
}
