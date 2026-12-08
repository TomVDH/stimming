import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // An old television on splayed legs, its round screen glowing green, rabbit ears up.
  ['Television', 1, k => `${sky(k, 150, 0.14, 0.26, 0.44, 170)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.24 0.04 160)"/>
    <path d="M50 26L37 12M50 26L64 10" stroke="oklch(0.78 0.02 250)" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="37" cy="12" r="1.4" fill="oklch(0.78 0.02 250)"/><circle cx="64" cy="10" r="1.4" fill="oklch(0.78 0.02 250)"/>
    <path d="M44 27Q44 22 50 22Q56 22 56 27Z" fill="${SIL}"/>
    <path d="M30 70L26 84M70 70L74 84" stroke="${SIL}" stroke-width="2.6" stroke-linecap="round"/>
    ${glow(k, 45, 46, 26, 'oklch(0.85 0.17 150)', 0.4)}
    <rect x="20" y="26" width="60" height="46" rx="4" fill="oklch(0.5 0.09 55)"/>
    <rect x="25" y="31" width="38" height="36" rx="7" fill="oklch(0.22 0.03 160)"/>
    <rect x="27" y="33" width="34" height="32" rx="6" fill="${k.rad([[0, 'oklch(0.93 0.13 150)'], [0.6, 'oklch(0.74 0.16 152)'], [1, 'oklch(0.5 0.12 160)']], 0.5, 0.5, 0.7)}"/>
    <path d="M28 39H60M28 45H60M28 51H60M28 57H60" stroke="oklch(0.42 0.1 160 / 0.25)" stroke-width="1.2"/>
    <circle cx="71" cy="38" r="4" fill="oklch(0.3 0.04 50)"/><path d="M71 38L73 35" stroke="oklch(0.8 0.03 80)" stroke-width="1" stroke-linecap="round"/>
    <circle cx="71" cy="50" r="3" fill="oklch(0.3 0.04 50)"/>
    <path d="M67 58H75M67 61.5H75M67 65H75" stroke="oklch(0.36 0.06 50)" stroke-width="1.4"/>
    ${hl('M31 41Q32 36 37 35', 1.6, 0.6)}`, { zoom: 0.8 }],
  // A computer terminal at night, green phosphor lines and a block cursor.
  ['Terminal', 1, k => `${sky(k, 150, 0.1, 0.18, 0.3, 165)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.2 0.03 200)"/>
    ${glow(k, 50, 44, 26, 'oklch(0.8 0.18 148)', 0.3)}
    <rect x="44" y="66" width="12" height="8" fill="oklch(0.66 0.03 85)"/>
    <rect x="20" y="20" width="60" height="48" rx="5" fill="oklch(0.84 0.03 85)"/>
    <rect x="25" y="25" width="50" height="36" rx="5" fill="oklch(0.18 0.04 165)"/>
    <path d="M31 32.3H57M31 38.3H47M31 44.3H53" stroke="oklch(0.8 0.19 148)" stroke-width="3" filter="${k.blur}"/>
    <g fill="oklch(0.84 0.19 148)"><rect x="30" y="31" width="28" height="2.6" rx="1"/><rect x="30" y="37" width="18" height="2.6" rx="1"/><rect x="30" y="43" width="24" height="2.6" rx="1"/><rect x="30" y="50" width="4.4" height="5"/></g>
    <rect x="64" y="63.4" width="10" height="2" rx="1" fill="oklch(0.6 0.03 85)"/>
    <path d="M16 86L24 76H76L84 86Z" fill="oklch(0.78 0.03 85)"/>
    <path d="M26 79H74M23 82.6H77" stroke="oklch(0.6 0.03 85)" stroke-width="1.2" stroke-dasharray="3 1.4"/>
    ${hl('M29 30Q30 27 34 27', 1.2, 0.4)}`, { zoom: 0.8 }],
  // A lattice radio mast at dusk, its red beacon lit, waves going out.
  ['Mast', -1, k => {
    const zz = 'M' + Array.from({ length: 9 }, (_, i) => { const y = 28 + i * 7, w = (y - 20) / 66 * 12; return `${(50 + (i % 2 ? w : -w)).toFixed(1)} ${y}`; }).join('L');
    return `${sky(k, 150, 0.2, 0.46, 0.8, 85)}
      <path d="M50 36L4 92M50 36L96 92" stroke="${SIL}" stroke-width="0.6" stroke-opacity="0.7"/>
      <path d="M-70 88Q10 80 50 86T170 82V170H-70Z" fill="${SIL}"/>
      <path d="M50 20L38 86M50 20L62 86" stroke="${SIL}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="${zz}" stroke="${SIL}" stroke-width="1.1" fill="none"/>
      <path d="M40 86H60" stroke="${SIL}" stroke-width="2"/>
      <g stroke="oklch(1 0 0 / 0.6)" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M41 12A12 12 0 0 0 41 28M59 12A12 12 0 0 1 59 28"/><path d="M35 7A20 20 0 0 0 35 33M65 7A20 20 0 0 1 65 33" stroke-opacity="0.6"/></g>
      ${glow(k, 50, 19, 6, 'oklch(0.7 0.24 27)', 0.8)}<circle cx="50" cy="19" r="2.6" fill="oklch(0.72 0.22 27)"/>`;
  }, { zoom: 0.86 }],
];
