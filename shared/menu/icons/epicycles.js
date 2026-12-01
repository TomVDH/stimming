// Menu icon: epicycles. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"3.49 3.49 121.02 121.02"};

export const markup = `<defs><linearGradient id="epicycles-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="epicycles-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="epicycles-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter><filter id="epicycles-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2"></feGaussianBlur></filter><filter id="epicycles-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter>
          <linearGradient id="epicycles-steel" x1="0.1" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.03 245); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.6 0.05 252); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.4 0.055 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="epicycles-gold" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" style="stop-color: oklch(0.93 0.11 85); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.82 0.16 70); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.68 0.17 50); stop-opacity: 1"></stop></linearGradient><radialGradient id="epicycles-pen" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.92 0.1 80); stop-opacity: 0.95"></stop><stop offset="1" style="stop-color: oklch(0.75 0.17 60); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse cx="64" cy="62" rx="40" ry="34" fill="oklch(0.55 0.13 60)" opacity="0.22" filter="url(#epicycles-h)"></ellipse>
        <g class="ring" fill-rule="evenodd" transform="translate(64 62)"><path d="M-41.33 0A41.33 41.33 0 1 0 41.33 0A41.33 41.33 0 1 0 -41.33 0ZM-34.93 0A34.93 34.93 0 1 1 34.93 0A34.93 34.93 0 1 1 -34.93 0Z" fill="url(#epicycles-steel)"></path><path d="M-41.33 0A41.33 41.33 0 1 0 41.33 0A41.33 41.33 0 1 0 -41.33 0ZM-34.93 0A34.93 34.93 0 1 1 34.93 0A34.93 34.93 0 1 1 -34.93 0Z" fill="url(#epicycles-lit)"></path><path d="M-41.33 0A41.33 41.33 0 1 0 41.33 0A41.33 41.33 0 1 0 -41.33 0ZM-34.93 0A34.93 34.93 0 1 1 34.93 0A34.93 34.93 0 1 1 -34.93 0Z" fill="none" stroke="url(#epicycles-rim)" stroke-width="2" stroke-linejoin="round"></path></g><path class="trail" d="M101.84 27.68L103.41 28.61L104.87 29.75L106.21 31.1L107.42 32.63L108.48 34.35L109.38 36.24L110.11 38.3L110.67 40.51L111.05 42.85L111.25 45.31L111.26 47.87L111.08 50.53L110.73 53.25L110.19 56.02L109.48 58.82L108.6 61.64L107.57 64.46L106.38 67.26L105.06 70.02L103.61 72.73L102.05 75.37L100.4 77.94L98.66 80.42L96.86 82.79L95.01 85.06L93.12 87.2L91.22 89.23L89.32 91.13L87.43 92.9L85.56 94.53L83.74 96.04L81.97 97.41L80.26 98.66L78.63 99.78L77.08 100.78L75.62 101.67L74.25 102.46L72.98 103.14L71.81 103.73L70.73 104.24L69.75 104.67L68.87 105.03L68.07 105.33L67.35 105.58L66.71 105.78L66.13 105.93L65.61 106.05L65.13 106.14L64.68 106.19L64.25 106.22L63.83 106.22L63.41 106.2L62.97 106.15L62.5 106.07L61.98 105.96L61.42 105.81L60.79 105.62L60.09 105.39L59.31 105.1L58.44 104.75L57.48 104.34L56.43 103.85L55.28 103.27L54.03 102.61L52.68 101.85L51.24 100.98L49.7 100L48.09 98.9L46.4 97.68L44.64 96.34L42.83 94.86L40.97 93.25L39.09 91.51L37.18 89.64L35.28 87.64L33.39 85.52L31.53 83.28L29.72 80.93L27.97 78.47L26.29 75.92L24.71 73.29L23.24 70.6L21.89 67.85L20.67 65.05L19.6 62.24L18.69 59.42L17.94 56.61L17.37 53.83L16.98 51.1L16.76 48.43L16.74 45.85L16.89 43.36L17.24 40.99L17.76 38.75L18.45 36.66L19.32 34.74L20.34 32.98L21.52 31.4L22.83 30.02L24.27 28.84L25.82 27.86L27.47 27.09L29.2 26.52L31 26.16L32.84 26L34.73 26.04L36.63 26.27L38.53 26.69L40.42 27.27L42.29 28L44.12 28.88L45.89 29.88L47.6 30.99L49.24 32.2L50.8 33.47L52.27 34.79L53.64 36.14L54.92 37.51L56.1 38.86L57.19 40.19L58.17 41.47L59.07 42.68L59.87 43.81L60.59 44.84L61.24 45.75L61.82 46.54L62.35 47.19L62.83 47.7L63.28 48.05L63.71 48.24L64.13 48.27L64.55 48.14L64.99 47.84L65.46 47.4L65.97 46.8L66.53 46.06L67.16 45.19L67.85 44.21L68.62 43.11L69.48 41.93L70.44 40.67L71.48 39.36L72.63 38.02L73.87 36.65L75.21 35.29L76.65 33.96L78.17 32.66L79.78 31.43L81.46 30.28L83.22 29.24L85.02 28.31L86.88 27.52L88.76 26.88L90.66 26.41L92.57 26.11L94.46 26L96.32 26.08L98.14 26.36L99.9 26.85L101.58 27.55" fill="none" stroke="oklch(0.75 0.17 60)" stroke-width="7" stroke-linejoin="round" opacity="0.55" filter="url(#epicycles-g)"></path>
        <path class="trail" d="M101.84 27.68L103.41 28.61L104.87 29.75L106.21 31.1L107.42 32.63L108.48 34.35L109.38 36.24L110.11 38.3L110.67 40.51L111.05 42.85L111.25 45.31L111.26 47.87L111.08 50.53L110.73 53.25L110.19 56.02L109.48 58.82L108.6 61.64L107.57 64.46L106.38 67.26L105.06 70.02L103.61 72.73L102.05 75.37L100.4 77.94L98.66 80.42L96.86 82.79L95.01 85.06L93.12 87.2L91.22 89.23L89.32 91.13L87.43 92.9L85.56 94.53L83.74 96.04L81.97 97.41L80.26 98.66L78.63 99.78L77.08 100.78L75.62 101.67L74.25 102.46L72.98 103.14L71.81 103.73L70.73 104.24L69.75 104.67L68.87 105.03L68.07 105.33L67.35 105.58L66.71 105.78L66.13 105.93L65.61 106.05L65.13 106.14L64.68 106.19L64.25 106.22L63.83 106.22L63.41 106.2L62.97 106.15L62.5 106.07L61.98 105.96L61.42 105.81L60.79 105.62L60.09 105.39L59.31 105.1L58.44 104.75L57.48 104.34L56.43 103.85L55.28 103.27L54.03 102.61L52.68 101.85L51.24 100.98L49.7 100L48.09 98.9L46.4 97.68L44.64 96.34L42.83 94.86L40.97 93.25L39.09 91.51L37.18 89.64L35.28 87.64L33.39 85.52L31.53 83.28L29.72 80.93L27.97 78.47L26.29 75.92L24.71 73.29L23.24 70.6L21.89 67.85L20.67 65.05L19.6 62.24L18.69 59.42L17.94 56.61L17.37 53.83L16.98 51.1L16.76 48.43L16.74 45.85L16.89 43.36L17.24 40.99L17.76 38.75L18.45 36.66L19.32 34.74L20.34 32.98L21.52 31.4L22.83 30.02L24.27 28.84L25.82 27.86L27.47 27.09L29.2 26.52L31 26.16L32.84 26L34.73 26.04L36.63 26.27L38.53 26.69L40.42 27.27L42.29 28L44.12 28.88L45.89 29.88L47.6 30.99L49.24 32.2L50.8 33.47L52.27 34.79L53.64 36.14L54.92 37.51L56.1 38.86L57.19 40.19L58.17 41.47L59.07 42.68L59.87 43.81L60.59 44.84L61.24 45.75L61.82 46.54L62.35 47.19L62.83 47.7L63.28 48.05L63.71 48.24L64.13 48.27L64.55 48.14L64.99 47.84L65.46 47.4L65.97 46.8L66.53 46.06L67.16 45.19L67.85 44.21L68.62 43.11L69.48 41.93L70.44 40.67L71.48 39.36L72.63 38.02L73.87 36.65L75.21 35.29L76.65 33.96L78.17 32.66L79.78 31.43L81.46 30.28L83.22 29.24L85.02 28.31L86.88 27.52L88.76 26.88L90.66 26.41L92.57 26.11L94.46 26L96.32 26.08L98.14 26.36L99.9 26.85L101.58 27.55" fill="none" stroke="url(#epicycles-gold)" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"></path><path class="arm" d="M64 62L98.8 46.43" stroke="oklch(0.9 0.02 245)" stroke-width="2.2" stroke-linecap="round"></path><path class="arm" d="M98.8 46.43L101.58 37.71" stroke="oklch(0.9 0.02 245)" stroke-width="2.2" stroke-linecap="round"></path><path class="arm" d="M101.58 37.71L107.26 32.63" stroke="oklch(0.9 0.02 245)" stroke-width="2.2" stroke-linecap="round"></path><path class="arm" d="M107.26 32.63L101.58 27.55" stroke="oklch(0.9 0.02 245)" stroke-width="2.2" stroke-linecap="round"></path><g class="ring" fill-rule="evenodd" transform="translate(98.8 46.43)"><path d="M-10.95 0A10.95 10.95 0 1 0 10.95 0A10.95 10.95 0 1 0 -10.95 0ZM-7.35 0A7.35 7.35 0 1 1 7.35 0A7.35 7.35 0 1 1 -7.35 0Z" fill="url(#epicycles-steel)"></path><path d="M-10.95 0A10.95 10.95 0 1 0 10.95 0A10.95 10.95 0 1 0 -10.95 0ZM-7.35 0A7.35 7.35 0 1 1 7.35 0A7.35 7.35 0 1 1 -7.35 0Z" fill="url(#epicycles-lit)"></path><path d="M-10.95 0A10.95 10.95 0 1 0 10.95 0A10.95 10.95 0 1 0 -10.95 0ZM-7.35 0A7.35 7.35 0 1 1 7.35 0A7.35 7.35 0 1 1 -7.35 0Z" fill="none" stroke="url(#epicycles-rim)" stroke-width="2" stroke-linejoin="round"></path></g><g class="ring" fill-rule="evenodd" transform="translate(101.58 37.71)"><path d="M-9.22 0A9.22 9.22 0 1 0 9.22 0A9.22 9.22 0 1 0 -9.22 0ZM-6.03 0A6.03 6.03 0 1 1 6.03 0A6.03 6.03 0 1 1 -6.03 0Z" fill="url(#epicycles-steel)"></path><path d="M-9.22 0A9.22 9.22 0 1 0 9.22 0A9.22 9.22 0 1 0 -9.22 0ZM-6.03 0A6.03 6.03 0 1 1 6.03 0A6.03 6.03 0 1 1 -6.03 0Z" fill="url(#epicycles-lit)"></path><path d="M-9.22 0A9.22 9.22 0 1 0 9.22 0A9.22 9.22 0 1 0 -9.22 0ZM-6.03 0A6.03 6.03 0 1 1 6.03 0A6.03 6.03 0 1 1 -6.03 0Z" fill="none" stroke="url(#epicycles-rim)" stroke-width="2" stroke-linejoin="round"></path></g><g class="ring" fill-rule="evenodd" transform="translate(107.26 32.63)"><path d="M-9.22 0A9.22 9.22 0 1 0 9.22 0A9.22 9.22 0 1 0 -9.22 0ZM-6.02 0A6.02 6.02 0 1 1 6.02 0A6.02 6.02 0 1 1 -6.02 0Z" fill="url(#epicycles-steel)"></path><path d="M-9.22 0A9.22 9.22 0 1 0 9.22 0A9.22 9.22 0 1 0 -9.22 0ZM-6.02 0A6.02 6.02 0 1 1 6.02 0A6.02 6.02 0 1 1 -6.02 0Z" fill="url(#epicycles-lit)"></path><path d="M-9.22 0A9.22 9.22 0 1 0 9.22 0A9.22 9.22 0 1 0 -9.22 0ZM-6.02 0A6.02 6.02 0 1 1 6.02 0A6.02 6.02 0 1 1 -6.02 0Z" fill="none" stroke="url(#epicycles-rim)" stroke-width="2" stroke-linejoin="round"></path></g><g class="pen" transform="translate(101.58 27.55)"><circle r="9" fill="url(#epicycles-pen)"></circle><circle r="3" fill="#fff"></circle></g>`;

export function draw(svg) {
  const { gsap, TAU, d, $, toys, loop } = context(svg, 'epicycles');
  // Epicycles: steel hoops, each riding on the last, draw a gold heart (icon spike epicycles-1, A).
  // Play wipes the heart; the chain whirls and its pen draws it again. Rest eases it home.
  {
    const svg = $('epicycles').querySelector('svg');
    const rings = [...svg.querySelectorAll('.ring')], arms = [...svg.querySelectorAll('.arm')];
    const trail = [...svg.querySelectorAll('.trail')], pen = svg.querySelector('.pen');
    const TAU = 2 * Math.PI, S = 3.05, CX = 64, CY = 62, REST_T = 1.15;
    const r2 = n => +n.toFixed(2);
    // The heart's four largest Fourier circles, as the icon round finds them.
    const heart = t => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    const pts = Array.from({ length: 128 }, (_, i) => heart((i / 128) * TAU));
    let c0 = [0, 0];
    const terms = [];
    for (let k = -8; k <= 8; k++) {
      let re = 0, im = 0;
      pts.forEach(([x, y], i) => { const a = (-TAU * k * i) / 128; re += x * Math.cos(a) - y * Math.sin(a); im += x * Math.sin(a) + y * Math.cos(a); });
      if (k === 0) c0 = [re / 128, im / 128]; else terms.push({ k, re: re / 128, im: im / 128, r: Math.hypot(re, im) });
    }
    terms.sort((a, b) => b.r - a.r);
    terms.length = 4;
    const chainAt = t => {
      let x = CX + c0[0] * S, y = CY + c0[1] * S;
      const centres = terms.map(c => {
        const at = [x, y], a = c.k * t;
        x += (c.re * Math.cos(a) - c.im * Math.sin(a)) * S;
        y += (c.re * Math.sin(a) + c.im * Math.cos(a)) * S;
        return at;
      });
      return { centres, pen: [x, y] };
    };
    const trailD = (a, b) => {
      const n = Math.max(2, Math.round((160 * (b - a)) / TAU));
      let d = '';
      for (let i = 0; i <= n; i++) { const p = chainAt(a + ((b - a) * i) / n).pen; d += `${i ? 'L' : 'M'}${r2(p[0])} ${r2(p[1])}`; }
      return d;
    };
    const st = { t: REST_T, from: REST_T - TAU, live: false, speed: 0, last: 0 };
    let ticking = false;
    const paint = () => {
      const { centres, pen: p } = chainAt(st.t);
      centres.forEach((c, i) => {
        rings[i].setAttribute('transform', `translate(${r2(c[0])} ${r2(c[1])})`);
        const nx = centres[i + 1] || p;
        arms[i].setAttribute('d', `M${r2(c[0])} ${r2(c[1])}L${r2(nx[0])} ${r2(nx[1])}`);
      });
      pen.setAttribute('transform', `translate(${r2(p[0])} ${r2(p[1])})`);
      // The trail covers what the pen drew, one loop at most.
      const d = trailD(Math.max(st.from, st.t - TAU * 0.999), st.t);
      trail.forEach(e => e.setAttribute('d', d));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      if (st.live) {
        st.speed += (TAU / 2.6 - st.speed) * Math.min(1, dt * 3);
        st.t += st.speed * dt;
      } else {
        // Home is the next rest angle ahead; the clock stops there.
        const home = REST_T + TAU * Math.ceil((st.t - REST_T) / TAU - 1e-6);
        st.t += (home - st.t) * Math.min(1, dt * 4);
        if (home - st.t < 0.003) {
          Object.assign(st, { t: REST_T, from: REST_T - TAU, last: 0 });
          paint();
          gsap.ticker.remove(tick); ticking = false;
          return;
        }
      }
      paint();
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.epicycles = {
      play() { st.live = true; st.from = st.t; st.speed = 0; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["epicycles"];
}
