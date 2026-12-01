// Menu icon: zipper. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="14" y="44" width="100" height="16" rx="4" fill="url(#g-tape)"/>
                <rect x="14" y="68" width="100" height="16" rx="4" fill="url(#g-tape)"/>
                <path fill="none" stroke="oklch(0.86 0.12 85)" stroke-width="4" stroke-linejoin="round" d="M16 64L22 58L28 70L34 58L40 70L46 58L52 70L58 58L64 70L70 58L76 70L82 58L88 70L94 58L100 70L106 58L112 64"/>
                <g id="zip-slider">
                  <rect x="56" y="52" width="20" height="24" rx="5" fill="oklch(0.78 0.01 260)"/>
                  <rect x="60" y="76" width="12" height="18" rx="4" fill="oklch(0.66 0.01 260)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'zipper');
  const slider = $('zip-slider');
  toys.zipper = {
    play: () => loop({ yoyo: true })
      .fromTo(slider, { x: 0 }, { x: -40, duration: 0.6, ease: 'power2.inOut' })
      .to(slider, { x: 34, duration: 1, ease: 'power2.inOut' }),
    rest: () => gsap.to(slider, { x: 0, duration: 0.3, overwrite: true }),
  };
  return toys["zipper"];
}
