// Menu icon: frost. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="16" y="16" width="96" height="96" rx="14" fill="url(#g-frostglass)"/>
                <path id="frost-crystal" d="M64 64L64 24M64 46L52.7 39.5M64 46L75.3 39.5M64 35.2L56.2 30.7M64 35.2L71.8 30.7M64 64L98.6 44M79.6 55L79.6 42M79.6 55L90.8 61.5M88.9 49.6L88.9 40.6M88.9 49.6L96.7 54.1M64 64L98.6 84M79.6 73L90.8 66.5M79.6 73L79.6 86M88.9 78.4L96.7 73.9M88.9 78.4L88.9 87.4M64 64L64 104M64 82L75.3 88.5M64 82L52.7 88.5M64 92.8L71.8 97.3M64 92.8L56.2 97.3M64 64L29.4 84M48.4 73L48.4 86M48.4 73L37.2 66.5M39.1 78.4L39.1 87.4M39.1 78.4L31.3 73.9M64 64L29.4 44M48.4 55L37.2 61.5M48.4 55L48.4 42M39.1 49.6L31.3 54.1M39.1 49.6L39.1 40.6" pathLength="1" fill="none" stroke="oklch(0.95 0.03 220)" stroke-width="2.4" stroke-linecap="round"/>
                <rect x="16" y="16" width="96" height="96" rx="14" fill="url(#lit)"/>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'frost');
  // The crystal grows out along its arms, then fades.
  const crystal = $('frost-crystal');
  gsap.set(crystal, { strokeDasharray: 1 });
  toys.frost = {
    play: () => loop({ repeatDelay: 0.3 })
      .fromTo(crystal, { strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power1.out' })
      .to(crystal, { opacity: 0.25, duration: 0.5, ease: 'power1.in' }),
    rest: () => gsap.to(crystal, { strokeDashoffset: 0, opacity: 1, duration: 0.3, overwrite: true }),
  };
  return toys["frost"];
}
