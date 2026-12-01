// Menu icon: flock. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <circle cx="64" cy="64" r="46" fill="url(#g-dusk)"/>
                <g id="flock-birds" fill="none" stroke="oklch(0.2 0.03 290)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></g>
              `;

export function draw(svg) {
  const { gsap, el, d, $, toys, loop } = context(svg, 'flock');
  // Birds gather in one cloud that wheels and breathes.
  const flockG = $('flock-birds');
  const birds = Array.from({ length: 28 }, (_, k) => {
    const a = k * 2.4, r = 6 + (k % 7) * 3.4;
    const x = 64 + r * Math.cos(a) * 1.5, y = 62 + r * Math.sin(a) * 0.8;
    return el('path', { d: `M${(x - 2.6).toFixed(1)} ${(y - 1).toFixed(1)}L${x.toFixed(1)} ${(y + 1).toFixed(1)}L${(x + 2.6).toFixed(1)} ${(y - 1).toFixed(1)}` }, flockG);
  });
  toys.flock = {
    play: () => loop({ yoyo: true })
      .to(flockG, { scaleX: 0.7, scaleY: 1.25, rotation: 18, svgOrigin: '64 62', duration: 1.1, ease: 'sine.inOut' })
      .to(birds, { y: 'random(-3, 3)', x: 'random(-3, 3)', duration: 1.1, ease: 'sine.inOut' }, 0),
    rest() {
      gsap.to(flockG, { scaleX: 1, scaleY: 1, rotation: 0, svgOrigin: '64 62', duration: 0.4, overwrite: true });
      gsap.to(birds, { x: 0, y: 0, duration: 0.4, overwrite: true });
    },
  };
  return toys["flock"];
}
