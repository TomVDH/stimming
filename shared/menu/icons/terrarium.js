// Menu icon: terrarium. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <linearGradient id="terrarium-glass" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="oklch(0.82 0.05 160)" stop-opacity="0.5"/>
                    <stop offset="0.3" stop-color="oklch(0.6 0.05 160)" stop-opacity="0.12"/>
                    <stop offset="0.8" stop-color="oklch(0.6 0.05 160)" stop-opacity="0.12"/>
                    <stop offset="1" stop-color="oklch(0.82 0.05 160)" stop-opacity="0.45"/>
                  </linearGradient>
                  <linearGradient id="terrarium-moss" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="oklch(0.72 0.17 138)"/>
                    <stop offset="1" stop-color="oklch(0.42 0.12 140)"/>
                  </linearGradient>
                  <clipPath id="terrarium-in"><path d="M30 104V50A34 32 0 0 1 98 50V104A34 6 0 0 1 30 104Z"/></clipPath>
                </defs>
                <!-- The grow light glows above; the jar stands in its halo. -->
                <ellipse cx="64" cy="8" rx="40" ry="6" fill="oklch(0.95 0.06 95)" opacity="0.35"/>
                <ellipse cx="64" cy="108" rx="40" ry="6" fill="oklch(0.05 0.01 160)" opacity="0.5"/>
                <g clip-path="url(#terrarium-in)">
                  <rect x="30" y="90" width="68" height="20" fill="oklch(0.26 0.04 55)"/>
                  <path d="M30 92Q46 80 62 88T98 86V96H30Z" fill="url(#terrarium-moss)"/>
                  <g id="terrarium-fern" fill="oklch(0.66 0.18 140)">
                    <path d="M52 90C48 72 40 62 30 58C42 58 52 68 55 88Z"/>
                    <path d="M56 90C58 68 66 56 80 52C70 60 62 72 60 90Z"/>
                    <path d="M58 90C56 76 54 66 48 56C58 62 62 76 61 90Z"/>
                  </g>
                  <g fill="oklch(0.62 0.12 55)"><path d="M76 84a6 4 0 0 1 12 0Z"/><rect x="81" y="84" width="2" height="5"/></g>
                  <rect id="terrarium-fog" x="30" y="16" width="68" height="94" fill="oklch(0.9 0.02 160)" opacity="0.12"/>
                  <g id="terrarium-mist" fill="oklch(0.95 0.03 200)" opacity="0">
                    <circle cx="46" cy="40" r="1.6"/><circle cx="58" cy="32" r="1.3"/><circle cx="70" cy="44" r="1.8"/><circle cx="82" cy="36" r="1.4"/><circle cx="64" cy="52" r="1.2"/><circle cx="52" cy="58" r="1.5"/><circle cx="78" cy="60" r="1.3"/>
                  </g>
                </g>
                <path d="M30 104V50A34 32 0 0 1 98 50V104A34 6 0 0 1 30 104Z" fill="url(#terrarium-glass)"/>
                <path d="M30 104V50A34 32 0 0 1 98 50V104A34 6 0 0 1 30 104Z" fill="url(#lit)"/>
                <circle cx="64" cy="15" r="4" fill="oklch(0.85 0.04 160)"/>
                <path d="M30 104V50A34 32 0 0 1 98 50V104A34 6 0 0 1 30 104Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
              `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'terrarium');
  // Terrarium: hover mists the jar.
  // Drops fall through the jar, the glass fogs, and the fern stirs.
  {
    const mist = $('terrarium-mist'), fog = $('terrarium-fog'), fern = $('terrarium-fern');
    let tl = null;
    toys.terrarium = {
      play() {
        tl?.kill();
        tl = gsap.timeline({ repeat: -1 })
          .fromTo(mist, { opacity: 0, y: -6 }, { opacity: 0.9, y: 4, duration: 0.6, ease: 'power1.out' }, 0)
          .to(mist, { opacity: 0, y: 14, duration: 0.8, ease: 'power1.in' }, 0.6)
          .fromTo(fog, { opacity: 0.12 }, { opacity: 0.32, duration: 0.7, ease: 'power1.out' }, 0.2)
          .to(fog, { opacity: 0.12, duration: 1.2, ease: 'power1.inOut' }, 0.9)
          .fromTo(fern, { rotation: 0 }, { rotation: 3, svgOrigin: '57 90', duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
        return tl;
      },
      rest() {
        tl?.kill();
        tl = null;
        gsap.to(mist, { opacity: 0, y: 0, duration: 0.3, overwrite: true });
        gsap.to(fog, { opacity: 0.12, duration: 0.4, overwrite: true });
        gsap.to(fern, { rotation: 0, svgOrigin: '57 90', duration: 0.4, overwrite: true });
      },
    };
  }
  return toys["terrarium"];
}
