// Icon candidate: Star Chart, Pillar. A tall dust pillar in fog; a star burns behind its crown.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '22 8 84 112' };

// The pillar's edge, from the left foot over the crown to the right foot.
const EDGE = [[40, 120], [44, 104], [49, 88], [47, 72], [52, 56], [54, 42], [58, 28], [62, 18], [66, 13], [70, 20], [72, 32], [71, 46], [76, 60], [80, 76], [79, 92], [84, 106], [88, 120]];
// A smooth path through the points; the foot closes flat.
const smooth = pts => {
  const f = n => +n.toFixed(2);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${p2[0]} ${p2[1]}`;
  }
  return d + 'Z';
};
const P = smooth(EDGE);

export const markup = `<defs>
  <linearGradient id="scp-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.5"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scp-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.14"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scp-body" class="lamp" gradientUnits="userSpaceOnUse" cx="60" cy="20" r="90"><stop offset="0" style="stop-color: oklch(0.62 0.1 60)"/><stop offset="0.25" style="stop-color: oklch(0.34 0.05 45)"/><stop offset="0.7" style="stop-color: oklch(0.17 0.02 35)"/><stop offset="1" style="stop-color: oklch(0.11 0.012 30)"/></radialGradient>
  <radialGradient id="scp-edge" class="lamp" gradientUnits="userSpaceOnUse" cx="60" cy="20" r="56"><stop offset="0" style="stop-color: oklch(0.99 0.04 90)"/><stop offset="0.35" style="stop-color: oklch(0.82 0.13 70); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.6 0.12 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scp-sun"><stop offset="0" style="stop-color: #fff"/><stop offset="0.25" style="stop-color: oklch(0.96 0.06 88); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.75 0.13 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scp-fog"><stop offset="0" style="stop-color: oklch(0.66 0.07 58); stop-opacity: 0.7"/><stop offset="0.6" style="stop-color: oklch(0.55 0.06 52); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.45 0.05 48); stop-opacity: 0"/></radialGradient>
</defs>
<g class="sun">
  <circle class="glow" r="30" fill="url(#scp-sun)"/>
  <circle r="3.4" fill="#fff"/>
</g>
<path d="${P}" fill="url(#scp-body)"/>
<path d="${P}" fill="url(#scp-lit)"/>
<path d="${P}" fill="none" stroke="url(#scp-edge)" stroke-width="2.4" stroke-linejoin="round"/>
<path d="${P}" fill="none" stroke="url(#scp-rim)" stroke-width="2" stroke-linejoin="round"/>
<g class="fog"><ellipse cx="64" cy="112" rx="56" ry="14" fill="url(#scp-fog)"/><ellipse cx="58" cy="100" rx="34" ry="7" fill="url(#scp-fog)" opacity="0.6"/></g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sun = svg.querySelector('.sun'), glow = svg.querySelector('.glow');
  const lamps = [...svg.querySelectorAll('.lamp')], fog = svg.querySelector('.fog');
  const [low, high] = svg.querySelectorAll('.fog ellipse');
  // x, y: the star behind the crown. up: its rise. drift: the fog. run: the fog's roll, in loops.
  const REST = { x: 60, y: 24, up: 0, drift: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    sun.setAttribute('transform', `translate(${f(st.x)} ${f(st.y)})`);
    glow.setAttribute('r', f(22 + 14 * st.up));
    lamps.forEach(g => { g.setAttribute('cx', f(st.x)); g.setAttribute('cy', f(st.y)); });
    fog.setAttribute('transform', `translate(${f(st.drift * 8)} ${f(-st.drift * 3)})`);
    fog.setAttribute('opacity', f(0.8 + 0.2 * st.up));
    // The two fog banks roll past each other, scaled by the rise.
    const T = 2 * Math.PI * st.run;
    low.setAttribute('cx', f(64 + 3.5 * st.up * Math.sin(T)));
    high.setAttribute('cx', f(58 - 3 * st.up * Math.sin(T + 1.3)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The star stays near the crown; the pointer leans it left or right.
  const aim = p => p && tw({ x: clamp(66 + (p[0] - 64) * 0.4, 50, 82) }, 1.8);
  let roll = null;
  return {
    enter(p) {
      tw({ y: 9, up: 1, drift: 1 }, 2.6, 'power1.inOut');
      roll ??= gsap.to(st, { run: '+=1', duration: 14, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      roll?.kill(); roll = null;
      tw({ ...REST }, 2.4, 'power2.inOut');
    },
  };
}
