// Icon candidate: Deep Field, M87. A giant round galaxy; from its black hole a blue jet shoots out, bright knots running along it.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [58, 70], N = 6;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The jet: a narrow wedge from the core along angle a, length L.
const wedge = (a, L, w0, w1) => {
  const d = [Math.cos(a * DEG), Math.sin(a * DEG)], n = [-d[1], d[0]];
  const p = (u, v) => `${f(C[0] + d[0] * u + n[0] * v)} ${f(C[1] + d[1] * u + n[1] * v)}`;
  return `M${p(0, -w0)}L${p(L, -w1)}Q${p(L + w1 * 1.5, 0)} ${p(L, w1)}L${p(0, w0)}Z`;
};

export const markup = `<defs>
  <radialGradient id="sc7v-gal" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="62"><stop offset="0" style="stop-color: oklch(0.95 0.05 85)"/><stop offset="0.12" style="stop-color: oklch(0.88 0.07 80); stop-opacity: 0.9"/><stop offset="0.35" style="stop-color: oklch(0.72 0.08 70); stop-opacity: 0.5"/><stop offset="0.7" style="stop-color: oklch(0.5 0.06 60); stop-opacity: 0.15"/><stop offset="1" style="stop-color: oklch(0.35 0.04 60); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sc7v-jet" class="jg" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.95"/><stop offset="0.4" style="stop-color: oklch(0.85 0.08 240); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.7 0.1 250); stop-opacity: 0.1"/></linearGradient>
  <radialGradient id="sc7v-knot"><stop offset="0" style="stop-color: oklch(0.95 0.05 230); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.8 0.09 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7v-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.05 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 240); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="62" fill="url(#sc7v-gal)"/>
<path class="jet wide" fill="url(#sc7v-jet)" opacity="0.35"/>
<path class="jet thin" fill="url(#sc7v-jet)"/>
<g>${Array.from({ length: N }, (_, i) => `<circle class="kn" data-i="${i}" fill="url(#sc7v-knot)"/>`).join('')}</g>
<circle class="core" cx="${C[0]}" cy="${C[1]}" r="9" fill="url(#sc7v-core)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), wide = q('.wide'), thin = q('.thin'), jg = q('.jg'), core = q('.core');
  const knots = [...svg.querySelectorAll('.kn')];
  // a: the jet's bearing. b: the light. run: knots running out, in knot steps.
  const REST = { a: -38, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const L = 54 + 8 * st.b, d = [Math.cos(st.a * DEG), Math.sin(st.a * DEG)];
    wide.setAttribute('d', wedge(st.a, L, 3, 9)); thin.setAttribute('d', wedge(st.a, L * 0.96, 1.4, 3.6));
    jg.setAttribute('x1', C[0]); jg.setAttribute('y1', C[1]); jg.setAttribute('x2', f(C[0] + d[0] * L)); jg.setAttribute('y2', f(C[1] + d[1] * L));
    // Bright knots ride out along the jet and fade at its end.
    knots.forEach(e => {
      const u = (st.run + +e.dataset.i / N) % 1, t = 8 + u * L * 0.92;
      e.setAttribute('cx', f(C[0] + d[0] * t)); e.setAttribute('cy', f(C[1] + d[1] * t));
      e.setAttribute('r', f(3 + 3.5 * u)); e.setAttribute('opacity', f(Math.sin(Math.PI * u) * (0.4 + 0.6 * st.b)));
    });
    core.setAttribute('r', f(9 + 4 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer swings the jet a little, as if we moved round it.
  const aim = p => p && tw({ a: clamp(-38 + (p[0] - p[1]) * 0.1, -52, -24) }, 2.6, 'power2.inOut');
  let flow = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2, 'power1.inOut');
      flow ??= gsap.to(st, { run: '+=1', duration: 5, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flow?.kill(); flow = null;
      // The knots step on to their rest places as the light falls.
      tw({ ...REST, run: Math.ceil(st.run * N) / N }, 2.6, 'power2.inOut');
    },
  };
}
