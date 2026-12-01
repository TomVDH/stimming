// Menu icon: ladder. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"11.8 11.3 104.4 107.7"};

export const markup = `
                <defs>
                  <linearGradient id="ladder2-cu" x1="0" y1="0" x2="0.6" y2="1">
                    <stop offset="0" stop-color="oklch(0.86 0.11 66)"/>
                    <stop offset="0.45" stop-color="oklch(0.7 0.15 50)"/>
                    <stop offset="1" stop-color="oklch(0.46 0.12 36)"/>
                  </linearGradient>
                  <radialGradient id="ladder2-cast" gradientUnits="userSpaceOnUse" cx="64" cy="60" r="34">
                    <stop offset="0" stop-color="oklch(0.88 0.16 312)" stop-opacity="1"/>
                    <stop offset="1" stop-color="oklch(0.7 0.2 305)" stop-opacity="0"/>
                  </radialGradient>
                  <radialGradient id="ladder2-bloom">
                    <stop offset="0" stop-color="oklch(0.72 0.22 305)" stop-opacity="0.55"/>
                    <stop offset="0.5" stop-color="oklch(0.6 0.22 300)" stop-opacity="0.18"/>
                    <stop offset="1" stop-color="oklch(0.55 0.2 295)" stop-opacity="0"/>
                  </radialGradient>
                  <radialGradient id="ladder2-spot">
                    <stop offset="0" stop-color="#fff"/>
                    <stop offset="0.35" stop-color="oklch(0.92 0.1 320)"/>
                    <stop offset="1" stop-color="oklch(0.8 0.18 310)" stop-opacity="0"/>
                  </radialGradient>
                  <linearGradient id="ladder2-plasma" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="oklch(0.76 0.2 330)"/>
                    <stop offset="0.5" stop-color="oklch(0.72 0.21 300)"/>
                    <stop offset="1" stop-color="oklch(0.76 0.2 330)"/>
                  </linearGradient>
                  <filter id="ladder2-blur" filterUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168"><feGaussianBlur stdDeviation="3"/></filter>
                </defs>
                <!-- The arc lights the air round it: a soft violet bloom. -->
                <circle id="ladder2-bloom" cx="64" cy="60" r="40" fill="url(#ladder2-bloom)"/>
                <!-- Two copper horns flare up from a narrow gap at the foot. -->
                <g id="ladder2-horns">
                  <path d="M61.0 113.0L60.9 109.2L60.6 105.4L60.3 101.7L59.9 98.0L59.3 94.2L58.7 90.6L58.0 86.9L57.1 83.2L56.2 79.6L55.2 76.0L54.1 72.4L52.9 68.9L51.6 65.3L50.2 61.8L48.7 58.3L47.1 54.8L45.4 51.4L43.6 47.9L41.8 44.5L39.8 41.1L37.7 37.8L35.6 34.4L33.3 31.1L31.0 27.8L28.6 24.5L26.0 21.2L23.4 18.0L20.7 14.8A3.5 3.5 0 0 0 15.3 19.2L17.8 22.4L20.2 25.7L22.5 28.9L24.6 32.2L26.7 35.4L28.7 38.7L30.6 42.0L32.5 45.3L34.2 48.6L35.8 51.9L37.3 55.2L38.7 58.5L40.1 61.9L41.3 65.2L42.5 68.6L43.5 71.9L44.5 75.3L45.4 78.7L46.1 82.1L46.8 85.5L47.4 88.9L47.9 92.3L48.3 95.7L48.6 99.1L48.9 102.6L49.0 106.0L49.0 109.5L49.0 113.0A6 6 0 0 0 61.0 113.0Z" fill="url(#ladder2-cu)"/>
                  <path d="M67.0 113.0L67.1 109.2L67.4 105.4L67.7 101.7L68.1 98.0L68.7 94.2L69.3 90.6L70.0 86.9L70.9 83.2L71.8 79.6L72.8 76.0L73.9 72.4L75.1 68.9L76.4 65.3L77.8 61.8L79.3 58.3L80.9 54.8L82.6 51.4L84.4 47.9L86.2 44.5L88.2 41.1L90.3 37.8L92.4 34.4L94.7 31.1L97.0 27.8L99.4 24.5L102.0 21.2L104.6 18.0L107.3 14.8A3.5 3.5 0 0 1 112.7 19.2L110.2 22.4L107.8 25.7L105.5 28.9L103.4 32.2L101.3 35.4L99.3 38.7L97.4 42.0L95.5 45.3L93.8 48.6L92.2 51.9L90.7 55.2L89.3 58.5L87.9 61.9L86.7 65.2L85.5 68.6L84.5 71.9L83.5 75.3L82.6 78.7L81.9 82.1L81.2 85.5L80.6 88.9L80.1 92.3L79.7 95.7L79.4 99.1L79.1 102.6L79.0 106.0L79.0 109.5L79.0 113.0A6 6 0 0 1 67.0 113.0Z" fill="url(#ladder2-cu)"/>
                  <path d="M61.0 113.0L60.9 109.2L60.6 105.4L60.3 101.7L59.9 98.0L59.3 94.2L58.7 90.6L58.0 86.9L57.1 83.2L56.2 79.6L55.2 76.0L54.1 72.4L52.9 68.9L51.6 65.3L50.2 61.8L48.7 58.3L47.1 54.8L45.4 51.4L43.6 47.9L41.8 44.5L39.8 41.1L37.7 37.8L35.6 34.4L33.3 31.1L31.0 27.8L28.6 24.5L26.0 21.2L23.4 18.0L20.7 14.8A3.5 3.5 0 0 0 15.3 19.2L17.8 22.4L20.2 25.7L22.5 28.9L24.6 32.2L26.7 35.4L28.7 38.7L30.6 42.0L32.5 45.3L34.2 48.6L35.8 51.9L37.3 55.2L38.7 58.5L40.1 61.9L41.3 65.2L42.5 68.6L43.5 71.9L44.5 75.3L45.4 78.7L46.1 82.1L46.8 85.5L47.4 88.9L47.9 92.3L48.3 95.7L48.6 99.1L48.9 102.6L49.0 106.0L49.0 109.5L49.0 113.0A6 6 0 0 0 61.0 113.0Z" fill="url(#lit)"/>
                  <path d="M67.0 113.0L67.1 109.2L67.4 105.4L67.7 101.7L68.1 98.0L68.7 94.2L69.3 90.6L70.0 86.9L70.9 83.2L71.8 79.6L72.8 76.0L73.9 72.4L75.1 68.9L76.4 65.3L77.8 61.8L79.3 58.3L80.9 54.8L82.6 51.4L84.4 47.9L86.2 44.5L88.2 41.1L90.3 37.8L92.4 34.4L94.7 31.1L97.0 27.8L99.4 24.5L102.0 21.2L104.6 18.0L107.3 14.8A3.5 3.5 0 0 1 112.7 19.2L110.2 22.4L107.8 25.7L105.5 28.9L103.4 32.2L101.3 35.4L99.3 38.7L97.4 42.0L95.5 45.3L93.8 48.6L92.2 51.9L90.7 55.2L89.3 58.5L87.9 61.9L86.7 65.2L85.5 68.6L84.5 71.9L83.5 75.3L82.6 78.7L81.9 82.1L81.2 85.5L80.6 88.9L80.1 92.3L79.7 95.7L79.4 99.1L79.1 102.6L79.0 106.0L79.0 109.5L79.0 113.0A6 6 0 0 1 67.0 113.0Z" fill="url(#lit)"/>
                  <g id="ladder2-lit-horns" fill="url(#ladder2-cast)">
                    <path d="M61.0 113.0L60.9 109.2L60.6 105.4L60.3 101.7L59.9 98.0L59.3 94.2L58.7 90.6L58.0 86.9L57.1 83.2L56.2 79.6L55.2 76.0L54.1 72.4L52.9 68.9L51.6 65.3L50.2 61.8L48.7 58.3L47.1 54.8L45.4 51.4L43.6 47.9L41.8 44.5L39.8 41.1L37.7 37.8L35.6 34.4L33.3 31.1L31.0 27.8L28.6 24.5L26.0 21.2L23.4 18.0L20.7 14.8A3.5 3.5 0 0 0 15.3 19.2L17.8 22.4L20.2 25.7L22.5 28.9L24.6 32.2L26.7 35.4L28.7 38.7L30.6 42.0L32.5 45.3L34.2 48.6L35.8 51.9L37.3 55.2L38.7 58.5L40.1 61.9L41.3 65.2L42.5 68.6L43.5 71.9L44.5 75.3L45.4 78.7L46.1 82.1L46.8 85.5L47.4 88.9L47.9 92.3L48.3 95.7L48.6 99.1L48.9 102.6L49.0 106.0L49.0 109.5L49.0 113.0A6 6 0 0 0 61.0 113.0Z"/>
                    <path d="M67.0 113.0L67.1 109.2L67.4 105.4L67.7 101.7L68.1 98.0L68.7 94.2L69.3 90.6L70.0 86.9L70.9 83.2L71.8 79.6L72.8 76.0L73.9 72.4L75.1 68.9L76.4 65.3L77.8 61.8L79.3 58.3L80.9 54.8L82.6 51.4L84.4 47.9L86.2 44.5L88.2 41.1L90.3 37.8L92.4 34.4L94.7 31.1L97.0 27.8L99.4 24.5L102.0 21.2L104.6 18.0L107.3 14.8A3.5 3.5 0 0 1 112.7 19.2L110.2 22.4L107.8 25.7L105.5 28.9L103.4 32.2L101.3 35.4L99.3 38.7L97.4 42.0L95.5 45.3L93.8 48.6L92.2 51.9L90.7 55.2L89.3 58.5L87.9 61.9L86.7 65.2L85.5 68.6L84.5 71.9L83.5 75.3L82.6 78.7L81.9 82.1L81.2 85.5L80.6 88.9L80.1 92.3L79.7 95.7L79.4 99.1L79.1 102.6L79.0 106.0L79.0 109.5L79.0 113.0A6 6 0 0 1 67.0 113.0Z"/>
                  </g>
                  <path d="M61.0 113.0L60.9 109.2L60.6 105.4L60.3 101.7L59.9 98.0L59.3 94.2L58.7 90.6L58.0 86.9L57.1 83.2L56.2 79.6L55.2 76.0L54.1 72.4L52.9 68.9L51.6 65.3L50.2 61.8L48.7 58.3L47.1 54.8L45.4 51.4L43.6 47.9L41.8 44.5L39.8 41.1L37.7 37.8L35.6 34.4L33.3 31.1L31.0 27.8L28.6 24.5L26.0 21.2L23.4 18.0L20.7 14.8A3.5 3.5 0 0 0 15.3 19.2L17.8 22.4L20.2 25.7L22.5 28.9L24.6 32.2L26.7 35.4L28.7 38.7L30.6 42.0L32.5 45.3L34.2 48.6L35.8 51.9L37.3 55.2L38.7 58.5L40.1 61.9L41.3 65.2L42.5 68.6L43.5 71.9L44.5 75.3L45.4 78.7L46.1 82.1L46.8 85.5L47.4 88.9L47.9 92.3L48.3 95.7L48.6 99.1L48.9 102.6L49.0 106.0L49.0 109.5L49.0 113.0A6 6 0 0 0 61.0 113.0Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                  <path d="M67.0 113.0L67.1 109.2L67.4 105.4L67.7 101.7L68.1 98.0L68.7 94.2L69.3 90.6L70.0 86.9L70.9 83.2L71.8 79.6L72.8 76.0L73.9 72.4L75.1 68.9L76.4 65.3L77.8 61.8L79.3 58.3L80.9 54.8L82.6 51.4L84.4 47.9L86.2 44.5L88.2 41.1L90.3 37.8L92.4 34.4L94.7 31.1L97.0 27.8L99.4 24.5L102.0 21.2L104.6 18.0L107.3 14.8A3.5 3.5 0 0 1 112.7 19.2L110.2 22.4L107.8 25.7L105.5 28.9L103.4 32.2L101.3 35.4L99.3 38.7L97.4 42.0L95.5 45.3L93.8 48.6L92.2 51.9L90.7 55.2L89.3 58.5L87.9 61.9L86.7 65.2L85.5 68.6L84.5 71.9L83.5 75.3L82.6 78.7L81.9 82.1L81.2 85.5L80.6 88.9L80.1 92.3L79.7 95.7L79.4 99.1L79.1 102.6L79.0 106.0L79.0 109.5L79.0 113.0A6 6 0 0 1 67.0 113.0Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                </g>
                <!-- The arc: a blurred glow, a fat plasma ribbon, a white-hot core. -->
                <g id="ladder2-arc" stroke-linecap="round" stroke-linejoin="round">
                  <path id="ladder2-halo" fill="none" stroke="oklch(0.62 0.24 302)" stroke-width="15" filter="url(#ladder2-blur)"/>
                  <path id="ladder2-sheath" fill="url(#ladder2-plasma)"/>
                  <path id="ladder2-core" fill="none" stroke="oklch(0.995 0.015 310)" stroke-width="2.2"/>
                  <circle id="ladder2-spot-l" r="4.5" fill="url(#ladder2-spot)"/>
                  <circle id="ladder2-spot-r" r="4.5" fill="url(#ladder2-spot)"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'ladder');
  // Jacob's ladder: two copper horns, a fat violet arc between them.
  // Hover strikes the arc at the neck; it climbs, swells and snaps.
  // The pointer is a breath that bows the arc away from it.
  // The arc casts violet light on the copper near it.
  {
    const arcG = $('ladder2-arc'), bloom = $('ladder2-bloom'), cast = $('ladder2-cast');
    const halo = $('ladder2-halo'), sheath = $('ladder2-sheath'), core = $('ladder2-core');
    const spotL = $('ladder2-spot-l'), spotR = $('ladder2-spot-r');
    // h is the height, lean bends it, t drives the writhe.
    // brk opens the snap gap, fl is the flash.
    const P = { h: 0.62, lean: 0, t: 0.6, brk: 0, fl: 0 };
    // The left horn's centre line is a quadratic curve.
    const F = [55, 113], C = [55, 62], T = [18, 17];
    const q = (t, i) => (1 - t) ** 2 * F[i] + 2 * (1 - t) * t * C[i] + t * t * T[i];
    const dq = (t, i) => 2 * (1 - t) * (C[i] - F[i]) + 2 * t * (T[i] - C[i]);
    // This finds the inner edge of the left horn at height y.
    const edge = y => {
      let a = 0, b = 1;
      for (let i = 0; i < 18; i++) { const m = (a + b) / 2; q(m, 1) > y ? (a = m) : (b = m); }
      const t = (a + b) / 2, dx = dq(t, 0), dy = dq(t, 1), m = Math.hypot(dx, dy), hw = (12 - 5 * t) / 2;
      return q(t, 0) - (dy / m) * hw - 1.2;
    };
    const f = v => v.toFixed(1);
    // A Catmull-Rom run through points, as cubic segments.
    const smooth = (r, head) => {
      let d = `${head}${f(r[0][0])} ${f(r[0][1])}`;
      for (let i = 0; i < r.length - 1; i++) {
        const a = r[Math.max(0, i - 1)], b = r[i], c = r[i + 1], e = r[Math.min(r.length - 1, i + 2)];
        d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
      }
      return d;
    };
    const draw = () => {
      const y0 = 102 - 76 * P.h, xl = edge(y0), xr = 128 - xl, n = 15;
      // A higher arc is longer, bows more, swells and writhes harder.
      const bow = 6 + 16 * P.h, amp = 1.2 + 2.6 * P.h, fat = 2 + 3.2 * P.h;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1), s = Math.sin(Math.PI * k), inner = i > 0 && i < n - 1;
        const jx = inner ? 0.6 * amp * Math.sin(P.t * 5.3 + i * 4.1) : 0;
        const jy = inner ? amp * Math.sin(P.t * 7.1 + i * 2.39) * Math.sin(P.t * 3.1 + i * 1.7) : 0;
        pts.push([xl + (xr - xl) * k + P.lean * 11 * s + jx, y0 - bow * s + jy, 0.7 + fat * Math.pow(s, 0.7)]);
      }
      // The snap opens a gap in the middle; each half falls back.
      const cut = (n - 1) / 2 * (1 - P.brk);
      const runs = P.brk > 0 ? [pts.slice(0, Math.floor(cut) + 1), pts.slice(n - 1 - Math.floor(cut))] : [pts];
      let line = '', soft = '', rib = '';
      runs.forEach(r => {
        if (r.length < 2) return;
        line += r.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('');
        soft += smooth(r, 'M');
        // The ribbon offsets each point along its normal by its half width.
        const up = [], dn = [];
        r.forEach((p, i) => {
          const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
          const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
          up.push([p[0] - (dy / m) * p[2], p[1] + (dx / m) * p[2]]);
          dn.push([p[0] + (dy / m) * p[2], p[1] - (dx / m) * p[2]]);
        });
        // The sheath is smooth; the core inside it stays jagged.
        rib += smooth(up, 'M') + smooth(dn.reverse(), 'L') + 'Z';
      });
      halo.setAttribute('d', soft);
      core.setAttribute('d', line);
      sheath.setAttribute('d', rib);
      spotL.setAttribute('cx', f(xl)); spotL.setAttribute('cy', f(y0));
      spotR.setAttribute('cx', f(xr)); spotR.setAttribute('cy', f(y0));
      // The bloom and the copper cast follow the arc's middle.
      const mx = 64 + P.lean * 11, my = y0 - bow * 0.8, flick = 0.88 + 0.12 * Math.sin(P.t * 23) * Math.sin(P.t * 9);
      bloom.setAttribute('cx', f(mx)); bloom.setAttribute('cy', f(my));
      bloom.setAttribute('r', f(26 + 12 * P.h + 16 * P.fl));
      bloom.setAttribute('opacity', Math.min(1, (0.7 + 0.3 * P.h) * flick * (1 - 0.7 * P.brk) + P.fl).toFixed(2));
      cast.setAttribute('cx', f(mx)); cast.setAttribute('cy', f(my));
      cast.setAttribute('r', f(30 + 12 * P.h + 10 * P.fl));
      halo.setAttribute('stroke-width', f(10 + 5 * P.h + 8 * P.fl));
    };
    draw();
    let tl = null;
    // The arc strikes at the neck with a flash, climbs, then snaps.
    const play = () => {
      tl?.kill();
      const climb = gsap.timeline({ repeat: -1, repeatDelay: 0.1 })
        .set(P, { h: 0, brk: 0 })
        .set(arcG, { opacity: 1 })
        .fromTo(P, { fl: 0.6 }, { fl: 0, duration: 0.25, ease: 'power2.out' }, '<')
        .to(P, { h: 1, duration: 1.5, ease: 'sine.in' }, '<')
        .to(P, { fl: 0.9, duration: 0.05, ease: 'none' })
        .to(P, { brk: 1, fl: 0, duration: 0.18, ease: 'power2.out' })
        .to(arcG, { opacity: 0, duration: 0.12, ease: 'none' }, '<0.06');
      tl = gsap.timeline()
        .add(climb, 0)
        .add(gsap.to(P, { t: '+=40', duration: 40, ease: 'none', repeat: -1, onUpdate: draw }), 0);
      return tl;
    };
    const rest = () => {
      tl?.kill();
      tl = null;
      gsap.to(arcG, { opacity: 1, duration: 0.2, overwrite: true });
      gsap.to(P, { h: 0.62, lean: 0, t: 0.6, brk: 0, fl: 0, duration: 0.5, ease: 'power2.inOut', overwrite: true, onUpdate: draw });
    };
    // The breath from the pointer bows the arc away from it.
    const move = p => {
      if (!p) return;
      gsap.to(P, { lean: Math.max(-1, Math.min(1, (64 - p[0]) / 40)), duration: 0.4, ease: 'power2.out', overwrite: 'auto', onUpdate: draw });
    };
    // The main shelf passes the pointer in viewBox units; focus passes none.
    toys.ladder = {
      enter(p) { if (!tl) play(); move(p); },
      move,
      leave() { rest(); },
      play,
      rest,
    };
  }
  return toys["ladder"];
}
