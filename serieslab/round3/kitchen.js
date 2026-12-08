import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A fried egg in a black pan, its yolk bright.
  ['Fried egg', 1, k => `${sky(k, 18, 0.34, 0.6, 0.88, 70)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.52 0.06 40)"/>
    <ellipse cx="48" cy="77" rx="28" ry="4" fill="oklch(0 0 0 / 0.25)"/>
    <path d="M72 62L84 72" stroke="oklch(0.24 0.02 260)" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="46" cy="58" rx="28" ry="19" fill="oklch(0.24 0.02 260)"/><ellipse cx="46" cy="57" rx="24" ry="15.5" fill="oklch(0.32 0.02 260)"/>
    <path d="M30 56Q30 45 42 46Q50 41 58 47Q66 51 62 60Q58 69 46 67Q32 67 30 56Z" fill="oklch(0.98 0.01 90)"/>
    ${glow(k, 46, 56, 10, 'oklch(0.9 0.16 85)', 0.5)}<circle cx="46" cy="56" r="6.4" fill="oklch(0.8 0.17 72)"/>
    ${hl('M42.6 54Q43.6 51.6 46.4 51.4', 1.4, 0.7)}${hl('M26 52Q30 44 38 42', 1.4, 0.3)}`],
  // A red toaster, two slices popping up.
  ['Toaster', -1, k => `${sky(k, 18, 0.4, 0.66, 0.9, 80)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.62 0.08 60)"/><path d="M-70 78H170" stroke="oklch(0.72 0.07 65)" stroke-width="1.2"/>
    <g transform="rotate(-6 40 40)"><rect x="32" y="20" width="16" height="28" rx="4" fill="oklch(0.62 0.12 55)"/><rect x="34.4" y="22.4" width="11.2" height="25" rx="3" fill="oklch(0.86 0.08 80)"/></g>
    <g transform="rotate(6 60 40)"><rect x="52" y="22" width="16" height="26" rx="4" fill="oklch(0.62 0.12 55)"/><rect x="54.4" y="24.4" width="11.2" height="23" rx="3" fill="oklch(0.86 0.08 80)"/></g>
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
  // An oven at night, a loaf rising behind its glowing window.
  ['Oven', 1, k => `${sky(k, 18, 0.18, 0.32, 0.48, 30)}
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.25 0.03 20)"/>
    <path d="M30 86L14 170H86L70 86Z" fill="oklch(0.8 0.16 60 / 0.18)"/>
    ${glow(k, 50, 61, 28, 'oklch(0.75 0.17 50)', 0.35)}
    <rect x="22" y="22" width="56" height="64" rx="3" fill="oklch(0.88 0.02 80)"/><rect x="22" y="22" width="56" height="12" rx="3" fill="oklch(0.76 0.03 75)"/>
    ${[32, 42, 52].map(x => `<circle cx="${x}" cy="28" r="2.8" fill="${SIL}"/>`).join('')}<circle cx="68" cy="28" r="1.8" fill="oklch(0.78 0.18 45)"/>
    <rect x="30" y="38" width="40" height="3.4" rx="1.7" fill="${SIL}"/>
    <rect x="30" y="46" width="40" height="30" rx="3" fill="${k.rad([[0, 'oklch(0.92 0.14 80)'], [1, 'oklch(0.52 0.17 38)']], 0.5, 0.6, 0.7)}"/>
    <path d="M31 71H69" stroke="${SIL}" stroke-width="1"/>
    <path d="M36 71Q36 58 50 58Q64 58 64 71Z" fill="oklch(0.58 0.13 52)"/>
    <path d="M44 62L47.6 66M51 61L54.6 65" stroke="oklch(0.8 0.1 75)" stroke-width="1.4" stroke-linecap="round"/>
    ${hl('M25.6 40V80', 1.4, 0.45)}`],
  // A knife and a carrot on a chopping board in daylight.
  ['Knife', -1, k => `${sky(k, 18, 0.4, 0.68, 0.92, 90)}${SUN(k, 74, 22, 4.4)}
    <path d="M-70 70H170V170H-70Z" fill="oklch(0.86 0.03 80)"/>
    <path d="${P([[20, 50], [80, 46], [84, 82], [16, 86]])}" fill="oklch(0.66 0.11 60)"/><path d="${P([[16, 86], [84, 82], [84, 85], [16, 89]])}" fill="oklch(0.54 0.1 55)"/>
    <g transform="rotate(-8 50 56)"><path d="M24 58Q38 51 60 50V58H30Q26 59.4 24 58Z" fill="oklch(0.88 0.01 260)"/><rect x="60" y="50.4" width="20" height="7" rx="2.6" fill="${SIL}"/>
      <circle cx="66" cy="54" r="1" fill="oklch(0.8 0.02 260)"/><circle cx="74" cy="54" r="1" fill="oklch(0.8 0.02 260)"/>${hl('M30 55.6H58', 1, 0.8)}</g>
    <path d="M22 73Q38 67 52 66Q55.6 69.6 52 73.6Q38 75 22 73Z" fill="oklch(0.7 0.18 48)"/>
    <path d="M30 70.6L31 73M38 69.4L39 72.6" stroke="oklch(0.58 0.16 42)" stroke-width="1"/>
    ${[[62, 72], [71, 76]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3" fill="oklch(0.7 0.18 48)"/><ellipse cx="${x}" cy="${y}" rx="1.8" ry="1.3" fill="oklch(0.82 0.14 65)"/>`).join('')}
    <path d="M54 69L62 62M54 69L64 66M54 69L60 58" stroke="oklch(0.6 0.16 140)" stroke-width="2.2" stroke-linecap="round"/>`],
  // A stone mortar of fresh herbs, the pestle leaning in.
  ['Mortar', 1, k => `${sky(k, 18, 0.28, 0.54, 0.84, 40)}${SUN(k, 26, 24, 5)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.44 0.05 30)"/>
    <ellipse cx="50" cy="80" rx="26" ry="3.4" fill="oklch(0 0 0 / 0.25)"/>
    <path d="M22 52H78Q78 76 58 80H42Q22 76 22 52Z" fill="oklch(0.62 0.02 250)"/>
    <ellipse cx="50" cy="52" rx="28" ry="5" fill="oklch(0.72 0.02 250)"/><ellipse cx="50" cy="52" rx="24" ry="3.4" fill="oklch(0.36 0.03 250)"/>
    ${[[40, 49, -30], [48, 47, 10], [58, 48, 40], [44, 46, -60]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" transform="rotate(${a} ${x} ${y})" fill="oklch(0.62 0.17 140)"/>`).join('')}
    <path d="M54 52L70 22" stroke="oklch(0.7 0.02 250)" stroke-width="7" stroke-linecap="round"/>
    ${hl('M26 58Q28 70 38 76', 1.6, 0.45)}
    ${[[28, 84], [33, 86.4], [74, 84.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${SIL}"/>`).join('')}`],
  // A stovetop coffee pot over a ring of blue flame.
  ['Coffee pot', -1, k => `${sky(k, 18, 0.22, 0.42, 0.7, 40)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.24 0.02 260)"/>
    <path d="M30 28Q24 18 30 8T28 -8M36 24Q42 14 36 6" stroke="oklch(1 0 0 / 0.45)" stroke-width="2.2" fill="none" stroke-linecap="round" filter="${k.blur}"/>
    ${glow(k, 50, 80, 16, 'oklch(0.7 0.16 250)', 0.6)}
    ${[30, 36, 42, 48, 54, 60, 66].map(x => `<path d="M${x} 80Q${x - 2.4} 76 ${x} 70Q${x + 2.4} 76 ${x} 80Z" fill="oklch(0.72 0.15 245)"/>`).join('')}
    <path d="M22 78H78" stroke="${SIL}" stroke-width="2.4"/>
    <path d="M64 36Q76 36 72 52L62 54" stroke="${SIL}" stroke-width="4" fill="none" stroke-linejoin="round"/>
    <path d="${P([[34, 76], [66, 76], [60, 58], [40, 58]])}" fill="oklch(0.7 0.01 260)"/><path d="${P([[44, 76], [56, 76], [54, 58], [46, 58]])}" fill="oklch(0.8 0.01 260)"/>
    <rect x="40" y="55" width="20" height="3" fill="oklch(0.5 0.01 260)"/>
    <path d="${P([[40, 55], [60, 55], [64, 32], [36, 32]])}" fill="oklch(0.7 0.01 260)"/><path d="${P([[46, 55], [54, 55], [55, 32], [45, 32]])}" fill="oklch(0.8 0.01 260)"/>
    <path d="${P([[36, 32], [28, 29], [37, 40]])}" fill="oklch(0.66 0.01 260)"/>
    <path d="${P([[36, 32], [64, 32], [58, 26], [42, 26]])}" fill="oklch(0.62 0.01 260)"/><rect x="46.6" y="21.6" width="6.8" height="4.4" rx="1.4" fill="${SIL}"/>`],
];
