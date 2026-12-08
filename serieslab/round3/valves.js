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
  // A wooden cathedral radio on a table, its dial lit amber.
  ['Radio', -1, k => `${sky(k, 145, 0.3, 0.56, 0.86, 100)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.4 0.06 50)"/><path d="M-70 80H170" stroke="oklch(0.52 0.07 55)" stroke-width="1.4"/>
    <path d="M24 80V46Q24 16 50 16Q76 16 76 46V80Z" fill="oklch(0.5 0.11 50)"/>
    <path d="M30 60V46Q30 24 50 24Q70 24 70 46V60Z" fill="oklch(0.28 0.05 40)"/>
    <path d="M40 26V60M50 23V60M60 26V60" stroke="oklch(0.5 0.11 50)" stroke-width="2.6"/>
    ${glow(k, 50, 69, 9, 'oklch(0.9 0.15 80)', 0.7)}<circle cx="50" cy="69" r="5.4" fill="oklch(0.92 0.12 85)"/>
    <path d="M50 69L53 65" stroke="${SIL}" stroke-width="1" stroke-linecap="round"/>
    <circle cx="34" cy="70" r="3.6" fill="oklch(0.3 0.04 40)"/><circle cx="66" cy="70" r="3.6" fill="oklch(0.3 0.04 40)"/>
    ${hl('M28 52Q28 28 42 21', 1.6, 0.5)}`, { zoom: 0.82 }],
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
  // A reel-to-reel tape deck, tape running past the head, the record lamp on.
  ['Reels', 1, k => {
    const reel = (x, p) => `<circle cx="${x}" cy="40" r="15" fill="oklch(0.84 0.02 250)" stroke="oklch(0.62 0.02 250)" stroke-width="1"/><circle cx="${x}" cy="40" r="${p}" fill="oklch(0.36 0.06 45)"/><circle cx="${x}" cy="40" r="4.4" fill="oklch(0.84 0.02 250)"/><circle cx="${x}" cy="40" r="1.6" fill="${SIL}"/>`;
    return `${sky(k, 150, 0.34, 0.6, 0.88, 120)}
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.42 0.05 60)"/>
      <rect x="14" y="20" width="72" height="64" rx="4" fill="oklch(0.3 0.02 250)"/>
      ${reel(33, 11)}${reel(67, 6.4)}
      <path d="M25.6 48L40 66H60L71.6 44.6" stroke="oklch(0.36 0.06 45)" stroke-width="1.2" fill="none"/>
      <circle cx="40" cy="66" r="2.4" fill="oklch(0.8 0.02 250)"/><circle cx="60" cy="66" r="2.4" fill="oklch(0.8 0.02 250)"/>
      <rect x="44" y="63" width="12" height="7" rx="1" fill="oklch(0.8 0.02 250)"/>
      <rect x="62" y="74" width="7" height="4" rx="1" fill="oklch(0.55 0.02 250)"/><rect x="72" y="74" width="7" height="4" rx="1" fill="oklch(0.55 0.02 250)"/>
      ${glow(k, 24, 76, 5, 'oklch(0.66 0.24 27)', 0.8)}<circle cx="24" cy="76" r="2.2" fill="oklch(0.7 0.22 27)"/>
      ${hl('M21 32Q24 26 30 25.4', 1.4, 0.6)}`;
  }, { zoom: 0.8 }],
  // A broadcast microphone on its stand under a warm spotlight.
  ['Microphone', -1, k => `${sky(k, 155, 0.14, 0.28, 0.5, 190)}
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.22 0.04 170)"/>
    ${glow(k, 50, 38, 28, 'oklch(0.92 0.12 95)', 0.4)}
    <rect x="48.4" y="62" width="3.2" height="24" fill="${SIL}"/><ellipse cx="50" cy="86" rx="14" ry="3.4" fill="${SIL}"/>
    <path d="M33 40V54Q33 64 50 64Q67 64 67 54V40" stroke="${SIL}" stroke-width="2.6" fill="none"/>
    <circle cx="33" cy="40" r="2.4" fill="${SIL}"/><circle cx="67" cy="40" r="2.4" fill="${SIL}"/>
    <rect x="38" y="16" width="24" height="44" rx="12" fill="oklch(0.82 0.02 250)"/>
    <path d="M40.4 26H59.6M38.6 31H61.4M38 36H62M38 46H62M38.6 51H61.4" stroke="oklch(0.6 0.02 250)" stroke-width="1.6"/>
    <rect x="37" y="39" width="26" height="4" rx="1" fill="oklch(0.66 0.02 250)"/>
    ${hl('M41 26Q42 20 47 18.4', 1.6, 0.7)}`, { zoom: 0.9 }],
  // Big over-ear headphones, the cable trailing off, a green power lamp lit.
  ['Headphones', 1, k => `${sky(k, 140, 0.28, 0.52, 0.82, 70)}
    ${glow(k, 50, 50, 22, 'oklch(0.92 0.14 120)', 0.3)}
    <path d="M25 54V40Q25 16 50 16Q75 16 75 40V54" stroke="${SIL}" stroke-width="5" fill="none"/>
    <path d="M30 34Q33 22 50 21.4Q67 22 70 34" stroke="oklch(0.5 0.04 40)" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M25 76Q24 90 40 88T76 94" stroke="${SIL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <rect x="17" y="48" width="16" height="28" rx="7" fill="oklch(0.6 0.19 28)"/><rect x="30" y="50" width="6" height="24" rx="3" fill="oklch(0.28 0.03 260)"/>
    <rect x="67" y="48" width="16" height="28" rx="7" fill="oklch(0.6 0.19 28)"/><rect x="64" y="50" width="6" height="24" rx="3" fill="oklch(0.28 0.03 260)"/>
    ${glow(k, 25, 62, 4.6, 'oklch(0.85 0.2 145)', 0.9)}<circle cx="25" cy="62" r="2.2" fill="oklch(0.9 0.18 145)"/>
    ${hl('M20 56Q20 51 23 50', 1.4, 0.6)}`, { zoom: 0.84 }],
  // A loudspeaker cabinet, woofer and tweeter, sound rolling off both sides.
  ['Speaker', -1, k => `${sky(k, 155, 0.22, 0.44, 0.74, 200)}
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.3 0.04 200)"/>
    <g stroke="oklch(1 0 0 / 0.5)" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M80 48A16 16 0 0 1 80 72M86 42A24 24 0 0 1 86 78"/><path d="M20 48A16 16 0 0 0 20 72M14 42A24 24 0 0 0 14 78"/></g>
    <rect x="26" y="18" width="48" height="68" rx="3" fill="oklch(0.36 0.06 45)"/>
    <circle cx="50" cy="31" r="6.4" fill="oklch(0.2 0.02 260)"/><circle cx="50" cy="31" r="3.4" fill="oklch(0.5 0.02 260)"/>
    <circle cx="50" cy="60" r="18" fill="oklch(0.2 0.02 260)"/>
    <circle cx="50" cy="60" r="14.6" fill="${k.rad([[0, 'oklch(0.52 0.02 260)'], [1, 'oklch(0.3 0.02 260)']], 0.5, 0.5, 0.5)}"/>
    <circle cx="50" cy="60" r="5.6" fill="oklch(0.42 0.02 260)"/>
    ${glow(k, 50, 81, 4, 'oklch(0.85 0.2 145)', 0.9)}<circle cx="50" cy="81" r="2" fill="oklch(0.92 0.17 145)"/>
    ${hl('M38 52Q40 46 46 44', 1.4, 0.4)}`, { zoom: 0.8 }],
];
