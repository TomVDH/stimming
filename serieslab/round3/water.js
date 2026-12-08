import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const BUB = list => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="oklch(0.96 0.03 200)" stroke-width="0.8"/>`).join('');
const RAYS = (xs, a) => `<g stroke="oklch(0.97 0.06 95 / ${a})" stroke-width="6">${xs.map(([x, d]) => `<path d="M${x} -70L${x + d} 44"/>`).join('')}</g>`;

export default [
  // A small orange submarine, its headlamp cutting through blue water.
  ['Submarine', -1, k => `${sky(k, 212, 0.52, 0.4, 0.24, 235)}
    ${RAYS([[30, -6], [50, 0], [70, 8]], 0.16)}
    <path d="M20 56L-30 36V78Z" fill="oklch(0.97 0.08 95 / 0.22)"/>
    <path d="M72 46L78 39H83L80 47Z" fill="oklch(0.62 0.16 50)"/>
    <path d="M52 32V24H58" stroke="${SIL}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <rect x="20" y="45" width="60" height="22" rx="11" fill="oklch(0.72 0.17 55)"/>
    <path d="M40 46V36Q40 32 44 32H56Q60 32 60 36V46Z" fill="oklch(0.66 0.17 50)"/>
    ${[34, 46, 58].map(x => `<circle cx="${x}" cy="56" r="3.6" fill="oklch(0.85 0.08 200)" stroke="oklch(0.5 0.12 50)" stroke-width="1.4"/>`).join('')}
    <path d="M80 56H84" stroke="${SIL}" stroke-width="2"/><ellipse cx="85" cy="56" rx="2" ry="7" fill="${SIL}"/>
    ${BUB([[90, 48, 1.6], [86, 40, 1.2], [92, 34, 1]])}
    ${glow(k, 20, 56, 7, 'oklch(0.97 0.1 95)', 0.8)}<circle cx="20.6" cy="56" r="2.4" fill="oklch(0.98 0.08 95)"/>
    ${hl('M28 50Q34 47 44 47', 1.6, 0.6)}`, { zoom: 0.9 }],
  // A seahorse among sea grass, tail curled, in teal water.
  ['Seahorse', -1, k => `${sky(k, 190, 0.52, 0.4, 0.24, 210)}
    ${glow(k, 54, 46, 24, 'oklch(0.9 0.1 180)', 0.35)}
    <g stroke="oklch(0.5 0.12 150)" stroke-width="3.4" fill="none" stroke-linecap="round"><path d="M18 170Q14 110 20 70Q24 50 18 30"/><path d="M80 170Q86 110 78 72Q74 56 82 40"/><path d="M28 170Q30 110 26 82"/></g>
    <path d="M64 42L73 44L71 54L64 52Z" fill="oklch(0.86 0.1 80 / 0.7)"/>
    <path d="M56 62Q50 72 54 78Q60 84 66 78Q68 72 62 72" stroke="oklch(0.76 0.15 65)" stroke-width="4.4" fill="none" stroke-linecap="round"/>
    <path d="M47 32Q40 44 45 56Q49 64 56 64Q66 60 66 46Q66 34 58 30Z" fill="oklch(0.76 0.15 65)"/>
    <ellipse cx="52" cy="26" rx="8" ry="7" fill="oklch(0.76 0.15 65)"/>
    <path d="M46 23.6L33 26Q31 27.6 33 29.2L46 31Z" fill="oklch(0.76 0.15 65)"/>
    <path d="${P([[49, 20], [52, 13], [56, 20]])}" fill="oklch(0.76 0.15 65)"/>
    <path d="M44 40H50M43.4 46H49.4M44.4 52H50.4" stroke="oklch(0.62 0.14 55)" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="54" cy="24" r="2.4" fill="oklch(0.97 0.02 90)"/><circle cx="54.4" cy="24" r="1.2" fill="${SIL}"/>
    ${BUB([[30, 20, 1.6], [26, 14, 1.2]])}
    ${hl('M60 34Q64 40 64 48', 1.4, 0.5)}`],
  // A puffer fish blown up round, spines out, in sunlit blue.
  ['Puffer', -1, k => {
    const sp = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9; return `<path d="${P([[50 + 19 * Math.cos(a - 0.13), 50 + 19 * Math.sin(a - 0.13)], [50 + 26 * Math.cos(a), 50 + 26 * Math.sin(a)], [50 + 19 * Math.cos(a + 0.13), 50 + 19 * Math.sin(a + 0.13)]])}"/>`; }).join('');
    return `${sky(k, 214, 0.64, 0.48, 0.3, 230)}${glow(k, 70, -6, 20, 'oklch(0.98 0.06 95)', 0.5)}
      ${RAYS([[60, 4], [76, 10]], 0.16)}
      <path d="M66 50L82 40Q85 50 82 60Z" fill="oklch(0.74 0.15 75)"/>
      <g fill="oklch(0.6 0.12 70)">${sp}</g>
      <circle cx="50" cy="50" r="20" fill="${k.rad([[0, 'oklch(0.95 0.14 95)'], [0.7, 'oklch(0.86 0.16 85)'], [1, 'oklch(0.74 0.15 75)']], 0.4, 0.36, 0.7)}"/>
      <path d="M32 58Q50 72 68 58Q62 70 50 70Q38 70 32 58Z" fill="oklch(0.97 0.03 95)"/>
      <g fill="oklch(0.52 0.09 60)"><circle cx="56" cy="38" r="2"/><circle cx="63" cy="45" r="1.6"/><circle cx="60" cy="32" r="1.4"/></g>
      <path d="M56 54Q64 50 66 58Q60 60 56 54Z" fill="oklch(0.74 0.15 75)"/>
      <circle cx="40" cy="45" r="5.4" fill="oklch(0.98 0.01 90)"/><circle cx="38.6" cy="45" r="2.6" fill="${SIL}"/>
      <ellipse cx="31" cy="53" rx="1.6" ry="2" fill="oklch(0.5 0.12 30)"/>
      ${BUB([[22, 40, 1.6], [18, 32, 1.2], [22, 24, 1]])}
      ${hl('M37 36Q41 32 47 31', 1.6, 0.6)}`;
  }, { zoom: 0.88 }],
];
