// Icon candidate: Planetarium, Pluto. The small far world with a pale heart, and Charon close by.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const P = [56, 70], R = 36, RC = 9, TILT = -25 * Math.PI / 180;
const f = n => +n.toFixed(2);
const TAU = 2 * Math.PI;
// Marks on the ground: latitude, longitude in turns, kind, size. The heart rides with them.
const MARKS = [[0.15, -0.14, 'dark', 20], [0.3, -0.24, 'dark', 13], [-0.05, 0.42, 'dark', 12], [-0.5, 0.05, 'pale', 14], [0.55, 0.55, 'dark', 10]];
const HEART = { lat: 0.12, lon: 0.06 };
// A lopsided heart, point down, its west lobe the larger.
const HEART_D = 'M3 14C-3 10-18 5-17-4C-16-13-6-15-1-8C3-13 11-12 12-6C13 1 8 8 3 14Z';

export const markup = `<defs>
  <radialGradient id="sc7l-haze" gradientUnits="userSpaceOnUse" cx="${P[0]}" cy="${P[1]}" r="66"><stop offset="0.5" style="stop-color: oklch(0.5 0.05 60); stop-opacity: 0.25"/><stop offset="1" style="stop-color: oklch(0.2 0.02 250); stop-opacity: 0"/></radialGradient>
  <clipPath id="sc7l-disc"><circle cx="${P[0]}" cy="${P[1]}" r="${R}"/></clipPath>
  <radialGradient id="sc7l-ground" cx="0.42" cy="0.4" r="0.65"><stop offset="0" style="stop-color: oklch(0.82 0.05 65)"/><stop offset="0.7" style="stop-color: oklch(0.66 0.07 55)"/><stop offset="1" style="stop-color: oklch(0.5 0.07 45)"/></radialGradient>
  <radialGradient id="sc7l-dark"><stop offset="0" style="stop-color: oklch(0.38 0.08 32); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.4 0.08 32); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7l-pale"><stop offset="0" style="stop-color: oklch(0.92 0.03 80); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.92 0.03 80); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc7l-heart" cx="0.45" cy="0.45" r="0.62"><stop offset="0.4" style="stop-color: oklch(0.96 0.025 80); stop-opacity: 0.95"/><stop offset="0.78" style="stop-color: oklch(0.9 0.035 75); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.85 0.04 70); stop-opacity: 0.1"/></radialGradient>
  <radialGradient id="sc7l-shade" cx="0.3" cy="0.28" r="0.85"><stop offset="0.45" style="stop-color: #000; stop-opacity: 0"/><stop offset="0.85" style="stop-color: oklch(0.1 0.02 40); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.05 0.01 40); stop-opacity: 0.9"/></radialGradient>
  <radialGradient id="sc7l-charon" cx="0.36" cy="0.34" r="0.7"><stop offset="0" style="stop-color: oklch(0.82 0.01 80)"/><stop offset="0.6" style="stop-color: oklch(0.6 0.01 80)"/><stop offset="1" style="stop-color: oklch(0.2 0.01 260)"/></radialGradient>
</defs>
<circle class="glow" cx="${P[0]}" cy="${P[1]}" r="66" fill="url(#sc7l-haze)" opacity="0.7"/>
<g class="world">
  <circle cx="${P[0]}" cy="${P[1]}" r="${R}" fill="url(#sc7l-ground)"/>
  <g clip-path="url(#sc7l-disc)">
    ${MARKS.map(([, , k, s], i) => `<ellipse class="mk" data-i="${i}" rx="${s}" ry="${f(s * 0.6)}" fill="url(#sc7l-${k})"/>`).join('')}
    <path class="heart" d="${HEART_D}" fill="url(#sc7l-heart)"/>
    <circle cx="${P[0]}" cy="${P[1]}" r="${R}" fill="url(#sc7l-shade)"/>
  </g>
</g>
<circle class="charon" r="${RC}" fill="url(#sc7l-charon)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), world = q('.world'), heart = q('.heart'), charon = q('.charon'), glow = q('.glow');
  const marks = [...svg.querySelectorAll('.mk')];
  // run: the spin, in turns; Charon keeps step with it. turn: our look round. b: the light.
  const REST = { turn: 0, b: 0 };
  const st = { ...REST, run: 0 };
  let front = null;
  const place = (e, y, t, k = 1) => {
    const half = Math.sqrt(Math.max(0, 1 - y * y)) * R, c = Math.cos(t);
    e.setAttribute('transform', `translate(${f(P[0] + half * Math.sin(t))} ${f(P[1] + y * R)}) scale(${f(k * Math.max(0.05, c))} ${k})`);
    e.setAttribute('opacity', f(c > 0 ? 1 : 0));
  };
  const paint = () => {
    const spin = TAU * (st.run + st.turn);
    marks.forEach(e => { const [y, t0] = MARKS[+e.dataset.i]; place(e, y, TAU * t0 + spin); });
    place(heart, HEART.lat, TAU * HEART.lon + spin, 0.95);
    // Charon and Pluto turn together, so Charon keeps one place over the ground.
    const phi = spin + 1.55, x = 52 * Math.sin(phi), y = 16 * Math.cos(phi);
    charon.setAttribute('cx', f(P[0] + x * Math.cos(TILT) - y * Math.sin(TILT)));
    charon.setAttribute('cy', f(P[1] + x * Math.sin(TILT) + y * Math.cos(TILT)));
    const near = Math.cos(phi) > -0.15;
    if (near !== front) { front = near; near ? svg.appendChild(charon) : svg.insertBefore(charon, world); }
    glow.setAttribute('opacity', f(0.7 + 0.3 * st.b));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  const aim = p => p && tw({ turn: clamp((p[0] - P[0]) / 600, -0.08, 0.08) }, 2.6, 'power2.inOut');
  let spin = null;
  return {
    enter(p) {
      tw({ b: 1 }, 2.2, 'power1.inOut');
      spin ??= gsap.to(st, { run: '+=1', duration: 12, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      spin?.kill(); spin = null;
      // The world turns on to show its heart again; a long way left takes longer.
      const home = Math.ceil(st.run - 0.001);
      tw({ ...REST, run: home }, 1.6 + 2.6 * (home - st.run), 'power2.inOut');
    },
  };
}
