// Menu icon: glow. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.17 0.012 160)"/>
                <path id="glow-trace" pathLength="1" d="M26 74c10 0 14-22 6-22s-6 22 8 22c10 0 14-22 6-22s-6 22 8 22c10 0 14-22 6-22s-6 22 8 22c10 0 14-22 6-22s-6 22 8 22" fill="none" stroke="oklch(0.84 0.2 150)" stroke-width="4" stroke-linecap="round"/>
                <g id="glow-torch">
                  <circle cx="82" cy="74" r="14" fill="oklch(0.45 0.2 298)" opacity="0.55"/>
                  <circle cx="82" cy="74" r="7" fill="oklch(0.94 0.1 145)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'glow');
  // The torch writes a green loop, clicks off, and the trace fades.
  const gTrace = $('glow-trace'), gTorch = $('glow-torch');
  toys.glow = {
    play: () => loop({ repeatDelay: 0.3 })
      .set(gTorch, { opacity: 1 })
      .fromTo(gTrace, { strokeDasharray: 1, strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'none' })
      .to(gTorch, { opacity: 0, duration: 0.08 })
      .to(gTrace, { opacity: 0.2, duration: 1.4, ease: 'expo.out' }, '+=0.1'),
    rest() {
      gsap.to(gTrace, { strokeDashoffset: 0, opacity: 1, duration: 0.3, overwrite: true });
      gsap.to(gTorch, { opacity: 1, duration: 0.3, overwrite: true });
    },
  };
  return toys["glow"];
}
