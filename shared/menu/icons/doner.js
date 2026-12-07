// Menu icon: Döner, the wrapped dürüm (Tom, 2026-12-06).
// Bread round the meat, paper round the bread; the paper slips on hover.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '27 11 73 107' };

// The roll stands upright in its own frame; a tilt turns it.
// FIT scales the frame so the roll fills 110 of the box.
const TILT = 22, C = [64, 64], FIT = 'translate(64 64) scale(0.88) translate(-64 -59.5)';
const MEAT = 'M45 22Q43 12 51 11Q55 3 63 8Q70 2 76 9Q85 9 83 20Q76 26 64 25Q52 26 45 22Z';
const BREAD = 'M44 20Q64 30 84 20L84 108Q64 116 44 108Z';
const PAPER = 'M42 70L86 60L86 112Q64 120 42 112Z';

const lit = id => `<path d="${id}" fill="url(#dnr-lit)"/><path d="${id}" fill="none" stroke="url(#dnr-rim)" stroke-width="2" stroke-linejoin="round"/>`;

export const markup = `<defs>
  <linearGradient id="dnr-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="dnr-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <linearGradient id="dnr-meat" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.12 45)"/><stop offset="1" style="stop-color: oklch(0.3 0.07 38)"/></linearGradient>
  <linearGradient id="dnr-bread" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" style="stop-color: oklch(0.9 0.06 85)"/><stop offset="0.55" style="stop-color: oklch(0.8 0.09 75)"/><stop offset="1" style="stop-color: oklch(0.62 0.1 60)"/></linearGradient>
  <linearGradient id="dnr-paper" x1="0" y1="0" x2="1" y2="0.2"><stop offset="0" style="stop-color: oklch(0.98 0.01 85)"/><stop offset="0.6" style="stop-color: oklch(0.9 0.015 80)"/><stop offset="1" style="stop-color: oklch(0.72 0.02 75)"/></linearGradient>
  <radialGradient id="dnr-halo"><stop offset="0" style="stop-color: oklch(0.75 0.13 55); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.5 0.1 45); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse cx="64" cy="70" rx="54" ry="56" fill="url(#dnr-halo)"/>
<g class="tilt" transform="rotate(${TILT} ${C[0]} ${C[1]}) ${FIT}">
  <g class="meat"><path d="${MEAT}" fill="url(#dnr-meat)"/>
    <path d="M52 15Q56 11 59 15Q56 19 52 15Z" fill="oklch(0.72 0.08 60)"/>
    <path d="M69 12Q74 10 76 15Q72 18 69 12Z" fill="oklch(0.66 0.09 55)"/>${lit(MEAT)}</g>
  <path d="${BREAD}" fill="url(#dnr-bread)"/>
  <g fill="oklch(0.56 0.1 52)" opacity="0.55">
    <ellipse cx="54" cy="38" rx="4" ry="3"/><ellipse cx="72" cy="46" rx="5" ry="3.5"/><ellipse cx="60" cy="56" rx="3" ry="2.5"/><ellipse cx="77" cy="30" rx="3" ry="2"/>
  </g>
  <!-- The bread's flap: a wedge of shade along its edge. -->
  <path d="M84 26L66 30L84 36Z" fill="oklch(0.5 0.08 55)" opacity="0.35"/>
  ${lit(BREAD)}
  <g class="paper"><path d="${PAPER}" fill="url(#dnr-paper)"/>
    <path d="M42 70L86 60L86 66L42 76Z" fill="#fff" opacity="0.35"/>${lit(PAPER)}</g>
</g>`;

export function draw(svg) {
  const { gsap, reduce, $ } = context(svg, 'doner');
  const f = n => +n.toFixed(2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tilt = svg.querySelector('.tilt'), paper = svg.querySelector('.paper'), meat = svg.querySelector('.meat');
  // a: tilt in degrees. slip: how far the paper slides down. up: the meat lift.
  const REST = { a: TILT, slip: 0, up: 0 };
  const st = { ...REST };
  const paint = () => {
    tilt.setAttribute('transform', `rotate(${f(st.a)} ${C[0]} ${C[1]}) ${FIT}`);
    paper.setAttribute('transform', `translate(0 ${f(st.slip)})`);
    meat.setAttribute('transform', `translate(0 ${f(-st.up)})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {}, play() { return { kill() {} }; }, rest() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer leans the roll toward it.
  const aim = p => p && tw({ a: TILT + clamp((p[0] - 64) * 0.25, -14, 14) }, 0.8);
  const open = () => tw({ slip: 7, up: 3 }, 0.6, 'back.out(2)');
  const settle = () => tw({ ...REST }, 0.9, 'power2.inOut');
  // The Lab calls play and rest and passes no pointer.
  // The tile's own listeners feed the pointer while the icon plays.
  const tile = $('doner');
  let live = false;
  const local = e => {
    const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
    return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
  };
  tile?.addEventListener('pointermove', e => { if (live && e.pointerType !== 'touch') aim(local(e)); });
  return {
    enter(p) { open(); aim(p); },
    move: aim,
    leave: settle,
    play() { live = true; open(); return { kill() {} }; },
    rest() { live = false; settle(); },
  };
}
