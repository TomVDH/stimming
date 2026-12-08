// Icon candidate: Star Chart, Pulse. A star that breathes: it swells red and dim, then shrinks gold and bright.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '9 9 110 110' };

const C = [64, 64], R = 28;
const f = n => +n.toFixed(2);

export const markup = `<defs>
  <radialGradient id="sc6p-haze" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="64"><stop offset="0" style="stop-color: oklch(0.5 0.1 50); stop-opacity: 0.45"/><stop offset="0.5" style="stop-color: oklch(0.3 0.06 40); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.18 0.02 30); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6p-gh"><stop offset="0.4" style="stop-color: oklch(0.9 0.1 85); stop-opacity: 0.6"/><stop offset="0.7" style="stop-color: oklch(0.75 0.13 70); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.6 0.12 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6p-gc"><stop offset="0.4" style="stop-color: oklch(0.6 0.18 32); stop-opacity: 0.6"/><stop offset="0.7" style="stop-color: oklch(0.45 0.15 28); stop-opacity: 0.18"/><stop offset="1" style="stop-color: oklch(0.35 0.12 25); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6p-hot" cx="0.46" cy="0.44" r="0.56"><stop offset="0" style="stop-color: #fff"/><stop offset="0.35" style="stop-color: oklch(0.95 0.07 90)"/><stop offset="0.75" style="stop-color: oklch(0.8 0.14 72)"/><stop offset="0.93" style="stop-color: oklch(0.62 0.15 55); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.6 0.15 55); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sc6p-cool" cx="0.46" cy="0.44" r="0.56"><stop offset="0" style="stop-color: oklch(0.78 0.13 55)"/><stop offset="0.45" style="stop-color: oklch(0.58 0.18 36)"/><stop offset="0.8" style="stop-color: oklch(0.38 0.15 28)"/><stop offset="0.94" style="stop-color: oklch(0.28 0.11 25); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.3 0.11 25); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#sc6p-haze)"/>
<!-- Each layer comes in a hot and a cool form; the breath blends them. -->
<circle class="gh" cx="${C[0]}" cy="${C[1]}" fill="url(#sc6p-gh)"/>
<circle class="gc" cx="${C[0]}" cy="${C[1]}" fill="url(#sc6p-gc)"/>
<circle class="dh" cx="${C[0]}" cy="${C[1]}" fill="url(#sc6p-hot)"/>
<circle class="dc" cx="${C[0]}" cy="${C[1]}" fill="url(#sc6p-cool)"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const q = s => svg.querySelector(s), gh = q('.gh'), gc = q('.gc'), dh = q('.dh'), dc = q('.dc');
  // a: how deep it breathes. run: the breath, in beats.
  const REST = { a: 0 };
  const st = { ...REST, run: 0 };
  const paint = () => {
    // w runs from -1, small and hot, to 1, swollen and cool.
    const w = Math.sin(2 * Math.PI * st.run) * st.a, r = R + 9 * w, c = 0.12 + 0.85 * (0.5 + 0.5 * w) * st.a;
    dh.setAttribute('r', f(r)); dc.setAttribute('r', f(r));
    dc.setAttribute('opacity', f(c));
    gh.setAttribute('r', f(r * 2.1)); gc.setAttribute('r', f(r * 2.1));
    gh.setAttribute('opacity', f(0.9 - 0.5 * c)); gc.setAttribute('opacity', f(c));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  let beat = null;
  // A pointer near the star slows the breath; far off, it quickens.
  const aim = p => p && beat && gsap.to(beat, { timeScale: clamp(0.6 + Math.hypot(p[0] - C[0], p[1] - C[1]) / 50, 0.6, 1.6), duration: 1.6, overwrite: 'auto' });
  return {
    enter(p) {
      tw({ a: 1 }, 2.4, 'power1.inOut');
      beat ??= gsap.to(st, { run: '+=1', duration: 3.6, ease: 'none', repeat: -1, onUpdate: paint });
      aim(p);
    },
    move: aim,
    leave() {
      if (beat) { gsap.killTweensOf(beat); beat.kill(); beat = null; }
      // The breath stills where it is, as its depth falls to none.
      tw({ ...REST }, 2.6, 'power2.inOut');
    },
  };
}
