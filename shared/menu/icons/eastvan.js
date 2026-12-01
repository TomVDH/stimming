// Menu icon: eastvan. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <radialGradient id="eastvan-warm">
                    <stop offset="0" stop-color="oklch(0.97 0.08 90)"/>
                    <stop offset="0.35" stop-color="oklch(0.88 0.13 80)" stop-opacity="0.6"/>
                    <stop offset="1" stop-color="oklch(0.85 0.14 70)" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <rect x="14" y="96" width="100" height="6" fill="oklch(0.58 0.12 142)"/>
                <rect x="14" y="102" width="100" height="5" fill="oklch(0.25 0.035 55)"/>
                <rect x="14" y="107" width="100" height="5" fill="oklch(0.3 0.04 50)"/>
                <rect x="45" y="34" width="8" height="18" fill="oklch(0.5 0.12 35)"/>
                <circle id="eastvan-puff" cx="49" cy="30" r="5" fill="oklch(0.88 0.012 285)" opacity="0"/>
                <rect x="34" y="62" width="60" height="34" fill="oklch(0.6 0.1 195)"/>
                <path d="M34 62L64 34L94 62Z" fill="oklch(0.78 0.13 85)"/>
                <path d="M27 65L64 30L101 65" fill="none" stroke="oklch(0.32 0.03 285)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
                <rect x="59" y="45" width="10" height="9" fill="oklch(0.4 0.05 250)" stroke="oklch(0.94 0.035 90)" stroke-width="1.6"/>
                <rect x="30" y="62" width="68" height="4" fill="oklch(0.94 0.035 90)"/>
                <rect x="40" y="71" width="22" height="15" fill="oklch(0.88 0.12 82)" stroke="oklch(0.94 0.035 90)" stroke-width="2"/>
                <rect x="72" y="71" width="12" height="25" fill="oklch(0.62 0.19 30)" stroke="oklch(0.94 0.035 90)" stroke-width="2"/>
                <rect x="89" y="72" width="3" height="4" fill="oklch(0.66 0.1 88)"/>
                <circle id="eastvan-glow" cx="90.5" cy="74" r="13" fill="url(#eastvan-warm)" opacity="0"/>
                <rect x="69" y="93" width="18" height="3" fill="oklch(0.72 0.012 90)"/>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'eastvan');
  // East Van: the porch lamp comes on and the chimney puffs.
  {
    const glow = $('eastvan-glow'), puff = $('eastvan-puff');
    toys.eastvan = {
      play: () => loop({ repeatDelay: 0.4 })
        .to(glow, { opacity: 1, duration: 0.25 }, 0)
        .fromTo(puff, { y: 0, opacity: 0, scale: 0.5, svgOrigin: '49 30' }, { y: -14, opacity: 0.9, scale: 1.3, duration: 0.9, ease: 'sine.out' }, 0.15)
        .to(puff, { opacity: 0, duration: 0.4 }, 0.95),
      rest() {
        gsap.to(glow, { opacity: 0, duration: 0.3, overwrite: true });
        gsap.to(puff, { opacity: 0, y: 0, duration: 0.25, overwrite: true });
      },
    };
  }
  return toys["eastvan"];
}
