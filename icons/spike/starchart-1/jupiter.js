// Icon candidate: Planetarium, Jupiter. The banded giant; its belts run at their own speeds, the Great Red Spot rides one.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 44;
const f = n => +n.toFixed(2);
const TAU = 2 * Math.PI;
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
// The bands, north to south: top and bottom (in R), colour, turns per loop.
const BANDS = [
  [-1, -0.62, 'oklch(0.62 0.05 60)', 1], [-0.62, -0.4, 'oklch(0.86 0.05 80)', 2], [-0.4, -0.16, 'oklch(0.6 0.09 50)', 1],
  [-0.16, 0.1, 'oklch(0.9 0.04 85)', 2], [0.1, 0.36, 'oklch(0.58 0.1 45)', 1], [0.36, 0.6, 'oklch(0.85 0.05 78)', 1], [0.6, 1, 'oklch(0.64 0.05 60)', 2],
];
// Storms in each band: band, start turn, size, light or dark.
const LUMPS = Array.from({ length: 21 }, (_, i) => [i % 7, hash(i + 5), f(5 + 6 * hash(i + 40)), hash(i + 80) > 0.5 ? 1 : 0]);
const SPOT = { band: 5, y: 0.47, at: 0.1 };

export const markup = `<defs>
  <radialGradient id="sc7p-haze" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.6" style="stop-color: oklch(0.5 0.06 70); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.2 0.02 250); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sc7p-bands" x1="0" y1="0" x2="0" y2="1">${BANDS.map(([a, b, c]) => `<stop offset="${f((a + 1) / 2 + 0.02)}" style="stop-color: ${c}"/><stop offset="${f((b + 1) / 2 - 0.02)}" style="stop-color: ${c}"/>`).join('')}</linearGradient>
  <clipPath id="sc7p-disc"><circle cx="64" cy="64" r="${R}"/></clipPath>
  <radialGradient id="sc7p-lump0"><stop offset="0" style="stop-color: oklch(0.45 0.08 45); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.45 0.08 45); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7p-lump1"><stop offset="0" style="stop-color: oklch(0.95 0.03 85); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.95 0.03 85); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7p-spot"><stop offset="0" style="stop-color: oklch(0.6 0.16 35)"/><stop offset="0.6" style="stop-color: oklch(0.55 0.15 35); stop-opacity: 0.9"/><stop offset="0.8" style="stop-color: oklch(0.85 0.06 70); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.85 0.06 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7p-shade" cx="0.38" cy="0.36" r="0.72"><stop offset="0.4" style="stop-color: #000; stop-opacity: 0"/><stop offset="0.82" style="stop-color: oklch(0.12 0.02 50); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.06 0.01 50); stop-opacity: 0.9"/></radialGradient>
</defs>
<circle class="glow" cx="64" cy="64" r="64" fill="url(#sc7p-haze)" opacity="0.6"/>
<g clip-path="url(#sc7p-disc)">
  <rect x="${64 - R}" y="${64 - R}" width="${2 * R}" height="${2 * R}" fill="url(#sc7p-bands)"/>
  ${LUMPS.map(([, , s, k], i) => `<ellipse class="lu" data-i="${i}" rx="${s}" ry="${f(s * 0.4)}" fill="url(#sc7p-lump${k})"/>`).join('')}
  <ellipse class="spot" rx="12" ry="7" fill="url(#sc7p-spot)"/>
  <circle cx="64" cy="64" r="${R}" fill="url(#sc7p-shade)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lumps = [...svg.querySelectorAll('.lu')], spot = svg.querySelector('.spot'), glow = svg.querySelector('.glow');
  // run: the spin, in loops. turn: our look round the world. b: the light.
  const REST = { turn: 0, b: 0 };
  const st = { ...REST, run: 0 };
  // A feature at latitude y and longitude t: on the near side it shows, squeezed toward the limb.
  const place = (e, y, t, w) => {
    const half = Math.sqrt(Math.max(0, 1 - y * y)) * R, c = Math.cos(t);
    e.setAttribute('transform', `translate(${f(64 + half * Math.sin(t))} ${f(64 + y * R)}) scale(${f(Math.max(0.05, c))} 1)`);
    e.setAttribute('opacity', f(c > 0 ? w : 0));
  };
  const paint = () => {
    lumps.forEach(e => {
      const [band, t0] = LUMPS[+e.dataset.i], [a, b, , sp] = BANDS[band];
      place(e, (a + b) / 2 + (hash(+e.dataset.i + 9) - 0.5) * (b - a) * 0.6, TAU * (t0 + sp * st.run + st.turn), 1);
    });
    place(spot, SPOT.y, TAU * (SPOT.at + BANDS[SPOT.band][3] * st.run + st.turn), 1);
    glow.setAttribute('opacity', f(0.6 + 0.4 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer looks a little way round the world.
  const aim = p => p && tw({ turn: clamp((p[0] - C[0]) / 600, -0.08, 0.08) }, 2.6, 'power2.inOut');
  let spin = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      // Whole turns per loop, so each loop joins the next.
      spin ??= gsap.to(st, { run: '+=1', duration: 24, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      spin?.kill(); spin = null;
      // The bands coast a little and stop.
      tw({ ...REST, run: st.run + 0.02 }, 2.6, 'power2.out');
    },
  };
}
