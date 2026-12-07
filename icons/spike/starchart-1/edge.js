// Icon candidate: Star Chart, Edge. A vast spiral galaxy seen edge on, cut by its own dust.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '6 24 116 80' };

const C = [64, 64];
const f = n => +n.toFixed(2);
// Young star knots: place along the disk, side (-1 far, 1 near), size.
// One spiral arm in the disk plane, turned by phase q and squashed by k.
const spiral = (q, k) => {
  const pts = Array.from({ length: 28 }, (_, i) => {
    const th = q + i / 27 * Math.PI * 1.5, r = 9 * Math.exp(0.38 * (th - q));
    return [r * Math.cos(th), r * Math.sin(th) * k];
  });
  return 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L');
};
const KNOTS = [[-44, 1, 1.1], [-30, -1, 0.8], [-18, 1, 0.9], [22, 1, 1], [34, -1, 0.7], [46, 1, 0.9], [-50, -1, 0.6], [12, -1, 0.7]];

export const markup = `<defs>
  <linearGradient id="scd-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.5"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scd-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0" style="stop-color: oklch(0.6 0.05 80); stop-opacity: 0.4"/><stop offset="0.5" style="stop-color: oklch(0.38 0.04 250); stop-opacity: 0.14"/><stop offset="1" style="stop-color: oklch(0.25 0.03 255); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scd-halo"><stop offset="0" style="stop-color: oklch(0.85 0.05 230); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.6 0.06 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scd-disk"><stop offset="0" style="stop-color: oklch(0.96 0.05 85)"/><stop offset="0.35" style="stop-color: oklch(0.86 0.06 70); stop-opacity: 0.9"/><stop offset="0.7" style="stop-color: oklch(0.72 0.07 235); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.6 0.08 245); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scd-bulge" cx="0.45" cy="0.42" r="0.6"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.96 0.06 88)"/><stop offset="0.75" style="stop-color: oklch(0.85 0.1 70); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.75 0.1 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scd-knot"><stop offset="0" style="stop-color: oklch(0.92 0.08 350); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.8 0.1 330); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scd-dwarf"><stop offset="0" style="stop-color: oklch(0.88 0.04 230); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.7 0.05 240); stop-opacity: 0"/></radialGradient>
  <clipPath id="scd-front"><rect x="-80" y="0" width="160" height="40"/></clipPath>
</defs>
<ellipse class="haze" cx="${C[0]}" cy="${C[1]}" rx="64" ry="46" fill="url(#scd-haze)"/>
<!-- A small companion galaxy hangs off the disk, for scale. -->
<ellipse cx="24" cy="94" rx="6" ry="4" fill="url(#scd-dwarf)"/>
<g class="gal">
  <ellipse class="e" data-rx="62" data-ry="1.4" fill="url(#scd-halo)"/>
  <ellipse class="e" data-rx="56" data-ry="1" fill="url(#scd-disk)"/>
  <ellipse class="e" data-rx="34" data-ry="1.1" fill="url(#scd-disk)" opacity="0.7"/>
  <!-- Two spiral arms show as the disk opens: a soft band and a bright core each. -->
  ${[0, Math.PI].map(q => `<path class="arm" data-q="${f(q)}" data-o="0.28" fill="none" stroke="oklch(0.86 0.06 235)" stroke-width="5" stroke-linecap="round"/><path class="arm" data-q="${f(q)}" data-o="0.28" fill="none" stroke="oklch(0.95 0.05 85)" stroke-width="1.4" stroke-linecap="round"/>`).join('')}
  <ellipse class="e" data-rx="56" data-ry="1" fill="none" stroke="url(#scd-rim)" stroke-width="1" opacity="0.18"/>
  <ellipse rx="13" ry="8.5" fill="url(#scd-bulge)"/>
  <circle class="core" r="2.2" fill="#fff"/>
  <!-- The dust lane: the near half of a dark ring in the disk. -->
  <g clip-path="url(#scd-front)">
    <ellipse class="lane" data-rx="40" data-o="0.3" fill="none" stroke="oklch(0.2 0.03 40)" stroke-width="4"/>
    <ellipse class="lane" data-rx="40" fill="none" stroke="oklch(0.14 0.02 40)" stroke-width="1.6" stroke-dasharray="22 3 9 4 30 2 14 5" data-o="0.5"/>
  </g>
  ${KNOTS.map(([x, s, r]) => `<circle class="knot" data-x="${x}" data-s="${s}" r="${f(1.8 * r)}" fill="url(#scd-knot)"/>`).join('')}
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gal = svg.querySelector('.gal'), core = svg.querySelector('.core'), haze = svg.querySelector('.haze');
  const es = [...svg.querySelectorAll('.e')], arms = [...svg.querySelectorAll('.arm')];
  const lanes = [...svg.querySelectorAll('.lane')], knots = [...svg.querySelectorAll('.knot')];
  // t: the disk's lean. k: how far it opens. glow: the core. run: the disk's turn, in turns.
  const REST = { t: -12, k: 0.12, glow: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    gal.setAttribute('transform', `translate(${C[0]} ${C[1]}) rotate(${f(st.t)})`);
    es.forEach(e => { const rx = +e.dataset.rx; e.setAttribute('rx', rx); e.setAttribute('ry', f(rx * st.k * +e.dataset.ry + 3)); });
    const open = clamp((st.k - 0.12) / 0.2, 0, 1);
    // The disk turns: the arms trail, the lane's dust slides with them.
    arms.forEach(e => { e.setAttribute('d', spiral(+e.dataset.q - 2 * Math.PI * st.run, st.k)); e.setAttribute('opacity', f(+e.dataset.o * (0.25 + 0.75 * open))); });
    // The lane fades as the disk opens and the arms take over.
    lanes.forEach(e => { const rx = +e.dataset.rx; e.setAttribute('rx', rx); e.setAttribute('ry', f(rx * st.k)); e.setAttribute('opacity', f(+e.dataset.o * (1 - 0.7 * open))); e.setAttribute('stroke-dashoffset', f(178 * st.run)); });
    // Knots lie in the plane: near ones drop below the core, far ones rise.
    knots.forEach(e => {
      const x = +e.dataset.x, y = +e.dataset.s * Math.sqrt(Math.max(0, 56 * 56 - x * x)) * st.k * 0.7;
      e.setAttribute('cx', x); e.setAttribute('cy', f(y));
      e.setAttribute('opacity', f(0.5 + 0.5 * st.glow));
    });
    core.setAttribute('r', f(2.2 + 1.4 * st.glow));
    haze.setAttribute('opacity', f(0.75 + 0.25 * st.glow));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // Pointer side leans the disk; pointer height opens it.
  const aim = p => p && tw({ t: REST.t + clamp((p[0] - C[0]) * 0.18, -10, 10), k: clamp(REST.k + (C[1] - p[1]) * 0.006, 0.08, 0.34) }, 2.4);
  let loop = null;
  return {
    enter(p) {
      tw({ glow: 1 }, 2.4, 'power1.inOut');
      loop ??= gsap.to(st, { run: '+=1', duration: 40, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p || [64, 34]);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ ...REST }, 2.6, 'power2.inOut');
      // The turn eases to a stop at its own speed.
      tw({ run: st.run + 0.03 }, 2.6);
    },
  };
}
