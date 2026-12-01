// Menu icon: trails. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 12 104 104"};

export const markup = `
              <defs>
                <clipPath id="trails-clip"><circle cx="64" cy="64" r="50"/></clipPath>
                <radialGradient id="trails-sky" cx="0.5" cy="0.36" r="0.72"><stop offset="0" stop-color="oklch(0.26 0.07 272)"/><stop offset="1" stop-color="oklch(0.13 0.035 268)"/></radialGradient>
                <linearGradient id="trails-glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="oklch(0.6 0.12 55)" stop-opacity="0"/><stop offset="0.84" stop-color="oklch(0.62 0.12 55)" stop-opacity="0.6"/></linearGradient>
              </defs>
              <!-- A porthole on the night: five trails ring the pole over one hill. -->
              <circle cx="64" cy="64" r="50" fill="url(#trails-sky)"/>
              <g clip-path="url(#trails-clip)">
                <rect x="14" y="14" width="100" height="100" fill="url(#trails-glow)"/>
                <g id="trails-arcs" fill="none" stroke-width="2.8" stroke-linecap="round">
                  <path d="M73.4 55.42A10 10 0 1 1 65.74 42.15" stroke="oklch(0.95 0.02 95)"/>
                  <path d="M57.84 35.09A18 18 0 1 1 50.21 63.57" stroke="oklch(0.84 0.09 245)"/>
                  <path d="M47.29 71.92A26 26 0 1 1 88.43 60.89" stroke="oklch(0.86 0.1 60)"/>
                  <path d="M95.95 40.37A34 34 0 1 1 37.95 30.15" stroke="oklch(0.95 0.02 95)"/>
                  <path d="M27.63 31A42 42 0 1 1 71.29 93.36" stroke="oklch(0.84 0.09 245)"/>
                </g>
                <circle cx="64" cy="52" r="6" fill="#fff" fill-opacity="0.16"/>
                <circle cx="64" cy="52" r="2.8" fill="oklch(0.98 0.01 95)"/>
                <path d="M10 88C30 82 46 86 64 83S98 80 118 85V120H10Z" fill="oklch(0.08 0.015 265)"/>
              </g>
              <circle cx="64" cy="64" r="50" fill="url(#lit)" opacity="0.55"/>
              <circle cx="64" cy="64" r="49.2" fill="none" stroke="url(#rim)" stroke-width="1.8"/>
              <circle cx="64" cy="64" r="50" fill="none" stroke="oklch(0.34 0.04 270)" stroke-width="1"/>
            `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'trails');
  // The sky turns about the pole, and the arcs turn with it.
  const tArcs = $('trails-arcs');
  toys.trails = {
    play: () => loop().fromTo(tArcs, { rotation: 0, svgOrigin: '64 52' }, { rotation: 360, svgOrigin: '64 52', duration: 7, ease: 'none' }),
    rest() { gsap.to(tArcs, { rotation: 0, svgOrigin: '64 52', duration: 0.5, overwrite: true }); },
  };
  return toys["trails"];
}
