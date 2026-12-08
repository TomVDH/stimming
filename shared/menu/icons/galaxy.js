// Menu icon: Galaxy. Horizon: a black hole, one heavy disk in haze, two jets.
// The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '8 30 112 68' };

const C = [64, 64], RO = 56, RI = 25, RH = 18;
const f = n => +n.toFixed(2);
// An elliptic ring: outer and inner edge, squashed by k.
const annulus = k => {
  const e = r => `M${C[0] - r} ${C[1]}A${r} ${f(r * k)} 0 1 0 ${C[0] + r} ${C[1]}A${r} ${f(r * k)} 0 1 0 ${C[0] - r} ${C[1]}Z`;
  return e(RO) + e(RI);
};
const inner = k => `M${C[0] - RI} ${C[1]}A${RI} ${f(RI * k)} 0 1 0 ${C[0] + RI} ${C[1]}A${RI} ${f(RI * k)} 0 1 0 ${C[0] - RI} ${C[1]}Z`;
// One half of the disk: the far half draws behind the hole, the near half in front.
const half = side => `<g class="tilt"><g clip-path="url(#galaxy-${side})">
  <g mask="url(#galaxy-fade)">
    <path class="disk" fill="url(#galaxy-disk)" fill-rule="evenodd"/>
    <path class="disk" fill="url(#galaxy-core)" fill-rule="evenodd"/>
    <path class="disk" fill="url(#galaxy-lit)" fill-rule="evenodd"/>
    <!-- Two dark dust lanes cross the disk. -->
    <ellipse class="lane" data-r="35" cx="${C[0]}" cy="${C[1]}" rx="35" fill="none" stroke="oklch(0.3 0.08 40)" stroke-width="2.6" opacity="0.35"/>
    <ellipse class="lane" data-r="47" cx="${C[0]}" cy="${C[1]}" rx="47" fill="none" stroke="oklch(0.3 0.08 40)" stroke-width="3.4" opacity="0.25"/>
  </g>
  <!-- The hot band is two strokes, not a blur: a moving blur flickers. -->
  <ellipse class="lane" data-r="27.5" cx="${C[0]}" cy="${C[1]}" rx="27.5" fill="none" stroke="oklch(0.99 0.04 92)" stroke-width="6" opacity="0.18"/>
  <ellipse class="lane" data-r="27.5" cx="${C[0]}" cy="${C[1]}" rx="27.5" fill="none" stroke="oklch(0.99 0.04 92)" stroke-width="2.4" opacity="0.5"/>
  <ellipse class="feed" cx="${C[0]}" cy="${C[1]}" rx="38" fill="none" stroke="oklch(0.99 0.03 90)" stroke-width="2.2" stroke-linecap="round" pathLength="100" stroke-dasharray="12 88" opacity="0"/>
 <!-- The rim runs on the disk's hot inner edge. -->
  <path class="edge" fill="none" stroke="url(#galaxy-rim)" stroke-width="2"/>
</g></g>`;

export const markup = `<defs>
  <linearGradient id="galaxy-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="galaxy-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.3"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="galaxy-disk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.97 0.05 88)"/><stop offset="0.3" style="stop-color: oklch(0.85 0.12 75)"/><stop offset="0.7" style="stop-color: oklch(0.62 0.15 52)"/><stop offset="1" style="stop-color: oklch(0.4 0.12 38)"/></linearGradient>
  <radialGradient id="galaxy-hole" cx="0.4" cy="0.36" r="0.75"><stop offset="0" style="stop-color: oklch(0.16 0.012 270)"/><stop offset="1" style="stop-color: oklch(0.04 0.004 270)"/></radialGradient>
  <radialGradient id="galaxy-haze"><stop offset="0" style="stop-color: oklch(0.78 0.12 70); stop-opacity: 0.55"/><stop offset="0.5" style="stop-color: oklch(0.55 0.12 48); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.32 0.08 35); stop-opacity: 0"/></radialGradient>
  <radialGradient id="galaxy-core"><stop offset="0.4" style="stop-color: oklch(0.99 0.04 92); stop-opacity: 0.55"/><stop offset="0.75" style="stop-color: oklch(0.9 0.1 80); stop-opacity: 0"/></radialGradient>
  <radialGradient id="galaxy-fall"><stop offset="0.72" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="galaxy-fade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#galaxy-fall)"/></mask>
  <clipPath id="galaxy-back"><rect x="-20" y="-20" width="168" height="84"/></clipPath>
  <clipPath id="galaxy-front"><rect x="-20" y="64" width="168" height="84"/></clipPath>
  <linearGradient id="galaxy-jet" gradientUnits="userSpaceOnUse" x1="${C[0]}" y1="${C[1]}" x2="${C[0]}" y2="${C[1] - 50}"><stop offset="0" style="stop-color: oklch(0.97 0.05 230)"/><stop offset="0.6" style="stop-color: oklch(0.86 0.09 240); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.8 0.1 250); stop-opacity: 0"/></linearGradient>
  <radialGradient id="galaxy-glow"><stop offset="0.56" style="stop-color: oklch(0.9 0.1 78); stop-opacity: 0"/><stop offset="0.64" style="stop-color: oklch(0.92 0.09 80); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.8 0.12 70); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse class="haze" cx="${C[0]}" cy="${C[1]}" rx="64" ry="40" fill="url(#galaxy-haze)"/>
${half('back')}
<!-- Two jets leave the poles: a soft cone, a bright core, one knot. -->
<g class="tilt">
  <g>
    <path class="jet" data-w="5" fill="url(#galaxy-jet)" opacity="0.3"/>
    <path class="jet" data-w="1.8" fill="url(#galaxy-jet)" opacity="0.85"/>
    <path class="knot" fill="none" stroke="oklch(0.99 0.03 230)" stroke-width="1.6" stroke-linecap="round" pathLength="100" stroke-dasharray="5 95" opacity="0"/>
  </g>
  <g transform="rotate(180 ${C[0]} ${C[1]})">
    <path class="jet" data-w="5" fill="url(#galaxy-jet)" opacity="0.3"/>
    <path class="jet" data-w="1.8" fill="url(#galaxy-jet)" opacity="0.85"/>
    <path class="knot" fill="none" stroke="oklch(0.99 0.03 230)" stroke-width="1.6" stroke-linecap="round" pathLength="100" stroke-dasharray="5 95" opacity="0"/>
  </g>
</g>
<circle class="glow" cx="${C[0]}" cy="${C[1]}" r="${RH + 12}" fill="url(#galaxy-glow)" opacity="0.4"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RH}" fill="url(#galaxy-hole)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RH + 1}" fill="none" stroke="oklch(0.97 0.05 88)" stroke-width="1.4"/>
<circle class="ring2" cx="${C[0]}" cy="${C[1]}" r="${RH + 3.6}" fill="none" stroke="oklch(0.9 0.08 80)" stroke-width="1" opacity="0.35"/>
${half('front')}`;

export function draw(svg) {
  const { gsap, reduce, toys } = context(svg, 'galaxy');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tilts = [...svg.querySelectorAll('.tilt')], disks = [...svg.querySelectorAll('.disk')];
  const edges = [...svg.querySelectorAll('.edge')], feeds = [...svg.querySelectorAll('.feed')];
  const lanes = [...svg.querySelectorAll('.lane')], ring2 = svg.querySelector('.ring2');
  const haze = svg.querySelector('.haze'), glow = svg.querySelector('.glow');
  const jets = [...svg.querySelectorAll('.jet')], knots = [...svg.querySelectorAll('.knot')];
  // tilt: the disk's lean. k: how open the disk is. heat: the glow. feed, run: the bright clump.
  const REST = { tilt: -14, k: 0.2, heat: 0, feed: 0, jet: 0.5 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    tilts.forEach(g => g.setAttribute('transform', `rotate(${f(st.tilt)} ${C[0]} ${C[1]})`));
    const d = annulus(st.k), o = inner(st.k);
    disks.forEach(p => p.setAttribute('d', d));
    edges.forEach(p => p.setAttribute('d', o));
    lanes.forEach(e => e.setAttribute('ry', f(+e.dataset.r * st.k)));
    ring2.setAttribute('opacity', f(0.3 + 0.35 * st.heat));
    feeds.forEach(e => {
      e.setAttribute('ry', f(38 * st.k));
      e.setAttribute('stroke-dashoffset', f(-100 * st.run));
      e.setAttribute('opacity', f(0.7 * st.feed));
    });
    // The jets grow on enter; a knot runs out along each, three per lap.
    const L = 14 + 32 * st.jet, u = (st.run * 3) % 1;
    jets.forEach(e => { const w = +e.dataset.w; e.setAttribute('d', `M${C[0] - w} ${C[1]}L${C[0]} ${f(C[1] - L)}L${C[0] + w} ${C[1]}Z`); });
    knots.forEach(e => {
      e.setAttribute('d', `M${C[0]} ${C[1]}L${C[0]} ${f(C[1] - L)}`);
      e.setAttribute('stroke-dashoffset', f(-100 * u));
      e.setAttribute('opacity', f(0.8 * st.feed * (1 - u)));
    });
    haze.setAttribute('opacity', f(0.7 + 0.3 * st.heat));
    glow.setAttribute('opacity', f(0.35 + 0.45 * st.heat));
  };
  paint();
  if (reduce) return (toys.galaxy = { enter() {}, move() {}, leave() {} });
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leans and opens the disk, at a heavy pace.
  const aim = p => p && tw({ tilt: REST.tilt + clamp((p[0] - C[0]) * 0.25, -12, 12), k: clamp(REST.k - (p[1] - C[1]) * 0.003, 0.1, 0.32) }, 1.6);
  let run = null;
  return (toys.galaxy = {
    enter(p) {
      tw({ heat: 1, feed: 1, jet: 1 }, 2.2, 'power1.inOut');
      // One bright clump circles the disk while the pointer stays.
      run ??= gsap.fromTo(st, { run: 0 }, { run: 1, duration: 6, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p || [44, 40]);
    },
    move: aim,
    leave() {
      // The clump stops once it has faded out.
      gsap.to(st, { ...REST, duration: 2, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { run?.kill(); run = null; } });
    },
  });
}
