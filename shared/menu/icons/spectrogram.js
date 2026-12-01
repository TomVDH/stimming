// Menu icon: spectrogram. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -2.16 130.33 130.33"};

export const markup = `<defs><linearGradient id="spectrogram-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="spectrogram-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="spectrogram-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="spectrogram-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"></feGaussianBlur></filter>
                <linearGradient id="spectrogram-slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.3 0.06 282); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.14 0.035 275); stop-opacity: 1"></stop></linearGradient>
                <linearGradient id="spectrogram-k0" gradientUnits="userSpaceOnUse" x1="15" y1="0" x2="96" y2="0"><stop offset="0" style="stop-color: oklch(0.62 0.17 295); stop-opacity: 0.2"></stop><stop offset="0.45" style="stop-color: oklch(0.74 0.15 215); stop-opacity: 0.85"></stop><stop offset="0.8" style="stop-color: oklch(0.86 0.16 88); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.97 0.05 90); stop-opacity: 1"></stop></linearGradient><linearGradient id="spectrogram-k1" gradientUnits="userSpaceOnUse" x1="15" y1="0" x2="96" y2="0"><stop offset="0" style="stop-color: oklch(0.6 0.16 330); stop-opacity: 0.2"></stop><stop offset="0.45" style="stop-color: oklch(0.72 0.17 350); stop-opacity: 0.85"></stop><stop offset="0.8" style="stop-color: oklch(0.8 0.15 50); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.95 0.06 60); stop-opacity: 1"></stop></linearGradient><linearGradient id="spectrogram-k2" gradientUnits="userSpaceOnUse" x1="15" y1="0" x2="96" y2="0"><stop offset="0" style="stop-color: oklch(0.6 0.12 250); stop-opacity: 0.2"></stop><stop offset="0.45" style="stop-color: oklch(0.76 0.13 180); stop-opacity: 0.85"></stop><stop offset="0.8" style="stop-color: oklch(0.86 0.15 135); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.96 0.05 130); stop-opacity: 1"></stop></linearGradient>
                <radialGradient id="spectrogram-bead" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.93 0.1 85); stop-opacity: 0.9"></stop><stop offset="1" style="stop-color: oklch(0.8 0.16 60); stop-opacity: 0"></stop></radialGradient>
                <linearGradient id="spectrogram-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.95 0.08 85); stop-opacity: 0.7"></stop><stop offset="1" style="stop-color: oklch(0.9 0.1 85); stop-opacity: 0"></stop></linearGradient></defs>
                <ellipse cx="64" cy="110" rx="50" ry="3.5" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#spectrogram-b)"></ellipse>
                <path d="M18 24H110Q120 24 120 34V94Q120 104 110 104H18Q8 104 8 94V34Q8 24 18 24Z" fill="url(#spectrogram-slab)"></path><path d="M18 24H110Q120 24 120 34V94Q120 104 110 104H18Q8 104 8 94V34Q8 24 18 24Z" fill="url(#spectrogram-lit)"></path><path d="M18 24H110Q120 24 120 34V94Q120 104 110 104H18Q8 104 8 94V34Q8 24 18 24Z" fill="none" stroke="url(#spectrogram-rim)" stroke-width="2" stroke-linejoin="round"></path>
                <path class="glow" fill="none" stroke="oklch(0.8 0.14 60)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.35" filter="url(#spectrogram-g)" d="M15 90.68L17.45 89.16L19.91 86.72L22.36 83.83L24.82 80.73L27.27 77.59L29.73 74.55L32.18 71.75L34.64 69.31L37.09 67.32L39.55 65.87L42 65.01L44.45 64.76L46.91 65.16L49.36 66.17L51.82 67.75L54.27 69.86L56.73 72.39L59.18 75.26L61.64 78.34L64.09 81.47L66.55 84.75L69 87.47L71.45 89.07L73.91 90.47L76.36 90.68L78.82 88.75L81.27 87.26L83.73 87.9L86.18 87.51L88.64 85.24L91.09 84.99L93.55 86.48L96 86.08"></path>
                <path class="k k2" fill="none" stroke="url(#spectrogram-k2)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M15 59.87L17.45 58.35L19.91 55.91L22.36 53.02L24.82 49.92L27.27 46.77L29.73 43.74L32.18 40.94L34.64 38.5L37.09 36.51L39.55 35.06L42 34.19L44.45 33.95L46.91 34.34L49.36 35.35L51.82 36.94L54.27 39.04L56.73 41.58L59.18 44.45L61.64 47.53L64.09 50.66L66.55 53.94L69 56.66L71.45 58.25L73.91 59.65L76.36 59.87L78.82 57.94L81.27 56.45L83.73 57.09L86.18 56.7L88.64 54.43L91.09 54.17L93.55 55.67L96 55.27"></path><path class="k k1" fill="none" stroke="url(#spectrogram-k1)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M15 71.24L17.45 69.72L19.91 67.28L22.36 64.39L24.82 61.29L27.27 58.15L29.73 55.11L32.18 52.31L34.64 49.87L37.09 47.88L39.55 46.43L42 45.57L44.45 45.32L46.91 45.72L49.36 46.73L51.82 48.31L54.27 50.42L56.73 52.95L59.18 55.82L61.64 58.9L64.09 62.03L66.55 65.31L69 68.03L71.45 69.63L73.91 71.03L76.36 71.24L78.82 69.31L81.27 67.82L83.73 68.46L86.18 68.07L88.64 65.8L91.09 65.55L93.55 67.04L96 66.64"></path><path class="k k0" fill="none" stroke="url(#spectrogram-k0)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" d="M15 90.68L17.45 89.16L19.91 86.72L22.36 83.83L24.82 80.73L27.27 77.59L29.73 74.55L32.18 71.75L34.64 69.31L37.09 67.32L39.55 65.87L42 65.01L44.45 64.76L46.91 65.16L49.36 66.17L51.82 67.75L54.27 69.86L56.73 72.39L59.18 75.26L61.64 78.34L64.09 81.47L66.55 84.75L69 87.47L71.45 89.07L73.91 90.47L76.36 90.68L78.82 88.75L81.27 87.26L83.73 87.9L86.18 87.51L88.64 85.24L91.09 84.99L93.55 86.48L96 86.08"></path>
                <rect class="slit" x="94.5" y="31" width="3" height="66" rx="1.5" fill="oklch(0.78 0.08 260)" opacity="0.55"></rect>
                <rect class="beam b0" x="96" width="16" height="5" rx="1" fill="url(#spectrogram-beam)" y="83.58"></rect><rect class="beam b1" x="96" width="16" height="3.5" rx="1" fill="url(#spectrogram-beam)" y="64.89"></rect><rect class="beam b2" x="96" width="16" height="2.5" rx="1" fill="url(#spectrogram-beam)" y="54.02"></rect>
                <circle class="bead" cx="96" r="7" fill="url(#spectrogram-bead)" cy="86.08"></circle>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'spectrogram');
  // Spectrogram: a glass slab with a three-stroke brush drawn up to a pen (icon spike spectrogram-1, A).
  // Play runs the paper: the pen follows the pointer's height; rest eases the brush back to its stroke.
  {
    const tile = $('spectrogram'), svg = tile.querySelector('svg');
    const ks = [0, 1, 2].map(k => svg.querySelector(`.k${k}`)), glow = svg.querySelector('.glow');
    const beams = [0, 1, 2].map(k => svg.querySelector(`.b${k}`)), bead = svg.querySelector('.bead');
    const r2 = n => +n.toFixed(2);
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const NH = 34, X0 = 15, PEN = 96, FOOT = 95, SPAN = 72, OCT = 0.27;
    const UP = [0, OCT, OCT * Math.log2(3)], WIDE = [6.5, 5, 4];
    // The rest stroke: a rise, a fall, then a held note with vibrato.
    const restQ = i => {
      const t = i / (NH - 1);
      const sweep = t < 0.72 ? 0.06 + 0.36 * Math.sin(Math.PI * Math.min(1, t / 0.72)) ** 1.4 : 0.06;
      return sweep + (t > 0.6 ? 0.014 * Math.sin(i * 1.7) * clamp((t - 0.6) * 6) : 0) + (t > 0.72 ? 0.07 * clamp((t - 0.72) * 5) : 0);
    };
    const REST = Array.from({ length: NH }, (_, i) => restQ(i));
    const map = (i, q) => [X0 + (i / (NH - 1)) * (PEN - X0), FOOT - q * SPAN];
    const st = { q: REST.slice(), pen: REST[NH - 1], to: REST[NH - 1], live: false, held: 0, acc: 0, last: 0 };
    let at = null, ticking = false;
    const draw = () => {
      UP.forEach((du, k) => {
        const d = 'M' + st.q.map((v, i) => map(i, v + du).map(r2).join(' ')).join('L');
        ks[k].setAttribute('d', d);
        if (!k) glow.setAttribute('d', d);
        beams[k].setAttribute('y', r2(map(0, st.pen + du)[1] - (WIDE[k] - 1.5) / 2));
      });
      bead.setAttribute('cy', r2(map(0, st.pen)[1]));
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      if (st.live) {
        // With no pointer the pen sweeps up and down by itself.
        st.to = at ? clamp((FOOT - at[1]) / SPAN, 0.02, 0.38) : 0.24 + 0.2 * Math.sin(time * 2.2);
        st.pen += (st.to - st.pen) * 0.3;
        st.held += dt;
        st.acc += dt * 30;
        while (st.acc >= 1) {
          st.acc -= 1;
          st.q.shift();
          st.q.push(st.pen + 0.016 * Math.sin(time * 34) * clamp(st.held * 2));
        }
      } else {
        let off = 0;
        for (let i = 0; i < NH; i++) { st.q[i] += (REST[i] - st.q[i]) * 0.14; off += Math.abs(REST[i] - st.q[i]); }
        st.pen = st.q[NH - 1];
        // The clock stops once the brush is back at rest.
        if (off < 0.004) {
          Object.assign(st, { q: REST.slice(), pen: REST[NH - 1], last: 0 });
          draw();
          gsap.ticker.remove(tick); ticking = false;
          return;
        }
      }
      draw();
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    const local = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
    };
    toys.spectrogram = {
      play() { st.live = true; st.held = 0; go(); return { kill() {} }; },
      rest() { at = null; st.live = false; go(); },
    };
    // A mouse steers the pen; a touch leaves it to sweep.
    tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') at = local(e); });
    tile.addEventListener('pointermove', e => { if (st.live && e.pointerType !== 'touch') at = local(e); });
  }
  return toys["spectrogram"];
}
