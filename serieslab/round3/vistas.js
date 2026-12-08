import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const f = n => n.toFixed(1);

export default [
  // A coin-op viewer on a lookout rail, turned out over the valley at noon.
  ['Coin viewer', 1, k => `${sky(k, 90, 0.54, 0.78, 0.95, 75)}${SUN(k, 26, 22, 5)}
    <path d="M-70 62Q0 54 40 60T170 57V170H-70Z" fill="oklch(0.8 0.05 230)"/>
    <path d="M-70 70Q10 62 50 68T170 64V170H-70Z" fill="oklch(0.66 0.07 200)"/>
    <path d="M-70 78Q30 72 60 76T170 73V170H-70Z" fill="oklch(0.52 0.08 165)"/>
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.38 0.05 60)"/>
    <path d="M-70 75H170M8 75V84M28 75V84M72 75V84M92 75V84" stroke="${SIL}" stroke-width="1.6"/>
    <path d="M47 54H53L54.4 86H45.6Z" fill="oklch(0.4 0.09 190)"/><rect x="40" y="84" width="20" height="4" rx="1.4" fill="oklch(0.32 0.07 190)"/>
    <rect x="44.6" y="60" width="10.8" height="9" rx="1.6" fill="oklch(0.5 0.1 190)"/><path d="M50 62.4V66.6" stroke="${SIL}" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M33 42V50Q33 55 38 55H62Q67 55 67 50V42" stroke="oklch(0.4 0.09 190)" stroke-width="3" fill="none"/>
    <g transform="rotate(-6 50 39)"><rect x="20" y="33" width="10" height="11" rx="2" fill="${SIL}"/>
      <rect x="27" y="28" width="44" height="22" rx="10" fill="oklch(0.58 0.11 190)"/>
      <rect x="68" y="31" width="10" height="16" rx="3" fill="oklch(0.46 0.1 190)"/><ellipse cx="78" cy="39" rx="1.8" ry="6" fill="oklch(0.92 0.08 90)"/>
      ${hl('M33 32Q42 30 56 30', 1.6, 0.6)}</g>`],
  // A fjord at midnight: sheer walls, the low sun on the far ridge, its path on the water.
  ['Fjord', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.4 0.09 300)'], [0.55, 'oklch(0.74 0.12 40)'], [1, 'oklch(0.93 0.09 90)']])}"/>
    ${SUN(k, 52, 45, 5)}
    <path d="M24 57L34 46L42 51L50 48L60 52L68 44L80 57Z" fill="oklch(0.6 0.07 320)"/>
    <path d="M34 46L37.4 49.6L35.6 49L34 50.6L32 49ZM68 44L71.6 47.6L69.6 47L68 48.8L66 47.2Z" fill="oklch(0.97 0.02 90)"/>
    <rect x="-70" y="57" width="240" height="120" fill="${k.lin([[0, 'oklch(0.7 0.1 45)'], [0.25, 'oklch(0.34 0.08 290)']])}"/>
    ${[[60, 5], [64, 7], [68, 5], [73, 8], [79, 6]].map(([y, w]) => `<path d="M${52 - w} ${y}h${w * 2}" stroke="oklch(0.96 0.08 85 / 0.75)" stroke-width="1.4" stroke-linecap="round"/>`).join('')}
    <path d="M-70 -70H14L18 4L28 22L36 40L45 57L36 61L22 70L8 80L-70 104Z" fill="oklch(0.3 0.07 290)"/>
    <path d="M28 22L36 40L45 57L36 61L32 44Z" fill="oklch(0.42 0.08 305)"/>
    <path d="M170 -70H86L82 6L74 20L66 36L57 57L66 62L80 72L170 96Z" fill="oklch(0.26 0.07 285)"/>
    <path d="M74 20L66 36L57 57L66 62L70 40Z" fill="oklch(0.38 0.08 300)"/>`],
  // A red rock arch at golden hour, the sun setting through it.
  ['Arch', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.48 0.12 55)'], [0.6, 'oklch(0.74 0.15 70)'], [1, 'oklch(0.93 0.1 95)']])}"/>
    ${SUN(k, 50, 66, 6)}
    <path d="M-70 72H170V170H-70Z" fill="oklch(0.72 0.1 55)"/>
    <path d="M-70 80Q20 75 50 79T170 77V170H-70Z" fill="oklch(0.52 0.12 42)"/>
    <path d="M20 84L23 52Q22 26 50 24Q78 26 77 52L80 84H64L63 58Q62 42 50 42Q38 42 37 58L36 84Z" fill="${k.lin([[0, 'oklch(0.66 0.15 48)'], [1, 'oklch(0.42 0.13 32)']])}"/>
    <path d="M68 84L67 56Q67 36 56 30Q74 32 75 52L78 84Z" fill="oklch(0.36 0.11 30 / 0.55)"/>
    <path d="M25 46Q28 30 50 28.6Q72 30 75 46" stroke="oklch(0.78 0.12 60)" stroke-width="1.4" fill="none"/>
    ${hl('M24 70L25.6 52Q25 34 38 28', 1.6, 0.4)}
    <path d="M-70 85Q20 81 50 85T170 83V170H-70Z" fill="oklch(0.38 0.09 35)"/>`],
  // One round tree on a green hill above the morning mist.
  ['Lone tree', -1, k => `${sky(k, 90, 0.7, 0.86, 0.96, 120)}${SUN(k, 74, 26, 5)}
    <path d="M-70 68Q0 60 30 64T170 60V170H-70Z" fill="oklch(0.82 0.06 150)"/>
    <rect x="-70" y="62" width="240" height="10" fill="oklch(0.98 0.03 95 / 0.7)" filter="${k.blur}"/>
    <path d="M-70 98Q10 70 50 68Q90 70 170 98V170H-70Z" fill="oklch(0.6 0.13 138)"/>
    <ellipse cx="55" cy="70" rx="14" ry="2.4" fill="oklch(0.46 0.1 145)"/>
    <path d="M47 70L48.4 52L42 44L44 42.6L49 49L50 40H51.4L51.6 50L57 43L58.6 44.4L52.6 53L53.6 70Z" fill="oklch(0.32 0.05 50)"/>
    <g fill="oklch(0.42 0.1 145)">${[[50, 36, 15], [37, 44, 9], [63, 44, 9], [40, 30, 10], [60, 30, 10], [50, 24, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <g fill="oklch(0.54 0.12 138)">${[[44, 28, 6.4], [35, 40, 4.6], [52, 21, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`],
  // Green curtains of aurora over a dark range and a snowfield.
  ['Aurora', 1, k => {
    const band = (y0, amp, len, ph) => {
      const bot = [], top = [];
      for (let x = -20; x <= 120; x += 5) { const y = y0 + amp * Math.sin(x / 16 + ph); bot.push([x, y]); top.unshift([x, y - len]); }
      return P([...bot, ...top]);
    };
    const green = k.lin([[0, 'oklch(0.8 0.16 160 / 0)'], [0.75, 'oklch(0.82 0.17 155 / 0.55)'], [1, 'oklch(0.92 0.15 150 / 0.9)']]);
    const rose = k.lin([[0, 'oklch(0.7 0.15 340 / 0)'], [1, 'oklch(0.75 0.14 340 / 0.5)']]);
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.16 0.05 260)'], [0.6, 'oklch(0.26 0.07 220)'], [1, 'oklch(0.44 0.07 120)']])}"/>${STARS}
      <path d="${band(34, 5, 22, 1)}" fill="${rose}" filter="${k.blur}"/>
      <path d="${band(52, 6, 34, 0)}" fill="${green}" filter="${k.blur}"/>
      <path d="${band(48, 5, 24, 1.6)}" fill="${green}"/>
      <path d="M-70 72L4 60L18 68L32 56L48 70L64 60L82 68L170 62V170H-70Z" fill="${SIL}"/>
      <path d="M-70 78Q40 72 170 78V170H-70Z" fill="oklch(0.66 0.05 200)"/>
      <ellipse cx="50" cy="82" rx="26" ry="2.6" fill="oklch(0.85 0.15 155 / 0.5)" filter="${k.blur}"/>`;
  }],
  // A tent glowing at blue hour under the peaks.
  ['Tent', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.24 0.08 275)'], [0.6, 'oklch(0.5 0.09 245)'], [1, 'oklch(0.84 0.09 90)']])}"/>
    ${dots([[18, 20], [34, 14], [70, 12], [84, 24], [60, 20, 0.5]])}
    <path d="M-70 66L-6 40L16 54L40 34L60 50L78 38L170 62V170H-70Z" fill="oklch(0.36 0.06 260)"/>
    <path d="M40 34L44.6 38L42 37.6L40 40L37 37.8ZM78 38L82 41.4L79.6 41L78 43L75.6 41.4Z" fill="oklch(0.9 0.03 250)"/>
    <path d="M-70 76Q20 70 60 74T170 72V170H-70Z" fill="oklch(0.26 0.05 200)"/>
    ${glow(k, 50, 70, 26, 'oklch(0.85 0.16 65)', 0.45)}
    <ellipse cx="50" cy="84" rx="22" ry="3" fill="oklch(0.9 0.12 80 / 0.4)" filter="${k.blur}"/>
    <path d="M50 46L14 86M50 46L86 86" stroke="oklch(0.9 0.05 80 / 0.5)" stroke-width="0.7"/>
    <path d="M24 82L50 46L76 82Z" fill="oklch(0.72 0.16 55)"/><path d="M50 46L76 82H62Z" fill="oklch(0.6 0.15 45)"/>
    <path d="M50 50L42 82H58Z" fill="oklch(0.96 0.1 90)"/><path d="M50 50L42 82H36Z" fill="oklch(0.62 0.15 48)"/>
    <path d="M50 46V41" stroke="${SIL}" stroke-width="1.4"/>`],
  // A snow peak standing out of a sea of cloud in the morning.
  ['Cloud sea', 1, k => {
    const puffs = (y, r, c) => Array.from({ length: 13 }, (_, i) => `<circle cx="${-20 + i * 12}" cy="${f(y + 2 * Math.sin(i * 1.7))}" r="${r}" fill="${c}"/>`).join('') + `<rect x="-70" y="${y}" width="240" height="120" fill="${c}"/>`;
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.5 0.11 240)'], [0.6, 'oklch(0.84 0.07 205)'], [1, 'oklch(0.96 0.06 90)']])}"/>${SUN(k, 74, 26, 5)}
      <path d="M6 66L18 52L28 64Z" fill="oklch(0.62 0.05 250)"/>
      <path d="M26 72L44 34L50 26L56 32L64 46L76 72Z" fill="oklch(0.42 0.06 260)"/>
      <path d="M50 26L56 32L64 46L76 72H58L54 48Z" fill="oklch(0.32 0.06 265)"/>
      <path d="M44 34L50 26L56 32L60 40L56 38L52 44L48 38L44 42L40 42Z" fill="oklch(0.97 0.02 250)"/>
      ${puffs(64, 8, 'oklch(0.86 0.04 240)')}${puffs(73, 9, 'oklch(0.97 0.02 90)')}`;
  }],
];
