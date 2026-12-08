import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A claw hammer raised over a nail half driven into a plank.
  ['Hammer', 1, k => `${sky(k, 55, 0.34, 0.62, 0.9, 85)}${SUN(k, 74, 22, 5)}
    <path d="M-70 74H170V170H-70Z" fill="oklch(0.56 0.09 60)"/><path d="M-70 74H170" stroke="oklch(0.7 0.08 70)" stroke-width="1.4"/>
    <path d="M-70 84Q20 82 60 86T170 84" stroke="oklch(0.48 0.08 55)" stroke-width="1" fill="none"/>
    <rect x="29" y="60" width="10" height="2.6" rx="0.8" fill="oklch(0.62 0.02 260)"/><rect x="33.2" y="62" width="1.8" height="12" fill="oklch(0.56 0.02 260)"/>
    <g transform="rotate(-30 54 66)">
      <rect x="51" y="40" width="7" height="50" rx="2.6" fill="oklch(0.66 0.1 62)"/><rect x="51" y="68" width="7" height="22" rx="2.6" fill="oklch(0.58 0.19 28)"/>
      <path d="M36 32H60V44H36Z" fill="oklch(0.5 0.02 260)"/><rect x="28" y="30" width="10" height="16" rx="1.6" fill="oklch(0.6 0.02 260)"/>
      <path d="M58 32Q74 30 82 46L77 48Q72 40 58 42Z" fill="oklch(0.5 0.02 260)"/>
      ${hl('M31 34V42', 1.6, 0.6)}${hl('M40 35H56', 1.2, 0.45)}</g>`, { zoom: 0.78 }],
  // A cordless drill at dusk, its work light on.
  ['Drill', -1, k => `${sky(k, 55, 0.22, 0.44, 0.74, 25)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.3 0.04 40)"/>
    <path d="M32 50L-4 84H40Z" fill="oklch(0.96 0.1 90 / 0.22)"/>
    <path d="M14 38.6H28V41.4H14Z" fill="oklch(0.78 0.02 260)"/><path d="M17 38.6L19 41.4M21 38.6L23 41.4M25 38.6L27 41.4" stroke="oklch(0.5 0.02 260)" stroke-width="0.8"/>
    <path d="${P([[26, 36], [30, 34], [30, 46], [26, 44]])}" fill="oklch(0.42 0.02 260)"/><rect x="30" y="32" width="9" height="16" rx="1.4" fill="oklch(0.32 0.02 260)"/>
    <path d="M38 30H72Q80 30 80 38V42Q80 50 72 50H38Z" fill="oklch(0.74 0.16 62)"/>
    <path d="M70 34V46M74 34V46" stroke="oklch(0.5 0.12 50)" stroke-width="1.4" stroke-linecap="round"/>
    <path d="${P([[54, 50], [68, 50], [64, 74], [50, 74]])}" fill="oklch(0.3 0.02 260)"/><rect x="50" y="51" width="4" height="7" rx="1.4" fill="oklch(0.6 0.19 28)"/>
    <rect x="44" y="73" width="28" height="10" rx="2.4" fill="oklch(0.74 0.16 62)"/><rect x="44" y="73" width="28" height="3" fill="oklch(0.3 0.02 260)"/>
    ${glow(k, 36, 52, 6, 'oklch(0.96 0.12 90)', 0.8)}<circle cx="36" cy="51" r="1.6" fill="oklch(0.99 0.05 95)"/>
    ${hl('M42 33H68', 1.6, 0.55)}`, { zoom: 0.9 }],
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
  // A tape measure pulled out along a bench in the morning sun.
  ['Tape', 1, k => `${sky(k, 55, 0.42, 0.7, 0.94, 95)}${SUN(k, 72, 22, 5)}
    <path d="M-70 72H170V170H-70Z" fill="oklch(0.62 0.09 65)"/><path d="M-70 72H170" stroke="oklch(0.74 0.08 75)" stroke-width="1.4"/>
    <path d="M44 64H80V70H44Z" fill="oklch(0.92 0.13 95)"/><path d="M80 63V71H82V63Z" fill="oklch(0.56 0.02 260)"/>
    <g stroke="${SIL}" stroke-width="0.7">${Array.from({ length: 12 }, (_, i) => `<path d="M${48 + i * 2.8} 64V${i % 4 === 0 ? 68 : 66}"/>`).join('')}</g>
    <rect x="18" y="36" width="32" height="36" rx="7" fill="oklch(0.82 0.17 88)"/>
    <circle cx="34" cy="54" r="10" fill="oklch(0.3 0.02 260)"/><circle cx="34" cy="54" r="6" fill="oklch(0.72 0.16 85)"/><circle cx="34" cy="54" r="2" fill="oklch(0.3 0.02 260)"/>
    <rect x="28" y="32" width="12" height="5" rx="2" fill="oklch(0.3 0.02 260)"/>
    ${hl('M22 44Q22 40 26 39', 1.8, 0.7)}`, { zoom: 0.84 }],
  // A hand plane under a workshop lamp, a shaving curling off the blade.
  ['Plane', -1, k => `${sky(k, 55, 0.18, 0.32, 0.5, 40)}
    <path d="M44 20L14 74H86L56 20Z" fill="oklch(0.95 0.12 85 / 0.16)"/>
    <path d="M-70 72H170V170H-70Z" fill="oklch(0.5 0.08 55)"/><path d="M-70 72H170" stroke="oklch(0.66 0.08 65)" stroke-width="1.4"/>
    <ellipse cx="50" cy="74" rx="34" ry="4" fill="oklch(0.95 0.12 85 / 0.35)" filter="${k.blur}"/>
    <path d="M48.4 -70V12H51.6V-70Z" fill="${SIL}"/><path d="M41 22Q41 12 50 12Q59 12 59 22Z" fill="${SIL}"/>
    ${glow(k, 50, 22, 8, 'oklch(0.96 0.13 88)', 0.8)}<ellipse cx="50" cy="22" rx="6" ry="1.6" fill="oklch(0.98 0.1 90)"/>
    <path d="M49 58C46 50 40 44 34 44C28 44 26 50 30 53C34 55 37 50 33 48" stroke="oklch(0.88 0.07 78)" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M20 72L24 60H78L82 72Z" fill="oklch(0.34 0.04 250)"/>
    <path d="M26 60Q25 51 30 51Q35 51 34 60Z" fill="oklch(0.56 0.13 40)"/>
    <path d="M60 60L62 46Q63 40 70 40Q76 41 75 46L71 60ZM64.6 55L66.4 48Q67 45.4 69 45.6Q70.6 46 70.2 48L67.6 55Z" fill="oklch(0.56 0.13 40)" fill-rule="evenodd"/>
    <path d="${P([[46, 60], [51, 60], [58, 44], [53.6, 42]])}" fill="oklch(0.66 0.02 260)"/>
    ${hl('M26 62.6H74', 1.2, 0.4)}`, { zoom: 0.9 }],
  // An oil can, a gold drop hanging from its spout.
  ['Oil can', 1, k => `${sky(k, 55, 0.36, 0.62, 0.9, 75)}<g transform="translate(2 -6)">
    <path d="M-70 80H170V180H-70Z" fill="oklch(0.42 0.06 50)"/><path d="M-70 80H170" stroke="oklch(0.56 0.06 55)" stroke-width="1.4"/>
    <path d="M50 48L68 30" stroke="oklch(0.6 0.02 260)" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 60Q20 60 20 68Q20 74 28 74" stroke="oklch(0.36 0.02 260)" stroke-width="2.6" fill="none"/>
    <path d="${P([[42, 60], [58, 60], [53, 46], [47, 46]])}" fill="oklch(0.52 0.18 28)"/>
    <path d="M24 80Q24 66 34 60H66Q76 66 76 80Z" fill="oklch(0.62 0.2 28)"/><ellipse cx="50" cy="60" rx="16" ry="3" fill="oklch(0.5 0.17 27)"/>
    <rect x="44" y="42" width="12" height="5" rx="1.6" fill="oklch(0.4 0.02 260)"/>
    ${glow(k, 70, 38, 8, 'oklch(0.86 0.16 80)', 0.6)}<path d="M70 33Q67 38 67 40A3 3 0 0 0 73 40Q73 38 70 33Z" fill="oklch(0.84 0.16 78)"/>
    ${hl('M30 74Q30 68 36 64', 1.8, 0.6)}</g>`, { zoom: 0.9 }],
  // A hard hat on a concrete ledge at sunrise.
  ['Hard hat', -1, k => `${sky(k, 55, 0.3, 0.6, 0.9, 20)}${SUN(k, 74, 66, 6)}
    <path d="M-70 70H170V170H-70Z" fill="oklch(0.56 0.02 60)"/><path d="M-70 70H170" stroke="oklch(0.72 0.02 60)" stroke-width="1.4"/>
    <path d="M-70 84H170" stroke="oklch(0.46 0.02 60)" stroke-width="1"/>
    <ellipse cx="50" cy="66" rx="32" ry="4.6" fill="oklch(0.74 0.16 80)"/>
    <path d="M26 65Q26 34 50 34Q74 34 74 65Z" fill="oklch(0.85 0.16 90)"/>
    <path d="M46 34.6Q45 50 46 65H54Q55 50 54 34.6Q50 34 46 34.6Z" fill="oklch(0.78 0.16 86)"/>
    <ellipse cx="50" cy="70" rx="30" ry="1.6" fill="oklch(0.36 0.03 60 / 0.4)"/>
    ${hl('M31 56Q32 44 40 39', 2, 0.7)}`, { zoom: 0.9 }],
  // A spirit level on a beam at dusk, its bubble lit and dead centre.
  ['Level', 1, k => `${sky(k, 55, 0.24, 0.48, 0.78, 320)}
    <path d="M-70 60H170V170H-70Z" fill="oklch(0.34 0.06 45)"/><path d="M-70 60H170" stroke="oklch(0.5 0.07 50)" stroke-width="1.4"/>
    <path d="M-70 72H170M-70 86H170" stroke="oklch(0.28 0.05 45)" stroke-width="1"/>
    <rect x="20" y="46" width="60" height="14" rx="1.6" fill="oklch(0.84 0.15 88)"/>
    <rect x="20" y="46" width="6" height="14" rx="1.4" fill="oklch(0.3 0.02 260)"/><rect x="74" y="46" width="6" height="14" rx="1.4" fill="oklch(0.3 0.02 260)"/>
    <rect x="41" y="48" width="18" height="10" rx="1.4" fill="oklch(0.3 0.02 260)"/>
    ${glow(k, 50, 53, 9, 'oklch(0.88 0.2 135)', 0.7)}
    <rect x="42.6" y="50" width="14.8" height="6" rx="3" fill="oklch(0.86 0.2 130)"/><ellipse cx="50" cy="52.4" rx="2.6" ry="1.6" fill="oklch(0.99 0.04 120)"/>
    <path d="M46.4 50V56M53.6 50V56" stroke="${SIL}" stroke-width="0.8"/>
    ${hl('M28 48.4H40M60 48.4H72', 1.2, 0.55)}`],
];
