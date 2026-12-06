// Icon candidate: Star Chart, Web. Threads of galaxies run in from the dark and meet at one knot.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const K = [60, 62];
const f = n => +n.toFixed(2);
// A fixed scatter in 0..1, so every draw shows the same galaxies.
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The threads: far end, bend, weight.
const THREADS = [[[-8, 22], 18, 1], [[76, -10], -14, 0.7], [[136, 40], 20, 0.9], [[124, 126], -16, 0.8], [[40, 138], 22, 1], [[-10, 88], -20, 0.6]];
// Fainter threads that tie the far ends together into a web.
const TIES = [[[-8, 22], [76, -10], 14], [[136, 40], [124, 126], -18], [[40, 138], [-10, 88], 16], [[124, 126], [40, 138], 12]];
const quad = (a, b, bend) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [m[0] - (b[1] - a[1]) / d * bend, m[1] + (b[0] - a[0]) / d * bend];
};
const at = (a, c, b, t) => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i]);
const curve = (a, c, b) => `M${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`;
// Galaxies strung along a thread, crowding toward the knot.
const beads = (a, c, b, seed) => Array.from({ length: 24 }, (_, i) => {
  // Clumps: most beads gather near a few spots on the thread.
  const t = Math.min(1, 0.06 + (Math.floor(hash(seed + i) * 5) / 5 + hash(seed + i + 70) * 0.12) ** 1.2), p = at(a, c, b, t);
  const j = (hash(seed + i + 40) - 0.5) * 5;
  return `M${f(p[0] + j)} ${f(p[1] - j * 0.6)}h0`;
}).join('');

export const markup = `<defs>
  <radialGradient id="scj-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.7" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="scj-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#scj-x)"/></mask>
  <radialGradient id="scj-haze" class="hz" gradientUnits="userSpaceOnUse" r="70"><stop offset="0" style="stop-color: oklch(0.5 0.07 280); stop-opacity: 0.45"/><stop offset="0.45" style="stop-color: oklch(0.3 0.05 270); stop-opacity: 0.15"/><stop offset="1" style="stop-color: oklch(0.18 0.03 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scj-band" class="bd" gradientUnits="userSpaceOnUse" r="80"><stop offset="0" style="stop-color: oklch(0.9 0.06 70)"/><stop offset="0.45" style="stop-color: oklch(0.78 0.07 300); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.6 0.06 280); stop-opacity: 0.05"/></radialGradient>
  <radialGradient id="scj-knot"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.92 0.06 70); stop-opacity: 0.7"/><stop offset="0.6" style="stop-color: oklch(0.7 0.08 300); stop-opacity: 0.2"/><stop offset="1" style="stop-color: oklch(0.5 0.06 280); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scj-gal" class="gd" gradientUnits="userSpaceOnUse" r="72"><stop offset="0" style="stop-color: oklch(0.97 0.04 80)"/><stop offset="0.5" style="stop-color: oklch(0.9 0.05 70); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.85 0.05 60); stop-opacity: 0.08"/></radialGradient>
  <radialGradient id="scj-spiral"><stop offset="0" style="stop-color: oklch(0.97 0.04 80)"/><stop offset="0.4" style="stop-color: oklch(0.85 0.06 70); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.7 0.06 260); stop-opacity: 0"/></radialGradient>
</defs>
<rect class="haze" width="128" height="128" fill="url(#scj-haze)"/>
<g mask="url(#scj-fade)" fill="none" stroke-linecap="round">
  <!-- The ties: faint threads between the far ends. -->
  <g stroke="oklch(0.75 0.06 290)">${TIES.map(([a, b, bend]) => `<path d="${curve(a, quad(a, b, bend), b)}" stroke-width="3" opacity="0.04"/><path d="${curve(a, quad(a, b, bend), b)}" stroke-width="0.4" opacity="0.2"/><path d="${beads(a, quad(a, b, bend), b, a[0] + b[1])}" stroke="oklch(0.9 0.05 70)" stroke-width="0.7" opacity="0.35"/>`).join('')}</g>
  <!-- Each thread: a wide glow, a thin core, matter running in, galaxies strung along it. -->
  <g stroke="url(#scj-band)">${THREADS.map((t, i) => `<path class="th" data-i="${i}" stroke-width="${f(10 * t[2])}" opacity="0.06"/><path class="th" data-i="${i}" stroke-width="${f(3.4 * t[2])}" opacity="0.1"/><path class="th" data-i="${i}" stroke-width="${f(0.8 * t[2])}" opacity="0.45"/><path class="th flow" data-i="${i}" stroke-width="${f(0.9 * t[2])}" stroke-dasharray="1 5" opacity="0.6"/>`).join('')}</g>
  <g stroke="url(#scj-gal)">${THREADS.map((t, i) => `<path class="gal" data-i="${i}" stroke-width="2.2" opacity="0.14"/><path class="gal" data-i="${i}" stroke-width="0.9" opacity="0.75"/>`).join('')}</g>
</g>
<!-- The knot: a cluster of a thousand galaxies, seen as one glow. -->
<g class="knot">
  <circle class="kg" r="16" fill="url(#scj-knot)"/>
  <ellipse rx="12" ry="0.7" fill="url(#scj-knot)"/>
  ${[[0, 0, 1.6], [-2.6, 1.4, 0.8], [2.2, -1.8, 0.9], [1.4, 2.6, 0.6], [-1.8, -2.4, 0.6], [3.6, 0.8, 0.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${f(0.5 + r / 3.2)}"/>`).join('')}
</g>
<!-- One near galaxy in a void, for scale. -->
<g transform="translate(98 70) rotate(-28)">
  <ellipse rx="6" ry="1.8" fill="url(#scj-spiral)" opacity="0.7"/>
  <ellipse rx="1.4" ry="0.7" fill="oklch(0.97 0.04 80)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ths = [...svg.querySelectorAll('.th')], gals = [...svg.querySelectorAll('.gal')], flows = [...svg.querySelectorAll('.flow')];
  const knot = svg.querySelector('.knot'), kg = svg.querySelector('.kg');
  const grads = [...svg.querySelectorAll('.hz, .bd, .gd')];
  // kx, ky: the knot's pull. on: the light. run: matter running in, in loops.
  const REST = { kx: 0, ky: 0, on: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const k = [K[0] + st.kx, K[1] + st.ky];
    const parts = THREADS.map(([end, bend], i) => { const c = quad(k, end, bend); return [curve(k, c, end), beads(k, c, end, i * 31)]; });
    ths.forEach(e => e.setAttribute('d', parts[+e.dataset.i][0]));
    gals.forEach(e => e.setAttribute('d', parts[+e.dataset.i][1]));
    // Dashes run toward the knot as the offset grows.
    flows.forEach(e => e.setAttribute('stroke-dashoffset', f(12 * st.run)));
    flows.forEach(e => e.setAttribute('opacity', f(0.2 + 0.5 * st.on)));
    knot.setAttribute('transform', `translate(${f(k[0])} ${f(k[1])})`);
    kg.setAttribute('r', f(16 + 6 * st.on));
    grads.forEach(g => { g.setAttribute('cx', f(k[0])); g.setAttribute('cy', f(k[1])); });
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The knot leans toward the pointer; the threads bend with it.
  const aim = p => p && tw({ kx: clamp((p[0] - K[0]) * 0.14, -7, 7), ky: clamp((p[1] - K[1]) * 0.14, -7, 7) }, 2.8, 'power2.inOut');
  let flow = null;
  return {
    enter(p) {
      tw({ on: 1 }, 2.4, 'power1.inOut');
      // One loop moves the dashes two periods, so it joins up.
      flow ??= gsap.to(st, { run: '+=1', duration: 3, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flow?.kill(); flow = null;
      tw({ ...REST, run: Math.ceil(st.run) }, 3, 'power2.out');
    },
  };
}
