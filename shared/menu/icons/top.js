// Menu icon: top. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g id="top-body">
                  <rect x="59" y="22" width="10" height="22" rx="4" fill="oklch(0.7 0.02 60)"/>
                  <path d="M24 62C24 50 104 50 104 62L70 106C67 110 61 110 58 106Z" fill="url(#g-top)"/>
                  <ellipse cx="64" cy="62" rx="40" ry="10" fill="url(#g-top)"/>
                  <ellipse cx="64" cy="62" rx="40" ry="10" fill="url(#lit)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'top');
  const topBody = $('top-body');
  toys.top = {
    // The top wobbles about its tip.
    play: () => loop({ yoyo: true }).fromTo(topBody, { rotation: -9 }, { rotation: 9, svgOrigin: '64 108', duration: 0.45, ease: 'sine.inOut' }),
    rest: () => gsap.to(topBody, { rotation: 0, svgOrigin: '64 108', duration: 0.3, overwrite: true }),
  };
  return toys["top"];
}
