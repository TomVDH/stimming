// Icon candidate: Star Chart, Arc. A vast loop of fire rises off the sun; one tiny world for scale.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const S = [64, 214], RS = 132, W = 22;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The sun's edge: its height at x.
const limb = x => S[1] - Math.sqrt(RS * RS - (x - S[0]) ** 2);
// Short spicules fringe the visible limb.
const SPIKES = Array.from({ length: 44 }, (_, i) => {
  const a = (-122 + i * 64 / 43) * DEG, h = 1.6 + Math.abs(Math.sin(i * 7.3)) * 2.6;
  const p = r => `${f(S[0] + r * Math.cos(a))} ${f(S[1] + r * Math.sin(a))}`;
  return `M${p(RS - 0.5)}L${p(RS + h)}`;
}).join('');
// One strand of the loop: feet on the limb, apex raised by height h and leaned by l.
const loop = (h, l, dw = 0, k = 1) => {
  const ax = S[0] - W - dw, bx = S[0] + W + dw, ay = limb(ax), by = limb(bx);
  const c = Math.min(ay, by) - (30 + 27 * h) * k / 0.75;
  return `M${f(ax)} ${f(ay)}C${f(ax - 8 + l)} ${f(c)} ${f(bx + 8 + l)} ${f(c)} ${f(bx)} ${f(by)}`;
};

export const markup = `<defs>
  <linearGradient id="sca-rim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="128" y2="0"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.55"/><stop offset="0.6" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sca-sun" gradientUnits="userSpaceOnUse" cx="${S[0] - 20}" cy="${S[1] - 20}" r="${RS + 6}"><stop offset="0.6" style="stop-color: oklch(0.86 0.15 70)"/><stop offset="0.88" style="stop-color: oklch(0.7 0.19 48)"/><stop offset="1" style="stop-color: oklch(0.52 0.19 33)"/></radialGradient>
  <radialGradient id="sca-cell"><stop offset="0" style="stop-color: oklch(0.95 0.1 85); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.9 0.12 75); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-pen"><stop offset="0.35" style="stop-color: oklch(0.3 0.1 35); stop-opacity: 0.85"/><stop offset="0.6" style="stop-color: oklch(0.45 0.14 40); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.5 0.15 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-haze" gradientUnits="userSpaceOnUse" cx="64" cy="84" r="74"><stop offset="0" style="stop-color: oklch(0.7 0.15 45); stop-opacity: 0.5"/><stop offset="0.45" style="stop-color: oklch(0.45 0.12 35); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.25 0.06 30); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sca-fire" gradientUnits="userSpaceOnUse" x1="0" y1="86" x2="0" y2="20"><stop offset="0" style="stop-color: oklch(0.92 0.12 70)"/><stop offset="0.45" style="stop-color: oklch(0.72 0.2 35)"/><stop offset="1" style="stop-color: oklch(0.6 0.2 20)"/></linearGradient>
  <radialGradient id="sca-foot"><stop offset="0" style="stop-color: oklch(0.98 0.06 85); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.85 0.14 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-earth" cx="0.35" cy="0.3" r="0.75"><stop offset="0" style="stop-color: oklch(0.82 0.1 230)"/><stop offset="0.6" style="stop-color: oklch(0.55 0.13 245)"/><stop offset="1" style="stop-color: oklch(0.3 0.08 255)"/></radialGradient>
  <linearGradient id="sca-fall" gradientUnits="userSpaceOnUse" x1="0" y1="92" x2="0" y2="124"><stop offset="0" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></linearGradient>
  <linearGradient id="sca-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: #000"/><stop offset="0.16" style="stop-color: #000; stop-opacity: 0"/><stop offset="0.84" style="stop-color: #000; stop-opacity: 0"/><stop offset="1" style="stop-color: #000"/></linearGradient>
  <mask id="sca-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sca-fall)"/><rect width="128" height="128" fill="url(#sca-side)"/></mask>
  <clipPath id="sca-clip"><circle cx="${S[0]}" cy="${S[1]}" r="${RS}"/></clipPath>
</defs>
<!-- The sun is far larger than the tile: it sinks into haze at the edge. -->
<g mask="url(#sca-fade)">
<rect class="haze" x="0" y="0" width="128" height="128" fill="url(#sca-haze)"/>
<!-- The loop: a soft wide glow, a body, two threads and a hot core. -->
<path class="loop" data-w="0" data-k="1" fill="none" stroke="url(#sca-fire)" stroke-width="12" stroke-linecap="round" opacity="0.18"/>
<path class="loop" data-w="0" data-k="1" fill="none" stroke="url(#sca-fire)" stroke-width="4.4" stroke-linecap="round" opacity="0.55"/>
<path class="loop" data-w="-2.5" data-k="0.9" data-l="-4" fill="none" stroke="url(#sca-fire)" stroke-width="1" opacity="0.35"/>
<path class="loop" data-w="2.5" data-k="1.07" data-l="4" fill="none" stroke="url(#sca-fire)" stroke-width="1" opacity="0.28"/>
<path class="loop" data-w="0" data-k="1" fill="none" stroke="oklch(0.97 0.08 80)" stroke-width="1.1" stroke-linecap="round" opacity="0.6"/>
<path class="knot" fill="none" stroke="oklch(0.99 0.05 90)" stroke-width="2.6" stroke-linecap="round" pathLength="100" stroke-dasharray="4 46" opacity="0"/>
<g class="body">
  <circle cx="${S[0]}" cy="${S[1]}" r="${RS}" fill="url(#sca-sun)"/>
  <g clip-path="url(#sca-clip)">
    <circle cx="30" cy="106" r="16" fill="url(#sca-cell)"/>
    <circle cx="96" cy="112" r="20" fill="url(#sca-cell)" opacity="0.7"/>
    <circle cx="64" cy="122" r="14" fill="url(#sca-cell)" opacity="0.6"/>
    <!-- A sunspot pair sits under the loop's feet, squashed near the limb. -->
    <ellipse cx="${S[0] - W + 4}" cy="${f(limb(S[0] - W) + 8)}" rx="4.4" ry="1.5" fill="url(#sca-pen)" opacity="0.75"/>
    <ellipse cx="${S[0] + W - 3}" cy="${f(limb(S[0] + W) + 7)}" rx="2.8" ry="1.1" fill="url(#sca-pen)" opacity="0.6"/>
  </g>
  <path d="${SPIKES}" fill="none" stroke="oklch(0.7 0.2 28)" stroke-width="0.8" opacity="0.32"/>
  <circle cx="${S[0]}" cy="${S[1]}" r="${RS + 0.6}" fill="none" stroke="oklch(0.75 0.19 30)" stroke-width="1.2" opacity="0.8"/>
  <circle cx="${S[0]}" cy="${S[1]}" r="${RS}" fill="none" stroke="url(#sca-rim)" stroke-width="2"/>
</g>
<circle class="foot" cx="${S[0] - W}" cy="${f(limb(S[0] - W))}" r="7" fill="url(#sca-foot)"/>
<circle class="foot" cx="${S[0] + W}" cy="${f(limb(S[0] + W))}" r="7" fill="url(#sca-foot)"/>
</g>
<!-- One tiny world beside the loop, for scale. -->
<circle cx="103" cy="38" r="2.4" fill="url(#sca-earth)"/>
<circle cx="103" cy="38" r="2.4" fill="none" stroke="oklch(0.9 0.05 230)" stroke-width="0.4" opacity="0.6"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const loops = [...svg.querySelectorAll('.loop')], knot = svg.querySelector('.knot');
  const feet = [...svg.querySelectorAll('.foot')], haze = svg.querySelector('.haze');
  // h: the loop's height. l: its lean. heat: its glow. run: the falling knots.
  const REST = { h: 0.55, l: 0, heat: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    loops.forEach(e => e.setAttribute('d', loop(st.h, st.l + +(e.dataset.l || 0), +e.dataset.w, +e.dataset.k)));
    knot.setAttribute('d', loop(st.h, st.l));
    // Two knots of cool gas slide down the legs, one each way.
    knot.setAttribute('stroke-dashoffset', f(-50 * st.run));
    knot.setAttribute('opacity', f(0.85 * st.heat));
    feet.forEach(e => e.setAttribute('opacity', f(0.6 + 0.4 * st.heat)));
    haze.setAttribute('opacity', f(0.75 + 0.25 * st.heat));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // Pointer height lifts the loop; its side leans the apex.
  const aim = p => p && tw({ h: clamp(1.15 - p[1] / 90, 0.35, 1), l: clamp((p[0] - S[0]) * 0.3, -12, 12) }, 2.2);
  let run = null;
  return {
    enter(p) {
      tw({ heat: 1 }, 2.4, 'power1.inOut');
      run ??= gsap.fromTo(st, { run: 0 }, { run: 1, duration: 5, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p || [64, 30]);
    },
    move: aim,
    leave() {
      // The knots stop once the glow has faded.
      gsap.to(st, { ...REST, duration: 2.4, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { run?.kill(); run = null; } });
    },
  };
}
