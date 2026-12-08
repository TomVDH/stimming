import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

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
];
