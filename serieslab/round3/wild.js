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
  // A snow peak under the moon.
  ['Peak', 1, k => `${sky(k, 135, 0.18, 0.32, 0.52, 112)}${STARS}${MOON(k, 72, 22, 7)}
    <path d="${P([[-70, 110], [18, 70], [48, 34], [82, 68], [170, 104], [170, 170], [-70, 170]])}" fill="oklch(0.5 0.05 240)"/>
    <path d="${P([[48, 34], [82, 68], [170, 104], [170, 170], [58, 170], [56, 72], [52, 52]])}" fill="oklch(0.38 0.05 250)"/>
    <path d="${P([[48, 34], [62, 48], [58, 47], [54.6, 52], [51, 46], [46, 52], [42, 46], [38.4, 46]])}" fill="oklch(0.97 0.02 230)"/>
    <path d="${P([[48, 34], [62, 48], [58, 47], [54.6, 52], [52, 45]])}" fill="oklch(0.82 0.04 240)"/>
    <path d="M-70 90Q0 80 40 86T170 82V170H-70Z" fill="${SIL}"/>`],
];
