import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

// Scissors: two straight pieces crossing at a pivot, blades up and right.
const scissors = (cx, cy) => {
  const a0 = -35 * Math.PI / 180, f = n => n.toFixed(1);
  return [-1, 1].map(s => {
    const a = a0 + s * 0.34, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const tip = [cx + 32 * d[0], cy + 32 * d[1]], ring = [cx - 19 * d[0], cy - 19 * d[1]];
    const blade = P([[cx + 4.6 * s * n[0] - 3 * d[0], cy + 4.6 * s * n[1] - 3 * d[1]], tip, [cx - 1.4 * s * n[0], cy - 1.4 * s * n[1]]]);
    return `<path d="M${f(cx)} ${f(cy)}L${f(ring[0])} ${f(ring[1])}" stroke="oklch(0.66 0.2 40)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${f(ring[0])}" cy="${f(ring[1])}" r="6.8" fill="none" stroke="oklch(0.66 0.2 40)" stroke-width="3.6"/>
      <path d="${blade}" fill="${s < 0 ? 'oklch(0.9 0.01 250)' : 'oklch(0.76 0.02 250)'}"/>`;
  }).join('');
};

export default [
  // A push pin holds a note to a cork board under a lamp.
  ['Push pin', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.42 0.07 55)'], [1, 'oklch(0.56 0.09 62)']])}"/>${glow(k, 44, 40, 30, 'oklch(0.95 0.08 80)', 0.35)}
    <g fill="oklch(0.36 0.06 50)">${[[22, 30], [30, 74], [74, 28], [78, 60], [62, 80], [20, 54], [40, 20], [70, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1"/>`).join('')}</g>
    <g transform="rotate(6 50 56)"><rect x="29" y="36" width="42" height="42" fill="oklch(0.3 0.05 50 / 0.3)" transform="translate(2 2)"/><rect x="29" y="36" width="42" height="42" fill="oklch(0.92 0.05 230)"/>
      <path d="M35 52H64M35 59H62M35 66H56" stroke="oklch(0.64 0.08 245)" stroke-width="1.2"/></g>
    <ellipse cx="55" cy="44" rx="8" ry="3" fill="oklch(0.2 0.04 50 / 0.35)" filter="${k.blur}"/>
    <ellipse cx="50" cy="41" rx="9" ry="3.8" fill="oklch(0.48 0.18 150)"/>
    <path d="M44.6 40Q47 35 45 29H55Q53 35 55.4 40Z" fill="oklch(0.58 0.18 150)"/><ellipse cx="50" cy="29" rx="6.6" ry="3" fill="oklch(0.7 0.17 150)"/>${hl('M46.4 31Q47.4 34 46.4 38', 1.2, 0.5)}`],
  // A desk lamp at night throws its cone of light on the desk.
  ['Desk lamp', 1, k => `${sky(k, 60, 0.14, 0.24, 0.38, 40)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.3 0.05 45)"/>
    <path d="${P([[59.2, 50.6], [74.8, 41.6], [96, 78], [44, 78]])}" fill="oklch(0.95 0.1 85 / 0.22)"/><ellipse cx="70" cy="78" rx="24" ry="4" fill="oklch(0.95 0.1 85 / 0.4)" filter="${k.blur}"/>
    <path d="M32 74L38 46L60 34" stroke="oklch(0.56 0.2 25)" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <ellipse cx="32" cy="76" rx="9" ry="2.6" fill="oklch(0.46 0.18 25)"/><rect x="25" y="72" width="14" height="4" rx="1" fill="oklch(0.56 0.2 25)"/>
    <circle cx="38" cy="46" r="2.2" fill="oklch(0.36 0.04 260)"/>
    ${glow(k, 67, 47, 8, 'oklch(0.97 0.12 88)', 0.8)}
    <g transform="translate(60 34) rotate(-30)"><path d="M-3.4 -1H3.4L9.6 14H-9.6Z" fill="oklch(0.6 0.2 25)"/><ellipse cx="0" cy="14" rx="9.6" ry="2.4" fill="oklch(0.97 0.1 90)"/><circle cx="0" cy="0" r="2.4" fill="oklch(0.36 0.04 260)"/></g>`],
];
