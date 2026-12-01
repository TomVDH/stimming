// Menu icon: lanterns. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs><clipPath id="lanterns-clip"><rect x="16" y="16" width="92" height="92" rx="4"/></clipPath><linearGradient id="lanterns-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.3 0.08 300)"/><stop offset="1" stop-color="oklch(0.55 0.13 35)"/></linearGradient><linearGradient id="lanterns-lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.42 0.11 35)"/><stop offset="1" stop-color="oklch(0.2 0.05 300)"/></linearGradient><radialGradient id="lanterns-glow"><stop offset="0" stop-color="oklch(0.9 0.12 70)" stop-opacity="0.7"/><stop offset="1" stop-color="oklch(0.8 0.15 55)" stop-opacity="0"/></radialGradient></defs>
                <g clip-path="url(#lanterns-clip)">
                  <rect x="16" y="16" width="92" height="56" fill="url(#lanterns-sky)"/>
                  <path d="M16 72V60L20 54L23 60L27 52L31 60L35 55L39 60L44 50L48 60L53 56L57 60L62 51L66 60L71 54L75 60L80 49L84 60L89 55L93 60L98 52L102 60L108 56V72Z" fill="oklch(0.17 0.03 300)"/>
                  <rect x="16" y="72" width="92" height="36" fill="url(#lanterns-lake)"/>
                  <g id="lanterns-refl" opacity="0.75"><rect x="59" y="74" width="6" height="26" rx="3" fill="oklch(0.82 0.14 62)" opacity="0.55"/><rect x="60.5" y="80" width="3" height="4" fill="oklch(0.92 0.1 75)"/><rect x="60.5" y="88" width="3" height="3" fill="oklch(0.92 0.1 75)"/></g>
                  <g id="lanterns-lamp">
                    <circle cx="62" cy="58" r="16" fill="url(#lanterns-glow)"/>
                    <path d="M55 48H69L67 66H57Z" fill="oklch(0.86 0.15 65)"/>
                    <path d="M55 48H69L68.6 52H55.4Z" fill="oklch(0.66 0.15 45)"/>
                    <ellipse cx="62" cy="62" rx="3" ry="2.2" fill="oklch(0.98 0.06 95)"/>
                  </g>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'lanterns');
  // The lantern lifts off the lake and sways; its reflection fades below it.
  {
    const lamp = $('lanterns-lamp'), refl = $('lanterns-refl');
    toys.lanterns = {
      play: () => loop({ repeatDelay: 0.4 })
        .fromTo(lamp, { y: 0, rotation: 0 }, { y: -30, duration: 2.6, ease: 'sine.in' })
        .to(lamp, { rotation: 5, duration: 0.65, ease: 'sine.inOut', yoyo: true, repeat: 3, transformOrigin: '50% 0%' }, 0)
        .fromTo(refl, { opacity: 0.75 }, { opacity: 0, duration: 2.6, ease: 'sine.in' }, 0)
        .to(lamp, { opacity: 0, duration: 0.4 })
        .set(lamp, { y: 0, rotation: 0, opacity: 1 })
        .set(refl, { opacity: 0.75 }),
      rest() {
        gsap.to(lamp, { y: 0, rotation: 0, opacity: 1, duration: 0.5, overwrite: true });
        gsap.to(refl, { opacity: 0.75, duration: 0.4, overwrite: true });
      },
    };
  }
  return toys["lanterns"];
}
