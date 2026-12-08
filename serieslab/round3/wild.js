import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A lone oak on a hill, the sun going down behind it.
  ['Oak', 1, k => `${sky(k, 125, 0.36, 0.62, 0.9, 62)}${SUN(k, 74, 72, 7, 'oklch(0.97 0.1 80)')}
    <path d="M-70 84Q10 70 50 76T170 82V170H-70Z" fill="oklch(0.34 0.08 135)"/>
    <path d="M44 80Q47 68 46 56L41 49L44 47L48 53L50 44L53 45L52 54L58 48L60 50L54 57Q53 68 56 80Z" fill="oklch(0.3 0.05 50)"/>
    <g fill="oklch(0.42 0.12 135)">${[[34, 46, 12], [50, 34, 15], [66, 44, 12], [42, 54, 9], [58, 54, 9], [50, 46, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <g fill="oklch(0.56 0.14 125)">${[[45, 28, 7], [32, 41, 5], [61, 38, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`],
  // A sunflower at noon, its face to the sun.
  ['Sunflower', -1, k => `${sky(k, 112, 0.5, 0.74, 0.94, 95)}${SUN(k, 22, 20, 5)}
    <path d="M-70 86Q20 80 60 86T170 84V170H-70Z" fill="oklch(0.48 0.13 135)"/>
    <path d="M50 46Q47 68 50 92" stroke="oklch(0.52 0.14 135)" stroke-width="3.2" fill="none"/>
    <path d="M49 72Q36 60 26 66Q36 76 49 72ZM50 64Q62 54 72 58Q64 70 50 64Z" fill="oklch(0.56 0.15 135)"/>
    ${Array.from({ length: 16 }, (_, i) => `<ellipse cx="50" cy="26" rx="3.6" ry="8" transform="rotate(${(i * 22.5 + 11.25).toFixed(1)} 50 38)" fill="oklch(0.76 0.16 75)"/>`).join('')}
    ${Array.from({ length: 16 }, (_, i) => `<ellipse cx="50" cy="25" rx="3.4" ry="8.4" transform="rotate(${(i * 22.5).toFixed(1)} 50 38)" fill="oklch(0.87 0.17 92)"/>`).join('')}
    <circle cx="50" cy="38" r="9" fill="oklch(0.36 0.07 50)"/>
    ${dots([[47, 35, 0.8], [52, 34, 0.8], [46, 40, 0.8], [54, 39, 0.8], [50, 43, 0.8], [50, 38, 0.8]], 0.35)}`],
  // A snail out after the rain, the sun pale through the wet air.
  ['Snail', 1, k => {
    const sp = [];
    for (let t = 0; t <= 3 * Math.PI; t += 0.2) { const r = 1.4 * Math.exp(0.21 * t); sp.push(`${(46 + r * Math.cos(t)).toFixed(1)} ${(57 + r * Math.sin(t)).toFixed(1)}`); }
    return `${sky(k, 115, 0.4, 0.62, 0.84, 165)}${glow(k, 62, 26, 14, 'oklch(0.98 0.06 100)', 0.6)}<circle cx="62" cy="26" r="5" fill="oklch(0.98 0.04 100)"/>
    <g stroke="oklch(1 0 0 / 0.35)" stroke-width="0.8" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<path d="M${10 + i * 10} ${(8 + (i * 17) % 30).toFixed(1)}l-2 7"/>`).join('')}</g>
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.42 0.11 138)"/>
    <path d="M22 77Q20 71 28 71H62Q69 71 71 63L73 55Q75 51 78.4 53Q80.4 59 78 67Q75 77 64 78H26Q22 78 22 77Z" fill="oklch(0.76 0.06 75)"/>
    <path d="M74 54L71 42M77 54L81 43" stroke="oklch(0.72 0.06 75)" stroke-width="1.6" stroke-linecap="round"/><circle cx="71" cy="42" r="1.6" fill="oklch(0.4 0.05 60)"/><circle cx="81" cy="43" r="1.6" fill="oklch(0.4 0.05 60)"/>
    <circle cx="46" cy="57" r="16" fill="oklch(0.6 0.13 55)"/>
    <path d="M${sp.join('L')}" stroke="oklch(0.4 0.09 45)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${hl('M33 52Q35 44 43 42', 1.8, 0.6)}
    <path d="M-70 82H170" stroke="oklch(0.86 0.06 140 / 0.5)" stroke-width="1"/>`;
  }],
  // A thistle in flower at dawn.
  ['Thistle', -1, k => `${sky(k, 112, 0.32, 0.6, 0.88, 30)}${SUN(k, 30, 70, 6, 'oklch(0.97 0.08 70)')}
    <path d="M-70 84Q10 78 50 84T170 80V170H-70Z" fill="oklch(0.38 0.08 140)"/>
    <path d="M50 56V170" stroke="oklch(0.5 0.1 140)" stroke-width="2.8"/>
    <path d="M50 76L42 72L40 66L34 68L30 62L26 64L22 58L32 62L38 60L42 64L48 70ZM50 70L58 64L60 58L66 60L70 54L74 56L78 50L68 54L62 52L58 58L51 64Z" fill="oklch(0.56 0.12 138)"/>
    <g stroke="oklch(0.62 0.22 320)" stroke-width="2.4" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.12 + i * 0.095); return `<path d="M50 42L${(50 + 15 * Math.cos(a)).toFixed(1)} ${(42 + 15 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</g>
    <g stroke="oklch(0.76 0.17 325)" stroke-width="1.4" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (1.17 + i * 0.095); return `<path d="M50 42L${(50 + 12 * Math.cos(a)).toFixed(1)} ${(42 + 12 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</g>
    <path d="M40 40L36 36L42 38M60 40L64 36L58 38M42 54L36 56L43 51M58 54L64 56L57 51" stroke="oklch(0.5 0.1 140)" stroke-width="1.4" fill="none" stroke-linejoin="round"/>
    <ellipse cx="50" cy="48" rx="10" ry="9" fill="oklch(0.56 0.11 138)"/>
    <path d="M42 44L56 56M46 41L58 51M42 50L50 57M58 44L44 56M54 41L42 51M58 50L50 57" stroke="oklch(0.44 0.09 140)" stroke-width="1"/>
    ${hl('M43 45Q44 42 47 41', 1.4, 0.5)}`],
  // A snow peak under the moon.
  ['Peak', 1, k => `${sky(k, 135, 0.18, 0.32, 0.52, 112)}${STARS}${MOON(k, 72, 22, 7)}
    <path d="${P([[-70, 110], [18, 70], [48, 34], [82, 68], [170, 104], [170, 170], [-70, 170]])}" fill="oklch(0.5 0.05 240)"/>
    <path d="${P([[48, 34], [82, 68], [170, 104], [170, 170], [58, 170], [56, 72], [52, 52]])}" fill="oklch(0.38 0.05 250)"/>
    <path d="${P([[48, 34], [62, 48], [58, 47], [54.6, 52], [51, 46], [46, 52], [42, 46], [38.4, 46]])}" fill="oklch(0.97 0.02 230)"/>
    <path d="${P([[48, 34], [62, 48], [58, 47], [54.6, 52], [52, 45]])}" fill="oklch(0.82 0.04 240)"/>
    <path d="M-70 90Q0 80 40 86T170 82V170H-70Z" fill="${SIL}"/>`],
  // A butterfly at midday, wings open.
  ['Butterfly', -1, k => {
    const wing = `<path d="M49 46Q32 20 20 30Q13 44 28 52Q40 55 49 50Z" fill="oklch(0.72 0.17 55)" stroke="${SIL}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M49 52Q34 55 30 66Q32 78 43 71Q48 63 49 54Z" fill="oklch(0.66 0.18 45)" stroke="${SIL}" stroke-width="2" stroke-linejoin="round"/>
      ${dots([[22, 34, 1.4], [20, 41, 1.2], [26, 29, 1.2], [33, 68, 1.2]], 0.95)}<circle cx="34" cy="40" r="3.4" fill="${SIL}"/>`;
    return `${sky(k, 112, 0.44, 0.7, 0.92, 140)}${SUN(k, 70, 16, 5)}
    <path d="M-70 86Q20 80 60 86T170 84V170H-70Z" fill="oklch(0.5 0.13 138)"/>
    <g stroke="oklch(0.6 0.14 135)" stroke-width="1.6" stroke-linecap="round"><path d="M20 90Q22 80 18 72M28 90Q28 82 32 76M72 90Q74 80 78 74M80 90Q80 84 84 80"/></g>
    <g transform="rotate(-8 50 50)">${wing}<g transform="translate(100 0) scale(-1 1)">${wing}</g>
    <ellipse cx="50" cy="52" rx="2.6" ry="13" fill="${SIL}"/><circle cx="50" cy="38" r="3" fill="${SIL}"/>
    <path d="M49 36Q44 26 40 24M51 36Q56 26 60 24" stroke="${SIL}" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="40" cy="24" r="1.4" fill="${SIL}"/><circle cx="60" cy="24" r="1.4" fill="${SIL}"/></g>`;
  }, { zoom: 0.84 }],
];
