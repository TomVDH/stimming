// Menu icon: orbits. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g fill="none" stroke="oklch(0.6 0.03 260)" stroke-width="1.2">
                  <circle cx="64" cy="64" r="26"/>
                  <circle cx="64" cy="64" r="44"/>
                </g>
                <circle cx="64" cy="64" r="10" fill="url(#g-sun)"/>
                <g id="orbit-a"><circle cx="90" cy="64" r="5" fill="oklch(0.72 0.15 200)"/></g>
                <g id="orbit-b"><circle cx="64" cy="20" r="7" fill="oklch(0.7 0.19 330)"/></g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'orbits');
  // The inner planet laps the outer one twice.
  const orbitA = $('orbit-a'), orbitB = $('orbit-b');
  toys.orbits = {
    play: () => loop()
      .to(orbitA, { rotation: '+=720', svgOrigin: '64 64', duration: 4, ease: 'none' })
      .to(orbitB, { rotation: '+=360', svgOrigin: '64 64', duration: 4, ease: 'none' }, 0),
    rest: () => gsap.killTweensOf([orbitA, orbitB]),
  };
  return toys["orbits"];
}
