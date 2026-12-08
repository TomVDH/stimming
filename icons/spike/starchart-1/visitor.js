// Icon candidate: Star Chart, Visitor. A long dark shard from another star tumbles through.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const L = [16, 18], LEN = 42, WID = 10;
// Its path in: from the lower right, bent toward the star.
const P0 = [124, 116], P1 = [82, 98], P2 = [30, 50];
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const bez = s => [0, 1].map(i => (1 - s) ** 2 * P0[i] + 2 * s * (1 - s) * P1[i] + s * s * P2[i]);
// The shard's outline and ridge: uneven facets, x along its length, y across.
const RIM = [[-1, 0.05], [-0.86, -0.4], [-0.52, -0.58], [-0.12, -0.74], [0.3, -0.62], [0.68, -0.48], [0.94, -0.18], [1, 0.12], [0.8, 0.42], [0.42, 0.62], [0, 0.72], [-0.44, 0.56], [-0.8, 0.36]];
const RIDGE = [[-0.94, 0.02], [-0.42, -0.12], [0.18, 0.04], [0.88, -0.06]];
// Points turn by hand, so the light stays fixed while the shard tumbles.
const place = (pts, c, a, k, close) => {
  const r = a * DEG, cs = Math.cos(r), sn = Math.sin(r);
  return 'M' + pts.map(([u, v]) => {
    const x = u * LEN * k, y = v * WID;
    return `${f(c[0] + x * cs - y * sn)} ${f(c[1] + x * sn + y * cs)}`;
  }).join('L') + (close ? 'Z' : '');
};

export const markup = `<defs>
  <linearGradient id="scn-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.04 85); stop-opacity: 0.8"/><stop offset="0.45" style="stop-color: oklch(0.97 0.04 85); stop-opacity: 0"/></linearGradient>
  <radialGradient id="scn-lit" cx="0.25" cy="0.2" r="0.7"><stop offset="0" style="stop-color: oklch(0.9 0.06 70); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.9 0.06 70); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scn-body" class="side" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.5 0.07 40)"/><stop offset="0.45" style="stop-color: oklch(0.24 0.04 35)"/><stop offset="1" style="stop-color: oklch(0.07 0.01 30)"/></linearGradient>
  <radialGradient id="scn-haze" gradientUnits="userSpaceOnUse" cx="${L[0]}" cy="${L[1]}" r="90"><stop offset="0" style="stop-color: oklch(0.7 0.08 80); stop-opacity: 0.4"/><stop offset="0.4" style="stop-color: oklch(0.4 0.05 60); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.2 0.02 60); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scn-trail" gradientUnits="userSpaceOnUse" x1="${P0[0]}" y1="${P0[1]}" x2="${P2[0]}" y2="${P2[1]}"><stop offset="0" style="stop-color: oklch(0.85 0.04 80); stop-opacity: 0"/><stop offset="0.6" style="stop-color: oklch(0.85 0.04 80); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.85 0.04 80); stop-opacity: 0.1"/></linearGradient>
  <radialGradient id="scn-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.05 90); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.88 0.1 80); stop-opacity: 0"/></radialGradient>
  <clipPath id="scn-clip"><path class="shape"/></clipPath>
</defs>
<circle cx="${L[0]}" cy="${L[1]}" r="90" fill="url(#scn-haze)"/>
<!-- The far sun: the only light. -->
<circle cx="${L[0]}" cy="${L[1]}" r="10" fill="url(#scn-star)"/>
<ellipse cx="${L[0]}" cy="${L[1]}" rx="18" ry="0.9" fill="url(#scn-star)"/>
<circle cx="${L[0]}" cy="${L[1]}" r="1.8" fill="#fff"/>
<!-- The path in, bent by the sun's pull: a soft band and a thin line. -->
<path class="trail" d="M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}" fill="none" stroke="url(#scn-trail)" stroke-width="3" opacity="0.15"/>
<path class="trail" d="M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}" fill="none" stroke="url(#scn-trail)" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.6"/>
<path class="shape" fill="url(#scn-body)"/>
<g clip-path="url(#scn-clip)">
  <!-- One ridge runs its length: a dark crease and a lit edge beside it. -->
  <path class="ridge" fill="none" stroke="oklch(0.06 0.01 30)" stroke-width="1.6" stroke-linejoin="round" opacity="0.5"/>
  <path class="ridge" data-dy="-0.8" fill="none" stroke="oklch(0.8 0.06 60)" stroke-width="0.5" stroke-linejoin="round" opacity="0.45"/>
</g>
<path class="shape" fill="url(#scn-lit)"/>
<path class="shape" fill="none" stroke="url(#scn-rim)" stroke-width="2" stroke-linejoin="round"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shapes = [...svg.querySelectorAll('.shape')], ridges = [...svg.querySelectorAll('.ridge')], side = svg.querySelector('.side');
  const trails = [...svg.querySelectorAll('.trail')];
  // s: how far along its path. spin: the tumble, in turns. near: the trail's glow.
  const REST = { s: 0.55, near: 0 };
  const st = { ...REST, spin: 0 };
  const paint = () => {
    const c = bez(st.s), a = 36 + 360 * st.spin;
    // Tumbling end over end, the shard looks short when it points at us.
    const k = 0.5 + 0.5 * Math.abs(Math.cos(2 * Math.PI * st.spin * 0.5 + 0.4));
    const d = place(RIM, c, a, k, true);
    shapes.forEach(e => e.setAttribute('d', d));
    ridges.forEach(e => e.setAttribute('d', place(RIDGE, [c[0], c[1] + +(e.dataset.dy || 0)], a, k)));
    // The lit side always faces the sun.
    side.setAttribute('x1', f(c[0] - 14)); side.setAttribute('y1', f(c[1] - 14));
    side.setAttribute('x2', f(c[0] + 10)); side.setAttribute('y2', f(c[1] + 10));
    trails.forEach((e, i) => e.setAttribute('opacity', f((i ? 0.6 : 0.15) * (0.7 + 0.6 * st.near))));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer draws the shard along its path, at a heavy pace.
  const aim = p => p && tw({ s: clamp(1 - (p[0] - 20) / 100, 0.3, 0.8) }, 2.6, 'power2.inOut');
  let roll = null;
  return {
    enter(p) {
      tw({ near: 1 }, 2.2, 'power1.inOut');
      // One slow tumble every nine seconds while the pointer stays.
      roll ??= gsap.to(st, { spin: '+=1', duration: 9, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      roll?.kill(); roll = null;
      // It settles back along its path; the tumble ends in its rest pose.
      tw({ ...REST, spin: Math.round(st.spin) }, 3.2, 'power2.inOut');
    },
  };
}
