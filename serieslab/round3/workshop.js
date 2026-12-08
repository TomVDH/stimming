import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A tower crane at dusk, a beam on its hook, the warning light lit.
  ['Crane', 1, k => `${sky(k, 55, 0.2, 0.44, 0.76, 35)}${dots([[18, 20, 0.6], [84, 16, 0.6], [30, 10, 0.5]])}
    <g stroke="${SIL}" stroke-width="1.2" fill="none">
      <path d="M44 30V170M52 30V170${Array.from({ length: 10 }, (_, i) => `M44 ${30 + i * 6}L52 ${36 + i * 6}`).join('')}"/>
      <path d="M22 26H84M22 31H84${Array.from({ length: 10 }, (_, i) => `M${52 + i * 3.2} 31L${54 + i * 3.2} 26`).join('')}M48 14L22 26M48 14L84 26"/></g>
    <path d="M46 14H50V31H46Z" fill="${SIL}"/><rect x="22" y="30" width="12" height="8" fill="${SIL}"/>
    <rect x="52" y="31" width="7" height="6" rx="1" fill="${SIL}"/>
    <path d="M72 31V58" stroke="${SIL}" stroke-width="0.8"/><path d="M70 30H74V33H70Z" fill="${SIL}"/>
    <path d="M60 58H84V63H60Z" fill="oklch(0.58 0.17 35)"/><path d="M60 58H84" stroke="oklch(0.3 0.06 35)" stroke-width="1"/>
    <path d="M-70 84L-20 82V74H0V82H24V78H36V84H64V76H80V84L170 82V170H-70Z" fill="${SIL}"/>
    ${glow(k, 48, 12, 6, 'oklch(0.7 0.24 28)', 0.8)}<circle cx="48" cy="12" r="1.8" fill="oklch(0.78 0.2 30)"/>`, { zoom: 0.76 }],
  // A sawtooth-roof factory at night, its glass lit, its chimney smoking.
  ['Factory', -1, k => `${sky(k, 55, 0.14, 0.26, 0.44, 30)}${STARS}<g transform="translate(4 -6)">
    <path d="M66 30Q60 22 64 14T58 4M72 28Q78 20 72 12" stroke="oklch(0.7 0.03 60 / 0.45)" stroke-width="4" fill="none" stroke-linecap="round" filter="${k.blur}"/>
    <rect x="64" y="30" width="8" height="28" fill="${SIL}"/><path d="M64 35H72M64 40H72" stroke="oklch(0.6 0.16 30)" stroke-width="1.6"/>
    ${glow(k, 42, 62, 16, 'oklch(0.9 0.14 80)', 0.35)}
    ${[16, 34, 52].map(x => `<path d="${P([[x, 56], [x, 40], [x + 18, 56]])}" fill="${SIL}"/><path d="${P([[x + 1.2, 54], [x + 1.2, 43], [x + 4.4, 46], [x + 4.4, 54]])}" fill="oklch(0.92 0.14 85)"/>`).join('')}
    <rect x="14" y="56" width="58" height="28" fill="${SIL}"/>
    <g fill="oklch(0.9 0.15 80)">${[20, 30, 40, 50, 60].map(x => `<rect x="${x}" y="62" width="5" height="8" rx="0.6"/>`).join('')}</g>
    <path d="M-70 84H170V178H-70Z" fill="oklch(0.16 0.03 40)"/></g>`, { zoom: 0.84 }],
];
