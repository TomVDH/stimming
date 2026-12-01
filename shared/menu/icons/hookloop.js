// Menu icon: hookloop. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"1.16 -6.84 125.67 125.67"};

export const markup = `<defs><linearGradient id="hookloop-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="hookloop-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="hookloop-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter>
          <linearGradient id="hookloop-hook" x1="0.2" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.68 0.21 31); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.5 0.2 27); stop-opacity: 1"></stop></linearGradient><linearGradient id="hookloop-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.44 0.17 25); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.3 0.12 22); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="hookloop-pile" x1="0.2" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.96 0.018 80); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.8 0.03 70); stop-opacity: 1"></stop></linearGradient><linearGradient id="hookloop-pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.78 0.03 72); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.62 0.03 66); stop-opacity: 1"></stop></linearGradient><linearGradient id="hookloop-pr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.6 0.03 66); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.46 0.03 60); stop-opacity: 1"></stop></linearGradient></defs>
        <path d="M29.92 102.14L109.04 70.86L94.08 53.86L20.12 83.1Z" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#hookloop-b)" transform="translate(2 6)"></path>
        <path d="M94.08 45.86L109.04 62.86L109.04 70.86L94.08 53.86Z" fill="url(#hookloop-pr)"></path>
        <path d="M29.92 94.14Q33.9 94.05 35.94 91.76Q39.92 91.67 41.96 89.38Q45.94 89.29 47.98 87Q51.96 86.91 54 84.62Q57.98 84.53 60.02 82.24Q64 82.15 66.04 79.86Q70.02 79.77 72.06 77.48Q76.04 77.39 78.08 75.1Q82.06 75.01 84.1 72.72Q88.08 72.63 90.12 70.34Q94.1 70.25 96.14 67.96Q100.12 67.87 102.16 65.58Q106.14 65.49 108.18 63.2Q112.16 63.11 114.2 60.82L109.04 70.86L29.92 102.14Z" fill="url(#hookloop-pl)"></path>
        <path d="M14.96 77.14L94.08 45.86L109.04 62.86L29.92 94.14Z" fill="url(#hookloop-pile)"></path><path d="M14.96 77.14L94.08 45.86L109.04 62.86L29.92 94.14Z" fill="url(#hookloop-lit)"></path><path d="M14.96 77.14L94.08 45.86L109.04 62.86L29.92 94.14Z" fill="none" stroke="url(#hookloop-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path class="side" fill="oklch(0.42 0.17 26)" d="M29.92 90.14L79.8 70.42L79.8 74.42L29.92 94.14Z"></path>
        <path class="top" fill="url(#hookloop-hook)" d="M14.96 73.14L64.84 53.42L79.8 70.42L29.92 90.14Z"></path><path class="topLit" fill="url(#hookloop-lit)" d="M14.96 73.14L64.84 53.42L79.8 70.42L29.92 90.14Z"></path>
        <path class="flap" fill="url(#hookloop-under)" d="M64.84 53.42L66.55 52.61L68.24 51.55L69.86 50.25L71.4 48.74L72.82 47.05L74.09 45.21L75.21 43.25L76.14 41.2L76.86 39.1L77.38 36.99L77.67 34.91L77.8 32.86L77.92 30.82L78.04 28.78L78.16 26.73L78.29 24.69L78.41 22.65L78.53 20.6L78.65 18.56L78.77 16.52L93.73 33.52L93.61 35.56L93.49 37.6L93.37 39.65L93.25 41.69L93.12 43.73L93 45.78L92.88 47.82L92.76 49.86L92.63 51.91L92.34 53.99L91.82 56.1L91.1 58.2L90.17 60.25L89.05 62.21L87.78 64.05L86.36 65.74L84.82 67.25L83.2 68.55L81.51 69.61L79.8 70.42Z"></path>
        <g class="teeth" fill="oklch(0.97 0.015 85)"><path d="M72.02 57.14L70.74 52.66L72.14 52.66L73.95 59.34Z"></path><path d="M77.69 60.29L76.41 53.81L77.81 53.81L79.62 62.49Z"></path><path d="M79.06 65.14L77.78 60.66L79.18 60.66L80.99 67.34Z"></path><path d="M84.73 68.29L83.45 61.81L84.85 61.81L86.66 70.49Z"></path></g>
        <path class="edge" fill="url(#hookloop-hook)" d="M79.8 70.42L81.51 69.61L83.2 68.55L84.82 67.25L86.36 65.74L87.78 64.05L89.05 62.21L90.17 60.25L91.1 58.2L91.82 56.1L92.34 53.99L92.63 51.91L92.76 49.86L92.88 47.82L93 45.78L93.12 43.73L93.25 41.69L93.37 39.65L93.49 37.6L93.61 35.56L93.73 33.52L93.73 30.32L93.61 32.36L93.49 34.4L93.37 36.45L93.25 38.49L93.12 40.53L93 42.58L92.88 44.62L92.76 46.66L92.63 48.71L92.34 50.79L91.82 52.9L91.1 55L90.17 57.05L89.05 59.01L87.78 60.85L86.36 62.54L84.82 64.05L83.2 65.35L81.51 66.41L79.8 67.22Z"></path>
        <path class="rim" fill="none" stroke="url(#hookloop-rim)" stroke-width="2" stroke-linejoin="round" d="M14.96 73.14L64.84 53.42L79.8 70.42L29.92 90.14Z M64.84 53.42L66.55 52.61L68.24 51.55L69.86 50.25L71.4 48.74L72.82 47.05L74.09 45.21L75.21 43.25L76.14 41.2L76.86 39.1L77.38 36.99L77.67 34.91L77.8 32.86L77.92 30.82L78.04 28.78L78.16 26.73L78.29 24.69L78.41 22.65L78.53 20.6L78.65 18.56L78.77 16.52L93.73 33.52L93.61 35.56L93.49 37.6L93.37 39.65L93.25 41.69L93.12 43.73L93 45.78L92.88 47.82L92.76 49.86L92.63 51.91L92.34 53.99L91.82 56.1L91.1 58.2L90.17 60.25L89.05 62.21L87.78 64.05L86.36 65.74L84.82 67.25L83.2 68.55L81.51 69.61L79.8 70.42Z"></path>`;

export function draw(svg) {
  const { gsap, d, $, toys, loop } = context(svg, 'hookloop');
  // Hook and loop: a red strap curls up off a pale loop tape (icon spike hookloop-1, A).
  // Play peels it further and the loops shiver; rest lays it back to its curl.
  {
    const svg = $('hookloop').querySelector('svg');
    const q = c => svg.querySelector(c);
    const r2 = n => +n.toFixed(2);
    const poly = pts => 'M' + pts.map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';
    // Strap space (s along, w across, h up) to the icon.
    const P = (s, w, h = 0) => [62 + 0.86 * s + 0.44 * w, 70 - 0.34 * s + 0.5 * w - h];
    const AL = 46, AW = 17, HT = 4;
    // The flap rises from the peel point on a radius, then runs straight.
    const line = (x0, len, ang, R, n = 20) => {
      const pts = [], arc = Math.min(len, R * ang);
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * len;
        if (s <= arc) { const a = s / R; pts.push([x0 + R * Math.sin(a), R * (1 - Math.cos(a))]); }
        else { const a = arc / R, r = s - arc; pts.push([x0 + R * Math.sin(a) + r * Math.cos(a), R * (1 - Math.cos(a)) + r * Math.sin(a)]); }
      }
      return pts;
    };
    const peel = k => ({ x0: 12 - 22 * k, ang: 1.5 + 0.65 * k });
    const shape = k => {
      const { x0, ang } = peel(k);
      const pts = line(x0, AL + 6 - x0, ang, 15);
      const edge = (w, lift = 0) => pts.map(([s, up]) => P(s, w, HT + up + lift));
      const far = edge(-AW), near = edge(AW);
      return {
        flap: poly([...far, ...near.slice().reverse()]),
        edge: poly([...near, ...edge(AW, 3.2).reverse()]),
        top: poly([P(-AL, -AW, HT), P(x0, -AW, HT), P(x0, AW, HT), P(-AL, AW, HT)]),
        side: poly([P(-AL, AW, HT), P(x0, AW, HT), P(x0, AW, 0), P(-AL, AW, 0)]),
      };
    };
    // Stretched loops: white wedges from the pile up to the flap.
    const teeth = (sh, k) => {
      const { x0 } = peel(k);
      return [-11, -3, 5, 13].map((w, i) => {
        const s = x0 + 4 + (i % 2) * 2.5, up = 2.2 + (i % 2) * 2 + sh * Math.sin(i * 2.3);
        const b0 = P(s + 2.4, w - 2.2), b1 = P(s + 2.4, w + 2.2), t = P(s + 0.6, w, up + HT);
        return `<path d="M${r2(b0[0])} ${r2(b0[1])}L${r2(t[0] - 0.7)} ${r2(t[1])}L${r2(t[0] + 0.7)} ${r2(t[1])}L${r2(b1[0])} ${r2(b1[1])}Z"></path>`;
      }).join('');
    };
    const st = { k: 0, to: 0, amp: 0, t: 0, live: false, last: 0 };
    let ticking = false;
    const draw = () => {
      const s = shape(st.k);
      q('.side').setAttribute('d', s.side);
      q('.top').setAttribute('d', s.top); q('.topLit').setAttribute('d', s.top);
      q('.flap').setAttribute('d', s.flap);
      q('.edge').setAttribute('d', s.edge);
      q('.rim').setAttribute('d', `${s.top} ${s.flap}`);
      q('.teeth').innerHTML = teeth(st.amp * 1.2 * Math.sin(st.t * 40), st.k);
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.k += (st.to - st.k) * 0.16;
      st.amp += ((st.live ? 1 : 0) - st.amp) * 0.12;
      st.t += dt;
      draw();
      // The clock stops once the strap lies back at rest.
      if (!st.live && st.amp < 0.01 && Math.abs(st.k) < 0.004) {
        Object.assign(st, { k: 0, amp: 0, t: 0, last: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.hookloop = {
      play() { st.live = true; st.to = 0.8; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["hookloop"];
}
