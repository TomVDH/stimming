// Menu icon: launch. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                  <!-- Strata (spike 34 C): the dawn as flat bands, squeezed again in the water; one hairline climbs through them. -->
                  <defs>
                    <linearGradient id="launch-warm-g" x1="0" y1="14" x2="0" y2="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.7 0.14 40)" stop-opacity="0"/><stop offset="1" stop-color="oklch(0.92 0.13 80)" stop-opacity="0.9"/></linearGradient>
                    <filter id="launch-glow" x="-0.8" y="-0.8" width="2.6" height="2.6"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                    <filter id="launch-grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.7 0.7 0.7 0 -0.72"/></filter>
                    <clipPath id="launch-clip"><rect x="14" y="14" width="94" height="94"/></clipPath>
                  </defs>
                  <rect x="20" y="20" width="94" height="94" fill="oklch(0.07 0.01 265)"/>
                  <rect x="14" y="14" width="94" height="94" fill="oklch(0.09 0.02 270)"/>
                  <g clip-path="url(#launch-clip)">
                    <rect x="14" y="14" width="94" height="26.3" fill="oklch(0.105 0.035 266)"/><rect x="14" y="40" width="94" height="16.3" fill="oklch(0.165 0.06 280)"/><rect x="14" y="56" width="94" height="11.3" fill="oklch(0.26 0.1 310)"/><rect x="14" y="67" width="94" height="8.3" fill="oklch(0.42 0.14 350)"/><rect x="14" y="75" width="94" height="6.3" fill="oklch(0.62 0.17 28)"/><rect x="14" y="81" width="94" height="4.3" fill="oklch(0.8 0.15 65)"/><rect x="14" y="85" width="94" height="1.3" fill="oklch(0.97 0.06 95)"/>
                    <rect id="launch-warm" x="14" y="14" width="94" height="72" fill="url(#launch-warm-g)" opacity="0.31"/>
                    <rect x="14" y="86" width="94" height="0.7" fill="oklch(0.97 0.06 95)"/><rect x="14" y="86.4" width="94" height="1.9" fill="oklch(0.8 0.15 65)"/><rect x="14" y="88" width="94" height="2.7" fill="oklch(0.62 0.17 28)"/><rect x="14" y="90.4" width="94" height="3.5" fill="oklch(0.42 0.14 350)"/><rect x="14" y="93.6" width="94" height="4.7" fill="oklch(0.26 0.1 310)"/><rect x="14" y="98" width="94" height="6.7" fill="oklch(0.165 0.06 280)"/><rect x="14" y="104.4" width="94" height="10.7" fill="oklch(0.105 0.035 266)"/>
                    <rect x="14" y="86.6" width="94" height="22" fill="oklch(0.05 0.02 275)" opacity="0.62"/>
                    <line id="launch-mirror" x1="62" x2="62" y1="87" y2="103.97" stroke="oklch(0.95 0.08 90)" stroke-width="1.1" stroke-dasharray="1.6 1.4" opacity="0.45"/>
                    <line id="launch-line" x1="62" x2="62" y1="86" y2="37.86" stroke="oklch(0.99 0.03 95)" stroke-width="1.1"/>
                    <circle id="launch-dot" cx="62" cy="37.86" r="2.2" fill="oklch(0.99 0.03 95)" filter="url(#launch-glow)"/>
                    <path fill="oklch(0.055 0.015 280)" d="M18.5 110L18.71 103.8L19.1 97.6L19.67 91.4L20.42 85.2L21.35 79L22.46 72.8L23.75 66.6L25.22 60.4L26.87 54.2L28.7 48L29.3 48L27.71 54.2L26.3 60.4L25.07 66.6L24.02 72.8L23.15 79L22.46 85.2L21.95 91.4L21.62 97.6L21.47 103.8L21.5 110ZM28.02 48.89L27.95 47.17L28.26 45.88L28.72 44.75L29.33 43.78L30.07 42.97L30.96 42.3L31.98 41.79L33.14 41.44L34.46 41.25L36.16 41.49L36.16 41.49L36.23 43.2L35.92 44.5L35.46 45.62L34.85 46.59L34.11 47.41L33.23 48.07L32.21 48.58L31.04 48.94L29.72 49.12L28.02 48.89ZM27.7 110L27.87 105.6L28.19 101.2L28.64 96.8L29.24 92.4L29.97 88L30.84 83.6L31.86 79.2L33.01 74.8L34.31 70.4L35.74 66L36.26 66L35.03 70.4L33.95 74.8L33 79.2L32.2 83.6L31.53 88L31 92.4L30.62 96.8L30.37 101.2L30.27 105.6L30.3 110ZM35.18 66.71L35.12 65.25L35.37 64.17L35.76 63.24L36.27 62.45L36.89 61.8L37.63 61.28L38.48 60.89L39.46 60.64L40.56 60.54L41.99 60.82L41.99 60.82L42.06 62.27L41.8 63.35L41.42 64.28L40.91 65.07L40.29 65.73L39.55 66.25L38.69 66.64L37.72 66.89L36.61 66.98L35.18 66.71ZM36.8 110L36.95 107L37.19 104L37.54 101L37.98 98L38.53 95L39.18 92L39.92 89L40.77 86L41.71 83L42.76 80L43.24 80L42.39 83L41.63 86L40.98 89L40.42 92L39.97 95L39.62 98L39.36 101L39.21 104L39.15 107L39.2 110ZM42.27 80.62L42.23 79.33L42.47 78.37L42.83 77.56L43.29 76.86L43.85 76.28L44.51 75.83L45.28 75.5L46.14 75.29L47.13 75.21L48.39 75.47L48.39 75.47L48.43 76.76L48.18 77.71L47.83 78.53L47.37 79.23L46.81 79.8L46.14 80.26L45.38 80.59L44.51 80.8L43.53 80.88L42.27 80.62ZM86.7 110L86.87 106.2L87.19 102.4L87.64 98.6L88.24 94.8L88.97 91L89.84 87.2L90.86 83.4L92.01 79.6L93.31 75.8L94.74 72L95.26 72L94.03 75.8L92.95 79.6L92 83.4L91.2 87.2L90.53 91L90 94.8L89.62 98.6L89.37 102.4L89.27 106.2L89.3 110ZM94.15 72.67L94.15 71.21L94.46 70.15L94.88 69.24L95.42 68.47L96.08 67.84L96.84 67.35L97.71 67.01L98.7 66.8L99.8 66.76L101.22 67.1L101.22 67.1L101.22 68.55L100.92 69.62L100.49 70.53L99.95 71.3L99.3 71.92L98.53 72.41L97.66 72.76L96.68 72.96L95.57 73.01L94.15 72.67ZM96.5 110L96.71 104.6L97.1 99.2L97.67 93.8L98.42 88.4L99.35 83L100.46 77.6L101.75 72.2L103.22 66.8L104.87 61.4L106.7 56L107.3 56L105.71 61.4L104.3 66.8L103.07 72.2L102.02 77.6L101.15 83L100.46 88.4L99.95 93.8L99.62 99.2L99.47 104.6L99.5 110ZM106.08 56.77L106.03 55.15L106.33 53.95L106.77 52.93L107.34 52.06L108.04 51.33L108.87 50.77L109.83 50.35L110.92 50.09L112.15 50.01L113.74 50.34L113.74 50.34L113.79 51.96L113.49 53.15L113.05 54.18L112.48 55.05L111.77 55.77L110.94 56.34L109.99 56.76L108.9 57.02L107.67 57.1L106.08 56.77Z"/>
                    <rect x="14" y="14" width="94" height="94" filter="url(#launch-grain)" opacity="0.16"/>
                  </g>
                `;

export function draw(svg) {
  const { gsap, d, $, toys, loop } = context(svg, 'launch');
  // Strata: the dawn as flat bands; one hairline climbs through them.
  // Hover climbs and warms the bands. Pointer y sets the climb.
  {
    const line = $('launch-line'), dot = $('launch-dot'), mirror = $('launch-mirror'), warm = $('launch-warm');
    const f = n => +n.toFixed(2), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const HZ = 86, REST = 0.74, st = { u: REST };
    const draw = () => {
      const y = f(HZ - 3 + (22 - (HZ - 3)) * st.u);
      line.setAttribute('y2', y); dot.setAttribute('cy', y);
      mirror.setAttribute('y2', f(HZ + 1 + (HZ - y) * 0.36));
      warm.setAttribute('opacity', f(st.u * 0.42));
    };
    draw();
    const to = (u, d = 0.3, ease = 'power2.out') => gsap.to(st, { u, duration: d, ease, overwrite: 'auto', onUpdate: draw });
    const aim = p => to(clamp((HZ - p[1]) / 62, 0, 1));
    let loop = null;
    const climb = () => { loop = gsap.timeline({ repeat: -1, repeatDelay: 0.6 }).fromTo(st, { u: 0 }, { u: 1, duration: 2, ease: 'power2.in', onUpdate: draw }); };
    toys.launch = {
      enter(p) { if (p) aim(p); else if (!loop) climb(); },
      move(p) { if (p && !loop) aim(p); },
      leave() { loop?.kill(); loop = null; to(REST, 0.8, 'power3.out'); },
      play() { if (!loop) climb(); return { kill() {} }; },
      rest() { toys.launch.leave(); },
    };
  }
  return toys["launch"];
}
