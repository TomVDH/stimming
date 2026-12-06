// Icon candidate: Star Chart, Shield. A world's magnetic field turns the wind of its sun aside.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const P = [72, 64], RP = 8, TILT = -14;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// Field shells: the loops leave the surface and come back at the other pole.
const SHELLS = [[15, 0.7], [21, 0.55], [29, 0.42], [39, 0.3], [52, 0.2]];
const loop = (L, side, day) => {
  const l0 = Math.acos(Math.sqrt(RP / L));
  const pts = Array.from({ length: 33 }, (_, i) => {
    const l = -l0 + 2 * l0 * i / 32, r = L * Math.cos(l) ** 2;
    // The wind squeezes the sun side and draws the far side out.
    const k = side < 0 ? day : 1 + 0.026 * L;
    return [side * r * Math.cos(l) * k, -r * Math.sin(l)];
  });
  return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');
};
// The bow: where the wind first meets the field.
const NOSE = d => -(15 + 30 * d);
const WIND = [-40, -30, -21, -13, -6, 6, 13, 21, 30, 40];
const stream = (y0, d) => {
  const n = NOSE(d) - 3;
  const pts = Array.from({ length: 34 }, (_, i) => {
    const x = -76 + i * 4.4, push = x > n ? Math.sqrt((x - n) / 0.022) : 0;
    return `${f(x)} ${f(Math.sign(y0) * Math.max(Math.abs(y0), push))}`;
  });
  return 'M' + pts.join('L');
};

export const markup = `<defs>
  <radialGradient id="sck-x" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="64"><stop offset="0.74" style="stop-color: #fff"/><stop offset="1" style="stop-color: #000"/></radialGradient>
  <mask id="sck-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#sck-x)"/></mask>
  <radialGradient id="sck-sun" gradientUnits="userSpaceOnUse" cx="-20" cy="56" r="110"><stop offset="0" style="stop-color: oklch(0.85 0.08 80); stop-opacity: 0.5"/><stop offset="0.4" style="stop-color: oklch(0.55 0.06 65); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.3 0.03 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-field" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="60"><stop offset="0.1" style="stop-color: oklch(0.92 0.05 215)"/><stop offset="0.6" style="stop-color: oklch(0.8 0.07 240); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.7 0.07 260); stop-opacity: 0"/></radialGradient>
  <linearGradient id="sck-wind" gradientUnits="userSpaceOnUse" x1="-76" y1="0" x2="70" y2="0"><stop offset="0" style="stop-color: oklch(0.9 0.06 80); stop-opacity: 0"/><stop offset="0.3" style="stop-color: oklch(0.9 0.06 80); stop-opacity: 0.8"/><stop offset="0.7" style="stop-color: oklch(0.88 0.05 80); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.85 0.05 80); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sck-world" cx="0.28" cy="0.42" r="0.8"><stop offset="0" style="stop-color: oklch(0.6 0.04 230)"/><stop offset="0.3" style="stop-color: oklch(0.24 0.04 240)"/><stop offset="1" style="stop-color: oklch(0.07 0.01 250)"/></radialGradient>
  <linearGradient id="sck-rim" x1="0" y1="0.5" x2="1" y2="0.5"><stop offset="0" style="stop-color: oklch(0.97 0.04 85); stop-opacity: 0.8"/><stop offset="0.5" style="stop-color: oklch(0.97 0.04 85); stop-opacity: 0"/></linearGradient>
  <radialGradient id="sck-pole"><stop offset="0" style="stop-color: oklch(0.9 0.12 160)"/><stop offset="1" style="stop-color: oklch(0.75 0.12 165); stop-opacity: 0"/></radialGradient>
</defs>
<rect width="128" height="128" fill="url(#sck-sun)"/>
<g mask="url(#sck-fade)">
  <g transform="translate(${P[0]} ${P[1]})">
    <!-- The wind parts round the bow and streams past. -->
    <g class="wind" fill="none" stroke="url(#sck-wind)" stroke-width="0.5" stroke-dasharray="5 7">${WIND.map(y => `<path class="stream" data-y="${y}"/>`).join('')}</g>
    <path class="bow" fill="none" stroke="oklch(0.92 0.05 80)" stroke-width="3" opacity="0.07"/>
    <path class="bow" fill="none" stroke="oklch(0.95 0.04 80)" stroke-width="0.6" opacity="0.35"/>
    <!-- Each field shell is a soft stroke and a thin one, both sides of the world. -->
    <g class="field" transform="rotate(${TILT})" fill="none" stroke="url(#sck-field)">
      ${SHELLS.map(([L, o]) => [-1, 1].map(side => `<path class="shell" data-l="${L}" data-side="${side}" stroke-width="2.4" opacity="${f(o * 0.25)}"/><path class="shell" data-l="${L}" data-side="${side}" stroke-width="0.6" opacity="${o}"/>`).join('')).join('')}
      <circle class="pole" cy="${-RP + 1}" r="2.6" fill="url(#sck-pole)" stroke="none" opacity="0.4"/>
      <circle class="pole" cy="${RP - 1}" r="2.6" fill="url(#sck-pole)" stroke="none" opacity="0.4"/>
    </g>
  </g>
</g>
<!-- The world, lit from the sun's side. -->
<circle cx="${P[0]}" cy="${P[1]}" r="${RP}" fill="url(#sck-world)"/>
<circle cx="${P[0]}" cy="${P[1]}" r="${RP}" fill="none" stroke="url(#sck-rim)" stroke-width="1"/>
<g transform="translate(${P[0]} ${P[1]}) rotate(${TILT})" fill="none" stroke="oklch(0.9 0.12 160)" stroke-linecap="round">
  <path class="oval" d="M-4 ${-RP + 1.6}Q0 ${-RP + 2.6} 4 ${-RP + 1.6}" stroke-width="0.7" opacity="0.4"/>
  <path class="oval" d="M-4 ${RP - 1.6}Q0 ${RP - 2.6} 4 ${RP - 1.6}" stroke-width="0.7" opacity="0.4"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shells = [...svg.querySelectorAll('.shell')], streams = [...svg.querySelectorAll('.stream')], bows = [...svg.querySelectorAll('.bow')];
  const field = svg.querySelector('.field'), wind = svg.querySelector('.wind');
  const glows = [...svg.querySelectorAll('.pole, .oval')];
  // d: how far the field holds the wind off. on: the light. run: the wind's flow, in loops.
  const REST = { d: 0.5, on: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    const day = 0.55 + 0.25 * st.d;
    shells.forEach(e => e.setAttribute('d', loop(+e.dataset.l, +e.dataset.side, day)));
    streams.forEach(e => e.setAttribute('d', stream(+e.dataset.y, st.d)));
    const n = NOSE(st.d), b = Array.from({ length: 21 }, (_, i) => { const y = -46 + i * 4.6; return `${f(n + 0.022 * y * y)} ${f(y)}`; });
    bows.forEach(e => e.setAttribute('d', 'M' + b.join('L')));
    wind.setAttribute('stroke-dashoffset', f(-24 * st.run));
    wind.setAttribute('opacity', f(0.4 + 0.4 * st.on));
    field.setAttribute('opacity', f(0.7 + 0.3 * st.on));
    glows.forEach(e => e.setAttribute('opacity', f(0.2 + 0.4 * st.on)));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer on the sun side presses the wind harder; the field gives way.
  const aim = p => p && tw({ d: clamp((p[0] - 20) / 90, 0, 1) }, 2.4, 'power2.inOut');
  let flow = null;
  return {
    enter(p) {
      tw({ on: 1 }, 2.2, 'power1.inOut');
      // One loop moves the wind two dash periods, so it joins up.
      flow ??= gsap.to(st, { run: '+=1', duration: 2.4, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      flow?.kill(); flow = null;
      tw({ ...REST, run: Math.ceil(st.run) }, 2.8, 'power2.out');
    },
  };
}
