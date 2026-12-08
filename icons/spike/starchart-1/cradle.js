// Icon candidate: Star Chart, Cradle. A newborn star in a wide ringed disk; one young world clears a gap.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '6 22 116 84' };

const C = [64, 64], RD = 56, GAP = 31, TILT = -16;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// Bright rings and dark gaps: radius, width, opacity.
const RINGS = [[13, 4, 0.4], [23, 5, 0.32], [37, 5, 0.3], [48, 4, 0.22]];
const GAPS = [[18, 2.2, 0.38], [GAP, 3.4, 0.6], [43, 2, 0.32]];
const ring = ([r, w, o], c) => `<ellipse class="e" data-r="${r}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;

export const markup = `<defs>
  <linearGradient id="scc-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.5"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scc-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.2"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-disk"><stop offset="0" style="stop-color: oklch(0.92 0.09 80)"/><stop offset="0.3" style="stop-color: oklch(0.72 0.14 55)"/><stop offset="0.75" style="stop-color: oklch(0.5 0.13 40)"/><stop offset="1" style="stop-color: oklch(0.35 0.1 32); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-haze"><stop offset="0" style="stop-color: oklch(0.65 0.12 55); stop-opacity: 0.45"/><stop offset="0.55" style="stop-color: oklch(0.42 0.09 40); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.28 0.05 35); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.97 0.05 85); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.88 0.1 75); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scc-wake"><stop offset="0" style="stop-color: oklch(0.95 0.06 80); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.85 0.1 70); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse class="haze" cx="${C[0]}" cy="${C[1]}" rx="64" ry="42" fill="url(#scc-haze)"/>
<g transform="translate(${C[0]} ${C[1]}) rotate(${TILT})">
  <ellipse class="e" data-r="${RD}" fill="url(#scc-disk)"/>
  <!-- Rings and gaps are strokes on the disk, not a blur. -->
  ${RINGS.map(q => ring(q, 'oklch(0.95 0.07 82)')).join('')}
  ${GAPS.map(q => ring(q, 'oklch(0.18 0.04 35)')).join('')}
  <ellipse class="e" data-r="${RD}" fill="url(#scc-lit)"/>
  <ellipse class="e" data-r="${RD - 4}" fill="none" stroke="url(#scc-rim)" stroke-width="1.4" opacity="0.4"/>
  <circle class="glow" r="10" fill="url(#scc-star)"/>
  <circle r="2.2" fill="#fff"/>
  <!-- The young world in its gap, with a faint wake of gathered dust. -->
  <g class="world">
    <circle class="wake" r="5" fill="url(#scc-wake)" opacity="0.4"/>
    <circle r="1.7" fill="oklch(0.22 0.03 40)"/>
    <circle r="1.7" fill="none" stroke="oklch(0.95 0.06 80)" stroke-width="0.5" opacity="0.8"/>
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const es = [...svg.querySelectorAll('.e')], world = svg.querySelector('.world'), wake = svg.querySelector('.wake');
  const glow = svg.querySelector('.glow'), haze = svg.querySelector('.haze');
  // k: how open the disk is. a: the world's place in its gap. warm: the glow. run: the world's orbit, in turns.
  const REST = { k: 0.42, a: 25, warm: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    es.forEach(e => { const r = +e.dataset.r; e.setAttribute('rx', r); e.setAttribute('ry', f(r * st.k)); });
    const w = (st.a + 360 * st.run) * DEG;
    world.setAttribute('transform', `translate(${f(GAP * Math.cos(w))} ${f(GAP * st.k * Math.sin(w))})`);
    wake.setAttribute('opacity', f(0.35 + 0.45 * st.warm));
    glow.setAttribute('r', f(9 + 5 * st.warm));
    haze.setAttribute('opacity', f(0.75 + 0.25 * st.warm));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leads the world round its gap; its height opens the disk a little.
  const aim = p => {
    if (!p) return;
    const r = -TILT * DEG, dx = p[0] - C[0], dy = p[1] - C[1];
    const x = dx * Math.cos(r) - dy * Math.sin(r), y = (dx * Math.sin(r) + dy * Math.cos(r)) / st.k;
    // The orbit is added on top, so the aim takes it off.
    let t = Math.atan2(y, x) / DEG - 360 * st.run;
    // Take the short way round the gap.
    while (t - st.a > 180) t -= 360;
    while (t - st.a < -180) t += 360;
    tw({ a: t, k: clamp(REST.k + (C[1] - p[1]) * 0.003, 0.3, 0.52) }, 2.6);
  };
  let loop = null;
  return {
    enter(p) {
      tw({ warm: 1 }, 2.4, 'power1.inOut');
      // The world keeps its orbit while hovered: one turn in 40 s.
      loop ??= gsap.to(st, { run: '+=1', duration: 40, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      loop?.kill(); loop = null;
      tw({ k: REST.k, warm: 0 }, 2.6, 'power2.inOut');
      // The orbit eases to a stop at its own speed.
      tw({ run: st.run + 0.03 }, 2.6);
    },
  };
}
