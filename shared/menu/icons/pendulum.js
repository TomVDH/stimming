// Menu icon: pendulum. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"id":"pend-art","viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { gsap, TAU, el, d, $, toys, loop } = context(svg, 'pendulum');
  // Pendulum wave: an isometric rail block; the bobs swing out of its side.
  // Bob k makes 8 + k swings in PEND_T, so the loop is seamless.
  {
    const N = 6, PEND_T = 9, AMP = 0.42, S = 96, OX = 20, OY = 20, F = k => (8 + k) / PEND_T;
    const r2 = n => +n.toFixed(2);
    const P = (x, y, z) => [OX + (x - y) * 0.866 * S, OY + (x + y) * 0.5 * S - z * S];
    const XK = k => 0.08 + 0.168 * k, LK = k => 0.8 - 0.075 * k, RB = 6.6, HUE = k => 28 + (k * 288) / (N - 1);
    const x0 = -0.04, x1 = 1.04, y0 = -0.05, y1 = 0.05, z1 = 0.1;
    const poly = pts => 'M' + pts.map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';
    // Faces: top, long side, end cap.
    const FACES = [
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
      [[x0, y1, z1], [x1, y1, z1], [x1, y1, 0], [x0, y1, 0]],
      [[x1, y0, z1], [x1, y1, z1], [x1, y1, 0], [x1, y0, 0]],
    ].map(q => poly(q.map(p => P(...p))));
    const bobAt = (k, a) => P(XK(k), LK(k) * Math.sin(a), -LK(k) * Math.cos(a));
    const svg = $('pend-art'), defs = el('defs', {}, svg);
    const cords = el('g', { stroke: 'oklch(0.72 0.01 260)', 'stroke-width': 1.2 }, svg), bobsG = el('g', {}, svg);
    ['oklch(0.82 0.015 250)', 'oklch(0.6 0.02 255)', 'oklch(0.44 0.02 258)'].forEach((c, i) => el('path', { d: FACES[i], style: `fill: ${c}; stroke: var(--bg)`, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, svg));
    // A cut line runs along the side, under the top edge.
    el('path', { d: `M${P(x0, y1, z1 * 0.45).map(r2).join(' ')}L${P(x1, y1, z1 * 0.45).map(r2).join(' ')}`, style: 'stroke: var(--bg)', 'stroke-width': 1.4 }, svg);
    const B = Array.from({ length: N }, (_, k) => {
      const g = el('g', {}, bobsG), grad = el('radialGradient', { id: `g-pend${k}`, cx: 0.35, cy: 0.3, r: 0.75 }, defs);
      [[0, 0.95, 0.06], [0.45, 0.74, 0.17], [1, 0.45, 0.13]].forEach(([o, l, c]) => el('stop', { offset: o, 'stop-color': `oklch(${l} ${c} ${HUE(k)})` }, grad));
      el('circle', { r: RB, fill: `url(#g-pend${k})` }, g);
      el('path', { d: `M${-RB + 0.6} 0.8H${RB - 0.6}`, stroke: `oklch(0.3 0.08 ${HUE(k)})`, 'stroke-width': 1.6 }, g);
      return { a: 0, g, s: el('line', {}, cords), top: P(XK(k), 0, 0) };
    });
    let order = '';
    const draw = () => {
      B.forEach((b, k) => {
        const p = bobAt(k, b.a);
        b.g.setAttribute('transform', `translate(${r2(p[0])} ${r2(p[1])})`);
        b.s.setAttribute('x1', r2(b.top[0])); b.s.setAttribute('y1', r2(b.top[1]));
        b.s.setAttribute('x2', r2(p[0])); b.s.setAttribute('y2', r2(p[1]));
        b.depth = XK(k) + LK(k) * Math.sin(b.a);
      });
      // Nearer bobs draw last.
      const sorted = B.slice().sort((p, q) => p.depth - q.depth), key = sorted.map(b => B.indexOf(b)).join();
      if (key !== order) { order = key; sorted.forEach(b => bobsG.appendChild(b.g)); }
    };
    draw();
    const st = { t: 0 };
    toys.pendulum = {
      play: () => gsap.timeline({ repeat: -1 }).fromTo(st, { t: 0 }, { t: PEND_T, duration: PEND_T, ease: 'none', onUpdate() { B.forEach((b, k) => (b.a = AMP * Math.sin(TAU * F(k) * st.t))); draw(); } }),
      rest: () => B.forEach(b => gsap.to(b, { a: 0, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: draw })),
    };
  }
  return toys["pendulum"];
}
