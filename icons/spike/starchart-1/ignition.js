// Icon candidate: Star Chart, Ignition. A dark globule of dust; a newborn star glows inside it.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const G = [62, 66], R = 32, L = [20, 22];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The globule: a lumpy egg, its tail blown away from the hard light.
const shape = (() => {
  const away = Math.atan2(G[1] - L[1], G[0] - L[0]);
  const pts = Array.from({ length: 72 }, (_, i) => {
    const t = i / 72 * Math.PI * 2;
    const r = R * (1 + 0.05 * Math.sin(3 * t + 1) + 0.015 * Math.sin(7 * t + 2)) * (1 + 0.6 * Math.max(0, Math.cos(t - away)) ** 3);
    return [G[0] + r * Math.cos(t), G[1] + r * Math.sin(t)];
  });
  return 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
})();

export const markup = `<defs>
  <linearGradient id="sci-rim" gradientUnits="userSpaceOnUse" x1="${L[0] + 12}" y1="${L[1] + 12}" x2="${G[0] + 8}" y2="${G[1] + 8}"><stop offset="0" style="stop-color: oklch(0.97 0.08 80)"/><stop offset="0.55" style="stop-color: oklch(0.85 0.14 60); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.7 0.14 45); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sci-lit" gradientUnits="userSpaceOnUse" cx="${L[0] + 22}" cy="${L[1] + 22}" r="40"><stop offset="0" style="stop-color: oklch(0.5 0.1 50); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.3 0.06 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sci-body" gradientUnits="userSpaceOnUse" cx="${G[0]}" cy="${G[1]}" r="${R * 1.4}"><stop offset="0" style="stop-color: oklch(0.07 0.012 30)"/><stop offset="0.7" style="stop-color: oklch(0.11 0.02 35)"/><stop offset="1" style="stop-color: oklch(0.2 0.04 40)"/></radialGradient>
  <radialGradient id="sci-neb" gradientUnits="userSpaceOnUse" cx="44" cy="40" r="62"><stop offset="0" style="stop-color: oklch(0.58 0.15 25); stop-opacity: 0.55"/><stop offset="0.5" style="stop-color: oklch(0.42 0.12 15); stop-opacity: 0.25"/><stop offset="1" style="stop-color: oklch(0.3 0.08 10); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sci-teal" gradientUnits="userSpaceOnUse" cx="96" cy="98" r="40"><stop offset="0" style="stop-color: oklch(0.55 0.08 200); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.4 0.06 210); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sci-core"><stop offset="0" style="stop-color: oklch(0.85 0.16 50); stop-opacity: 0.95"/><stop offset="0.35" style="stop-color: oklch(0.55 0.2 30); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.35 0.14 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sci-lane"><stop offset="0" style="stop-color: oklch(0.04 0.01 30); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.05 0.01 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sci-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.04 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.85 0.08 240); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sci-fall" gradientUnits="userSpaceOnUse" x1="${G[0] - 20}" y1="${G[1] - 20}" x2="${G[0] + 42}" y2="${G[1] + 42}"><stop offset="0.5" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></linearGradient>
  <mask id="sci-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sci-fall)"/></mask>
  <clipPath id="sci-clip"><path d="${shape}"/></clipPath>
</defs>
<!-- A glowing cloud behind, warm near the light and cool far from it. -->
<circle class="neb" cx="44" cy="40" r="62" fill="url(#sci-neb)"/>
<circle cx="96" cy="98" r="40" fill="url(#sci-teal)"/>
<circle cx="104" cy="30" r="0.9" fill="oklch(0.95 0.03 230)" opacity="0.7"/>
<circle cx="18" cy="96" r="0.7" fill="oklch(0.95 0.03 230)" opacity="0.6"/>
<circle cx="110" cy="76" r="0.6" fill="oklch(0.95 0.03 230)" opacity="0.5"/>
<!-- The tail, away from the light, thins out into the cloud. -->
<g mask="url(#sci-fade)"><g class="glob">
  <path d="${shape}" fill="url(#sci-body)"/>
  <g clip-path="url(#sci-clip)">
    <path d="${shape}" fill="url(#sci-lit)"/>
    <!-- The newborn star shows only as a red glow through the dust. -->
    <circle class="core" cx="${G[0] + 4}" cy="${G[1] + 6}" r="16" fill="url(#sci-core)"/>
    <ellipse cx="${G[0] - 10}" cy="${G[1] + 16}" rx="14" ry="7" fill="url(#sci-lane)"/>
    <ellipse class="lane" cx="${G[0] + 14}" cy="${G[1] - 4}" rx="9" ry="12" fill="url(#sci-lane)"/>
  </g>
  <!-- The lit rim is two strokes, not a blur: a moving blur flickers. -->
  <path class="rim" data-o="0.22" d="${shape}" fill="none" stroke="url(#sci-rim)" stroke-width="5"/>
  <path class="rim" data-o="0.9" d="${shape}" fill="none" stroke="url(#sci-rim)" stroke-width="1.3"/>
</g></g>
<circle class="spark" cx="${G[0] + 4}" cy="${G[1] + 6}" r="1.4" fill="oklch(0.98 0.06 70)" opacity="0"/>
<!-- The one hard light: a hot star outside the globule. -->
<circle cx="${L[0]}" cy="${L[1]}" r="9" fill="url(#sci-star)"/>
<ellipse cx="${L[0]}" cy="${L[1]}" rx="15" ry="0.9" fill="url(#sci-star)"/>
<circle cx="${L[0]}" cy="${L[1]}" r="1.6" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const core = svg.querySelector('.core'), spark = svg.querySelector('.spark'), glob = svg.querySelector('.glob');
  const rims = [...svg.querySelectorAll('.rim')], neb = svg.querySelector('.neb'), lane = svg.querySelector('.lane');
  // burn: the newborn star's glow. dx, dy: where the dust is thinnest.
  // run: the glow's flicker, in loops.
  const REST = { burn: 0.2, dx: 0, dy: 0, s: 1 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const x = G[0] + 4 + st.dx, y = G[1] + 6 + st.dy;
    // The young star flickers through the dust; the flicker is zero at rest burn.
    const T = 2 * Math.PI * st.run, e = clamp((st.burn - REST.burn) / (1 - REST.burn), 0, 1);
    const fl = e * (0.65 * Math.sin(T + 0.8) + 0.35 * Math.sin(3 * T + 2.4));
    core.setAttribute('cx', f(x)); core.setAttribute('cy', f(y));
    core.setAttribute('r', f(12 + 12 * st.burn + 1.5 * fl));
    core.setAttribute('opacity', f(clamp(0.35 + 0.65 * st.burn - 0.12 * Math.abs(fl), 0, 1)));
    spark.setAttribute('cx', f(x)); spark.setAttribute('cy', f(y));
    spark.setAttribute('opacity', f(clamp((st.burn - 0.55) * 2.2, 0, 1)));
    // The dust lane draws back a little as the star burns.
    lane.setAttribute('opacity', f(1 - 0.5 * st.burn));
    glob.setAttribute('transform', `translate(${G[0]} ${G[1]}) scale(${f(st.s)}) translate(${-G[0]} ${-G[1]})`);
    rims.forEach(e => e.setAttribute('opacity', f(+e.dataset.o * (0.8 + 0.25 * st.burn))));
    neb.setAttribute('opacity', f(0.8 + 0.2 * st.burn));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The glow shows through where the pointer is, within the globule.
  const aim = p => p && tw({ dx: clamp((p[0] - G[0]) * 0.2, -8, 8), dy: clamp((p[1] - G[1]) * 0.2, -8, 8) }, 2.4);
  let loop = null;
  return {
    enter(p) {
      tw({ burn: 1, s: 1.02 }, 3, 'power1.inOut');
      // Whole beats per loop, so each loop joins the next.
      loop ??= gsap.to(st, { run: '+=1', duration: 9, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.8, 'power2.inOut');
    },
  };
}
