// Icon candidate: Star Chart, Beacon. A small pulsar throws two long beams through fog.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], L = 62, RC = 13;
// One beam along +x; the second is the same beam turned half round.
const BEAM = `M${C[0]} ${C[1] - 5}L${C[0] + L} ${C[1] - 11}L${C[0] + L} ${C[1] + 11}L${C[0]} ${C[1] + 5}Z`;
const WIDE = `M${C[0]} ${C[1] - 9}L${C[0] + L} ${C[1] - 24}L${C[0] + L} ${C[1] + 24}L${C[0]} ${C[1] + 9}Z`;

export const markup = `<defs>
  <linearGradient id="scb-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scb-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scb-core" cx="0.4" cy="0.36" r="0.7"><stop offset="0" style="stop-color: oklch(0.99 0.02 230)"/><stop offset="0.55" style="stop-color: oklch(0.82 0.08 235)"/><stop offset="1" style="stop-color: oklch(0.5 0.1 250)"/></radialGradient>
  <linearGradient id="scb-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.99 0.02 230)"/><stop offset="0.55" style="stop-color: oklch(0.9 0.06 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.72 0.08 235); stop-opacity: 0"/></linearGradient>
  <radialGradient id="scb-fog"><stop offset="0" style="stop-color: oklch(0.6 0.04 235); stop-opacity: 0.5"/><stop offset="0.6" style="stop-color: oklch(0.36 0.03 240); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.2 0.02 250); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scb-cross" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.85 0.06 232); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.95 0.04 230); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.85 0.06 232); stop-opacity: 0"/></linearGradient>
  <linearGradient id="scb-fall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: #000"/><stop offset="0.5" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></linearGradient>
  <mask id="scb-len" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#scb-fall)"/></mask>
  <radialGradient id="scb-halo"><stop offset="0.3" style="stop-color: oklch(0.92 0.06 230); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 235); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse class="fog" cx="${C[0]}" cy="${C[1]}" rx="58" ry="50" fill="url(#scb-fog)"/>
<g class="beams">
  <g class="reach">
    <!-- The soft shaft fades by gradient and mask: a moving blur flickers. -->
    <g mask="url(#scb-len)" opacity="0.6">
      <path d="${WIDE}" fill="url(#scb-cross)"/>
      <path d="${WIDE}" fill="url(#scb-cross)" transform="rotate(180 ${C[0]} ${C[1]})"/>
    </g>
    <path class="hard" d="${BEAM}" fill="url(#scb-beam)"/>
    <path class="hard" d="${BEAM}" fill="url(#scb-beam)" transform="rotate(180 ${C[0]} ${C[1]})"/>
  </g>
</g>
<circle class="halo" cx="${C[0]}" cy="${C[1]}" r="${RC * 2.6}" fill="url(#scb-halo)" opacity="0.35"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RC}" fill="url(#scb-core)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RC}" fill="url(#scb-lit)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RC}" fill="none" stroke="url(#scb-rim)" stroke-width="2"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const beams = svg.querySelector('.beams'), reach = svg.querySelector('.reach');
  const hard = [...svg.querySelectorAll('.hard')], halo = svg.querySelector('.halo'), fog = svg.querySelector('.fog');
  // a: beam angle in degrees. len: beam reach, 1 is full. pulse: the slow beat.
  const REST = { a: -58, len: 0.82, glow: 0, pulse: 0 };
  const st = { ...REST };
  const paint = () => {
    beams.setAttribute('transform', `rotate(${f(st.a)} ${C[0]} ${C[1]})`);
    reach.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${f(st.len)} 1) translate(${-C[0]} ${-C[1]})`);
    const beat = st.glow * (0.75 + 0.25 * st.pulse);
    hard.forEach(h => h.setAttribute('opacity', f(0.75 + 0.25 * beat)));
    halo.setAttribute('opacity', f(0.3 + 0.4 * beat));
    fog.setAttribute('opacity', f(0.6 + 0.4 * st.glow));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The beam turns to the pointer by the shorter way; both ends are the same.
  const aim = p => {
    if (!p) return;
    let t = Math.atan2(p[1] - C[1], p[0] - C[0]) * 180 / Math.PI;
    while (t - st.a > 90) t -= 180;
    while (t - st.a < -90) t += 180;
    tw({ a: t }, 1.8);
  };
  let beat = null;
  return {
    enter(p) {
      tw({ len: 1, glow: 1 }, 2.2, 'power1.inOut');
      beat ??= gsap.fromTo(st, { pulse: 0 }, { pulse: 1, duration: 1.4, ease: 'sine.inOut', repeat: -1, yoyo: true, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      beat?.kill(); beat = null;
      // The rest angle is also taken by the shorter way.
      let a = REST.a;
      while (a - st.a > 90) a -= 180;
      while (a - st.a < -90) a += 180;
      tw({ ...REST, a }, 2, 'power2.inOut');
    },
  };
}
