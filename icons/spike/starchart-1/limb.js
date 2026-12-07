// Icon candidate: Star Chart, Limb. A vast dark planet; its star rises at the edge.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 12 108 104' };

const C = [68, 70], R = 46;

export const markup = `<defs>
  <linearGradient id="scl-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scl-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.16"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scl-body" cx="0.3" cy="0.28" r="0.85"><stop offset="0" style="stop-color: oklch(0.34 0.03 250)"/><stop offset="0.45" style="stop-color: oklch(0.17 0.02 260)"/><stop offset="1" style="stop-color: oklch(0.08 0.01 265)"/></radialGradient>
  <radialGradient id="scl-haze"><stop offset="0" style="stop-color: oklch(0.86 0.1 75); stop-opacity: 0.7"/><stop offset="0.4" style="stop-color: oklch(0.62 0.12 55); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.4 0.08 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scl-dawn" class="dawn" gradientUnits="userSpaceOnUse" r="70"><stop offset="0" style="stop-color: oklch(0.99 0.03 90)"/><stop offset="0.45" style="stop-color: oklch(0.86 0.12 75)"/><stop offset="1" style="stop-color: oklch(0.55 0.14 45); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scl-sun"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.05 90); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.85 0.12 75); stop-opacity: 0"/></radialGradient>
</defs>
<g class="haze"><ellipse cx="34" cy="34" rx="40" ry="34" fill="url(#scl-haze)"/></g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scl-body)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#scl-lit)"/>
<!-- The air glow is two wider crescents, not a blur: a moving blur flickers. -->
<g><path class="air" data-w="5" fill="url(#scl-dawn)" opacity="0.18"/><path class="air" data-w="2.5" fill="url(#scl-dawn)" opacity="0.3"/><path class="cres" fill="url(#scl-dawn)"/></g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#scl-rim)" stroke-width="2"/>
<g class="sun">
  <ellipse class="glow" rx="16" ry="16" fill="url(#scl-sun)"/>
  <ellipse class="flare" rx="30" ry="1.6" fill="url(#scl-sun)"/>
  <circle r="3.2" fill="#fff"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DEG = Math.PI / 180;
  const cres = [...svg.querySelectorAll('.cres')], air = [...svg.querySelectorAll('.air')], dawn = svg.querySelector('.dawn');
  const sun = svg.querySelector('.sun'), glow = svg.querySelector('.glow'), flare = svg.querySelector('.flare');
  const haze = svg.querySelector('.haze');
  // a: dawn angle in degrees. k: crescent inner edge, 1 is a hairline. up: the sun's rise.
  // run: the corona's shimmer, in loops.
  const REST = { a: -128, k: 0.9, up: 0.35 };
  const st = { ...REST, run: 0 };
  // A crescent on the limb, faced to angle a.
  // rr is the outer radius; the air glow sits a little outside the limb.
  const crescent = (a, k, rr = R) => {
    const r = a * DEG, p = s => [C[0] + rr * Math.cos(r + s * 90 * DEG), C[1] + rr * Math.sin(r + s * 90 * DEG)];
    const [p1, p2] = [p(-1), p(1)];
    return `M${f(p1[0])} ${f(p1[1])}A${f(rr)} ${f(rr)} 0 0 1 ${f(p2[0])} ${f(p2[1])}A${f(rr * k)} ${f(rr)} ${f(a)} 0 0 ${f(p1[0])} ${f(p1[1])}Z`;
  };
  const paint = () => {
    const d = crescent(st.a, st.k);
    cres.forEach(c => c.setAttribute('d', d));
    // Each air crescent is w wider outside and 2w thicker in the middle.
    air.forEach(c => {
      const w = +c.dataset.w, rr = R + w;
      c.setAttribute('d', crescent(st.a, 1 - (R * (1 - st.k) + 2 * w) / rr, rr));
    });
    const r = st.a * DEG, lift = 1.5 + 3 * st.up;
    const x = C[0] + (R + lift) * Math.cos(r), y = C[1] + (R + lift) * Math.sin(r);
    // The dawn light fades along the limb away from the sun.
    dawn.setAttribute('cx', f(x)); dawn.setAttribute('cy', f(y));
    dawn.setAttribute('r', f(50 + 40 * st.up));
    // The flare stays horizontal wherever the sun sits (Tom).
    sun.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
    // The sun's light shimmers; the shimmer is zero at the rest rise.
    const T = 2 * Math.PI * st.run, e = clamp((st.up - REST.up) / (1 - REST.up), 0, 1);
    glow.setAttribute('opacity', f(clamp(0.45 + 0.55 * st.up - 0.12 * e * (0.5 + 0.5 * Math.sin(2 * T + 1.3)), 0, 1)));
    flare.setAttribute('rx', f(16 + 22 * st.up + 3 * e * Math.sin(T)));
    haze.setAttribute('opacity', f(0.5 + 0.5 * st.up));
    haze.setAttribute('transform', `rotate(${f(st.a - REST.a)} ${C[0]} ${C[1]})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer slides the dawn along the upper limb.
  const aim = p => p && tw({ a: clamp(Math.atan2(p[1] - C[1], p[0] - C[0]) / DEG, -175, -15) }, 1.6);
  let loop = null;
  return {
    enter(p) {
      tw({ up: 1, k: 0.72 }, 2.2, 'power1.inOut');
      // Whole beats per loop, so each loop joins the next.
      loop ??= gsap.to(st, { run: '+=1', duration: 8, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2, 'power2.inOut');
    },
  };
}
