import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const f = n => n.toFixed(1);

export default [
  // A container crane on the dock at dusk, a box on its hook, its red light lit.
  ['Cranes', 1, k => {
    const C = 'oklch(0.36 0.08 240)';
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.3 0.08 210)'], [0.6, 'oklch(0.66 0.1 165)'], [1, 'oklch(0.9 0.1 110)']])}"/>
      <path d="M-70 64Q20 57 60 62T170 60V170H-70Z" fill="oklch(0.56 0.06 200)"/>
      <rect x="-70" y="66" width="240" height="110" fill="oklch(0.44 0.07 200)"/>
      <path d="M74 70h14M80 74h10" stroke="oklch(1 0 0 / 0.35)" stroke-width="1" stroke-linecap="round"/>
      <path d="M-70 78H60L58 170H-70Z" fill="${SIL}"/>
      ${[[6, 73, 'oklch(0.58 0.16 30)'], [14, 73, 'oklch(0.6 0.12 230)'], [22, 73, 'oklch(0.72 0.14 85)'], [10, 68, 'oklch(0.55 0.12 150)'], [18, 68, 'oklch(0.58 0.16 30)']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="8" height="5" fill="${c}"/>`).join('')}
      <path d="M31 78L35 40H39L36 78ZM57 78L55 40H59L62 78Z" fill="${C}"/>
      <rect x="31" y="38" width="30" height="5" fill="${C}"/><path d="M34 60H60" stroke="${C}" stroke-width="2"/>
      <path d="M40 30L47 10H50L57 30" stroke="${C}" stroke-width="2.6" fill="none"/>
      <path d="M48.6 10L94 28M48.6 10L16 26" stroke="${C}" stroke-width="0.9"/>
      <rect x="12" y="28" width="86" height="4" fill="${C}"/><rect x="14" y="20" width="16" height="8" fill="oklch(0.46 0.08 235)"/>
      <rect x="66" y="32" width="9" height="5" fill="oklch(0.92 0.04 90)"/>
      <path d="M68 37V48M73 37V48" stroke="${SIL}" stroke-width="0.8"/>
      <rect x="62" y="48" width="17" height="7" fill="oklch(0.62 0.17 40)"/>
      ${glow(k, 48.6, 8, 5, 'oklch(0.7 0.22 25)', 0.8)}<circle cx="48.6" cy="8" r="1.6" fill="oklch(0.75 0.2 28)"/>`;
  }, { zoom: 0.86 }],
  // Rain falling through a street lamp's light, a puddle under it, wooden roofs behind.
  ['Rain', -1, k => {
    const drops = Array.from({ length: 18 }, (_, i) => {
      const y = 28 + (i * 23) % 50, t = (i * 0.37) % 1, xl = 55 - (y - 22) * 0.42, xr = 63 + (y - 22) * 0.42, x = xl + t * (xr - xl);
      return `<path d="M${f(x)} ${y}l-1.6 5" stroke="oklch(0.97 0.06 90 / 0.75)" stroke-width="0.8" stroke-linecap="round"/>`;
    }).join('');
    const far = Array.from({ length: 14 }, (_, i) => `<path d="M${(i * 29) % 100} ${10 + (i * 17) % 60}l-1.6 5" stroke="oklch(0.9 0.03 200 / 0.3)" stroke-width="0.7" stroke-linecap="round"/>`).join('');
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.16 0.04 230)'], [0.6, 'oklch(0.28 0.06 190)'], [1, 'oklch(0.4 0.07 165)']])}"/>
      <path d="M-70 66H0V54L10 46L20 54V66H30V58L42 48L54 58V66H66V52L76 44L86 52V66H170V170H-70Z" fill="oklch(0.22 0.04 220)"/>
      <path d="M-70 76H170V170H-70Z" fill="oklch(0.26 0.03 210)"/>
      ${far}<path d="${P([[55, 22], [63, 22], [88, 82], [30, 82]])}" fill="oklch(0.95 0.1 90 / 0.16)"/>${drops}
      <ellipse cx="58" cy="86" rx="22" ry="4.4" fill="oklch(0.36 0.05 200)"/>
      <ellipse cx="58" cy="86" rx="8" ry="1.6" fill="oklch(0.95 0.1 90 / 0.6)" filter="${k.blur}"/>
      <ellipse cx="48" cy="86" rx="5" ry="1.2" fill="none" stroke="oklch(0.9 0.05 90 / 0.5)" stroke-width="0.7"/><ellipse cx="68" cy="85" rx="4" ry="1" fill="none" stroke="oklch(0.9 0.05 90 / 0.5)" stroke-width="0.7"/>
      <path d="M24 170V26Q24 18 32 18H52" stroke="${SIL}" stroke-width="3" fill="none"/>
      <path d="M50 15H64Q68 15 66 20H52Q49 18 50 15Z" fill="${SIL}"/>
      ${glow(k, 59, 21, 8, 'oklch(0.95 0.12 90)', 0.8)}<path d="M53 20H65L63.4 22.4H54.6Z" fill="oklch(0.97 0.1 92)"/>`;
  }],
  // A raccoon looks over the back fence by moonlight.
  ['Raccoon', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.18 0.05 245)'], [0.6, 'oklch(0.34 0.07 195)'], [1, 'oklch(0.5 0.08 165)']])}"/>${STARS}${MOON(k, 74, 20, 6)}
    <rect x="-70" y="62" width="240" height="110" fill="oklch(0.42 0.06 55)"/>
    ${Array.from({ length: 16 }, (_, i) => `<rect x="${-30 + i * 10}" y="62" width="1" height="110" fill="oklch(0.3 0.05 50)"/>`).join('')}
    <rect x="-70" y="60.6" width="240" height="3" fill="oklch(0.52 0.06 60)"/>
    <circle cx="36" cy="34" r="5.4" fill="oklch(0.55 0.02 260)"/><circle cx="64" cy="34" r="5.4" fill="oklch(0.55 0.02 260)"/>
    <circle cx="36" cy="34" r="2.6" fill="${SIL}"/><circle cx="64" cy="34" r="2.6" fill="${SIL}"/>
    <path d="M50 32Q66 32 70 44Q72 52 76 56Q66 58 60 60H40Q34 58 24 56Q28 52 30 44Q34 32 50 32Z" fill="oklch(0.62 0.02 260)"/>
    <path d="M38 41Q43 38 47 41M53 41Q57 38 62 41" stroke="oklch(0.97 0.01 90)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M30 50Q36 43 46 46Q50 48 54 46Q64 43 70 50Q64 54 56 51Q50 50 44 51Q36 54 30 50Z" fill="${SIL}"/>
    <circle cx="41.6" cy="47.4" r="1" fill="white"/><circle cx="59.6" cy="47.4" r="1" fill="white"/>
    <ellipse cx="50" cy="55" rx="8" ry="5" fill="oklch(0.95 0.01 90)"/><ellipse cx="50" cy="52.6" rx="2.8" ry="1.8" fill="${SIL}"/>
    <ellipse cx="40" cy="63" rx="4.4" ry="2.6" fill="oklch(0.5 0.02 260)"/><ellipse cx="60" cy="63" rx="4.4" ry="2.6" fill="oklch(0.5 0.02 260)"/>`],
  // A big cedar in the misty rain, its branches hanging, a pale sun behind.
  ['Cedar', -1, k => {
    const tiers = Array.from({ length: 7 }, (_, i) => {
      const y = 22 + i * 8, w = 6 + i * 4.2, c = i % 2 ? 'oklch(0.36 0.08 160)' : 'oklch(0.42 0.09 155)';
      return [-1, 1].map(s => `<path d="M50 ${y}Q${f(50 + s * w * 0.5)} ${y - 3} ${f(50 + s * w)} ${y + 6}Q${f(50 + s * w * 0.6)} ${y + 3} 50 ${y + 4}Z" fill="${c}"/>`).join('');
    }).join('');
    const rain = Array.from({ length: 16 }, (_, i) => `<path d="M${(i * 31) % 100} ${8 + (i * 19) % 70}l-1.4 5" stroke="oklch(1 0 0 / 0.4)" stroke-width="0.7" stroke-linecap="round"/>`).join('');
    return `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.6 0.05 205)'], [0.6, 'oklch(0.84 0.05 165)'], [1, 'oklch(0.94 0.04 140)']])}"/>
      ${glow(k, 70, 26, 16, 'oklch(0.99 0.05 100)', 0.7)}<circle cx="70" cy="26" r="5" fill="oklch(0.98 0.04 100 / 0.85)"/>
      <g fill="oklch(0.7 0.04 180)" filter="${k.blur}">${[[14, 40], [26, 46], [80, 44], [90, 50]].map(([x, y]) => `<path d="M${x} ${y}L${x + 7} ${y + 40}H${x - 7}Z"/>`).join('')}</g>
      <path d="M-70 82Q20 76 50 80T170 78V170H-70Z" fill="oklch(0.46 0.09 150)"/>
      <path d="M43 85Q47 80 47.6 60L49.4 16H50.6L52.4 60Q53 80 57 85Z" fill="oklch(0.45 0.1 40)"/>
      <path d="M50 10L54 24H46Z" fill="oklch(0.42 0.09 155)"/>${tiers}${rain}`;
  }],
  // The twin peaks above the North Shore, snow pink at dusk, the moon up.
  ['Lions', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.34 0.08 285)'], [0.6, 'oklch(0.72 0.1 350)'], [1, 'oklch(0.9 0.08 165)']])}"/>${MOON(k, 76, 22, 4)}
    <path d="M-70 72L0 62L22 56L30 42L35 30L40 24L45 28L49 38L53 40L57 33L61 30L65 34L70 46L80 58L170 66V170H-70Z" fill="oklch(0.42 0.07 290)"/>
    <path d="M30 42L35 30L40 24L45 28L49 38L46 36L44 42L41 38L38 44L35 40ZM53 40L57 33L61 30L65 34L68 41L65 39L62 44L59 40L56 43Z" fill="oklch(0.95 0.05 20)"/>
    <path d="M-70 70Q-30 62 0 66T40 64T80 66T170 64V170H-70Z" fill="oklch(0.3 0.06 200)"/>
    <rect x="-70" y="76" width="240" height="100" fill="oklch(0.5 0.06 220)"/>
    <path d="M34 80h12M38 84h8M56 80h10" stroke="oklch(0.9 0.06 20 / 0.6)" stroke-width="1.2" stroke-linecap="round"/>`],
];
