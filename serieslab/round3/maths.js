import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A fractal tree, each branch splitting in two, on a hill at dusk.
  ['Fractal tree', -1, k => {
    const out = [], tips = [];
    const grow = (x, y, a, l, w, d) => {
      const x2 = x + l * Math.cos(a), y2 = y + l * Math.sin(a);
      out.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${SIL}" stroke-width="${Math.max(w, 0.7).toFixed(1)}" stroke-linecap="round"/>`);
      if (d === 0) { tips.push([x2, y2]); return; }
      grow(x2, y2, a - 0.38, l * 0.74, w * 0.68, d - 1);
      grow(x2, y2, a + 0.38, l * 0.74, w * 0.68, d - 1);
    };
    grow(50, 86, -Math.PI / 2, 17, 4.4, 6);
    return `${sky(k, 345, 0.2, 0.4, 0.68, 300)}${glow(k, 50, 84, 22, 'oklch(0.9 0.12 60)', 0.4)}${dots([[16, 20], [84, 16], [70, 10]])}
      <path d="M-70 94Q0 84 50 86T170 92V170H-70Z" fill="${SIL}"/>${out.join('')}
      <g fill="oklch(0.86 0.12 350)">${tips.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.4"/>`).join('')}</g>`;
  }],
];
