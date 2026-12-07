// Icon candidate: Star Chart, Heliopause. A probe crosses the far edge of the sun's wind.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const S = [36, 72], E = 0.75, AIM = -38;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The bubble's edge: blunt toward the wind, open behind the sun. r0 is the nose.
const rad = (t, r0) => r0 * (1 + E) / (1 + E * Math.cos(t * DEG));
const at = (t, r) => [S[0] + r * Math.cos(t * DEG), S[1] + r * Math.sin(t * DEG)];
const TS = Array.from({ length: 41 }, (_, i) => -140 + i * 7);
// A ripple runs along the edge: q is its height, ph its phase.
const shell = (r0, q = 0, ph = 0) => 'M' + TS.map(t => at(t, rad(t, r0) * (1 + q * Math.sin(3 * t * DEG - ph))).map(f).join(' ')).join('L');
export const markup = `<defs>
  <radialGradient id="scy-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.74" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="scy-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#scy-x)"/></mask>
  <radialGradient id="scy-in" gradientUnits="userSpaceOnUse" cx="${S[0]}" cy="${S[1]}" r="70"><stop offset="0" style="stop-color: oklch(0.7 0.08 75); stop-opacity: 0.4"/><stop offset="0.5" style="stop-color: oklch(0.45 0.06 60); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.3 0.04 50); stop-opacity: 0.04"/></radialGradient>
  <radialGradient id="scy-out" gradientUnits="userSpaceOnUse" cx="128" cy="40" r="90"><stop offset="0" style="stop-color: oklch(0.5 0.05 240); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.25 0.03 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-edge" gradientUnits="userSpaceOnUse" cx="${S[0]}" cy="${S[1]}" r="80"><stop offset="0.3" style="stop-color: oklch(0.95 0.04 210)"/><stop offset="0.7" style="stop-color: oklch(0.85 0.05 220); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.75 0.05 230); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-pile" gradientUnits="userSpaceOnUse" cx="${S[0] + 40}" cy="${S[1]}" r="70"><stop offset="0" style="stop-color: oklch(0.8 0.05 225)"/><stop offset="1" style="stop-color: oklch(0.6 0.05 235); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.05 90); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.88 0.1 80); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-spark"><stop offset="0" style="stop-color: oklch(0.97 0.03 210); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.85 0.05 220); stop-opacity: 0"/></radialGradient>
</defs>
<g mask="url(#scy-fade)">
  <rect width="128" height="128" fill="url(#scy-out)"/>
  <path class="fill" fill="url(#scy-in)"/>
  <!-- The wind from the stars piles up outside the edge as a soft glow. -->
  <path class="edge" data-k="1.14" fill="none" stroke="url(#scy-pile)" stroke-width="14" opacity="0.07"/>
  <path class="edge" data-k="1.06" fill="none" stroke="url(#scy-pile)" stroke-width="6" opacity="0.1"/>
  <!-- The edge itself: a soft band and a thin line. -->
  <path class="edge" data-k="1" fill="none" stroke="url(#scy-edge)" stroke-width="4" opacity="0.14"/>
  <path class="edge" data-k="1" fill="none" stroke="url(#scy-edge)" stroke-width="0.9" opacity="0.8"/>
</g>
<!-- The sun, small at this range. -->
<circle cx="${S[0]}" cy="${S[1]}" r="8" fill="url(#scy-star)"/>
<ellipse cx="${S[0]}" cy="${S[1]}" rx="14" ry="0.7" fill="url(#scy-star)"/>
<circle cx="${S[0]}" cy="${S[1]}" r="1.6" fill="#fff"/>
<!-- The probe: one small light. -->
<circle class="spark" r="9" fill="url(#scy-spark)" opacity="0"/>
<circle class="probe" r="0.9" fill="#fff"/>
<circle class="halo" r="2.6" fill="url(#scy-spark)" opacity="0.5"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const edges = [...svg.querySelectorAll('.edge')];
  const fill = svg.querySelector('.fill');
  const probe = svg.querySelector('.probe'), halo = svg.querySelector('.halo'), spark = svg.querySelector('.spark');
  // s: the probe's reach, 1 is the edge. w: the push of the wind from outside. run: the ripple, in loops.
  const REST = { s: 0.86, w: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // While the probe is out, slow waves run along the edge.
    const q = 0.035 * clamp((st.s - REST.s) / 0.3, 0, 1), ph = 2 * Math.PI * st.run;
    const r0 = 40 - 7 * st.w, d = shell(r0, q, ph);
    edges.forEach(e => e.setAttribute('d', shell(r0 * +e.dataset.k, q, ph)));
    fill.setAttribute('d', `${d}Z`);
    const p = at(AIM, rad(AIM, r0) * st.s);
    [probe, halo, spark].forEach(e => { e.setAttribute('cx', f(p[0])); e.setAttribute('cy', f(p[1])); });
    // The edge lights up as the probe goes through it.
    spark.setAttribute('opacity', f(Math.max(0, 1 - Math.abs(st.s - 1) * 9) * 0.8));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer near the nose pushes the wind harder.
  const aim = p => p && tw({ w: clamp(1 - Math.hypot(p[0] - 96, p[1] - S[1]) / 60, 0, 1) }, 2.4, 'power2.inOut');
  let loop = null;
  return {
    enter(p) {
      tw({ s: 1.16 }, 4, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 16, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 3, 'power2.inOut');
    },
  };
}
