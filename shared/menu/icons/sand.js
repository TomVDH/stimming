// Menu icon: sand. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <linearGradient id="g-sandtray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.9 0.07 80)"/><stop offset="1" stop-color="oklch(0.74 0.1 60)"/></linearGradient>
                <clipPath id="sand-clip"><rect x="12" y="12" width="104" height="104" rx="10"/></clipPath>
                <rect x="12" y="12" width="104" height="104" rx="10" fill="url(#g-sandtray)"/>
                <!-- Raked grooves are stencil cuts round the stone. -->
                <g id="sand-grooves" clip-path="url(#sand-clip)" fill="none" style="stroke: var(--bg)" stroke-width="3"></g>
                <circle id="sand-stone" cx="58" cy="60" r="13" style="fill: var(--bg)"/>
              `;

export function draw(svg) {
  const { gsap, el, ring, $, toys, loop } = context(svg, 'sand');
  // Zen sand: grooves ring the stone; on hover each groove travels out one step.
  const grooves = $('sand-grooves');
  const SAND_STEP = 9;
  const rings = Array.from({ length: 9 }, (_, k) => el('circle', { cx: 58, cy: 60, r: 20 + k * SAND_STEP }, grooves));
  const sandState = { o: 0 };
  const drawSand = () => rings.forEach((r, k) => r.setAttribute('r', (20 + k * SAND_STEP + sandState.o).toFixed(2)));
  toys.sand = {
    // One step out lands every ring on the next, so the loop is seamless.
    play: () => gsap.timeline({ repeat: -1 }).fromTo(sandState, { o: 0 }, { o: SAND_STEP, duration: 1.2, ease: 'none', onUpdate: drawSand }),
    rest: () => gsap.to(sandState, { o: 0, duration: 0.3, onUpdate: drawSand, overwrite: true }),
  };
  return toys["sand"];
}
