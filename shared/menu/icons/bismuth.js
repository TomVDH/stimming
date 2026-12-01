// Menu icon: bismuth. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <linearGradient id="bismuth-film" x1="30" y1="28" x2="94" y2="92" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.82 0.14 85)"/><stop offset="0.38" stop-color="oklch(0.6 0.2 340)"/><stop offset="0.7" stop-color="oklch(0.6 0.16 255)"/><stop offset="1" stop-color="oklch(0.74 0.14 165)"/></linearGradient>
                </defs>
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.16 0.02 290)"/>
                <rect x="16" y="88" width="92" height="20" fill="oklch(0.3 0.02 330)"/>
                <g id="bismuth-terraces" fill="none" stroke="url(#bismuth-film)" stroke-width="6" stroke-linejoin="miter">
                  <rect class="t" x="33" y="31" width="58" height="58"/>
                  <rect class="t" x="42" y="40" width="40" height="40"/>
                  <rect class="t" x="51" y="49" width="22" height="22"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $$, toys, loop } = context(svg, 'bismuth');
  // Terraces step out from the core, one square at a time.
  {
    const ts = [...$$('#bismuth-terraces .t')].reverse();
    toys.bismuth = {
      play: () => loop({ repeatDelay: 0.5 })
        .fromTo(ts, { scale: 0.4, opacity: 0, svgOrigin: '62 60' }, { scale: 1, opacity: 1, svgOrigin: '62 60', duration: 0.32, ease: 'back.out(2)', stagger: 0.16 }),
      rest() { gsap.to(ts, { scale: 1, opacity: 1, svgOrigin: '62 60', duration: 0.3, overwrite: true }); },
    };
  }
  return toys["bismuth"];
}
