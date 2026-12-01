// Menu icon: calaeno. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g id="calaeno-temp"><circle cx="64" cy="64" r="44" fill="oklch(0.42 0.17 264)"/><g stroke="oklch(0.97 0.01 90)" stroke-width="7" stroke-linecap="round"><path d="M46 62 36 30M64 60 60 24M82 62 88 30"/></g><path d="M22 72 64 58 106 72 104 80 70 76 64 100 58 76 24 80Z" fill="oklch(0.2 0.03 262)"/></g>
              `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'calaeno');
  // Calaeno keeps a temp icon until its own icon chat.
  {
    const g = $('calaeno-temp');
    toys.calaeno = {
      play: () => gsap.to(g, { scale: 1.1, rotation: 4, svgOrigin: '64 64', duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      rest: () => gsap.to(g, { scale: 1, rotation: 0, svgOrigin: '64 64', duration: 0.3, overwrite: true }),
    };
  }
  return toys["calaeno"];
}
