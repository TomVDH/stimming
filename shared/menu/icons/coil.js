// Menu icon: coil. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g id="coil-rings" fill="none" stroke-width="4">
                  <ellipse cx="64" cy="30" rx="30" ry="8" stroke="oklch(0.76 0.16 20)"/>
                  <ellipse cx="64" cy="37" rx="30" ry="8" stroke="oklch(0.76 0.16 52)"/>
                  <ellipse cx="64" cy="44" rx="30" ry="8" stroke="oklch(0.76 0.16 84)"/>
                  <ellipse cx="64" cy="51" rx="30" ry="8" stroke="oklch(0.76 0.16 116)"/>
                  <ellipse cx="64" cy="58" rx="30" ry="8" stroke="oklch(0.76 0.16 148)"/>
                  <ellipse cx="64" cy="65" rx="30" ry="8" stroke="oklch(0.76 0.16 180)"/>
                  <ellipse cx="64" cy="72" rx="30" ry="8" stroke="oklch(0.76 0.16 212)"/>
                  <ellipse cx="64" cy="79" rx="30" ry="8" stroke="oklch(0.76 0.16 244)"/>
                  <ellipse cx="64" cy="86" rx="30" ry="8" stroke="oklch(0.76 0.16 276)"/>
                  <ellipse cx="64" cy="93" rx="30" ry="8" stroke="oklch(0.76 0.16 308)"/>
                  <ellipse cx="64" cy="100" rx="30" ry="8" stroke="oklch(0.76 0.16 340)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'coil');
  // The coil stretches down and springs back.
  const coilRings = [...$('coil-rings').children];
  toys.coil = {
    play: () => loop({ repeatDelay: 0.1 })
      .to(coilRings, { y: i => i * 3.2, duration: 0.5, ease: 'power2.in' })
      .to(coilRings, { y: 0, duration: 1, ease: 'elastic.out(1, 0.3)' }),
    rest: () => gsap.to(coilRings, { y: 0, duration: 0.3, overwrite: true }),
  };
  return toys["coil"];
}
