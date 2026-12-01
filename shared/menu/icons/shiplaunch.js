// Menu icon: shiplaunch. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-8.15 -8.15 144.29 144.29"};

export const markup = `<defs><linearGradient id="shiplaunch-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="shiplaunch-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="shiplaunch-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter>
    <linearGradient id="shiplaunch-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.52 0.11 152); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.34 0.08 155); stop-opacity: 1"></stop></linearGradient><linearGradient id="shiplaunch-bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.46 0.12 32); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.3 0.09 30); stop-opacity: 1"></stop></linearGradient><linearGradient id="shiplaunch-house" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.006 90); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.8 0.012 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="shiplaunch-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.48 0.05 200); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.26 0.04 215); stop-opacity: 1"></stop></linearGradient>
    <linearGradient id="shiplaunch-spray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.99 0.02 85); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.82 0.02 240); stop-opacity: 1"></stop></linearGradient><linearGradient id="shiplaunch-sprayd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.74 0.02 240); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.03 230); stop-opacity: 1"></stop></linearGradient><linearGradient id="shiplaunch-conc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.74 0.012 80); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.56 0.012 80); stop-opacity: 1"></stop></linearGradient></defs>
        <ellipse cx="64" cy="108" rx="60" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#shiplaunch-b)"></ellipse>
        <path d="M2 92Q64 86 126 92L126 104Q64 112 2 104Z" fill="url(#shiplaunch-water)"></path><path d="M2 92Q64 86 126 92L126 104Q64 112 2 104Z" fill="url(#shiplaunch-lit)"></path><path d="M2 92Q64 86 126 92L126 104Q64 112 2 104Z" fill="none" stroke="url(#shiplaunch-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <g class="hull" transform="translate(0 0) rotate(0 62 86)">
          <path d="M20 54L20 38" stroke="oklch(0.92 0.01 90)" stroke-width="2.2" stroke-linecap="round"></path>
          <path d="M96 31L96 22" stroke="oklch(0.92 0.01 90)" stroke-width="1.8" stroke-linecap="round"></path>
          <g class="bt"><path d="M11.35 52.75L15.15 52.75L13.25 56.95Z" fill="oklch(0.6 0.2 28)"></path><path d="M15.85 45.75L19.65 45.75L17.98 49.95Z" fill="oklch(0.85 0.15 90)"></path><path d="M21.55 39.79L25.35 39.79L23.75 43.99Z" fill="oklch(0.52 0.14 255)"></path><path d="M28.46 39.23L32.26 39.23L30.49 43.43Z" fill="oklch(0.97 0.01 90)"></path><path d="M35.37 38.47L39.17 38.47L37.14 42.67Z" fill="oklch(0.6 0.14 150)"></path><path d="M42.28 37.51L46.08 37.51L43.89 41.71Z" fill="oklch(0.6 0.2 28)"></path><path d="M49.19 36.36L52.99 36.36L50.86 40.56Z" fill="oklch(0.85 0.15 90)"></path><path d="M56.1 35L59.9 35L58.01 39.2Z" fill="oklch(0.52 0.14 255)"></path><path d="M63.01 33.45L66.81 33.45L65.15 37.65Z" fill="oklch(0.97 0.01 90)"></path><path d="M69.92 31.69L73.72 31.69L72.11 35.89Z" fill="oklch(0.6 0.14 150)"></path><path d="M76.83 29.74L80.63 29.74L78.85 33.94Z" fill="oklch(0.6 0.2 28)"></path><path d="M83.74 27.6L87.54 27.6L85.5 31.8Z" fill="oklch(0.85 0.15 90)"></path><path d="M90.65 25.25L94.45 25.25L92.25 29.45Z" fill="oklch(0.52 0.14 255)"></path><path d="M95.8 28.28L99.6 28.28L97.47 32.48Z" fill="oklch(0.97 0.01 90)"></path><path d="M99.2 36.12L103 36.12L101.11 40.32Z" fill="oklch(0.6 0.14 150)"></path><path d="M102.6 43L106.4 43L104.74 47.2Z" fill="oklch(0.6 0.2 28)"></path><path d="M106 48.92L109.8 48.92L108.19 53.12Z" fill="oklch(0.85 0.15 90)"></path><path d="M109.4 53.88L113.2 53.88L111.42 58.08Z" fill="oklch(0.52 0.14 255)"></path></g>
          <path d="M30 57L30 52L80 52L80 57Z" fill="url(#shiplaunch-hull)"></path><path d="M30 57L30 52L80 52L80 57Z" fill="url(#shiplaunch-lit)"></path><path d="M30 57L30 52L80 52L80 57Z" fill="none" stroke="url(#shiplaunch-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M84 57L84 36L104 36L104 57Z" fill="url(#shiplaunch-house)"></path><path d="M84 57L84 36L104 36L104 57Z" fill="url(#shiplaunch-lit)"></path><path d="M84 57L84 36L104 36L104 57Z" fill="none" stroke="url(#shiplaunch-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M81 36L81 31L107 31L107 36Z" fill="url(#shiplaunch-house)"></path><path d="M81 36L81 31L107 31L107 36Z" fill="url(#shiplaunch-lit)"></path><path d="M81 36L81 31L107 31L107 36Z" fill="none" stroke="url(#shiplaunch-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M84 41L104 41" stroke="oklch(0.3 0.02 250)" stroke-width="2.4"></path>
          <path d="M10 55L16 54L112 57L114 73Q113 84 104 86L24 86Q16 80 10 55Z" fill="url(#shiplaunch-hull)"></path><path d="M10 55L16 54L112 57L114 73Q113 84 104 86L24 86Q16 80 10 55Z" fill="url(#shiplaunch-lit)"></path><path d="M10 55L16 54L112 57L114 73Q113 84 104 86L24 86Q16 80 10 55Z" fill="none" stroke="url(#shiplaunch-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M17 77L111 77Q110 84 104 86L24 86Q19 82 17 77Z" fill="url(#shiplaunch-bot)"></path>
          <path d="M17 76.5L111 76.5" stroke="oklch(0.18 0.01 250)" stroke-width="1.6"></path>
        </g>
        <g><path class="sp" fill="url(#shiplaunch-sprayd)" d="M13.37 92.64A3.51 3.51 0 1 0 6.36 92.64A3.51 3.51 0 1 0 13.37 92.64ZM21.81 92.03A4.21 4.21 0 1 0 13.39 92.03A4.21 4.21 0 1 0 21.81 92.03ZM27.58 92.32A2.24 2.24 0 1 0 23.09 92.32A2.24 2.24 0 1 0 27.58 92.32ZM38.16 92.16A5.09 5.09 0 1 0 27.97 92.16A5.09 5.09 0 1 0 38.16 92.16ZM42.7 91.26A1.9 1.9 0 1 0 38.9 91.26A1.9 1.9 0 1 0 42.7 91.26ZM53.35 91.72A4.82 4.82 0 1 0 43.71 91.72A4.82 4.82 0 1 0 53.35 91.72ZM59 92.16A2.73 2.73 0 1 0 53.53 92.16A2.73 2.73 0 1 0 59 92.16ZM67.59 91.2A3.59 3.59 0 1 0 60.41 91.2A3.59 3.59 0 1 0 67.59 91.2ZM75.86 91.33A4.13 4.13 0 1 0 67.6 91.33A4.13 4.13 0 1 0 75.86 91.33ZM81.76 92.23A2.3 2.3 0 1 0 77.17 92.23A2.3 2.3 0 1 0 81.76 92.23ZM92.27 91.69A5.07 5.07 0 1 0 82.13 91.69A5.07 5.07 0 1 0 92.27 91.69ZM96.82 91.48A1.89 1.89 0 1 0 93.05 91.48A1.89 1.89 0 1 0 96.82 91.48ZM107.54 92.36A4.87 4.87 0 1 0 97.8 92.36A4.87 4.87 0 1 0 107.54 92.36ZM113.06 92.43A2.66 2.66 0 1 0 107.74 92.43A2.66 2.66 0 1 0 113.06 92.43ZM121.8 92.48A3.67 3.67 0 1 0 114.46 92.48A3.67 3.67 0 1 0 121.8 92.48Z"></path><path class="sq" fill="url(#shiplaunch-spray)" d="M11.4 91.04A2.73 2.73 0 1 0 5.93 91.04A2.73 2.73 0 1 0 11.4 91.04ZM19.68 90.43A3.28 3.28 0 1 0 13.12 90.43A3.28 3.28 0 1 0 19.68 90.43ZM25.88 90.72A1.75 1.75 0 1 0 22.38 90.72A1.75 1.75 0 1 0 25.88 90.72ZM35.84 90.56A3.97 3.97 0 1 0 27.89 90.56A3.97 3.97 0 1 0 35.84 90.56ZM41.08 89.66A1.48 1.48 0 1 0 38.12 89.66A1.48 1.48 0 1 0 41.08 89.66ZM51.09 90.12A3.76 3.76 0 1 0 43.57 90.12A3.76 3.76 0 1 0 51.09 90.12ZM57.2 90.56A2.13 2.13 0 1 0 52.93 90.56A2.13 2.13 0 1 0 57.2 90.56ZM65.6 89.6A2.8 2.8 0 1 0 60 89.6A2.8 2.8 0 1 0 65.6 89.6ZM73.75 89.73A3.22 3.22 0 1 0 67.31 89.73A3.22 3.22 0 1 0 73.75 89.73ZM80.06 90.63A1.79 1.79 0 1 0 76.48 90.63A1.79 1.79 0 1 0 80.06 90.63ZM89.96 90.09A3.96 3.96 0 1 0 82.04 90.09A3.96 3.96 0 1 0 89.96 90.09ZM95.21 89.88A1.47 1.47 0 1 0 92.26 89.88A1.47 1.47 0 1 0 95.21 89.88ZM105.26 90.76A3.8 3.8 0 1 0 97.67 90.76A3.8 3.8 0 1 0 105.26 90.76ZM111.28 90.83A2.08 2.08 0 1 0 107.12 90.83A2.08 2.08 0 1 0 111.28 90.83ZM119.8 90.88A2.86 2.86 0 1 0 114.07 90.88A2.86 2.86 0 1 0 119.8 90.88Z"></path><path class="sq" fill="url(#shiplaunch-lit)" d="M11.4 91.04A2.73 2.73 0 1 0 5.93 91.04A2.73 2.73 0 1 0 11.4 91.04ZM19.68 90.43A3.28 3.28 0 1 0 13.12 90.43A3.28 3.28 0 1 0 19.68 90.43ZM25.88 90.72A1.75 1.75 0 1 0 22.38 90.72A1.75 1.75 0 1 0 25.88 90.72ZM35.84 90.56A3.97 3.97 0 1 0 27.89 90.56A3.97 3.97 0 1 0 35.84 90.56ZM41.08 89.66A1.48 1.48 0 1 0 38.12 89.66A1.48 1.48 0 1 0 41.08 89.66ZM51.09 90.12A3.76 3.76 0 1 0 43.57 90.12A3.76 3.76 0 1 0 51.09 90.12ZM57.2 90.56A2.13 2.13 0 1 0 52.93 90.56A2.13 2.13 0 1 0 57.2 90.56ZM65.6 89.6A2.8 2.8 0 1 0 60 89.6A2.8 2.8 0 1 0 65.6 89.6ZM73.75 89.73A3.22 3.22 0 1 0 67.31 89.73A3.22 3.22 0 1 0 73.75 89.73ZM80.06 90.63A1.79 1.79 0 1 0 76.48 90.63A1.79 1.79 0 1 0 80.06 90.63ZM89.96 90.09A3.96 3.96 0 1 0 82.04 90.09A3.96 3.96 0 1 0 89.96 90.09ZM95.21 89.88A1.47 1.47 0 1 0 92.26 89.88A1.47 1.47 0 1 0 95.21 89.88ZM105.26 90.76A3.8 3.8 0 1 0 97.67 90.76A3.8 3.8 0 1 0 105.26 90.76ZM111.28 90.83A2.08 2.08 0 1 0 107.12 90.83A2.08 2.08 0 1 0 111.28 90.83ZM119.8 90.88A2.86 2.86 0 1 0 114.07 90.88A2.86 2.86 0 1 0 119.8 90.88Z"></path></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'shiplaunch');
  // Ship launch: a coaster heels into a sheet of spray, bunting overhead (icon spike shiplaunch-1, A).
  // Play launches her: she drops and heels, the spray climbs, the pennants swing. Rest settles her.
  {
    const svg = $('shiplaunch').querySelector('svg');
    const hull = svg.querySelector('.hull'), sp = [...svg.querySelectorAll('.sp')], sq = [...svg.querySelectorAll('.sq')], bt = svg.querySelector('.bt');
    const r2 = n => +n.toFixed(2);
    const FLAGS = ['oklch(0.6 0.2 28)', 'oklch(0.85 0.15 90)', 'oklch(0.52 0.14 255)', 'oklch(0.97 0.01 90)', 'oklch(0.6 0.14 150)'];
    const LINE = [[11, 54], [20, 40], [96, 24], [113, 56]];
    // Spray billows along the waterline climb and swell with k.
    const billows = (k, t, sc, dx, dy) => {
      let d = '';
      for (let i = 0; i < 15; i++) {
        const u = (i + 0.5) / 15, x = 6 + 116 * u, h = Math.sin(Math.PI * u) ** 0.6;
        const R = 8.5 * (0.55 + 0.6 * k) * (0.75 + 0.35 * Math.sin(i * 2.7)) * sc;
        const cx = x + Math.sin(t * 2.3 + i) * 1.1 * k + dx, cy = 93 - (2 + 13 * k) * h * (0.7 + 0.3 * Math.sin(i * 1.9)) + dy;
        d += `M${r2(cx + R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx - R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx + R)} ${r2(cy)}Z`;
      }
      return d;
    };
    // Pennants hang along the sagging line, each with its own swing.
    const pennants = (k, t) => {
      let out = '', n = 0;
      for (let s = 0; s < LINE.length - 1; s++) {
        const a = LINE[s], b = LINE[s + 1], m = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7));
        for (let i = 0; i < m; i++) {
          const u = (i + 0.5) / m, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + 12 * u * (1 - u);
          const sw = (0.15 + 0.6 * k) * Math.sin(t * 6 + n * 0.9);
          out += `<path d="M${r2(x - 1.9)} ${r2(y)}L${r2(x + 1.9)} ${r2(y)}L${r2(x + sw * 2)} ${r2(y + 4.2)}Z" fill="${FLAGS[n++ % FLAGS.length]}"/>`;
        }
      }
      return out;
    };
    const st = { e: 0, to: 0, live: false };
    let ticking = false;
    const draw = t => {
      const rock = st.e * (-9 + 3 * Math.sin(t * 2.2) * st.e);
      hull.setAttribute('transform', `translate(0 ${r2(4 * st.e)}) rotate(${r2(rock)} 62 86)`);
      const d = billows(st.e, t, 1, 0, 0), q = billows(st.e, t, 0.78, -1.2, -1.6);
      sp.forEach(p => p.setAttribute('d', d));
      sq.forEach(p => p.setAttribute('d', q));
      bt.innerHTML = pennants(st.e, t);
    };
    const tick = () => {
      st.e += (st.to - st.e) * (st.live ? 0.07 : 0.03);
      draw(gsap.ticker.time);
      // The clock stops once she has settled.
      if (!st.live && st.e < 0.01) { st.e = 0; draw(0); gsap.ticker.remove(tick); ticking = false; }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.shiplaunch = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["shiplaunch"];
}
