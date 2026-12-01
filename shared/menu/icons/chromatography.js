// Menu icon: chromatography. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-3.49 -2.49 134.98 134.98"};

export const markup = `<defs><linearGradient id="chromatography-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="chromatography-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="chromatography-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="chromatography-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="0.9"></feGaussianBlur></filter><linearGradient id="chromatography-paper" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.99 0.004 95); stop-opacity: 1"></stop><stop offset="0.6" style="stop-color: oklch(0.94 0.008 90); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.82 0.012 250); stop-opacity: 1"></stop></linearGradient><radialGradient id="chromatography-bead" cx="0.62" cy="0.66" r="0.6"><stop offset="0" style="stop-color: oklch(0.98 0.02 300); stop-opacity: 0.55"></stop><stop offset="0.7" style="stop-color: oklch(0.85 0.05 300); stop-opacity: 0.3"></stop><stop offset="1" style="stop-color: oklch(0.4 0.1 300); stop-opacity: 0.6"></stop></radialGradient><clipPath id="chromatography-clip"><ellipse cx="64" cy="62" rx="56" ry="44.800000000000004"></ellipse></clipPath></defs>
        <ellipse cx="67" cy="70.5" rx="56" ry="44.800000000000004" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#chromatography-b)"></ellipse>
        <ellipse cx="64" cy="64.5" rx="56" ry="44.800000000000004" fill="oklch(0.7 0.012 250)"></ellipse>
        <ellipse cx="64" cy="62" rx="56" ry="44.800000000000004" fill="url(#chromatography-paper)"></ellipse>
        <g clip-path="url(#chromatography-clip)"><g class="r0" style="transform-origin: 62px 61px"><path d="M103.88 61L103.86 65.41L100.95 69.35L98.74 73.18L96.26 76.82L92.59 79.78L88.69 82.35L87.39 87.47L83.17 90.33L77.8 91.51L71.87 90.45L67.22 92.74L62 91.64L56.87 92.17L51.69 91.79L45.26 93.34L41.77 89.03L38.22 85.79L35.28 82.38L30.07 80.6L28.45 76.5L24.36 73.47L21.33 69.72L20.31 65.39L23.88 61L24.54 57.05L23.68 52.78L24.83 48.68L26.98 44.82L29.12 40.81L32.12 37.1L38.69 36.69L43.17 34.91L47.18 32.39L51.16 28.64L56.78 29.29L62 27.64L67.31 28.72L72.39 29.98L75.87 34.21L81.77 33.61L86.92 35.02L91.84 37.12L93.54 41.64L97.73 44.5L98.27 48.98L98.6 53.15L99.62 57.04Z" fill="oklch(0.9 0.17 100)" filter="url(#chromatography-s)"></path></g><g class="r1" style="transform-origin: 62px 61px"><path d="M94.93 61L93.52 64.32L93.36 67.72L89.29 70.04L88.88 73.41L87.99 76.96L86.32 80.46L81.47 81.29L77.94 83.08L74.09 84.35L69.99 84.84L65.98 85.17L62 87.22L57.5 88.37L53.61 86.06L50.03 84.11L46.53 82.44L42.64 81.18L40.51 78.19L35.87 77.04L32.78 74.5L30.82 71.33L32.99 67.22L30.97 64.27L30.93 61L30.07 57.64L31.54 54.47L30.16 50.45L33.45 47.81L37.22 45.79L41.06 44.25L42.51 40.67L45.94 38.74L49.6 37.05L53.42 35.38L57.62 34.41L62 36.02L65.85 37.61L70.17 36.6L74.53 36.81L78.53 38.1L81.6 40.56L85.77 41.98L86.64 45.87L88.21 48.9L89.95 51.74L94.81 53.97L94.43 57.58Z" fill="oklch(0.72 0.13 222)" filter="url(#chromatography-s)"></path></g><g class="r2" style="transform-origin: 62px 61px"><path d="M86.02 61L83.84 63.3L84.58 65.84L84.73 68.53L84.1 71.21L80.86 72.58L79.44 74.95L76.28 75.89L73.58 77.04L70.55 77.52L68.55 80.56L65.28 80.92L62 80.78L58.97 79.42L55.75 79.66L53.25 77.89L50.43 77.03L47.2 76.44L43.66 75.67L42.55 72.94L41.91 70.28L40.34 68.18L39.32 65.86L38.8 63.44L38.02 61L36.25 58.29L38.21 55.9L40.39 53.84L42.53 52.01L42.78 49.2L45.5 47.8L47.06 45.43L49.58 43.79L52.18 42.04L56.13 43.46L59.01 42.85L62 42.38L65.23 41.35L68.17 42.57L71.62 42.42L74.43 43.77L76.42 45.97L77.6 48.52L80.63 49.56L83.48 51.08L84.68 53.48L85.68 55.92L86.39 58.43Z" fill="oklch(0.66 0.22 352)" filter="url(#chromatography-s)"></path></g><g class="r3" style="transform-origin: 62px 61px"><path d="M77.32 61L78.6 62.75L77.77 64.38L77.09 66L76.2 67.56L74.64 68.76L72.56 69.45L71.28 70.67L70.36 72.59L68.38 73.32L66.23 73.62L64.07 73.58L62 73.97L60.05 72.83L57.99 72.96L55.8 72.97L53.3 73.06L52.3 71.11L50.68 70.06L49.69 68.56L48.31 67.32L48.16 65.59L46.02 64.42L45.19 62.77L45.32 61L46.87 59.41L46.86 57.75L47.53 56.2L48.49 54.76L49.25 53.18L49.94 51.35L51.8 50.36L54.36 50.42L56.13 49.67L57.94 48.89L59.89 48.2L62 48.37L64.23 47.45L66.28 48.23L68.05 49.32L69.3 50.89L71.78 50.8L73.31 51.95L75.08 52.97L76.02 54.52L77.72 55.79L76.93 57.8L76.92 59.43Z" fill="oklch(0.48 0.19 300)" filter="url(#chromatography-s)"></path></g><g class="rc" style="transform-origin: 62px 61px"><path d="M69.39 61L69.98 61.84L70.06 62.73L69.54 63.5L69.06 64.26L68.44 64.95L67.53 65.42L66.47 65.66L66.01 66.55L65.19 67.17L64.18 67.52L63.02 67.22L62 67.53L60.99 67.11L60.01 66.94L59.07 66.66L57.69 66.98L56.95 66.27L56.28 65.57L55.91 64.74L55.06 64.21L54.99 63.32L54.4 62.63L53.77 61.87L53.39 61L54.12 60.17L54.61 59.42L54.76 58.6L55.2 57.86L55.75 57.16L56.21 56.37L56.73 55.51L58.01 55.47L59.07 55.34L60.04 55.15L60.94 54.53L62 54.73L63.08 54.42L64.15 54.58L65.19 54.83L65.69 55.89L66.69 56.11L67.6 56.52L68.6 56.95L68.92 57.81L69.78 58.42L69.85 59.32L69.63 60.2Z" fill="oklch(0.97 0.01 300)" filter="url(#chromatography-s)"></path></g></g>
        <ellipse cx="64" cy="62" rx="56" ry="44.800000000000004" fill="url(#chromatography-lit)"></ellipse>
        <ellipse cx="64" cy="62" rx="56" ry="44.800000000000004" fill="none" stroke="url(#chromatography-rim)" stroke-width="2"></ellipse>
        <g class="bd"><ellipse cx="62" cy="63.45" rx="7.35" ry="5.04" fill="oklch(0.35 0.08 300)" opacity="0.35" filter="url(#chromatography-s)"></ellipse>
      <ellipse cx="62" cy="61" rx="7" ry="5.6" fill="url(#chromatography-bead)"></ellipse>
      <ellipse cx="62" cy="61" rx="7" ry="5.6" fill="none" stroke="url(#chromatography-rim)" stroke-width="2"></ellipse>
      <rect class="gl" x="58.15" y="57.53" width="3.5" height="2.13" rx="1.2" fill="#fff" opacity="0.95"></rect></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'chromatography');
  // Chromatography: a filter paper with one chromatogram and a bead (icon spike chromatography-1, A).
  // Play wets the paper: the rings creep outward in turn, the bead glints. Rest lets them settle back.
  {
    const svg = $('chromatography').querySelector('svg');
    const rings = [0, 1, 2, 3, 'c'].map(i => svg.querySelector(`.r${i}`));
    const bead = svg.querySelector('.bd'), gl = svg.querySelector('.gl');
    const r2 = n => +n.toFixed(2);
    const st = { live: false, k: 0, last: 0 };
    let ticking = false;
    const paint = time => {
      const k = st.k;
      // Faster dyes travel further: the outer rings grow most.
      rings.forEach((g, i) => { g.style.transform = `scale(${r2(1 + k * (0.1 - i * 0.02) * (0.85 + 0.15 * Math.sin(time * 2.2 - i * 0.8)))})`; });
      bead.setAttribute('opacity', r2(1 - 0.25 * k));
      gl.setAttribute('opacity', r2(0.95 - 0.35 * k * (0.5 + 0.5 * Math.sin(time * 5))));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k = st.live ? Math.min(1, st.k + dt * 1.6) : Math.max(0, st.k - dt * 1.1);
      paint(time);
      // The clock stops once the rings rest.
      if (!st.live && st.k <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.chromatography = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["chromatography"];
}
