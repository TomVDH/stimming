// Menu icon: eclipse. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"1.16 -4.84 125.67 125.67"};

export const markup = `<defs><linearGradient id="eclipse-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="eclipse-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="eclipse-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="eclipse-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.6"></feGaussianBlur></filter><filter id="eclipse-c" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"></feGaussianBlur></filter>
          <linearGradient id="eclipse-moon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.3 0.025 265); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.1 0.015 265); stop-opacity: 1"></stop></linearGradient><linearGradient id="eclipse-salt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.04 262); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.34 0.05 266); stop-opacity: 1"></stop></linearGradient><linearGradient id="eclipse-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.34 0.06 35); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.17 0.035 300); stop-opacity: 1"></stop></linearGradient><radialGradient id="eclipse-cor" gradientUnits="userSpaceOnUse" cx="64" cy="46" r="45.6"><stop offset="0.38" style="stop-color: oklch(0.97 0.012 250); stop-opacity: 0.95"></stop><stop offset="0.6" style="stop-color: oklch(0.85 0.03 245); stop-opacity: 0.55"></stop><stop offset="1" style="stop-color: oklch(0.7 0.05 250); stop-opacity: 0"></stop></radialGradient>
          <linearGradient id="eclipse-glow" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.78 0.15 55); stop-opacity: 0"></stop><stop offset="0.5" style="stop-color: oklch(0.78 0.15 55); stop-opacity: 0.85"></stop><stop offset="1" style="stop-color: oklch(0.78 0.15 55); stop-opacity: 0"></stop></linearGradient></defs>
        <ellipse cx="64" cy="112" rx="52" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#eclipse-b)"></ellipse>
        
        <path class="cor" d="M92.19 46L91.91 44.78L91.78 43.57L91.84 42.33L92.2 41.03L93.09 39.55L94.95 37.71L97.34 35.49L93.38 35.3L91.06 34.79L89.58 34.07L88.52 33.23L87.68 32.33L86.92 31.4L86.19 30.46L85.45 29.54L84.69 28.64L83.9 27.76L83.08 26.92L82.23 26.1L81.34 25.33L80.43 24.59L79.48 23.9L78.5 23.24L77.49 22.63L76.47 22.05L75.42 21.52L74.35 21.01L73.28 20.52L72.2 20L71.13 19.4L70.08 18.57L69.07 17.24L67.95 16.03L66.49 17.5L65.21 18.23L64 18.61L62.81 18.84L61.64 19.02L60.47 19.19L59.31 19.39L58.15 19.63L57.01 19.9L55.87 20.21L54.74 20.54L53.6 20.9L52.46 21.25L51.28 21.57L50.02 21.78L48.57 21.79L46.78 21.41L44.34 20.37L40.65 18.18L41.84 21.82L42.44 24.44L42.42 26.23L42.01 27.54L41.32 28.6L40.41 29.49L39.28 30.25L37.87 30.91L36.06 31.46L33.69 31.86L30.48 32.12L26.05 32.19L23.83 33.34L27.81 36.3L30.56 38.59L32.47 40.44L33.79 42.02L34.71 43.44L35.37 44.75L35.86 46L36.24 47.21L36.57 48.4L36.87 49.57L37.17 50.73L37.48 51.88L37.81 53.02L38.18 54.14L38.59 55.25L39.03 56.34L39.52 57.41L40.05 58.47L40.62 59.5L41.24 60.5L41.89 61.48L42.59 62.43L43.33 63.34L44.11 64.23L44.92 65.08L45.77 65.89L46.66 66.67L47.57 67.41L48.52 68.1L49.5 68.76L50.51 69.37L51.54 69.94L52.59 70.48L53.65 70.98L54.73 71.47L55.8 72L56.86 72.65L57.87 73.64L58.81 75.43L60.05 76.01L61.52 74.38L62.79 73.65L64 73.3L65.18 73.1L66.36 72.94L67.53 72.78L68.69 72.59L69.84 72.35L70.98 72.07L72.11 71.74L73.23 71.36L74.33 70.93L75.41 70.46L76.47 69.95L77.5 69.39L78.52 68.79L79.51 68.15L80.48 67.48L81.43 66.77L82.36 66.04L83.29 65.29L84.22 64.52L85.17 63.76L86.17 63.01L87.26 62.29L88.52 61.62L90.04 61.03L91.97 60.56L94.55 60.24L98.1 60.12L103.13 60.24L105.64 59.13L100.98 55.91L97.82 53.5L95.69 51.59L94.25 49.98L93.28 48.56L92.63 47.25Z" fill="url(#eclipse-cor)"></path>
        <circle cx="64" cy="46" r="21.28" fill="none" stroke="oklch(0.97 0.012 250)" stroke-width="3.04" opacity="0.55" filter="url(#eclipse-c)"></circle>
        <path d="M45 46A19 19 0 1 0 83 46A19 19 0 1 0 45 46Z" fill="url(#eclipse-moon)"></path><path d="M45 46A19 19 0 1 0 83 46A19 19 0 1 0 45 46Z" fill="url(#eclipse-lit)"></path><path d="M45 46A19 19 0 1 0 83 46A19 19 0 1 0 45 46Z" fill="none" stroke="url(#eclipse-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <circle cx="64" cy="46" r="19" fill="none" stroke="oklch(0.97 0.012 250)" stroke-width="1.6" opacity="0.9"></circle>
        <circle class="halo" cx="78.2" cy="31.8" r="9.5" fill="#fff" opacity="0.35" filter="url(#eclipse-g)"></circle>
        <circle cx="78.2" cy="31.8" r="6.84" fill="#fff" opacity="0.7" filter="url(#eclipse-c)"></circle>
        <path class="spikes" d="M77.67 30.83L80.7 30.43L78.73 32.77L75.7 33.17ZM77.23 32.33L77.38 30.3L79.17 31.27L79.02 33.3ZM78.73 32.77L75.7 33.16L77.67 30.83L80.7 30.44ZM79.17 31.27L79.02 33.3L77.23 32.33L77.38 30.3Z" fill="#fff" opacity="0.2"></path>
        <circle class="bead" cx="78.2" cy="31.8" r="3.6" fill="#fff"></circle>
        <ellipse class="rimglow" cx="64" cy="93" rx="52" ry="6" fill="url(#eclipse-glow)" opacity="0.6" filter="url(#eclipse-g)"></ellipse>
        <path d="M10 100A54 12 0 1 0 118 100A54 12 0 1 0 10 100Z" fill="url(#eclipse-salt)"></path><path d="M10 100A54 12 0 1 0 118 100A54 12 0 1 0 10 100Z" fill="url(#eclipse-lit)"></path><path d="M10 100A54 12 0 1 0 118 100A54 12 0 1 0 10 100Z" fill="none" stroke="url(#eclipse-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M18 99Q64 92 110 99" fill="none" stroke="oklch(0.78 0.15 55)" stroke-width="2" opacity="0.5" filter="url(#eclipse-c)"></path>
        <path d="M14 99L20 92L23 84L42 84L44 89L50 93L58 96L60 99Z" fill="url(#eclipse-rock)"></path><path d="M14 99L20 92L23 84L42 84L44 89L50 93L58 96L60 99Z" fill="url(#eclipse-lit)"></path><path d="M14 99L20 92L23 84L42 84L44 89L50 93L58 96L60 99Z" fill="none" stroke="url(#eclipse-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M78 96L84 93L86 89L100 89L102 93L110 97Z" fill="url(#eclipse-rock)"></path><path d="M78 96L84 93L86 89L100 89L102 93L110 97Z" fill="url(#eclipse-lit)"></path><path d="M78 96L84 93L86 89L100 89L102 93L110 97Z" fill="none" stroke="url(#eclipse-rim)" stroke-width="2" stroke-linejoin="round"></path>`;

export function draw(svg) {
  const { gsap, d, ring, $, toys } = context(svg, 'eclipse');
  // Desert eclipse: the sun in totality over a salt pan with two mesas (icon spike eclipse-1, A).
  // Play brings the diamond ring: the bead flares, spikes grow, the streamers reach out. Rest settles it.
  {
    const svg = $('eclipse').querySelector('svg');
    const q = c => svg.querySelector(c);
    const cor = q('.cor'), bead = q('.bead'), sp = q('.spikes'), halo = q('.halo'), glow = q('.rimglow');
    const S = { cx: 64, cy: 46, R: 19, bx: +bead.getAttribute('cx'), by: +bead.getAttribute('cy'), b: +bead.getAttribute('r') };
    const r2 = n => +n.toFixed(2);
    const poly = pts => 'M' + pts.map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';
    // Four thin spikes round the bead.
    const spikes = L => [0.5, 2.07, 3.64, 5.21].map((a, i) => {
      const l = L * (i % 2 ? 0.6 : 1), c = Math.cos(a), s = Math.sin(a), w = 1.1, x = S.bx, y = S.by;
      return poly([[x - s * w, y - c * w], [x + c * l, y - s * l], [x + s * w, y + c * w], [x - c * l, y + s * l]]);
    }).join('');
    const st = { live: false, k: 0, last: 0 };
    let ticking = false;
    const paint = time => {
      const w = Math.sin(time * 9) * 0.5 + 0.5, k = st.k;
      // The streamers reach out from the sun's centre.
      cor.setAttribute('transform', `translate(${S.cx} ${S.cy}) scale(${r2(1 + 0.12 * k)}) translate(${-S.cx} ${-S.cy})`);
      bead.setAttribute('r', r2(S.b * (1 + 0.6 * k + 0.12 * k * w)));
      sp.setAttribute('d', spikes(S.R * (0.15 + 0.95 * k + 0.08 * k * w)));
      sp.setAttribute('opacity', r2(0.2 + 0.8 * k));
      halo.setAttribute('opacity', r2(0.35 + 0.6 * k));
      glow.setAttribute('opacity', r2(0.6 + 0.4 * k));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k = st.live ? Math.min(1, st.k + dt * 2.6) : Math.max(0, st.k - dt * 1.5);
      paint(time);
      // The clock stops once the ring has faded.
      if (!st.live && st.k <= 0) { st.last = 0; gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.eclipse = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["eclipse"];
}
