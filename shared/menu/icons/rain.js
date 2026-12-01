// Menu icon: rain. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 9 110 110"};

export const markup = `
              <!-- A dusk pane: drops run down it past still beads. -->
              <linearGradient id="rain-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.25 0.06 278)"/><stop offset="0.58" stop-color="oklch(0.33 0.085 308)"/><stop offset="1" stop-color="oklch(0.52 0.12 40)"/></linearGradient>
              <radialGradient id="rain-lens" cx="0.5" cy="0.72" r="0.62"><stop offset="0" stop-color="oklch(0.95 0.08 80)"/><stop offset="0.5" stop-color="oklch(0.62 0.07 300)"/><stop offset="1" stop-color="oklch(0.2 0.04 275)"/></radialGradient>
              <radialGradient id="rain-amber"><stop offset="0" stop-color="oklch(0.8 0.13 70)" stop-opacity="0.55"/><stop offset="1" stop-color="oklch(0.8 0.13 70)" stop-opacity="0"/></radialGradient>
              <radialGradient id="rain-teal"><stop offset="0" stop-color="oklch(0.72 0.12 195)" stop-opacity="0.28"/><stop offset="1" stop-color="oklch(0.72 0.12 195)" stop-opacity="0"/></radialGradient>
              <clipPath id="rain-clip"><rect x="9" y="9" width="110" height="110" rx="9"/></clipPath>
              <rect x="9" y="9" width="110" height="110" rx="9" fill="url(#rain-dusk)"/>
              <g clip-path="url(#rain-clip)">
                <circle cx="34" cy="96" r="34" fill="url(#rain-amber)"/>
                <circle cx="98" cy="42" r="26" fill="url(#rain-teal)"/>
                <path id="rain-tracks" fill="none" stroke="#fff" stroke-opacity="0.06" stroke-width="1.5" stroke-linejoin="round"/>
                <circle cx="24" cy="52" r="1.9" fill="url(#rain-lens)"/><circle cx="23.43" cy="51.32" r="0.49" fill="#fff" fill-opacity="0.9"/><circle cx="46" cy="20" r="1.5" fill="url(#rain-lens)"/><circle cx="45.55" cy="19.46" r="0.39" fill="#fff" fill-opacity="0.9"/><circle cx="62" cy="92" r="2.1" fill="url(#rain-lens)"/><circle cx="61.37" cy="91.24" r="0.55" fill="#fff" fill-opacity="0.9"/><circle cx="102" cy="84" r="1.6" fill="url(#rain-lens)"/><circle cx="101.52" cy="83.42" r="0.42" fill="#fff" fill-opacity="0.9"/><circle cx="92" cy="108" r="1.3" fill="url(#rain-lens)"/><circle cx="91.61" cy="107.53" r="0.34" fill="#fff" fill-opacity="0.9"/>
                <g id="rain-streaks"></g>
              </g>
              <rect x="9" y="9" width="110" height="110" rx="9" fill="url(#lit)" opacity="0.45"/>
              <rect x="9" y="9" width="110" height="110" rx="9" fill="none" stroke="url(#rim)" stroke-width="1.5"/>
            `;

export function draw(svg) {
  const { gsap, el, d, $, toys, loop } = context(svg, 'rain');
  // Rain on glass: drops run down the pane and leave wet tracks.
  {
    const st = { t: 0 }, F2 = n => n.toFixed(2);
    // A lane: curve, rest place, track length, drop size, laps, seed.
    const LANES = [
      [[34, -14, 36, 30, 31, 80, 34, 142], 0.62, 84, 4.4, 1, 1],
      [[58, -14, 56, 30, 60, 84, 57, 142], 0.36, 46, 2.5, 2, 2],
      [[80, -14, 82, 34, 78, 86, 81, 142], 0.76, 96, 3.5, 1, 8],
      [[100, -14, 99, 30, 102, 80, 100, 142], 0.5, 58, 2.9, 2, 3],
      [[20, -14, 19, 30, 22, 80, 20, 142], 0.3, 34, 2, 2, 4],
      [[112, -14, 113, 30, 110, 80, 112, 142], 0.26, 28, 1.8, 1, 5],
      [[46, -14, 47, 30, 44, 80, 46, 142], 0.86, 62, 2.2, 2, 6],
    ].map(([c, rest, L, r, k, seed]) => {
      const head = true;
      let s = seed * 7919, off = 0, from = 0, to = 0, at0 = 0, gap = 1;
      const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const pts = [], len = [0];
      for (let i = 0, next = 0; i <= 120; i++) {
        const t = i / 120, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, g = t * t * t;
        const dx = 3 * u * u * (c[2] - c[0]) + 6 * u * t * (c[4] - c[2]) + 3 * t * t * (c[6] - c[4]);
        const dy = 3 * u * u * (c[3] - c[1]) + 6 * u * t * (c[5] - c[3]) + 3 * t * t * (c[7] - c[5]), m = Math.hypot(dx, dy);
        // Straight legs between sideways offsets make the path jagged.
        if (i >= next) { from = off; to = (R() - 0.5) * 2.2; gap = 14 + Math.floor(R() * 16); at0 = i; next = i + gap; }
        off = from + (to - from) * ((i - at0) / gap);
        pts.push([a * c[0] + b * c[2] + e * c[4] + g * c[6] - (dy / m) * off, a * c[1] + b * c[3] + e * c[5] + g * c[7] + (dx / m) * off]);
        if (i) len[i] = len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      }
      const total = len[120];
      const nodes = [
        el('path', { fill: 'oklch(0.9 0.03 240)', 'fill-opacity': 0.13 }, $('rain-streaks')),
        el('path', { fill: 'oklch(0.97 0.015 230)', 'fill-opacity': 0.22 }, $('rain-streaks')),
      ];
      if (head) {
        nodes.push(el('ellipse', { rx: r, ry: F2(r * 1.22), fill: 'url(#rain-lens)' }, $('rain-streaks')));
        nodes.push(el('circle', { r: F2(r * 0.24), fill: '#fff' }, $('rain-streaks')));
      }
      // The head runs past the end, so the tail clears the pane first.
      return { pts, len, total, span: total + L * 1.2, rest: rest * total, L, r, k, head, nodes };
    });
    const at = (l, s) => {
      s = Math.max(0, Math.min(l.total, s));
      let i = 1;
      while (i < 120 && l.len[i] < s) i++;
      const a = (s - l.len[i - 1]) / (l.len[i] - l.len[i - 1] || 1), p = l.pts[i - 1], q = l.pts[i];
      return [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a];
    };
    // A track keeps one width; only its far end thins out.
    const ribbon = (l, h, L, w) => {
      const a = [], b = [];
      for (let i = 0; i <= 30; i++) {
        const u = i / 30, s = h - L * (1 - u), p = at(l, s), q = at(l, s + 0.6), dx = q[0] - p[0], dy = q[1] - p[1], m = Math.hypot(dx, dy) || 1;
        const n = w * Math.min(1, u * 5);
        a.push(`${F2(p[0] - (dy / m) * n)} ${F2(p[1] + (dx / m) * n)}`);
        b.unshift(`${F2(p[0] + (dy / m) * n)} ${F2(p[1] - (dx / m) * n)}`);
      }
      return `M${a.concat(b).join('L')}Z`;
    };
    const draw = () => LANES.forEach(l => {
      const h = (l.rest + l.k * l.span * st.t) % l.span, e = l.head;
      l.nodes[0].setAttribute('d', ribbon(l, h, l.L, l.r * 0.8));
      l.nodes[1].setAttribute('d', ribbon(l, h - l.r, l.L * 0.5, l.r * 0.13));
      if (!e) return;
      const p = at(l, h);
      l.nodes[2].setAttribute('cx', F2(p[0]));
      l.nodes[2].setAttribute('cy', F2(p[1]));
      l.nodes[3].setAttribute('cx', F2(p[0] - l.r * 0.3));
      l.nodes[3].setAttribute('cy', F2(p[1] - l.r * 0.5));
    });
    $('rain-tracks').setAttribute('d', LANES.map(l => 'M' + l.pts.filter((_, i) => i % 3 === 0).map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')).join(''));
    draw();
    toys.rain = {
      // Each lane runs whole laps per loop, so the loop is seamless.
      play: () => gsap.fromTo(st, { t: st.t % 1 }, { t: (st.t % 1) + 1, duration: 2.6, ease: 'none', repeat: -1, overwrite: true, onUpdate: draw }),
      // The drops coast down to their places.
      rest: () => gsap.to(st, { t: Math.ceil(st.t), duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate: draw }),
    };
  }
  return toys["rain"];
}
