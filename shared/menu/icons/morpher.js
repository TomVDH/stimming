// Menu icon: morpher. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <radialGradient id="m-mint" gradientUnits="userSpaceOnUse" cx="92" cy="38" r="34"><stop offset="0.35" style="stop-color: oklch(0.88 0.13 165)"/><stop offset="1" style="stop-color: oklch(0.88 0.13 165)" stop-opacity="0"/></radialGradient>
              <path class="m-goo" d="M84.3 24L86 23.2L88 22.5L90 22.1L92 22L94 22.1L96 22.5L98 23.2L99.7 24L100 24.1L102 25.5L102.6 26L104 27.4L104.5 28L105.9 30L106 30.3L106.8 32L107.5 34L107.9 36L108 38L107.9 40L107.5 42L106.8 44L106 45.7L105.9 46L104.5 48L104 48.6L102.6 50L102 50.5L100 51.9L99.7 52L98 52.8L96 53.5L94 53.9L93.3 54L92 54.2L90 54.4L88 54.7L86 55L84 55.8L83.8 56L82.1 58L82 58.1L81.2 60L80.6 62L80.2 64L80 66L80 68L80 68L80 70L80 72L80 74L80 76L80 78L80 80L80 82L80 84L80 86L80 88L79.9 90L79.4 92L78.6 94L78 95.2L77.5 96L76 97.8L75.8 98L74 99.5L73.2 100L72 100.6L70 101.4L68 101.9L66 102L64 102L62 102L60 102L58 102L56 102L54 102L52 102L50 102L48 102L46 102L44 102L42 102L40 102L38 102L36 101.9L34 101.4L32 100.6L30.8 100L30 99.5L28.2 98L28 97.8L26.5 96L26 95.2L25.4 94L24.6 92L24.1 90L24 88L24 86L24 84L24 82L24 80L24 78L24 76L24 74L24 72L24 70L24 68L24 66L24 64L24 62L24 60L24.1 58L24.6 56L25.4 54L26 52.8L26.5 52L28 50.2L28.2 50L30 48.5L30.8 48L32 47.4L34 46.6L36 46.1L38 46L40 46L42 46L44 46L46 46L48 46L50 46L52 46L54 46L56 46L58 46L60 46L60 46L62 46L64 45.8L66 45.5L68 45.1L70 44.6L71.7 44L72 43.8L73.7 42L74 41.6L74.6 40L75.2 38L75.8 36L76 35.5L76.4 34L77.2 32L78 30.3L78.1 30L79.5 28L80 27.4L81.4 26L82 25.5L84 24.1Z" fill="url(#m-goo)"/>
              <path class="m-goo" d="M84.3 24L86 23.2L88 22.5L90 22.1L92 22L94 22.1L96 22.5L98 23.2L99.7 24L100 24.1L102 25.5L102.6 26L104 27.4L104.5 28L105.9 30L106 30.3L106.8 32L107.5 34L107.9 36L108 38L107.9 40L107.5 42L106.8 44L106 45.7L105.9 46L104.5 48L104 48.6L102.6 50L102 50.5L100 51.9L99.7 52L98 52.8L96 53.5L94 53.9L93.3 54L92 54.2L90 54.4L88 54.7L86 55L84 55.8L83.8 56L82.1 58L82 58.1L81.2 60L80.6 62L80.2 64L80 66L80 68L80 68L80 70L80 72L80 74L80 76L80 78L80 80L80 82L80 84L80 86L80 88L79.9 90L79.4 92L78.6 94L78 95.2L77.5 96L76 97.8L75.8 98L74 99.5L73.2 100L72 100.6L70 101.4L68 101.9L66 102L64 102L62 102L60 102L58 102L56 102L54 102L52 102L50 102L48 102L46 102L44 102L42 102L40 102L38 102L36 101.9L34 101.4L32 100.6L30.8 100L30 99.5L28.2 98L28 97.8L26.5 96L26 95.2L25.4 94L24.6 92L24.1 90L24 88L24 86L24 84L24 82L24 80L24 78L24 76L24 74L24 72L24 70L24 68L24 66L24 64L24 62L24 60L24.1 58L24.6 56L25.4 54L26 52.8L26.5 52L28 50.2L28.2 50L30 48.5L30.8 48L32 47.4L34 46.6L36 46.1L38 46L40 46L42 46L44 46L46 46L48 46L50 46L52 46L54 46L56 46L58 46L60 46L60 46L62 46L64 45.8L66 45.5L68 45.1L70 44.6L71.7 44L72 43.8L73.7 42L74 41.6L74.6 40L75.2 38L75.8 36L76 35.5L76.4 34L77.2 32L78 30.3L78.1 30L79.5 28L80 27.4L81.4 26L82 25.5L84 24.1Z" fill="url(#m-mint)"/>
              <path class="m-goo" d="M84.3 24L86 23.2L88 22.5L90 22.1L92 22L94 22.1L96 22.5L98 23.2L99.7 24L100 24.1L102 25.5L102.6 26L104 27.4L104.5 28L105.9 30L106 30.3L106.8 32L107.5 34L107.9 36L108 38L107.9 40L107.5 42L106.8 44L106 45.7L105.9 46L104.5 48L104 48.6L102.6 50L102 50.5L100 51.9L99.7 52L98 52.8L96 53.5L94 53.9L93.3 54L92 54.2L90 54.4L88 54.7L86 55L84 55.8L83.8 56L82.1 58L82 58.1L81.2 60L80.6 62L80.2 64L80 66L80 68L80 68L80 70L80 72L80 74L80 76L80 78L80 80L80 82L80 84L80 86L80 88L79.9 90L79.4 92L78.6 94L78 95.2L77.5 96L76 97.8L75.8 98L74 99.5L73.2 100L72 100.6L70 101.4L68 101.9L66 102L64 102L62 102L60 102L58 102L56 102L54 102L52 102L50 102L48 102L46 102L44 102L42 102L40 102L38 102L36 101.9L34 101.4L32 100.6L30.8 100L30 99.5L28.2 98L28 97.8L26.5 96L26 95.2L25.4 94L24.6 92L24.1 90L24 88L24 86L24 84L24 82L24 80L24 78L24 76L24 74L24 72L24 70L24 68L24 66L24 64L24 62L24 60L24.1 58L24.6 56L25.4 54L26 52.8L26.5 52L28 50.2L28.2 50L30 48.5L30.8 48L32 47.4L34 46.6L36 46.1L38 46L40 46L42 46L44 46L46 46L48 46L50 46L52 46L54 46L56 46L58 46L60 46L60 46L62 46L64 45.8L66 45.5L68 45.1L70 44.6L71.7 44L72 43.8L73.7 42L74 41.6L74.6 40L75.2 38L75.8 36L76 35.5L76.4 34L77.2 32L78 30.3L78.1 30L79.5 28L80 27.4L81.4 26L82 25.5L84 24.1Z" fill="url(#lit)"/>
              <path class="m-goo" d="M84.3 24L86 23.2L88 22.5L90 22.1L92 22L94 22.1L96 22.5L98 23.2L99.7 24L100 24.1L102 25.5L102.6 26L104 27.4L104.5 28L105.9 30L106 30.3L106.8 32L107.5 34L107.9 36L108 38L107.9 40L107.5 42L106.8 44L106 45.7L105.9 46L104.5 48L104 48.6L102.6 50L102 50.5L100 51.9L99.7 52L98 52.8L96 53.5L94 53.9L93.3 54L92 54.2L90 54.4L88 54.7L86 55L84 55.8L83.8 56L82.1 58L82 58.1L81.2 60L80.6 62L80.2 64L80 66L80 68L80 68L80 70L80 72L80 74L80 76L80 78L80 80L80 82L80 84L80 86L80 88L79.9 90L79.4 92L78.6 94L78 95.2L77.5 96L76 97.8L75.8 98L74 99.5L73.2 100L72 100.6L70 101.4L68 101.9L66 102L64 102L62 102L60 102L58 102L56 102L54 102L52 102L50 102L48 102L46 102L44 102L42 102L40 102L38 102L36 101.9L34 101.4L32 100.6L30.8 100L30 99.5L28.2 98L28 97.8L26.5 96L26 95.2L25.4 94L24.6 92L24.1 90L24 88L24 86L24 84L24 82L24 80L24 78L24 76L24 74L24 72L24 70L24 68L24 66L24 64L24 62L24 60L24.1 58L24.6 56L25.4 54L26 52.8L26.5 52L28 50.2L28.2 50L30 48.5L30.8 48L32 47.4L34 46.6L36 46.1L38 46L40 46L42 46L44 46L46 46L48 46L50 46L52 46L54 46L56 46L58 46L60 46L60 46L62 46L64 45.8L66 45.5L68 45.1L70 44.6L71.7 44L72 43.8L73.7 42L74 41.6L74.6 40L75.2 38L75.8 36L76 35.5L76.4 34L77.2 32L78 30.3L78.1 30L79.5 28L80 27.4L81.4 26L82 25.5L84 24.1Z" fill="none" stroke="url(#rim)" stroke-width="1.6"/>
            `;

export function draw(svg) {
  const { gsap, d, $, $$, toys, loop } = context(svg, 'morpher');
  // The seven main icons answer the pointer and never play on their own.
  // Each art fills the same 104-unit square, centred at 64 64.
  // enter, move and leave get a point in viewBox units, or null from the keyboard.

  // Morpher: a glossy square of goo; a mint drop follows the pointer and melts in.
  // The goo is a distance field, traced to a path by marching squares.
  {
    const gooPaths = [...$$('.m-goo')], mint = $('m-mint');
    const REST = { x: 92, y: 38 }, BOX = [10, 10, 120, 118], o = { ...REST };
    const f1 = n => Math.round(n * 10) / 10;
    const sdCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
    const sdBox = (x, y, cx, cy, hw, hh, r) => {
      const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    };
    // The smooth minimum melts the drop into the square.
    const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
    const goo = (x, y) => smin(sdBox(x, y, 52, 74, 28, 28, 14), sdCircle(x, y, o.x, o.y, 16), 16);
    // The zero line of the field, as closed loops, on a grid of 2.
    const trace = () => {
      const [x0, y0, x1, y1] = BOX, s = 2, nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1;
      const g = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = goo(x0 + i * s, y0 + j * s);
      const v = (i, j) => g[j * nx + i], pts = new Map(), adj = new Map();
      const ep = (i, j, h) => {
        const key = 2 * (j * nx + i) + (h ? 0 : 1);
        if (!pts.has(key)) { const a = v(i, j), b = h ? v(i + 1, j) : v(i, j + 1), t = a / (a - b); pts.set(key, h ? [x0 + (i + t) * s, y0 + j * s] : [x0 + i * s, y0 + (j + t) * s]); }
        return key;
      };
      const link = (a, b) => { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); adj.get(b).push(a); };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
        const idx = (a < 0 ? 8 : 0) | (b < 0 ? 4 : 0) | (c < 0 ? 2 : 0) | (d < 0 ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const T = () => ep(i, j, true), R = () => ep(i + 1, j, false), B = () => ep(i, j + 1, true), L = () => ep(i, j, false), mid = a + b + c + d < 0;
        if (idx === 1 || idx === 14) link(L(), B()); else if (idx === 2 || idx === 13) link(B(), R()); else if (idx === 3 || idx === 12) link(L(), R());
        else if (idx === 4 || idx === 11) link(T(), R()); else if (idx === 6 || idx === 9) link(T(), B()); else if (idx === 7 || idx === 8) link(L(), T());
        else if (idx === 5) { if (mid) { link(L(), T()); link(B(), R()); } else { link(T(), R()); link(L(), B()); } }
        else if (mid) { link(T(), R()); link(L(), B()); } else { link(L(), T()); link(B(), R()); }
      }
      const seen = new Set();
      let out = '';
      for (const start of adj.keys()) {
        if (seen.has(start)) continue;
        const loop = [];
        let prev = -1, cur = start;
        while (cur !== undefined && !seen.has(cur)) { seen.add(cur); loop.push(pts.get(cur)); const nb = adj.get(cur), nx2 = nb[0] !== prev ? nb[0] : nb[1]; prev = cur; cur = nx2; }
        if (loop.length > 2) out += 'M' + loop.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L') + 'Z';
      }
      return out;
    };
    const draw = () => {
      const d = trace();
      gooPaths.forEach(q => q.setAttribute('d', d));
      mint.setAttribute('cx', f1(o.x)); mint.setAttribute('cy', f1(o.y));
    };
    const aim = q => q && gsap.to(o, { x: Math.min(94, Math.max(30, q[0])), y: Math.min(98, Math.max(36, q[1])), duration: 0.55, ease: 'power3.out', overwrite: true, onUpdate: draw });
    toys.morpher = {
      enter: q => aim(q || [70, 60]), move: aim,
      leave: () => gsap.to(o, { ...REST, duration: 1.1, ease: 'elastic.out(1, 0.5)', overwrite: true, onUpdate: draw }),
    };
  }
  return toys["morpher"];
}
