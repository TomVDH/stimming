// Icon candidate: Planetarium, Earth. The blue world, half in sunlight, with the Moon on its round.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const E = [58, 68], R = 36, RM = 7.5, TILT = -18 * Math.PI / 180;
const f = n => +n.toFixed(2);
const TAU = 2 * Math.PI;
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// Land: latitude, start turn, size. Cloud: the same, lighter and faster.
const LAND = [[-0.35, 0.05, 14], [-0.1, 0.12, 10], [0.25, 0.02, 12], [0.45, 0.2, 8], [-0.4, 0.45, 16], [0.15, 0.55, 13], [0.35, 0.62, 9], [-0.05, 0.8, 11]];
const CLOUD = Array.from({ length: 12 }, (_, i) => [f((hash(i) - 0.5) * 1.6), hash(i + 30), f(6 + 8 * hash(i + 60))]);

export const markup = `<defs>
  <radialGradient id="sc7a-haze" gradientUnits="userSpaceOnUse" cx="${E[0]}" cy="${E[1]}" r="66"><stop offset="0.5" style="stop-color: oklch(0.45 0.08 240); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.2 0.02 250); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc7a-disc"><circle cx="${E[0]}" cy="${E[1]}" r="${R}"/></clipPath>
  <radialGradient id="sc7a-sea" cx="0.4" cy="0.38" r="0.7"><stop offset="0" style="stop-color: oklch(0.62 0.13 235)"/><stop offset="0.7" style="stop-color: oklch(0.42 0.13 250)"/><stop offset="1" style="stop-color: oklch(0.32 0.1 255)"/></radialGradient>
  <radialGradient id="sc7a-land"><stop offset="0" style="stop-color: oklch(0.52 0.09 135)"/><stop offset="0.55" style="stop-color: oklch(0.5 0.07 110); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.45 0.06 100); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7a-cloud"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.85"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7a-night" cx="0.12" cy="0.2" r="1.05"><stop offset="0.48" style="stop-color: #000; stop-opacity: 0"/><stop offset="0.62" style="stop-color: oklch(0.08 0.02 260); stop-opacity: 0.88"/><stop offset="1" style="stop-color: oklch(0.04 0.01 260); stop-opacity: 0.95"/></radialGradient>
  <radialGradient id="sc7a-air"><stop offset="0.78" style="stop-color: oklch(0.75 0.12 235); stop-opacity: 0"/><stop offset="0.88" style="stop-color: oklch(0.78 0.12 235); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.7 0.12 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7a-moon" cx="0.36" cy="0.34" r="0.7"><stop offset="0" style="stop-color: oklch(0.92 0.01 90)"/><stop offset="0.55" style="stop-color: oklch(0.7 0.01 90)"/><stop offset="0.85" style="stop-color: oklch(0.3 0.01 260)"/><stop offset="1" style="stop-color: oklch(0.15 0.01 260)"/></radialGradient>
</defs>
<circle class="glow" cx="${E[0]}" cy="${E[1]}" r="66" fill="url(#sc7a-haze)" opacity="0.7"/>
<g class="world">
  <!-- The air glows on the sunlit edge only. -->
  <circle cx="${E[0] - 5}" cy="${E[1] - 4}" r="${R * 1.16}" fill="url(#sc7a-air)"/>
  <g clip-path="url(#sc7a-disc)">
    <circle cx="${E[0]}" cy="${E[1]}" r="${R}" fill="url(#sc7a-sea)"/>
    ${LAND.map((l, i) => `<ellipse class="ld" data-i="${i}" rx="${f(l[2] * 1.4)}" ry="${f(l[2] * 1.05)}" fill="url(#sc7a-land)"/>`).join('')}
    ${CLOUD.map((c, i) => `<ellipse class="cl" data-i="${i}" rx="${c[2]}" ry="${f(c[2] * 0.3)}" fill="url(#sc7a-cloud)"/>`).join('')}
    <circle cx="${E[0]}" cy="${E[1]}" r="${R}" fill="url(#sc7a-night)"/>
  </g>
</g>
<circle class="moon" r="${RM}" fill="url(#sc7a-moon)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), world = q('.world'), moon = q('.moon'), glow = q('.glow');
  const lands = [...svg.querySelectorAll('.ld')], clouds = [...svg.querySelectorAll('.cl')];
  // run: the Moon's round, in loops; the Earth turns three times a loop. turn: our look round. b: the light.
  const REST = { turn: 0, b: 0 };
  const st = { ...REST, run: 0 };
  let front = null;
  const place = (e, y, t) => {
    const half = Math.sqrt(Math.max(0, 1 - y * y)) * R, c = Math.cos(t);
    e.setAttribute('transform', `translate(${f(E[0] + half * Math.sin(t))} ${f(E[1] + y * R)}) scale(${f(Math.max(0.05, c))} 1)`);
    e.setAttribute('opacity', f(c > 0 ? 1 : 0));
  };
  const paint = () => {
    lands.forEach(e => { const [y, t0] = LAND[+e.dataset.i]; place(e, y, TAU * (t0 + 3 * st.run + st.turn)); });
    clouds.forEach(e => { const [y, t0] = CLOUD[+e.dataset.i]; place(e, y, TAU * (t0 + 4 * st.run + st.turn)); });
    // The Moon's round, seen a little from above, tipped.
    const m = TAU * (0.12 + st.run), x = 52 * Math.cos(m), y = 13 * Math.sin(m);
    moon.setAttribute('cx', f(E[0] + x * Math.cos(TILT) - y * Math.sin(TILT)));
    moon.setAttribute('cy', f(E[1] + x * Math.sin(TILT) + y * Math.cos(TILT)));
    const near = Math.sin(m) > 0;
    if (near !== front) { front = near; near ? svg.appendChild(moon) : svg.insertBefore(moon, world); }
    glow.setAttribute('opacity', f(0.7 + 0.3 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  const aim = p => p && tw({ turn: clamp((p[0] - E[0]) / 600, -0.08, 0.08) }, 2.6, 'power2.inOut');
  let round = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      round ??= gsap.to(st, { run: '+=1', duration: 14, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      round?.kill(); round = null;
      // The Moon glides on round to its rest place; a long way left takes longer.
      const home = Math.ceil(st.run - 0.001);
      tw({ ...REST, run: home }, 1.6 + 2.6 * (home - st.run), 'power2.inOut');
    },
  };
}
