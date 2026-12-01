// Menu icon: ice. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g id="ice-tray">
                  <path d="M16 62L64 40L112 62L64 84Z" fill="oklch(0.3 0.07 268)"/>
                  <path d="M16 62L64 84L64 96L16 74Z" fill="oklch(0.22 0.06 268)"/>
                  <path d="M64 84L112 62L112 74L64 96Z" fill="oklch(0.26 0.06 268)"/>
                  <g fill="oklch(0.9 0.03 225)" opacity="0.85">
                    <path d="M30 60L40 55L50 60L40 65Z"/><path d="M46 52L56 47L66 52L56 57Z"/><path d="M62 44L72 39L82 44L72 49Z"/>
                    <path d="M46 68L56 63L66 68L56 73Z"/><path d="M62 60L72 55L82 60L72 65Z"/><path d="M78 52L88 47L98 52L88 57Z"/>
                  </g>
                </g>
                <g id="ice-pop">
                  <path d="M84 30L94 25L104 30L94 35Z" fill="oklch(0.97 0.02 225)"/>
                  <path d="M84 30L94 35L94 45L84 40Z" fill="oklch(0.8 0.04 225)"/>
                  <path d="M94 35L104 30L104 40L94 45Z" fill="oklch(0.88 0.03 225)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'ice');
  // The tray twists, and a cube jumps out and spins.
  {
    const tray = $('ice-tray'), pop = $('ice-pop');
    toys.ice = {
      play: () => loop({ repeatDelay: 0.3 })
        .fromTo(tray, { skewY: 0, svgOrigin: '64 68' }, { skewY: -8, svgOrigin: '64 68', duration: 0.35, ease: 'power2.out' }, 0)
        .fromTo(pop, { y: 34, x: -16, rotation: 0, opacity: 0, svgOrigin: '94 35' }, { y: -6, x: 4, rotation: 160, opacity: 1, svgOrigin: '94 35', duration: 0.5, ease: 'power2.out' }, 0.2)
        .to(tray, { skewY: 0, svgOrigin: '64 68', duration: 0.4, ease: 'back.out(3)' }, 0.45),
      rest() {
        gsap.to(tray, { skewY: 0, svgOrigin: '64 68', duration: 0.3, overwrite: true });
        gsap.to(pop, { x: 0, y: 0, rotation: 0, opacity: 1, svgOrigin: '94 35', duration: 0.3, overwrite: true });
      },
    };
  }
  return toys["ice"];
}
