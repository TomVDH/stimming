// Icon candidate: Star Chart, V838 Monocerotis. A red star's flash spreads as a light echo through its dust.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '8 8 112 112' };

const C = [64, 64], RD = 55;
const f = n => +n.toFixed(2);
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Dust lanes: swirled arcs round the star, never a regular pattern.
const LANES = Array.from({ length: 16 }, (_, i) => {
  const r = 10 + 44 * ((i * 0.618 + hash(i + 3) * 0.3) % 1), a0 = i * 137.5 + hash(i) * 40, span = 60 + 80 * hash(i + 5), w = 2.5 + 3 * hash(i + 8);
  const pts = [], back = [];
  for (let k = 0; k <= 10; k++) {
    const t = k / 10, a = (a0 + span * t) * Math.PI / 180, rr = r * (1 + 0.3 * t), n = w * Math.sin(Math.PI * t);
    pts.push(`${f(C[0] + (rr + n) * Math.cos(a))} ${f(C[1] + (rr + n) * Math.sin(a))}`);
    back.unshift(`${f(C[0] + (rr - n) * Math.cos(a))} ${f(C[1] + (rr - n) * Math.sin(a))}`);
  }
  return `<path d="M${pts.join('L')}L${back.join('L')}Z" fill="oklch(0.1 0.02 40)" opacity="${f(0.35 + 0.4 * hash(i + 11))}"/>`;
}).join('');

export const markup = `<defs>
  <linearGradient id="scm-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scm-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-dust"><stop offset="0" style="stop-color: oklch(0.36 0.08 40)"/><stop offset="0.5" style="stop-color: oklch(0.24 0.05 38)"/><stop offset="0.8" style="stop-color: oklch(0.18 0.03 35); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.14 0.02 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-echo"><stop offset="0.62" style="stop-color: oklch(0.9 0.05 230); stop-opacity: 0"/><stop offset="0.78" style="stop-color: oklch(0.95 0.04 220); stop-opacity: 0.85"/><stop offset="0.88" style="stop-color: oklch(0.78 0.13 55); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.55 0.13 40); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-star"><stop offset="0" style="stop-color: oklch(0.97 0.04 60)"/><stop offset="0.25" style="stop-color: oklch(0.72 0.18 32); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.45 0.16 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scm-body" cx="0.4" cy="0.38" r="0.7"><stop offset="0" style="stop-color: oklch(0.97 0.05 70)"/><stop offset="0.6" style="stop-color: oklch(0.72 0.17 35)"/><stop offset="1" style="stop-color: oklch(0.5 0.17 28)"/></radialGradient>
  <radialGradient id="scm-haze"><stop offset="0.7" style="stop-color: oklch(0.3 0.05 40); stop-opacity: 0.35"/><stop offset="1" style="stop-color: oklch(0.2 0.02 270); stop-opacity: 0"/></radialGradient>
  <clipPath id="scm-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${RD}"/></clipPath>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="${RD + 9}" fill="url(#scm-haze)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RD}" fill="url(#scm-dust)"/>
<g clip-path="url(#scm-clip)">
  <circle class="echo2" cx="${C[0]}" cy="${C[1]}" fill="url(#scm-echo)" opacity="0.28"/>
  <circle class="echo" cx="${C[0]}" cy="${C[1]}" fill="url(#scm-echo)"/>
  <!-- The echo's front is two strokes, not a blur; the lanes break it. -->
  <circle class="frontw" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="oklch(0.95 0.04 225)" stroke-width="4" opacity="0.12"/>
  <circle class="front" cx="${C[0]}" cy="${C[1]}" fill="none" stroke="oklch(0.97 0.03 220)" stroke-width="0.9" opacity="0.35"/>
  <g class="lanes">${LANES}</g>
</g>
<!-- Dust has no hard edge, so the shared light falls on the star alone. -->
<circle class="star" cx="${C[0]}" cy="${C[1]}" fill="url(#scm-star)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="4.2" fill="url(#scm-body)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="4.2" fill="url(#scm-lit)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="4.2" fill="none" stroke="url(#scm-rim)" stroke-width="1.2"/>
<!-- A hard edge line, then a faint ring just outside it. -->
<circle cx="${C[0]}" cy="${C[1]}" r="5" fill="none" stroke="oklch(0.9 0.1 50)" stroke-width="0.7" opacity="0.5"/>
<circle class="ring2" cx="${C[0]}" cy="${C[1]}" r="7.4" fill="none" stroke="oklch(0.8 0.13 40)" stroke-width="0.7" opacity="0.22"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const echo2 = svg.querySelector('.echo2'), front = svg.querySelector('.front'), frontw = svg.querySelector('.frontw');
  const echo = svg.querySelector('.echo'), star = svg.querySelector('.star'), lanes = svg.querySelector('.lanes');
  // re: the echo's radius. lit: its light. flash: the star's outburst. turn: the dust's slow swirl.
  // spin and flick belong to the loop while the pointer stays.
  const REST = { re: 34, lit: 0.45, flash: 0, turn: 0 };
  const st = { ...REST, spin: 0, flick: 0 };
  const paint = () => {
    // The echo band sits at 0.83 of the gradient's radius.
    echo.setAttribute('r', f(st.re / 0.83));
    echo.setAttribute('opacity', f(st.lit * (1 - 0.15 * st.flick)));
    // An older, fainter echo trails inside; the front rides the bright band.
    echo2.setAttribute('r', f(st.re * 0.58 / 0.83));
    front.setAttribute('r', f(st.re * 0.98)); frontw.setAttribute('r', f(st.re * 0.98));
    front.setAttribute('opacity', f(0.35 * st.lit / 0.45 * 0.7));
    star.setAttribute('r', f(9 + 12 * st.flash + 3 * st.flick * st.turn));
    lanes.setAttribute('transform', `rotate(${f(st.turn * 14 + st.spin * 360)} ${C[0]} ${C[1]})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The echo reaches out to the pointer's distance from the star.
  const aim = p => p && tw({ re: clamp(Math.hypot(p[0] - C[0], p[1] - C[1]), 12, RD - 4) }, 2.2, 'power2.inOut');
  let run = null;
  return {
    enter(p) {
      // While the pointer stays, the dust swirls on and the star flickers.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .to(st, { spin: '+=0.25', duration: 24, ease: 'none' }, 0)
        .to(st, { flick: 1, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: 15 }, 0);
      // The star flares and settles; the echo brightens and the dust turns a little.
      gsap.timeline({ onUpdate: paint })
        .to(st, { flash: 1, duration: 0.9, ease: 'power2.out' })
        .to(st, { flash: 0.3, duration: 1.6, ease: 'power2.inOut' });
      tw({ lit: 1, turn: 1 }, 2.4, 'power1.inOut');
      aim(p);
    },
    move: aim,
    leave() {
      run?.kill(); run = null;
      gsap.killTweensOf(st);
      // The swirl glides to a stop where it is.
      tw({ ...REST, spin: st.spin + 0.004, flick: 0 }, 2.4, 'power2.inOut');
    },
  };
}
