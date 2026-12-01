// Menu icon: fidget. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <g id="dial-ticks" stroke="oklch(0.78 0.11 72)" stroke-width="4"></g>
              <circle cx="64" cy="64" r="39" fill="url(#g-knob)"/>
              <circle cx="64" cy="64" r="39" fill="url(#lit)"/>
              <circle cx="64" cy="64" r="39" fill="none" stroke="url(#rim)" stroke-width="2"/>
              <circle cx="64" cy="64" r="29" fill="none" stroke="oklch(0.55 0.12 50 / 0.45)" stroke-width="2.5"/>
              <g id="dial-knob"><rect x="60" y="28" width="8" height="24" rx="4" fill="oklch(0.36 0.08 45)"/></g>
              <rect x="80" y="80" width="40" height="40" rx="7" style="fill: var(--bg)"/>
              <rect x="85" y="85" width="30" height="30" rx="5" fill="url(#g-cell)"/>
              <rect x="85" y="85" width="30" height="30" rx="5" fill="url(#lit)"/>
              <rect x="85" y="85" width="30" height="30" rx="5" fill="none" stroke="url(#rim)" stroke-width="1.5"/>
              <circle cx="100" cy="100" r="6" fill="oklch(0.42 0.1 225)"/>
            `;

export function draw(svg) {
  const { gsap, TAU, el, $, toys } = context(svg, 'fidget');
  // Fidget board: the dial turns to face the pointer in 15° detents.
  const ticks = $('dial-ticks'), knob = $('dial-knob');
  // The bezel skips the corner where the key sits.
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU, r0 = k % 6 ? 51 : 47;
    if (a > 1.9 && a < 2.9) continue;
    el('line', { x1: 64 + r0 * Math.sin(a), y1: 64 - r0 * Math.cos(a), x2: 64 + 58 * Math.sin(a), y2: 64 - 58 * Math.cos(a) }, ticks);
  }
  let dial = 0;
  const aim = p => {
    if (!p) return;
    const want = Math.round((Math.atan2(p[0] - 64, 64 - p[1]) * 180) / Math.PI / 15) * 15;
    const step = ((((want - dial) % 360) + 540) % 360) - 180;
    if (!step) return;
    dial += step;
    gsap.to(knob, { rotation: dial, svgOrigin: '64 64', duration: 0.25, ease: 'back.out(3)', overwrite: true });
  };
  toys.fidget = { enter: aim, move: aim, leave() {} };
  return toys["fidget"];
}
