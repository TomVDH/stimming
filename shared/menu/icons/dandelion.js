// Menu icon: dandelion. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <path d="M64 114C64 96 62 80 64 58" fill="none" stroke="oklch(0.62 0.12 140)" stroke-width="3" stroke-linecap="round"/>
                <g id="dandelion-seeds" fill="none" stroke="oklch(0.95 0.02 90)" stroke-width="1.4" stroke-linecap="round"></g>
                <circle cx="64" cy="52" r="5" fill="oklch(0.78 0.08 85)"/>
              `;

export function draw(svg) {
  const { gsap, el, d, $, toys, loop } = context(svg, 'dandelion');
  // A few seeds lift off and drift away, then the head refills.
  const seedG = $('dandelion-seeds');
  const seeds = Array.from({ length: 18 }, (_, k) => {
    const a = (k / 18) * Math.PI * 2, x = 64 + 22 * Math.cos(a), y = 52 + 22 * Math.sin(a);
    const fx = 64 + 26 * Math.cos(a), fy = 52 + 26 * Math.sin(a);
    const g = el('g', {}, seedG);
    el('path', { d: `M64 52L${x.toFixed(1)} ${y.toFixed(1)}` }, g);
    el('path', { d: `M${x.toFixed(1)} ${y.toFixed(1)}L${(fx + 3 * Math.cos(a + 1)).toFixed(1)} ${(fy + 3 * Math.sin(a + 1)).toFixed(1)}M${x.toFixed(1)} ${y.toFixed(1)}L${(fx + 3 * Math.cos(a - 1)).toFixed(1)} ${(fy + 3 * Math.sin(a - 1)).toFixed(1)}` }, g);
    return g;
  });
  const flyers = seeds.filter((_, k) => k % 4 === 1);
  toys.dandelion = {
    play: () => loop({ repeatDelay: 0.2 })
      .to(flyers, { x: 'random(30, 46)', y: 'random(-40, -18)', rotation: 'random(-40, 40)', opacity: 0, duration: 1.8, ease: 'power1.out', stagger: 0.18 })
      .set(flyers, { x: 0, y: 0, rotation: 0 })
      .to(flyers, { opacity: 1, duration: 0.4 }),
    rest: () => gsap.to(flyers, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.3, overwrite: true }),
  };
  return toys["dandelion"];
}
