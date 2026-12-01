// Menu icon: lava. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"42 12 44 104"};

export const markup = `
              <defs>
                <clipPath id="lava-c"><path d="M53 26.4C50 40 44.4 54 44.4 66C44.4 73 48 78.5 50 83H78C80 78.5 83.6 73 83.6 66C83.6 54 78 40 75 26.4Z"/></clipPath>
                <radialGradient id="lava-h" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0" stop-color="oklch(0.56 0.23 30)" stop-opacity="0.85"/>
                  <stop offset="0.55" stop-color="oklch(0.5 0.21 27)" stop-opacity="0.3"/>
                  <stop offset="1" stop-color="oklch(0.5 0.21 27)" stop-opacity="0"/>
                </radialGradient>
                <radialGradient id="lava-l" gradientUnits="userSpaceOnUse" cx="64" cy="62" r="24">
                  <stop offset="0" stop-color="oklch(0.66 0.25 36)"/>
                  <stop offset="0.6" stop-color="oklch(0.52 0.22 29)"/>
                  <stop offset="1" stop-color="oklch(0.3 0.14 25)"/>
                </radialGradient>
                <linearGradient id="lava-w" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="82">
                  <stop offset="0" stop-color="oklch(0.7 0.2 48)"/>
                  <stop offset="0.7" stop-color="oklch(0.8 0.18 68)"/>
                  <stop offset="1" stop-color="oklch(0.9 0.18 98)"/>
                </linearGradient>
                <!-- Chrome: dark edges, one hard white band, warm room light. -->
                <linearGradient id="lava-m" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stop-color="oklch(0.2 0.02 30)"/>
                  <stop offset="0.16" stop-color="oklch(0.62 0.03 40)"/>
                  <stop offset="0.27" stop-color="oklch(0.99 0 0)"/>
                  <stop offset="0.36" stop-color="oklch(0.78 0.02 50)"/>
                  <stop offset="0.6" stop-color="oklch(0.28 0.03 30)"/>
                  <stop offset="0.82" stop-color="oklch(0.62 0.1 45)"/>
                  <stop offset="1" stop-color="oklch(0.16 0.02 30)"/>
                </linearGradient>
                <!-- The hot glass mirrors in the metal beside it. -->
                <linearGradient id="lava-n" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="oklch(0.78 0.18 62)" stop-opacity="0.75"/>
                  <stop offset="0.45" stop-color="oklch(0.6 0.2 40)" stop-opacity="0.2"/>
                  <stop offset="1" stop-color="oklch(0.6 0.2 40)" stop-opacity="0"/>
                </linearGradient>
                <!-- The goo filter joins near blobs with a neck. -->
                <filter id="lava-g" x="-0.3" y="-0.3" width="1.6" height="1.6" color-interpolation-filters="sRGB">
                  <feGaussianBlur stdDeviation="1.7" result="b"/>
                  <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6"/>
                </filter>
                <filter id="lava-s" x="-0.6" y="-0.6" width="2.2" height="2.2"><feGaussianBlur stdDeviation="0.6"/></filter>
                <filter id="lava-b" x="-0.6" y="-0.6" width="2.2" height="2.2"><feGaussianBlur stdDeviation="5"/></filter>
              </defs>
              <ellipse id="lava-halo" cx="64" cy="58" rx="46" ry="50" fill="url(#lava-h)" opacity="0.8" pointer-events="none"/>
              <path d="M53 26.4C50 40 44.4 54 44.4 66C44.4 73 48 78.5 50 83H78C80 78.5 83.6 73 83.6 66C83.6 54 78 40 75 26.4Z" fill="url(#lava-l)"/>
              <g clip-path="url(#lava-c)">
                <g id="lava-glow" fill="oklch(0.8 0.2 60)" filter="url(#lava-b)" opacity="0.35">
                  <circle cx="58" cy="45" r="9"/><circle cx="67" cy="42" r="8"/><circle cx="62" cy="55" r="7.5"/>
                  <circle cx="64.5" cy="61" r="5.4"/><circle cx="66" cy="67" r="8.4"/><circle cx="55.5" cy="75" r="6.4"/>
                </g>
                <g id="lava-blobs" filter="url(#lava-g)" fill="url(#lava-w)">
                  <circle cx="58" cy="45" r="7"/><circle cx="67" cy="42" r="6"/><circle cx="62" cy="55" r="5.5"/>
                  <circle cx="64.5" cy="61" r="3.4"/><circle cx="66" cy="67" r="6.4"/><circle cx="55.5" cy="75" r="4.4"/>
                </g>
                <path d="M40 79.4Q50 77 58 78.8T70 78.2T88 79.4V86H40Z" fill="oklch(0.91 0.19 102)"/>
                <path d="M40 79.4Q50 77 58 78.8T70 78.2T88 79.4V86H40Z" fill="oklch(0.97 0.14 105)" filter="url(#lava-s)" opacity="0.6" transform="translate(0 3)"/>
                <g fill="none" stroke="#fff" stroke-linecap="round" filter="url(#lava-s)">
                  <path d="M58.6 29C56.4 44 55 58 56.2 76" stroke-width="1.5" opacity="0.4"/>
                  <path d="M68.4 29C69.6 42 70.6 52 70 63" stroke-width="0.9" opacity="0.28"/>
                </g>
              </g>
              <path d="M53 26.4C50 40 44.4 54 44.4 66C44.4 73 48 78.5 50 83H78C80 78.5 83.6 73 83.6 66C83.6 54 78 40 75 26.4Z" fill="none" stroke="oklch(0.22 0.1 25)" stroke-width="1.2" opacity="0.8"/>
              <!-- A short cone cap on a thin lip. -->
              <path d="M56.4 12H71.6L75.6 24.4H52.4Z" fill="url(#lava-m)"/>
              <path d="M75.6 24.4H52.4L54.2 18.8H73.8Z" fill="url(#lava-n)" transform="rotate(180 64 21.6)"/>
              <rect x="51.4" y="24.2" width="25.2" height="2.6" rx="1.3" fill="url(#lava-m)"/>
              <!-- A cone base on a flat foot, with a collar under the glass. -->
              <rect x="50.6" y="82.6" width="26.8" height="3" rx="1.5" fill="url(#lava-m)"/>
              <path d="M51.6 85.6H76.4L84.2 111.4H43.8Z" fill="url(#lava-m)"/>
              <path d="M51.6 85.6H76.4L84.2 111.4H43.8Z" fill="url(#lava-n)"/>
              <rect x="42.4" y="111" width="43.2" height="5" rx="2" fill="url(#lava-m)"/>
              <!-- The liquid lights the rim of the cap and the collar. -->
              <path d="M52 26.6H76" stroke="oklch(0.72 0.2 45)" stroke-width="0.8" stroke-linecap="round" opacity="0.8"/>
              <path d="M51 82.8H77" stroke="oklch(0.86 0.17 90)" stroke-width="0.8" stroke-linecap="round" opacity="0.7"/>
              <path d="M43.4 111.2H84.6" stroke="oklch(0.75 0.15 55)" stroke-width="0.6" stroke-linecap="round" opacity="0.6"/>
            `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'lava');
  {
    const blobs = [...$('lava-blobs').children], glow = [...$('lava-glow').children], halo = $('lava-halo');
    const RISE = [[1, -9, 0.6], [-2, 13, -0.8], [2, -10, 0], [1.5, -14, 0.6], [-1, -17, -0.6], [3, -4, 1]];
    let tws = null;
    // Each blob drifts on its own slow clock; its glow follows.
    const bob = () => blobs.flatMap((b, i) => {
      const [dx, dy, dr] = RISE[i], cx = +b.getAttribute('cx'), cy = +b.getAttribute('cy'), r = +b.getAttribute('r');
      const o = { duration: 2 + (i % 3) * 0.45, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true };
      return [gsap.to(b, { attr: { cx: cx + dx, cy: cy + dy, r: r + dr }, ...o }), gsap.to(glow[i], { attr: { cx: cx + dx, cy: cy + dy }, ...o })];
    });
    // The pointer warms the nearest blob.
    const warm = p => blobs.forEach(b => {
      const near = p && Math.hypot(p[0] - b.getAttribute('cx'), p[1] - b.getAttribute('cy')) < 12;
      gsap.to(b, { scale: near ? 1.3 : 1, transformOrigin: '50% 50%', duration: 0.5, overwrite: 'auto' });
    });
    const c = {
      enter(p) { tws ||= bob(); tws.forEach(t => t.play()); gsap.to(halo, { opacity: 1, duration: 0.6, overwrite: 'auto' }); warm(p); },
      move(p) { warm(p); },
      // The wax holds its place when the pointer leaves.
      leave() { tws?.forEach(t => t.pause()); gsap.to(halo, { opacity: 0.8, duration: 0.6, overwrite: 'auto' }); warm(null); },
    };
    toys.lava = { ...c, play() { c.enter(null); return { kill() {} }; }, rest() { c.leave(); } };
  }
  return toys["lava"];
}
