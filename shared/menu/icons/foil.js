// Menu icon: foil. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <path d="M25.63 30L40.67 30.17L61.54 24.19L77.47 24.08L96.89 23.33L111.28 29.5L113.36 40.74L114.98 60.77L112.98 77.07L110.44 95.32L111.27 108.67L94.89 112.73L78.9 107.81L59.98 114.29L42.14 108.82L25.91 111.21L27.7 97.93L23.52 78.19L29.79 61.16L23.1 42.32Z" fill="oklch(0.07 0.01 260)"/>
                <g id="foil-sheet" stroke="oklch(0.22 0.006 250)" stroke-width="0.5" stroke-linejoin="round">
                  <path d="M18.63 23L33.67 23.17L30.96 32.47Z" data-n="-0.83 0.16" fill="oklch(0.51 0 250)"/>
                  <path d="M18.63 23L30.96 32.47L16.1 35.32Z" data-n="0.75 0.31" fill="oklch(0.46 0 250)"/>
                  <path d="M33.67 23.17L54.54 17.19L30.96 32.47Z" data-n="-0.85 0.21" fill="oklch(0.51 0 250)"/>
                  <path d="M54.54 17.19L51.17 38.03L30.96 32.47Z" data-n="0.59 0.52" fill="oklch(0.45 0 250)"/>
                  <path d="M54.54 17.19L70.47 17.08L67.26 35.45Z" data-n="0.62 0.09" fill="oklch(0.47 0 250)"/>
                  <path d="M54.54 17.19L67.26 35.45L51.17 38.03Z" data-n="0.69 0.44" fill="oklch(0.45 0 250)"/>
                  <path d="M70.47 17.08L89.89 16.33L67.26 35.45Z" data-n="0.21 0.7" fill="oklch(0.46 0 250)"/>
                  <path d="M89.89 16.33L90.1 29.78L67.26 35.45Z" data-n="0.05 -0.84" fill="oklch(0.54 0 250)"/>
                  <path d="M89.89 16.33L104.28 22.5L106.36 33.74Z" data-n="0.25 -0.63" fill="oklch(0.51 0 250)"/>
                  <path d="M89.89 16.33L106.36 33.74L90.1 29.78Z" data-n="-0.43 -0.65" fill="oklch(0.77 0.02 85)"/>
                  <path d="M16.1 35.32L30.96 32.47L22.79 54.16Z" data-n="-0.26 -0.14" fill="oklch(0.64 0.01 250)"/>
                  <path d="M30.96 32.47L34.86 56.53L22.79 54.16Z" data-n="0.24 -0.63" fill="oklch(0.52 0 250)"/>
                  <path d="M30.96 32.47L51.17 38.03L34.86 56.53Z" data-n="0.63 -0.02" fill="oklch(0.47 0 250)"/>
                  <path d="M51.17 38.03L57.15 51.8L34.86 56.53Z" data-n="-0.18 0.65" fill="oklch(0.47 0 250)"/>
                  <path d="M51.17 38.03L67.26 35.45L57.15 51.8Z" data-n="0.11 -0.39" fill="oklch(0.55 0.01 250)"/>
                  <path d="M67.26 35.45L75.69 47.9L57.15 51.8Z" data-n="-0.29 -0.47" fill="oklch(0.97 0.04 85)"/>
                  <path d="M67.26 35.45L90.1 29.78L92.73 57.18Z" data-n="0.52 0.11" fill="oklch(0.47 0 250)"/>
                  <path d="M67.26 35.45L92.73 57.18L75.69 47.9Z" data-n="0.24 -0.63" fill="oklch(0.52 0 250)"/>
                  <path d="M90.1 29.78L106.36 33.74L92.73 57.18Z" data-n="0.02 -0.01" fill="oklch(0.5 0 250)"/>
                  <path d="M106.36 33.74L107.98 53.77L92.73 57.18Z" data-n="-0.12 -0.86" fill="oklch(0.56 0.01 250)"/>
                  <path d="M22.79 54.16L34.86 56.53L31.43 72.11Z" data-n="-0.67 -0.08" fill="oklch(0.53 0.01 250)"/>
                  <path d="M22.79 54.16L31.43 72.11L16.52 71.19Z" data-n="-0.2 0.7" fill="oklch(0.47 0 250)"/>
                  <path d="M34.86 56.53L57.15 51.8L57.95 71.84Z" data-n="-0.05 -0.51" fill="oklch(0.69 0.02 250)"/>
                  <path d="M34.86 56.53L57.95 71.84L31.43 72.11Z" data-n="0.21 0.37" fill="oklch(0.47 0 250)"/>
                  <path d="M57.15 51.8L75.69 47.9L69.72 67.35Z" data-n="0.39 -0.53" fill="oklch(0.5 0 250)"/>
                  <path d="M57.15 51.8L69.72 67.35L57.95 71.84Z" data-n="-0.31 -0.19" fill="oklch(0.71 0.02 85)"/>
                  <path d="M75.69 47.9L92.73 57.18L93.6 75.8Z" data-n="0.33 -0.24" fill="oklch(0.49 0 250)"/>
                  <path d="M75.69 47.9L93.6 75.8L69.72 67.35Z" data-n="0.07 0.28" fill="oklch(0.48 0 250)"/>
                  <path d="M92.73 57.18L107.98 53.77L105.98 70.07Z" data-n="0.07 0.82" fill="oklch(0.46 0 250)"/>
                  <path d="M92.73 57.18L105.98 70.07L93.6 75.8Z" data-n="0.37 -0.22" fill="oklch(0.49 0 250)"/>
                  <path d="M16.52 71.19L31.43 72.11L20.7 90.93Z" data-n="0.78 -0.36" fill="oklch(0.48 0 250)"/>
                  <path d="M31.43 72.11L31.3 90.74L20.7 90.93Z" data-n="0.77 0.21" fill="oklch(0.46 0 250)"/>
                  <path d="M31.43 72.11L57.95 71.84L58.26 94.65Z" data-n="0.01 -0.02" fill="oklch(0.5 0 250)"/>
                  <path d="M31.43 72.11L58.26 94.65L31.3 90.74Z" data-n="0.79 -0.28" fill="oklch(0.48 0 250)"/>
                  <path d="M57.95 71.84L69.72 67.35L58.26 94.65Z" data-n="-0.78 0.14" fill="oklch(0.51 0 250)"/>
                  <path d="M69.72 67.35L73.21 86.22L58.26 94.65Z" data-n="-0.7 -0.15" fill="oklch(0.55 0.01 250)"/>
                  <path d="M69.72 67.35L93.6 75.8L85.78 91.77Z" data-n="0.74 -0.11" fill="oklch(0.47 0 250)"/>
                  <path d="M69.72 67.35L85.78 91.77L73.21 86.22Z" data-n="0.03 0.08" fill="oklch(0.49 0 250)"/>
                  <path d="M93.6 75.8L105.98 70.07L103.44 88.32Z" data-n="0.71 -0.51" fill="oklch(0.49 0 250)"/>
                  <path d="M93.6 75.8L103.44 88.32L85.78 91.77Z" data-n="-0.16 -0.74" fill="oklch(0.64 0.01 250)"/>
                  <path d="M20.7 90.93L31.3 90.74L35.14 101.82Z" data-n="0.52 -0.73" fill="oklch(0.51 0 250)"/>
                  <path d="M20.7 90.93L35.14 101.82L18.91 104.21Z" data-n="0.49 0.02" fill="oklch(0.48 0 250)"/>
                  <path d="M31.3 90.74L58.26 94.65L35.14 101.82Z" data-n="0.23 0.59" fill="oklch(0.46 0 250)"/>
                  <path d="M58.26 94.65L52.98 107.29L35.14 101.82Z" data-n="-0.28 -0.68" fill="oklch(0.75 0.02 85)"/>
                  <path d="M58.26 94.65L73.21 86.22L71.9 100.81Z" data-n="0.75 0.19" fill="oklch(0.46 0 250)"/>
                  <path d="M58.26 94.65L71.9 100.81L52.98 107.29Z" data-n="-0.06 -0.02" fill="oklch(0.51 0.01 250)"/>
                  <path d="M73.21 86.22L85.78 91.77L71.9 100.81Z" data-n="-0.08 0.55" fill="oklch(0.47 0 250)"/>
                  <path d="M85.78 91.77L87.89 105.73L71.9 100.81Z" data-n="-0.53 0.02" fill="oklch(0.52 0.01 250)"/>
                  <path d="M85.78 91.77L103.44 88.32L87.89 105.73Z" data-n="-0.28 0.22" fill="oklch(0.49 0 250)"/>
                  <path d="M103.44 88.32L104.27 101.67L87.89 105.73Z" data-n="-0.13 0.37" fill="oklch(0.48 0 250)"/>
                </g>
                <path d="M18.63 23L33.67 23.17L54.54 17.19L70.47 17.08L89.89 16.33L104.28 22.5L106.36 33.74L107.98 53.77L105.98 70.07L103.44 88.32L104.27 101.67L87.89 105.73L71.9 100.81L52.98 107.29L35.14 101.82L18.91 104.21L20.7 90.93L16.52 71.19L22.79 54.16L16.1 35.32Z" fill="none" stroke="url(#rim)" stroke-width="1.4" stroke-linejoin="round"/>
              `;

export function draw(svg) {
  const { gsap, $, $$, toys } = context(svg, 'foil');
  // The light turns once round; each facet flashes as it faces the light.
  const fFacets = [...$$('#foil-sheet path')].map(p => ({ p, n: p.dataset.n.split(' ').map(Number) }));
  const F_REST = -2.2, fSt = { phi: F_REST };
  const fShade = () => fFacets.forEach(({ p, n }) => {
    const lx = Math.cos(fSt.phi) * 0.55, ly = Math.sin(fSt.phi) * 0.55;
    const spec = Math.exp(-((n[0] - lx) ** 2 + (n[1] - ly) ** 2) / 0.08);
    const b = Math.min(1, Math.max(0, 0.18 + 0.32 * (0.5 - 0.22 * (n[0] * 0.6 + n[1] * 0.8)) + 0.62 * spec));
    p.setAttribute('fill', `oklch(${(0.24 + 0.74 * b).toFixed(2)} ${(0.004 + 0.035 * spec).toFixed(2)} ${spec > 0.4 ? 85 : 250})`);
  });
  toys.foil = {
    play: () => gsap.fromTo(fSt, { phi: F_REST }, { phi: F_REST + Math.PI * 2, duration: 2.6, ease: 'none', repeat: -1, onUpdate: fShade }),
    rest() { gsap.to(fSt, { phi: F_REST + Math.PI * 2 * Math.round((fSt.phi - F_REST) / (Math.PI * 2)), duration: 0.5, ease: 'power2.out', onUpdate: fShade, overwrite: true }); },
  };
  return toys["foil"];
}
