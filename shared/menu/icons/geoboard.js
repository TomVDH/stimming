// Menu icon: geoboard. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.08 -0.58 129.16 129.16"};

export const markup = `<defs><linearGradient id="geoboard-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="geoboard-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="geoboard-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.8"></feGaussianBlur></filter><linearGradient id="geoboard-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.66 0.22 28); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.52 0.2 25); stop-opacity: 1"></stop></linearGradient><linearGradient id="geoboard-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.17 258); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.46 0.17 262); stop-opacity: 1"></stop></linearGradient><radialGradient id="geoboard-head" cx="0.38" cy="0.3" r="0.75"><stop offset="0" style="stop-color: oklch(0.96 0.006 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.66 0.012 250); stop-opacity: 1"></stop></radialGradient>
          <linearGradient id="geoboard-wood" x1="0.2" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.9 0.05 78); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.76 0.08 66); stop-opacity: 1"></stop></linearGradient><linearGradient id="geoboard-wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.72 0.08 62); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.08 56); stop-opacity: 1"></stop></linearGradient><linearGradient id="geoboard-wr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.07 56); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.44 0.06 50); stop-opacity: 1"></stop></linearGradient></defs>
        <path d="M7.9 80.73L86.51 97.3L116.1 53.27L44.98 38.28Z" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#geoboard-b)" transform="translate(3 6)"></path>
        <path d="M116.1 44.27L86.51 88.3L86.51 97.3L116.1 53.27Z" fill="url(#geoboard-wr)"></path>
        <path d="M7.9 71.73L86.51 88.3L86.51 97.3L7.9 80.73Z" fill="url(#geoboard-wl)"></path>
        <path d="M37.49 27.7L116.1 44.27L86.51 88.3L7.9 71.73Z" fill="url(#geoboard-wood)"></path><path d="M37.49 27.7L116.1 44.27L86.51 88.3L7.9 71.73Z" fill="url(#geoboard-lit)"></path><path d="M37.49 27.7L116.1 44.27L86.51 88.3L7.9 71.73Z" fill="none" stroke="url(#geoboard-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M45.71 39.97L45.71 26.97L49.11 26.97L49.11 39.97Z" fill="oklch(0.42 0.012 250)"></path><path d="M69.11 44.9L69.11 31.9L72.51 31.9L72.51 44.9Z" fill="oklch(0.42 0.012 250)"></path><path d="M92.5 49.83L92.5 36.83L95.9 36.83L95.9 49.83Z" fill="oklch(0.42 0.012 250)"></path><path d="M36.9 53.07L36.9 40.07L40.3 40.07L40.3 53.07Z" fill="oklch(0.42 0.012 250)"></path><path d="M60.3 58L60.3 45L63.7 45L63.7 58Z" fill="oklch(0.42 0.012 250)"></path><path d="M83.7 62.93L83.7 49.93L87.1 49.93L87.1 62.93Z" fill="oklch(0.42 0.012 250)"></path><path d="M28.1 66.17L28.1 53.17L31.5 53.17L31.5 66.17Z" fill="oklch(0.42 0.012 250)"></path><path d="M51.49 71.1L51.49 58.1L54.89 58.1L54.89 71.1Z" fill="oklch(0.42 0.012 250)"></path><path d="M74.89 76.03L74.89 63.03L78.29 63.03L78.29 76.03Z" fill="oklch(0.42 0.012 250)"></path>
        <path class="blue" d="M66.63 40.64L72.41 71.78L80.77 71.29L74.98 40.15L66.63 40.64Z" fill="none" stroke="url(#geoboard-blue)" stroke-width="3.2" stroke-linejoin="round"></path>
        <path class="red" d="M47.41 35.47L85.4 58.43L29.8 61.67L47.41 35.47Z" fill="none" stroke="url(#geoboard-red)" stroke-width="4.2" stroke-linejoin="round"></path>
        <path class="sheen" fill="none" stroke="oklch(0.9 0.08 30)" stroke-opacity="0.55" stroke-width="1.3" stroke-linejoin="round" transform="translate(-0.4 -0.9)" d="M47.41 35.47L85.4 58.43L29.8 61.67L47.41 35.47Z"></path>
        <ellipse cx="47.41" cy="27.97" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="47.41" cy="26.97" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="70.81" cy="32.9" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="70.81" cy="31.9" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="94.2" cy="37.83" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="94.2" cy="36.83" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="38.6" cy="41.07" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="38.6" cy="40.07" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="62" cy="46" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="62" cy="45" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="85.4" cy="50.93" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="85.4" cy="49.93" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="29.8" cy="54.17" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="29.8" cy="53.17" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="53.19" cy="59.1" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="53.19" cy="58.1" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse><ellipse cx="76.59" cy="64.03" rx="6" ry="3.36" fill="oklch(0.36 0.012 250)"></ellipse><ellipse cx="76.59" cy="63.03" rx="6" ry="3.36" fill="url(#geoboard-head)"></ellipse>`;

export function draw(svg) {
  const { gsap, d, ring, $, toys } = context(svg, 'geoboard');
  // Geoboard: a pale board of steel nails with a red band and a blue band (icon spike geoboard-1, A).
  // Play lifts the red corner off its nail and stretches it out; rest lets it snap back and twang.
  {
    const svg = $('geoboard').querySelector('svg');
    const red = svg.querySelector('.red'), sheen = svg.querySelector('.sheen');
    const r2 = n => +n.toFixed(2);
    const lerp = (a, b, t) => a + (b - a) * t;
    // Board space (x right, y toward the viewer, h up) to the icon.
    const RA = 0.36, KA = 0.56, G = 25, BH = 4.5;
    const P = (x, y, h = 0) => [62 + x * Math.cos(RA) - y * Math.sin(RA), 58 + (x * Math.sin(RA) + y * Math.cos(RA)) * KA - h];
    const PTS = [[-G, -G], [G, 0], [-G, G]], PULL = [G * 1.75, G * 0.35];
    // The red band; the two runs at the corner bow out while it rings.
    const path = (k, ring) => {
      const pts = PTS.map((p, i) => i === 1 ? [lerp(p[0], PULL[0], k), lerp(p[1], PULL[1], k), lerp(BH, 22, k)] : [p[0], p[1], BH]);
      let d = '';
      for (let i = 0; i < 3; i++) {
        const a = pts[i], b = pts[(i + 1) % 3], A = P(...a), B = P(...b);
        if (i === 0) d += `M${r2(A[0])} ${r2(A[1])}`;
        const amp = i === 0 ? ring : i === 1 ? -0.7 * ring : 0;
        if (Math.abs(amp) > 0.05) {
          const lx = b[0] - a[0], ly = b[1] - a[1], ll = Math.hypot(lx, ly) || 1;
          const C = P((a[0] + b[0]) / 2 - ly / ll * amp * 2, (a[1] + b[1]) / 2 + lx / ll * amp * 2, BH);
          d += `Q${r2(C[0])} ${r2(C[1])} ${r2(B[0])} ${r2(B[1])}`;
        } else d += `L${r2(B[0])} ${r2(B[1])}`;
      }
      return d + 'Z';
    };
    const st = { k: 0, to: 0, v: 0, t: 0, live: false, last: 0 };
    let ticking = false;
    const draw = () => { const d = path(st.k, st.v * 5 * Math.sin(st.t * 42)); red.setAttribute('d', d); sheen.setAttribute('d', d); };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      const was = st.k;
      st.k += (st.to - st.k) * (st.to > st.k ? 0.2 : 0.55);
      // The corner meets its nail: the band rings.
      if (was > 0.08 && st.k <= 0.08 && st.to === 0) { st.k = 0; st.v = 1; st.t = 0; }
      st.t += dt;
      st.v *= Math.exp(-dt * 3.2);
      draw();
      // The clock stops once the band lies still.
      if (!st.live && st.k < 0.004 && st.v < 0.01) {
        Object.assign(st, { k: 0, v: 0, t: 0, last: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.geoboard = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["geoboard"];
}
