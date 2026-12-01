// Menu icon: piwalk. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 30 104 70"};

export const markup = `<defs><linearGradient id="piwalk-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="piwalk-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="piwalk-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.4"></feGaussianBlur></filter><filter id="piwalk-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"></feGaussianBlur></filter><radialGradient id="piwalk-head" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="0.3" style="stop-color: oklch(0.95 0.06 60); stop-opacity: 0.95"></stop><stop offset="1" style="stop-color: oklch(0.76 0.16 42); stop-opacity: 0"></stop></radialGradient></defs><ellipse cx="64" cy="64" rx="40" ry="36" fill="oklch(0.5 0.12 240)" opacity="0.2" filter="url(#piwalk-h)"></ellipse><path class="glow" d="M23.94 28.45L32.99 16L32.99 31.39L18.35 36.15L32.99 40.91L32.99 56.3L47.63 51.55L47.63 66.94L47.63 82.33L62.27 77.58L71.32 65.12L85.96 69.88L100.6 74.64L109.65 87.09L95.01 91.85L95.01 107.24L80.37 112" fill="none" stroke="oklch(0.7 0.13 220)" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" opacity="0.35" filter="url(#piwalk-g)"></path><g fill="none"><path class="seg" d="M23.94 28.45L32.99 16" stroke="oklch(0.42 0.19 285)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M32.99 16L32.99 31.39" stroke="oklch(0.45 0.19 277.8)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M32.99 31.39L18.35 36.15" stroke="oklch(0.47 0.18 270.6)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M18.35 36.15L32.99 40.91" stroke="oklch(0.5 0.18 263.4)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M32.99 40.91L32.99 56.3" stroke="oklch(0.53 0.18 254.13)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M32.99 56.3L47.63 51.55" stroke="oklch(0.57 0.17 238.67)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M47.63 51.55L47.63 66.94" stroke="oklch(0.6 0.16 223.2)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M47.63 66.94L47.63 82.33" stroke="oklch(0.64 0.15 207.73)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M47.63 82.33L62.27 77.58" stroke="oklch(0.68 0.14 186.67)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M62.27 77.58L71.32 65.12" stroke="oklch(0.71 0.14 160)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M71.32 65.12L85.96 69.88" stroke="oklch(0.74 0.15 133.33)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M85.96 69.88L100.6 74.64" stroke="oklch(0.77 0.15 106.67)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M100.6 74.64L109.65 87.09" stroke="oklch(0.76 0.16 88.4)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M109.65 87.09L95.01 91.85" stroke="oklch(0.73 0.16 72.93)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M95.01 91.85L95.01 107.24" stroke="oklch(0.71 0.17 57.47)" stroke-width="10" stroke-linecap="round"></path><path class="seg" d="M95.01 107.24L80.37 112" stroke="oklch(0.68 0.18 42.02)" stroke-width="10" stroke-linecap="round"></path></g><g fill="none" opacity="0.85"><path class="seg" d="M23.94 28.45L32.99 16" stroke="oklch(0.6 0.13 285)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M32.99 16L32.99 31.39" stroke="oklch(0.63 0.13 277.8)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M32.99 31.39L18.35 36.15" stroke="oklch(0.65 0.12 270.6)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M18.35 36.15L32.99 40.91" stroke="oklch(0.68 0.12 263.4)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M32.99 40.91L32.99 56.3" stroke="oklch(0.71 0.12 254.13)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M32.99 56.3L47.63 51.55" stroke="oklch(0.75 0.11 238.67)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M47.63 51.55L47.63 66.94" stroke="oklch(0.78 0.1 223.2)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M47.63 66.94L47.63 82.33" stroke="oklch(0.82 0.09 207.73)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M47.63 82.33L62.27 77.58" stroke="oklch(0.86 0.08 186.67)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M62.27 77.58L71.32 65.12" stroke="oklch(0.89 0.08 160)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M71.32 65.12L85.96 69.88" stroke="oklch(0.92 0.09 133.33)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M85.96 69.88L100.6 74.64" stroke="oklch(0.95 0.09 106.67)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M100.6 74.64L109.65 87.09" stroke="oklch(0.94 0.1 88.4)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M109.65 87.09L95.01 91.85" stroke="oklch(0.91 0.1 72.93)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M95.01 91.85L95.01 107.24" stroke="oklch(0.89 0.11 57.47)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path><path class="seg" d="M95.01 107.24L80.37 112" stroke="oklch(0.86 0.12 42.02)" stroke-width="4.4" stroke-linecap="round" transform="translate(-1.2 -1.4)"></path></g><g class="head" transform="translate(80.37 112)"><circle r="13" fill="url(#piwalk-head)"></circle><circle r="4.8" fill="#fff"></circle></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'piwalk');
  // Pi walk: sixteen digits of pi as a glossy tube of light (icon spike piwalk-1, A).
  // Play walks the digits again, one step at a time. Rest draws the rest at once.
  {
    const svg = $('piwalk').querySelector('svg');
    const segs = [...svg.querySelectorAll('.seg')], head = svg.querySelector('.head');
    // The first half of the steps is the tube; its ends give the walk's points.
    const base = segs.slice(0, segs.length / 2).map(p => p.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number));
    const P = [[base[0][0], base[0][1]], ...base.map(b => [b[2], b[3]])];
    const n = base.length;
    const st = { t: n, live: false, last: 0 };
    const r2 = v => +v.toFixed(2);
    let ticking = false;
    const paint = () => {
      const k = Math.floor(st.t), fr = st.t - k;
      segs.forEach((p, i) => p.setAttribute('opacity', (i % n) < k ? '1' : '0'));
      const a = P[Math.min(n, k)], b = P[Math.min(n, k + 1)];
      head.setAttribute('transform', `translate(${r2(a[0] + (b[0] - a[0]) * fr)} ${r2(a[1] + (b[1] - a[1]) * fr)})`);
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      if (st.live) {
        // Twelve steps a second, then a one second hold at the end.
        st.t += dt * 12;
        if (st.t > n + 12) st.t = 0;
      } else {
        st.t += dt * 40;
        // The clock stops once the whole walk shows.
        if (st.t >= n) { st.t = n; paint(); st.last = 0; gsap.ticker.remove(tick); ticking = false; return; }
      }
      paint();
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.piwalk = {
      play() { st.live = true; st.t = 0; go(); return { kill() {} }; },
      rest() { st.live = false; st.t = Math.min(st.t, n); go(); },
    };
  }
  return toys["piwalk"];
}
