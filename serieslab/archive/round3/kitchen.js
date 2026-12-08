import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

export default [
  // A red toaster, two slices popping up.
  ['Toaster', -1, k => `${sky(k, 18, 0.4, 0.66, 0.9, 80)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.62 0.08 60)"/><path d="M-70 78H170" stroke="oklch(0.72 0.07 65)" stroke-width="1.2"/>
    <g transform="rotate(-6 40 40)"><rect x="32" y="26" width="16" height="22" rx="4" fill="oklch(0.62 0.12 55)"/><rect x="34.4" y="28.4" width="11.2" height="19" rx="3" fill="oklch(0.86 0.08 80)"/></g>
    <g transform="rotate(6 60 40)"><rect x="52" y="28" width="16" height="20" rx="4" fill="oklch(0.62 0.12 55)"/><rect x="54.4" y="30.4" width="11.2" height="17" rx="3" fill="oklch(0.86 0.08 80)"/></g>
    <rect x="24" y="40" width="52" height="38" rx="10" fill="oklch(0.62 0.19 24)"/>
    <rect x="24" y="64" width="52" height="4" fill="oklch(0.95 0.03 80)"/>
    <rect x="31" y="40" width="18" height="3" rx="1.5" fill="${SIL}"/><rect x="51" y="40" width="18" height="3" rx="1.5" fill="${SIL}"/>
    ${glow(k, 50, 41, 9, 'oklch(0.82 0.17 55)', 0.55)}
    <rect x="75" y="50" width="5" height="4.4" rx="1.2" fill="${SIL}"/>
    <rect x="28" y="77" width="6" height="3" rx="1" fill="${SIL}"/><rect x="66" y="77" width="6" height="3" rx="1" fill="${SIL}"/>
    ${hl('M28.6 50V60', 1.8, 0.55)}`],
  // A rolling pin on a round of dough under a hanging lamp.
  ['Rolling pin', 1, k => `${sky(k, 18, 0.3, 0.56, 0.84, 50)}
    <path d="M-70 70H170V170H-70Z" fill="oklch(0.6 0.08 58)"/>
    <path d="M50 -70V18" stroke="${SIL}" stroke-width="1"/>
    <path d="M42 26L22 84H78L58 26Z" fill="oklch(0.97 0.08 90 / 0.18)"/>
    ${glow(k, 50, 27, 8, 'oklch(0.95 0.12 90)', 0.7)}<path d="M40 26L44 18H56L60 26Z" fill="${SIL}"/><circle cx="50" cy="27" r="2.4" fill="oklch(0.97 0.08 92)"/>
    <ellipse cx="50" cy="74" rx="29" ry="11" fill="oklch(0.92 0.04 85)"/>
    <g transform="rotate(-12 50 64)">
      <ellipse cx="50" cy="69.4" rx="22" ry="3" fill="oklch(0 0 0 / 0.15)"/>
      <rect x="19" y="61" width="13" height="6" rx="3" fill="oklch(0.56 0.1 52)"/><rect x="68" y="61" width="13" height="6" rx="3" fill="oklch(0.56 0.1 52)"/>
      <rect x="30" y="57" width="40" height="13" rx="6" fill="oklch(0.74 0.1 66)"/>${hl('M34 60.4H66', 1.6, 0.55)}</g>
    ${dots([[26, 82, 0.9], [74, 80, 0.9], [72, 66, 0.8], [30, 70, 0.8]], 0.8)}`],
  // A layer cake on a stand, one candle lit in the dark.
  ['Cake', -1, k => `${sky(k, 18, 0.16, 0.3, 0.5, 350)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.28 0.05 20)"/>
    ${glow(k, 50, 24, 14, 'oklch(0.9 0.15 80)', 0.55)}
    <ellipse cx="50" cy="82" rx="12" ry="2.6" fill="oklch(0.86 0.01 260)"/><rect x="46" y="72" width="8" height="10" fill="oklch(0.86 0.01 260)"/>
    <path d="M28 44V70Q50 75 72 70V44Z" fill="oklch(0.74 0.12 5)"/>
    <path d="M28 56Q50 61 72 56V59Q50 64 28 59Z" fill="oklch(0.97 0.02 90)"/>
    <ellipse cx="50" cy="44" rx="22" ry="4.6" fill="oklch(0.97 0.02 90)"/>
    ${[[31, 5], [38, 8], [45, 5], [52, 9], [59, 6], [66, 8]].map(([x, h]) => `<rect x="${x}" y="44" width="4.4" height="${h}" rx="2.2" fill="oklch(0.97 0.02 90)"/>`).join('')}
    <ellipse cx="50" cy="72" rx="26" ry="4" fill="oklch(0.92 0.01 260)"/>
    <rect x="48.4" y="28" width="3.2" height="15" rx="1" fill="oklch(0.72 0.12 240)"/>
    <path d="M50 16Q54 22 50 26.4Q46 22 50 16Z" fill="oklch(0.94 0.13 88)"/>
    ${hl('M31 50V66', 1.6, 0.45)}`],
  // A stone mortar of fresh herbs, the pestle leaning in.
  ['Mortar', 1, k => `${sky(k, 18, 0.28, 0.54, 0.84, 40)}${SUN(k, 30, 32, 4)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.44 0.05 30)"/>
    <ellipse cx="50" cy="80" rx="26" ry="3.4" fill="oklch(0 0 0 / 0.25)"/>
    <path d="M22 52H78Q78 76 58 80H42Q22 76 22 52Z" fill="oklch(0.62 0.02 250)"/>
    <ellipse cx="50" cy="52" rx="28" ry="5" fill="oklch(0.72 0.02 250)"/><ellipse cx="50" cy="52" rx="24" ry="3.4" fill="oklch(0.36 0.03 250)"/>
    ${[[40, 49, -30], [48, 47, 10], [58, 48, 40], [44, 46, -60]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" transform="rotate(${a} ${x} ${y})" fill="oklch(0.62 0.17 140)"/>`).join('')}
    <path d="M54 52L70 22" stroke="oklch(0.7 0.02 250)" stroke-width="7" stroke-linecap="round"/>
    ${hl('M26 58Q28 70 38 76', 1.6, 0.45)}
    ${[[28, 84], [33, 86.4], [74, 84.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${SIL}"/>`).join('')}`],
];
