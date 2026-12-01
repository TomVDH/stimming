// Menu icon: canal. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.3 0.08 262)"/>
                <rect x="16" y="60" width="92" height="48" fill="oklch(0.16 0.025 255)"/>
                <path d="M16 92L46 60H56L24 108H16Z" fill="oklch(0.36 0.06 250)"/>
                <path d="M62 60V50L68 44L74 50V60ZM76 60V47L83 41L90 47V60ZM92 60V52L98 47L104 52V60Z" fill="oklch(0.12 0.02 260)"/>
                <path d="M57 60V36L60 26L63 36V60Z" fill="oklch(0.12 0.02 260)"/>
                <ellipse id="canal-pool" cx="44" cy="100" rx="13" ry="4" fill="#ffae4a" opacity="0"/>
                <rect id="canal-glint" x="33" y="78" width="2" height="18" fill="#ffae4a" opacity="0"/>
                <path d="M50 104V70H42" fill="none" stroke="oklch(0.1 0.01 260)" stroke-width="2.4"/>
                <rect id="canal-head" x="37" y="69" width="9" height="3" fill="#2a3040"/>
              `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'canal');
  // A streetlight warms from pink-red to sodium orange; its pool and glint follow.
  const cnHead = $('canal-head'), cnLight = [$('canal-pool'), $('canal-glint')];
  toys.canal = {
    play: () => gsap.timeline()
      .fromTo(cnHead, { attr: { fill: '#a8505a' } }, { attr: { fill: '#ffae4a' }, duration: 1.6, ease: 'power3.out' })
      .fromTo(cnLight, { opacity: 0.1 }, { opacity: 0.85, duration: 1.6, ease: 'power3.out' }, 0),
    rest() {
      gsap.to(cnHead, { attr: { fill: '#2a3040' }, duration: 0.4, overwrite: true });
      gsap.to(cnLight, { opacity: 0, duration: 0.4, overwrite: true });
    },
  };
  return toys["canal"];
}
