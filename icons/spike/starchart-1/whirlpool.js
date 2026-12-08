// Icon candidate: Deep Field, Whirlpool. A face-on spiral with two grand arms, one reaching for its small companion.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [60, 62], R0 = 6.6, K = 0.21, TMAX = 8.4;
const f = n => +n.toFixed(2);
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The arms: soft lumps along two log spirals. Every fourth lump is a pink star-forming knot.
const LUMPS = [];
for (let arm = 0; arm < 2; arm++) for (let t = 0.4, i = 0; t < TMAX; t += 0.28, i++) {
  const r = R0 * Math.exp(K * t), a = t + arm * Math.PI, j = LUMPS.length;
  const x = r * Math.cos(a) + (hash(j) - 0.5) * 3, y = r * Math.sin(a) + (hash(j + 99) - 0.5) * 3;
  LUMPS.push([f(x), f(y), f(3 + r * 0.15), f((a + Math.PI / 2 - 0.25) * 180 / Math.PI), i % 4 === 3 ? 1 : 0, f(Math.min(1, 1.3 - r / 56))]);
}
const END = (() => { const r = R0 * Math.exp(K * (TMAX + 0.9)), a = TMAX + 0.9; return [f(r * Math.cos(a)), f(r * Math.sin(a))]; })();

export const markup = `<defs>
  <radialGradient id="sc7w-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="66"><stop offset="0" style="stop-color: oklch(0.45 0.06 250); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.16 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7w-disc"><stop offset="0" style="stop-color: oklch(0.8 0.06 240); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.5 0.07 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7w-arm"><stop offset="0" style="stop-color: oklch(0.88 0.06 235); stop-opacity: 0.75"/><stop offset="0.6" style="stop-color: oklch(0.7 0.08 245); stop-opacity: 0.25"/><stop offset="1" style="stop-color: oklch(0.6 0.08 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7w-knot"><stop offset="0" style="stop-color: oklch(0.85 0.13 350); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.7 0.15 350); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7w-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.92 0.06 80); stop-opacity: 0.9"/><stop offset="0.6" style="stop-color: oklch(0.8 0.08 70); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.7 0.07 60); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="66" fill="url(#sc7w-haze)"/>
<g class="gal" transform="translate(${C[0]} ${C[1]})">
  <g class="spin">
    <circle r="54" fill="url(#sc7w-disc)"/>
    ${LUMPS.map(([x, y, s, a, k, o]) => k ? `<circle cx="${x}" cy="${y}" r="${f(s * 0.7)}" fill="url(#sc7w-knot)" opacity="${o}"/>` : `<ellipse cx="${x}" cy="${y}" rx="${f(s * 1.8)}" ry="${s}" transform="rotate(${a} ${x} ${y})" fill="url(#sc7w-arm)" opacity="${o}"/>`).join('')}
    <circle class="glow" r="16" fill="url(#sc7w-core)"/>
    <!-- The companion at the end of one arm. -->
    <circle cx="${END[0]}" cy="${END[1]}" r="11" fill="url(#sc7w-core)" opacity="0.85"/>
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const spin = svg.querySelector('.spin'), gal = svg.querySelector('.gal'), glow = svg.querySelector('.glow');
  // run: the slow turn, in turns. tip: our tilt off face-on. b: the light.
  const REST = { tip: 0.86, b: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    gal.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(-20) scale(1 ${f(st.tip)}) rotate(20)`);
    spin.setAttribute('transform', `rotate(${f(-360 * st.run)})`);
    glow.setAttribute('r', f(16 + 5 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer high or low tips the disc off face-on.
  const aim = p => p && tw({ tip: clamp(0.86 - Math.abs(p[1] - C[1]) / 160, 0.55, 0.9) }, 2.6, 'power2.inOut');
  let turn = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      turn ??= gsap.to(st, { run: '+=1', duration: 40, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      turn?.kill(); turn = null;
      tw({ ...REST, run: st.run + 0.01 }, 2.6, 'power2.out');
    },
  };
}
