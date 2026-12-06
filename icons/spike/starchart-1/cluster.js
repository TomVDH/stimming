// Icon candidate: Star Chart, Cluster. A knot of young blue stars in the haze they lit.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64];
const f = n => +n.toFixed(2);
// The stars: place, size, phase of their shimmer.
const STARS = [[58, 58, 1.5, 0], [84, 46, 1.1, 0.35], [42, 80, 1.05, 0.7], [80, 82, 0.9, 0.15], [38, 42, 0.8, 0.55]];
// The haze: soft lumps round the stars, as cx, cy, rx, ry, turn, light.
const HAZE = [[62, 62, 58, 46, -24, 1], [80, 46, 38, 24, -40, 0.8], [42, 80, 36, 22, 20, 0.75], [86, 82, 30, 20, -10, 0.6], [36, 44, 26, 18, 30, 0.5]];

export const markup = `<defs>
  <radialGradient id="sc6c-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.74" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sc6c-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sc6c-x)"/></mask>
  <radialGradient id="sc6c-haze"><stop offset="0" style="stop-color: oklch(0.7 0.12 245); stop-opacity: 0.9"/><stop offset="0.5" style="stop-color: oklch(0.5 0.12 255); stop-opacity: 0.42"/><stop offset="1" style="stop-color: oklch(0.3 0.06 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6c-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.22" style="stop-color: oklch(0.94 0.05 230); stop-opacity: 0.85"/><stop offset="0.55" style="stop-color: oklch(0.8 0.09 240); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.7 0.09 250); stop-opacity: 0"/></radialGradient>
</defs>
<!-- The blue haze the stars light. -->
<g mask="url(#sc6c-fade)"><g class="haze">${HAZE.map(([x, y, rx, ry, a, o]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="url(#sc6c-haze)" opacity="${o}"/>`).join('')}</g></g>
<g class="stars">${STARS.map(([x, y, r], i) => `<g class="star" data-i="${i}" transform="translate(${x} ${y})">
  <circle class="gl" r="${f(15 * r)}" fill="url(#sc6c-star)"/>
  <ellipse rx="${f(20 * r)}" ry="${f(1.6 * r)}" fill="url(#sc6c-star)"/>
  <circle r="${f(3.6 * r)}" fill="#fff"/>
</g>`).join('')}</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const haze = svg.querySelector('.haze'), stars = [...svg.querySelectorAll('.star')];
  // b: the light. run: the shimmer, in turns. ox, oy: our sidestep.
  const REST = { b: 0, ox: 0, oy: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    stars.forEach(e => {
      const [x, y, r, ph] = STARS[+e.dataset.i];
      // Near stars shift more than the haze; each shimmers on its own beat.
      const w = Math.sin(2 * Math.PI * (st.run + ph)), s = 1 + st.b * (0.12 + 0.1 * w);
      e.setAttribute('transform', `translate(${f(x + st.ox * r)} ${f(y + st.oy * r)}) scale(${f(s)})`);
      e.setAttribute('opacity', f(1 - 0.12 * st.b * (1 - w) / 2));
    });
    haze.setAttribute('transform', `translate(${f(-0.4 * st.ox)} ${f(-0.4 * st.oy)})`);
    haze.setAttribute('opacity', f(0.85 + 0.15 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The stars slide a little across the haze as we move.
  const aim = p => p && tw({ ox: clamp((p[0] - C[0]) * 0.08, -4, 4), oy: clamp((p[1] - C[1]) * 0.08, -4, 4) }, 2.6, 'power2.inOut');
  let shimmer = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      shimmer ??= gsap.to(st, { run: '+=1', duration: 5, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      shimmer?.kill(); shimmer = null;
      // The shimmer scales with the light, so it fades out with it.
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
