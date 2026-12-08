// Icon candidate: Star Chart, Crab. The Crab Nebula: torn red gas round a blue glow, a pulsar at its heart.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], TILT = -28;
const f = n => +n.toFixed(2);
// A fixed scatter in 0..1, so every draw shows the same cloud.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The torn rim: lumps round an oval, each laid along the rim.
// The first 16 lumps make the rim; the rest tear through the middle, fainter.
const LUMPS = Array.from({ length: 28 }, (_, i) => {
  const rimmed = i < 16, t = rimmed ? (i + 0.4 * hash(i)) / 16 * 2 * Math.PI : hash(i + 300) * 2 * Math.PI;
  const k = rimmed ? 0.78 + 0.3 * hash(i + 50) : 0.15 + 0.55 * hash(i + 50);
  return [f(Math.cos(t) * 42 * k), f(Math.sin(t) * 30 * k), f(11 + 7 * hash(i + 100)), f(7 + 5 * hash(i + 150)), f(rimmed ? t * 180 / Math.PI + 90 + 50 * (hash(i + 250) - 0.5) : 180 * hash(i + 250)), f((rimmed ? 0.55 : 0.3) + 0.4 * hash(i + 200)), i % 3];
});
const REDS = ['oklch(0.66 0.17 32)', 'oklch(0.72 0.15 55)', 'oklch(0.6 0.16 15)'];

export const markup = `<defs>
  <radialGradient id="sc7c-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0" style="stop-color: oklch(0.42 0.07 250); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.26 0.04 260); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7c-blue"><stop offset="0" style="stop-color: oklch(0.9 0.07 235); stop-opacity: 0.85"/><stop offset="0.5" style="stop-color: oklch(0.65 0.12 250); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.45 0.1 260); stop-opacity: 0"/></radialGradient>
  ${REDS.map((c, i) => `<radialGradient id="sc7c-r${i}"><stop offset="0" style="stop-color: ${c}; stop-opacity: 0.9"/><stop offset="0.55" style="stop-color: ${c}; stop-opacity: 0.35"/><stop offset="1" style="stop-color: ${c}; stop-opacity: 0"/></radialGradient>`).join('')}
  <radialGradient id="sc7c-wisp"><stop offset="0.55" style="stop-color: oklch(0.92 0.06 225); stop-opacity: 0"/><stop offset="0.8" style="stop-color: oklch(0.92 0.06 225); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.85 0.07 235); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7c-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.05 225); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.8 0.08 235); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="64" cy="64" r="64" fill="url(#sc7c-haze)"/>
<g class="neb" transform="rotate(${TILT} 64 64)">
  <ellipse cx="64" cy="64" rx="38" ry="28" fill="url(#sc7c-blue)"/>
  <ellipse class="wisp" cx="64" cy="64" rx="1" ry="1" fill="url(#sc7c-wisp)" opacity="0"/>
  <g class="rim">${LUMPS.map(([x, y, rx, ry, a, o, k]) => `<ellipse cx="${f(64 + x)}" cy="${f(64 + y)}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${f(64 + x)} ${f(64 + y)})" fill="url(#sc7c-r${k})" opacity="${o}"/>`).join('')}</g>
</g>
<circle class="glow" cx="64" cy="64" r="8" fill="url(#sc7c-core)"/>
<circle cx="64" cy="64" r="2.4" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), rim = q('.rim'), wisp = q('.wisp'), glow = q('.glow');
  // b: the light. run: the pulsar's beat, in wisps. ox, oy: our sidestep.
  const REST = { b: 0, ox: 0, oy: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // Each loop a soft wisp of wind rolls out from the pulsar.
    const w = st.run % 1;
    wisp.setAttribute('rx', f(4 + 34 * w)); wisp.setAttribute('ry', f(3 + 24 * w));
    wisp.setAttribute('opacity', f(Math.sin(Math.PI * w) * st.b));
    // The pulsar flickers many times each wisp.
    glow.setAttribute('r', f(8 + 6 * st.b * (0.5 + 0.5 * Math.cos(2 * Math.PI * 6 * st.run))));
    const k = 1 + 0.04 * st.b;
    rim.setAttribute('transform', `translate(${f(st.ox + 64 * (1 - k))} ${f(st.oy + 64 * (1 - k))}) scale(${f(k)})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The torn rim slides a little against the glow as we move.
  const aim = p => p && tw({ ox: clamp((p[0] - C[0]) * 0.06, -3, 3), oy: clamp((p[1] - C[1]) * 0.06, -3, 3) }, 2.6, 'power2.inOut');
  let beat = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2, 'power1.inOut');
      beat ??= gsap.to(st, { run: '+=1', duration: 3.2, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      beat?.kill(); beat = null;
      // Wisp and flicker scale with b, so both fade out with it.
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  };
}
