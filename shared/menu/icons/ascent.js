// Menu icon: ascent. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <clipPath id="ascent-clip"><rect x="16" y="16" width="92" height="92" rx="4"/></clipPath>
                  <radialGradient id="ascent-earth" cx="64" cy="196" r="100" gradientUnits="userSpaceOnUse">
                    <stop offset="0.84" stop-color="oklch(0.36 0.1 248)"/>
                    <stop offset="0.95" stop-color="oklch(0.6 0.12 236)"/>
                    <stop offset="0.975" stop-color="oklch(0.78 0.09 225)"/>
                    <stop offset="1" stop-color="oklch(0.7 0.1 230)" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <g clip-path="url(#ascent-clip)">
                  <rect x="16" y="16" width="92" height="92" fill="oklch(0.08 0.02 268)"/>
                  <g fill="oklch(0.9 0.02 250)"><circle cx="28" cy="27" r="0.8"/><circle cx="92" cy="24" r="0.6"/><circle cx="101" cy="44" r="0.9"/><circle cx="35" cy="48" r="0.5"/><circle cx="80" cy="36" r="0.5"/><circle cx="22" cy="70" r="0.6"/></g>
                  <circle id="ascent-earth-disc" cx="64" cy="196" r="100" fill="url(#ascent-earth)"/>
                  <g id="ascent-wing-l"><rect x="31" y="55" width="26" height="8" fill="oklch(0.3 0.09 262)" stroke="oklch(0.78 0.01 250)" stroke-width="0.8"/><path d="M39.7 55v8M48.3 55v8M31 59h26" stroke="oklch(0.78 0.01 250)" stroke-width="0.5"/></g>
                  <g id="ascent-wing-r"><rect x="71" y="55" width="26" height="8" fill="oklch(0.3 0.09 262)" stroke="oklch(0.78 0.01 250)" stroke-width="0.8"/><path d="M79.7 55v8M88.3 55v8M71 59h26" stroke="oklch(0.78 0.01 250)" stroke-width="0.5"/></g>
                  <rect x="57" y="50" width="14" height="17" fill="oklch(0.74 0.13 82)"/>
                  <rect x="57" y="50" width="5" height="17" fill="oklch(0.86 0.12 88)"/>
                  <path d="M54 48Q64 41 74 48Z" fill="oklch(0.93 0.01 90)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, toys, loop } = context(svg, 'ascent');
  // Ascent: the probe opens its wings; the Earth sinks away.
  {
    const wl = $('ascent-wing-l'), wr = $('ascent-wing-r'), earth = $('ascent-earth-disc');
    gsap.set(wl, { scaleX: 0.12, svgOrigin: '57 59' });
    gsap.set(wr, { scaleX: 0.12, svgOrigin: '71 59' });
    toys.ascent = {
      play: () => loop({ repeatDelay: 0.6 })
        .to([wl, wr], { scaleX: 1, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.08 }, 0)
        .to(earth, { y: 14, duration: 1.6, ease: 'sine.in' }, 0),
      rest() {
        gsap.to([wl, wr], { scaleX: 0.12, duration: 0.35, overwrite: true });
        gsap.to(earth, { y: 0, duration: 0.4, overwrite: true });
      },
    };
  }
  return toys["ascent"];
}
