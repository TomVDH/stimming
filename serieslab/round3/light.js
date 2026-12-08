import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const pt = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
const f = n => n.toFixed(1);

export default [
  // A crystal chandelier at dusk: five lamps lit, crystal drops below.
  ['Chandelier', 1, k => {
    const drop = (x, y, s = 1) => `<path d="M${x} ${y}Q${f(x + 3.4 * s)} ${f(y + 5 * s)} ${x} ${f(y + 9 * s)}Q${f(x - 3.4 * s)} ${f(y + 5 * s)} ${x} ${y}Z" fill="oklch(0.94 0.06 200)"/>`;
    const lamps = [[20, 44], [34, 50], [50, 52], [66, 50], [80, 44]];
    return `${sky(k, 200, 0.24, 0.42, 0.66, 260)}
      ${glow(k, 50, 50, 34, 'oklch(0.95 0.11 85)', 0.4)}
      <path d="M50 -70V40" stroke="${SIL}" stroke-width="1.6"/><ellipse cx="50" cy="44" rx="5" ry="7" fill="${SIL}"/>
      <path d="M20 48Q50 82 80 48M34 54Q50 70 66 54" stroke="${SIL}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M50 50V62" stroke="${SIL}" stroke-width="2.6"/>
      ${[[29, 62], [40, 66.6], [50, 67.6], [60, 66.6], [71, 62]].map(([x, y], i) => `<path d="M${x} ${y}V${y + 3}" stroke="${SIL}" stroke-width="0.8"/>${drop(x, y + 3, i === 2 ? 1.4 : 1)}`).join('')}
      ${lamps.map(([x, y]) => `<path d="M${x - 3.6} ${y + 4}H${x + 3.6}L${x + 2} ${y + 7}H${x - 2}Z" fill="${SIL}"/>${glow(k, x, y, 6, 'oklch(0.96 0.12 88)', 0.8)}<ellipse cx="${x}" cy="${y}" rx="2.8" ry="4" fill="oklch(0.98 0.08 92)"/>`).join('')}
      ${hl('M27 72Q22 60 22 56', 1, 0.3)}`;
  }],
];
