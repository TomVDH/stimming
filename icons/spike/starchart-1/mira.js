// Icon candidate: Star Chart, Mira. A red giant racing through space, its shed gas streaming back in a long tail.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const S = [40, 42], N = 7;
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
const JIT = Array.from({ length: N }, (_, i) => [hash(i + 7), hash(i + 70)]);
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The tail: a soft wedge from the star back along angle a, length L, widening to w.
const wedge = (a, L, w0, w) => {
  const d = [Math.cos(a * DEG), Math.sin(a * DEG)], n = [-d[1], d[0]];
  const p = (u, v) => `${f(S[0] + d[0] * u + n[0] * v)} ${f(S[1] + d[1] * u + n[1] * v)}`;
  return `M${p(-4, -w0)}Q${p(L * 0.5, -w * 0.8)} ${p(L, -w * 0.5)}L${p(L, w * 0.5)}Q${p(L * 0.5, w * 0.8)} ${p(-4, w0)}Z`;
};

export const markup = `<defs>
  <radialGradient id="sc7m-haze" gradientUnits="userSpaceOnUse" cx="56" cy="56" r="70"><stop offset="0" style="stop-color: oklch(0.36 0.06 30); stop-opacity: 0.35"/><stop offset="0.6" style="stop-color: oklch(0.24 0.04 250); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 250); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sc7m-tail" class="tg" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.8 0.12 60); stop-opacity: 0.85"/><stop offset="0.3" style="stop-color: oklch(0.65 0.15 40); stop-opacity: 0.5"/><stop offset="0.7" style="stop-color: oklch(0.5 0.12 300); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.4 0.1 280); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sc7m-bow"><stop offset="0.55" style="stop-color: oklch(0.75 0.12 60); stop-opacity: 0"/><stop offset="0.8" style="stop-color: oklch(0.8 0.12 65); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.7 0.12 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7m-knot"><stop offset="0" style="stop-color: oklch(0.82 0.12 55); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.6 0.13 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7m-glow"><stop offset="0.3" style="stop-color: oklch(0.75 0.17 40); stop-opacity: 0.7"/><stop offset="0.6" style="stop-color: oklch(0.55 0.16 30); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.45 0.13 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7m-star" cx="0.44" cy="0.42" r="0.58"><stop offset="0" style="stop-color: oklch(0.95 0.07 75)"/><stop offset="0.4" style="stop-color: oklch(0.75 0.16 45)"/><stop offset="0.85" style="stop-color: oklch(0.5 0.17 30)"/><stop offset="1" style="stop-color: oklch(0.45 0.16 28); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="56" cy="56" r="70" fill="url(#sc7m-haze)"/>
<path class="tail wide" fill="url(#sc7m-tail)" opacity="0.45"/>
<path class="tail thin" fill="url(#sc7m-tail)"/>
<g class="knots">${Array.from({ length: N }, (_, i) => `<circle class="kn" data-i="${i}" fill="url(#sc7m-knot)"/>`).join('')}</g>
<!-- The bow: gas piling up ahead of the star. -->
<ellipse class="bow" fill="url(#sc7m-bow)"/>
<circle class="glow" cx="${S[0]}" cy="${S[1]}" r="26" fill="url(#sc7m-glow)"/>
<circle class="star" cx="${S[0]}" cy="${S[1]}" r="11" fill="url(#sc7m-star)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), wide = q('.wide'), thin = q('.thin'), tg = q('.tg'), bow = q('.bow'), glow = q('.glow'), star = q('.star');
  const knots = [...svg.querySelectorAll('.kn')];
  // a: the tail's bearing. b: the light. run: the gas streaming back, in knot steps.
  const REST = { a: 42, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const L = 104 + 16 * st.b, d = [Math.cos(st.a * DEG), Math.sin(st.a * DEG)];
    wide.setAttribute('d', wedge(st.a, L, 13, 40)); thin.setAttribute('d', wedge(st.a, L * 0.92, 8, 18));
    tg.setAttribute('x1', S[0]); tg.setAttribute('y1', S[1]); tg.setAttribute('x2', f(S[0] + d[0] * L)); tg.setAttribute('y2', f(S[1] + d[1] * L));
    // Knots of shed gas drift back down the tail and fade.
    knots.forEach(e => {
      const i = +e.dataset.i, u = (st.run + i / N) % 1, r = (5 + 9 * u) * (0.7 + 0.6 * JIT[i][1]);
      // Each knot keeps its own side offset, so they never line up.
      const o = (JIT[i][0] - 0.5) * (6 + 22 * u), t = 14 + u * L * 0.8;
      e.setAttribute('cx', f(S[0] + d[0] * t - d[1] * o)); e.setAttribute('cy', f(S[1] + d[1] * t + d[0] * o));
      e.setAttribute('r', f(r)); e.setAttribute('opacity', f(Math.sin(Math.PI * u) * (0.35 + 0.5 * st.b)));
    });
    const ba = st.a + 180;
    bow.setAttribute('cx', f(S[0] - d[0] * 8)); bow.setAttribute('cy', f(S[1] - d[1] * 8));
    bow.setAttribute('rx', '14'); bow.setAttribute('ry', '24');
    bow.setAttribute('transform', `rotate(${f(ba)} ${f(S[0] - d[0] * 8)} ${f(S[1] - d[1] * 8)})`);
    glow.setAttribute('r', f(26 + 6 * st.b));
    star.setAttribute('r', f(11 + 1.5 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer swings the tail a little, as if we moved round the star.
  const aim = p => p && tw({ a: clamp(42 + (p[0] - p[1]) * 0.15, 24, 60) }, 2.6, 'power2.inOut');
  let flow = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      flow ??= gsap.to(st, { run: '+=1', duration: 7, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flow?.kill(); flow = null;
      // The knots step on to their rest places as the light falls.
      tw({ ...REST, run: Math.ceil(st.run * N) / N }, 2.8, 'power2.inOut');
    },
  };
}
