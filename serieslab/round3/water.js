import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const BUB = list => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="oklch(0.96 0.03 200)" stroke-width="0.8"/>`).join('');
const RAYS = (xs, a) => `<g stroke="oklch(0.97 0.06 95 / ${a})" stroke-width="6">${xs.map(([x, d]) => `<path d="M${x} -70L${x + d} 44"/>`).join('')}</g>`;

export default [
  // An anglerfish in the black deep, jaws open, its lure lit.
  ['Angler', 1, k => {
    const up = [0.2, 0.5, 0.8].map(t => [32 + 14 * t, 45 + 7 * t]);
    const lo = [0.2, 0.5, 0.8].map(t => [32 + 14 * t, 63 - 9 * t]);
    return `${sky(k, 232, 0.22, 0.14, 0.08, 250)}
      ${dots([[20, 30, 0.6], [74, 20, 0.7], [84, 76, 0.6], [26, 80, 0.7], [62, 84, 0.6], [80, 34, 0.5]], 0.45)}
      ${glow(k, 32, 30, 22, 'oklch(0.85 0.12 190)', 0.25)}
      <path d="${P([[78, 54], [90, 42], [88, 66]])}" fill="oklch(0.3 0.05 255)"/>
      <path d="${P([[56, 36], [64, 30], [68, 38]])}" fill="oklch(0.3 0.05 255)"/>
      <ellipse cx="56" cy="54" rx="24" ry="19" fill="oklch(0.36 0.05 255)"/>
      <path d="${P([[30, 43], [47, 53], [30, 65]])}" fill="oklch(0.12 0.03 260)"/>
      <g fill="oklch(0.95 0.02 90)">${up.map(([x, y]) => `<path d="${P([[x - 1.6, y - 0.8], [x + 1.6, y + 0.8], [x + 0.4, y + 4.6]])}"/>`).join('')}${lo.map(([x, y]) => `<path d="${P([[x - 1.6, y + 1], [x + 1.6, y - 1], [x + 0.2, y - 4.6]])}"/>`).join('')}</g>
      <circle cx="50" cy="44" r="3.6" fill="oklch(0.9 0.04 200)"/><circle cx="49.4" cy="44" r="1.7" fill="${SIL}"/>
      <path d="M52 36Q46 16 31 22" stroke="oklch(0.36 0.05 255)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      ${glow(k, 31, 25, 8, 'oklch(0.9 0.14 185)', 0.8)}<circle cx="31" cy="25" r="3.2" fill="oklch(0.96 0.1 180)"/>
      ${hl('M64 40Q72 42 76 50', 1.4, 0.25)}`;
  }, { zoom: 0.84 }],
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
  // A red octopus on the sand, arms curled, sunlight from above.
  ['Octopus', 1, k => `${sky(k, 208, 0.62, 0.46, 0.3, 225)}${glow(k, 40, -4, 22, 'oklch(0.98 0.06 95)', 0.5)}
    ${RAYS([[28, -8], [44, -2], [62, 8]], 0.16)}
    <path d="M-70 80Q20 72 60 78T170 76V170H-70Z" fill="oklch(0.76 0.07 80)"/>
    <g stroke="oklch(0.58 0.18 30)" stroke-width="4.6" fill="none" stroke-linecap="round">
      <path d="M38 50Q22 50 18 60Q16 68 24 66"/><path d="M40 54Q30 64 28 74Q28 82 36 79"/><path d="M46 56Q40 70 42 82Q43 87 48 85"/>
      <path d="M62 50Q78 50 82 60Q84 68 76 66"/><path d="M60 54Q70 64 72 74Q72 82 64 79"/><path d="M54 56Q60 70 58 82Q57 87 52 85"/></g>
    <path d="M34 54Q30 22 50 18Q70 22 66 54Q50 60 34 54Z" fill="oklch(0.64 0.18 32)"/>
    <g fill="oklch(0.56 0.17 30)"><circle cx="54" cy="28" r="2"/><circle cx="44" cy="31" r="1.6"/><circle cx="60" cy="36" r="1.4"/></g>
    <circle cx="43" cy="46" r="4" fill="oklch(0.96 0.03 90)"/><circle cx="57" cy="46" r="4" fill="oklch(0.96 0.03 90)"/>
    <rect x="40.6" y="45" width="4.8" height="2" rx="1" fill="${SIL}"/><rect x="54.6" y="45" width="4.8" height="2" rx="1" fill="${SIL}"/>
    ${BUB([[68, 16, 1.8], [72, 10, 1.2]])}
    ${hl('M38 36Q40 25 48 21.4', 2, 0.5)}`, { zoom: 0.88 }],
  // A wooden wreck nose-down on the sea floor, a lantern still burning at the stern.
  ['Wreck', -1, k => `${sky(k, 195, 0.4, 0.28, 0.16, 215)}
    <path d="M-70 76Q10 70 50 78T170 74V170H-70Z" fill="oklch(0.34 0.05 200)"/>
    <g transform="rotate(-12 50 66)">
      <path d="M38 63L36 46" stroke="oklch(0.3 0.05 50)" stroke-width="2.6"/>
      <path d="M60 63L66 22" stroke="oklch(0.3 0.05 50)" stroke-width="3"/><path d="M52 34L74 38" stroke="oklch(0.3 0.05 50)" stroke-width="2.2"/>
      <path d="M56 36L70 39L66 54Q60 51 58 47Z" fill="oklch(0.74 0.04 90 / 0.5)"/>
      <path d="M14 62H86L80 76Q50 84 22 78Z" fill="oklch(0.38 0.07 50)"/>
      <path d="M14 62H86" stroke="oklch(0.5 0.07 55)" stroke-width="1.6"/><path d="M18 68.4H82" stroke="oklch(0.3 0.06 45)" stroke-width="1"/>
      ${[30, 42, 54].map(x => `<circle cx="${x}" cy="72" r="2" fill="${SIL}"/>`).join('')}
      <path d="M80 62V56" stroke="oklch(0.3 0.05 50)" stroke-width="1.2"/>
      ${glow(k, 80, 52, 8, 'oklch(0.85 0.16 70)', 0.7)}<rect x="77.6" y="49" width="4.8" height="6" rx="1" fill="oklch(0.92 0.13 80)"/>
    </g>
    <path d="M-70 82Q30 76 70 80T170 78V170H-70Z" fill="oklch(0.4 0.05 195)"/>
    <path d="M22 170Q18 90 24 70M28 170Q32 96 30 80" stroke="oklch(0.45 0.1 150)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${BUB([[44, 36, 1.6], [46, 28, 1.2], [42, 20, 1]])}`, { zoom: 0.76 }],
  // A sea turtle gliding through bright shallows under the sun.
  ['Turtle', 1, k => `${sky(k, 200, 0.74, 0.56, 0.38, 215)}${glow(k, 58, -8, 26, 'oklch(0.99 0.06 95)', 0.6)}
    <path d="M-70 14Q-40 10 -10 14T50 14T110 14T170 14M-70 22Q-40 18 -10 22T50 22T110 22T170 22" stroke="oklch(1 0 0 / 0.35)" stroke-width="1.4" fill="none"/>
    <g transform="rotate(-30 50 52)">
      <g fill="oklch(0.66 0.09 120)">
        <path d="M40 42Q24 32 16 40Q26 50 40 50Z"/><path d="M60 42Q76 32 84 40Q74 50 60 50Z"/>
        <path d="M42 66Q34 72 34 80Q42 76 46 70Z"/><path d="M58 66Q66 72 66 80Q58 76 54 70Z"/>
        <ellipse cx="50" cy="28" rx="6.4" ry="7.4"/></g>
      <circle cx="46.8" cy="26" r="1.2" fill="${SIL}"/><circle cx="53.2" cy="26" r="1.2" fill="${SIL}"/>
      <ellipse cx="50" cy="52" rx="16" ry="20" fill="oklch(0.5 0.1 100)" stroke="oklch(0.72 0.1 95)" stroke-width="1.6"/>
      <path d="${P([[50, 42], [57, 47], [57, 57], [50, 62], [43, 57], [43, 47]])}" fill="oklch(0.58 0.11 95)"/>
      <path d="M50 42V33M57 47L65 43M57 57L65 61M50 62V71M43 57L35 61M43 47L35 43" stroke="oklch(0.42 0.09 100)" stroke-width="1.2"/>
      ${hl('M38 44Q40 36 46 33', 1.8, 0.5)}
    </g>
    ${BUB([[78, 70, 1.6], [82, 62, 1.2]])}`, { zoom: 0.84 }],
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
  // An open clam on the sea floor, a pearl glowing inside.
  ['Pearl', 1, k => `${sky(k, 222, 0.4, 0.28, 0.16, 245)}
    <path d="M-70 74Q20 68 60 72T170 70V170H-70Z" fill="oklch(0.6 0.06 75)"/>
    <path d="M22 66Q20 34 50 28Q80 34 78 66Q50 58 22 66Z" fill="oklch(0.8 0.07 25)"/>
    <g stroke="oklch(0.68 0.08 25)" stroke-width="1.4">${[-150, -125, -100, -80, -55, -30].map(a => { const r = a * Math.PI / 180; return `<path d="M${(50 + 13 * Math.cos(r)).toFixed(1)} ${(64 + 13 * Math.sin(r)).toFixed(1)}L${(50 + 28 * Math.cos(r)).toFixed(1)} ${(64 + 28 * Math.sin(r)).toFixed(1)}"/>`; }).join('')}</g>
    <ellipse cx="50" cy="66" rx="26" ry="5" fill="oklch(0.5 0.08 20)"/>
    ${glow(k, 50, 63, 13, 'oklch(0.97 0.04 250)', 0.7)}
    <circle cx="50" cy="64" r="6" fill="${k.rad([[0, 'oklch(1 0 0)'], [1, 'oklch(0.86 0.04 290)']], 0.36, 0.34, 0.8)}"/>
    <path d="M22 66Q50 72 78 66Q74 86 50 88Q26 86 22 66Z" fill="oklch(0.74 0.07 25)"/>
    <path d="M36 70.6L34 84M50 72V87M64 70.6L66 84" stroke="oklch(0.64 0.08 25)" stroke-width="1.4"/>
    ${BUB([[62, 40, 1.4], [66, 32, 1], [60, 24, 1.6]])}
    ${hl('M27 56Q28 42 38 35', 1.6, 0.5)}`, { zoom: 0.86 }],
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
