// Menu icon: stone. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <clipPath id="stone-clip"><path d="M26 58C42 50 58 62 78 63C88 63 96 60 101 57C99 69 87 75 75 74C57 73 42 68 28 66Z"/></clipPath>
                  <linearGradient id="stone-glow" x1="0" x2="1">
                    <stop offset="0" stop-color="oklch(0.62 0.2 260)" stop-opacity="0"/>
                    <stop offset="0.35" stop-color="oklch(0.62 0.2 260)"/>
                    <stop offset="0.62" stop-color="oklch(0.74 0.14 195)"/>
                    <stop offset="0.82" stop-color="oklch(0.82 0.14 85)"/>
                    <stop offset="1" stop-color="oklch(0.82 0.14 85)" stop-opacity="0"/>
                  </linearGradient>
                </defs>
                <ellipse cx="64" cy="96" rx="46" ry="9" fill="oklch(0.04 0.005 250)" opacity="0.7"/>
                <ellipse cx="64" cy="62" rx="46" ry="32" fill="oklch(0.66 0.008 90)"/>
                <ellipse cx="66" cy="64" rx="24" ry="12" fill="oklch(0.6 0.008 90)"/>
                <g clip-path="url(#stone-clip)">
                  <rect x="20" y="44" width="88" height="36" fill="oklch(0.27 0.015 230)"/>
                  <rect id="stone-flash" x="34" y="44" width="60" height="36" fill="url(#stone-glow)"/>
                </g>
                <ellipse cx="38" cy="57" rx="5" ry="2" fill="oklch(0.97 0.01 90)"/>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'stone');
  // A flash slides along the polished stroke, as the light moves over it.
  {
    const flash = $('stone-flash');
    toys.stone = {
      play: () => loop({ yoyo: true })
        .fromTo(flash, { x: -50 }, { x: 50, duration: 1.1, ease: 'sine.inOut' }),
      rest() { gsap.to(flash, { x: 0, duration: 0.4, overwrite: true }); },
    };
  }
  return toys["stone"];
}
