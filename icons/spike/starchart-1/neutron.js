// Icon candidate: Star Chart, Neutron. A dead core spins in the cloud it blew out, sweeping two beams.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], TH = 38 * Math.PI / 180, L = 44;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// The cloud: soft lumps of gas, warm outside, blue near the core.
const LUMPS = [[-14, -8, 26, 16, -30, 0.7], [14, 6, 24, 15, -20, 0.6], [-4, 14, 18, 11, 10, 0.45], [8, -14, 16, 10, -50, 0.45], [-20, 10, 12, 9, 30, 0.35]];
// One beam pair: the magnetic pole, turned by spin phase, seen with the spin axis at angle a.
const pole = (ph, a) => {
  const x = Math.sin(TH) * Math.cos(ph), y = -Math.cos(TH), z = Math.sin(TH) * Math.sin(ph);
  const r = a * DEG;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r), z];
};
const cone = (d, w) => {
  const len = Math.hypot(d[0], d[1]) * L, t = Math.atan2(d[1], d[0]);
  const p = (s, r) => `${f(C[0] + r * Math.cos(t + s))} ${f(C[1] + r * Math.sin(t + s))}`;
  return `M${p(-0.7, 0.8)}L${p(-w, len)}L${p(w, len)}L${p(0.7, 0.8)}Z`;
};

export const markup = `<defs>
  <radialGradient id="sc5n-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.74" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sc5n-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sc5n-x)"/></mask>
  <radialGradient id="sc5n-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="66"><stop offset="0" style="stop-color: oklch(0.45 0.06 60); stop-opacity: 0.35"/><stop offset="0.5" style="stop-color: oklch(0.28 0.04 50); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.16 0.02 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5n-lump"><stop offset="0" style="stop-color: oklch(0.75 0.12 60); stop-opacity: 0.5"/><stop offset="0.6" style="stop-color: oklch(0.55 0.13 40); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.4 0.1 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5n-blue" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="22"><stop offset="0" style="stop-color: oklch(0.85 0.07 230); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.6 0.08 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5n-torus"><stop offset="0.55" style="stop-color: oklch(0.9 0.05 225); stop-opacity: 0"/><stop offset="0.82" style="stop-color: oklch(0.92 0.05 225); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.85 0.06 230); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5n-beam" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${L}"><stop offset="0" style="stop-color: oklch(0.97 0.03 220); stop-opacity: 0.8"/><stop offset="0.4" style="stop-color: oklch(0.9 0.05 225); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.8 0.06 235); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc5n-core"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.04 225); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.08 235); stop-opacity: 0"/></radialGradient>
</defs>
<g mask="url(#sc5n-fade)">
  <circle cx="${C[0]}" cy="${C[1]}" r="66" fill="url(#sc5n-haze)"/>
  <g class="neb">${LUMPS.map(([x, y, rx, ry, a, o]) => `<ellipse cx="${C[0] + x}" cy="${C[1] + y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${C[0] + x} ${C[1] + y})" fill="url(#sc5n-lump)" opacity="${o}"/>`).join('')}</g>
  <circle cx="${C[0]}" cy="${C[1]}" r="22" fill="url(#sc5n-blue)"/>
  <path class="beam" data-s="1" data-w="0.09" fill="url(#sc5n-beam)"/>
  <path class="beam" data-s="-1" data-w="0.09" fill="url(#sc5n-beam)"/>
</g>
<!-- The ring of wind round the spinning core, seen at a slant. -->
<ellipse class="torus" cx="${C[0]}" cy="${C[1]}" rx="10" ry="3.4" fill="url(#sc5n-torus)"/>
<circle class="glow" cx="${C[0]}" cy="${C[1]}" r="6" fill="url(#sc5n-core)"/>
<ellipse class="streak" cx="${C[0]}" cy="${C[1]}" rx="10" ry="0.5" fill="url(#sc5n-core)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="1.1" fill="#fff"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const beams = [...svg.querySelectorAll('.beam')], torus = svg.querySelector('.torus');
  const glow = svg.querySelector('.glow'), streak = svg.querySelector('.streak'), neb = svg.querySelector('.neb');
  // a: the spin axis's lean. run: the spin, in turns. on: the light.
  const REST = { a: 18, on: 0 };
  const st = { ...REST, run: 0.15 };
  const paint = () => {
    const d = pole(2 * Math.PI * st.run, st.a);
    beams.forEach(e => {
      const s = +e.dataset.s;
      e.setAttribute('d', cone([d[0] * s, d[1] * s], +e.dataset.w));
      e.setAttribute('opacity', f(0.4 + 0.5 * st.on));
    });
    // The core flashes when a beam swings nearest to us.
    const flash = Math.abs(d[2] / Math.sin(TH)) ** 10 * st.on;
    glow.setAttribute('r', f(6 + 8 * flash));
    streak.setAttribute('rx', f(10 + 16 * flash));
    torus.setAttribute('transform', `rotate(${f(st.a)} ${C[0]} ${C[1]})`);
    neb.setAttribute('opacity', f(0.8 + 0.2 * st.on));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leans the spin axis.
  const aim = p => p && tw({ a: clamp((p[0] - C[0]) * 0.6, -40, 40) }, 2.6, 'power2.inOut');
  let spin = null;
  return {
    enter(p) {
      tw({ on: 1 }, 2, 'power1.inOut');
      // One turn every three seconds; each loop is a whole turn.
      spin ??= gsap.to(st, { run: '+=1', duration: 3, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      spin?.kill(); spin = null;
      // The spin runs on to its rest phase as the light fades.
      tw({ ...REST, run: Math.ceil(st.run - 0.15) + 0.15 }, 3, 'power2.out');
    },
  };
}
