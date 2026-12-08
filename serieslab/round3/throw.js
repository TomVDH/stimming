import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A coin falls, lit, toward a stone well at dusk.
  ['Wishing well', 1, k => `${sky(k, 225, 0.24, 0.46, 0.72, 180)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.38 0.08 165)"/>
    <path d="M26 56V80Q50 88 74 80V56Z" fill="oklch(0.6 0.03 70)"/>
    <path d="M26 64Q50 72 74 64M26 73Q50 81 74 73M38 59V67M58 59V68M47 69V77M66 67V76M34 77V82M56 78V84" stroke="oklch(0.42 0.03 60)" stroke-width="1.2" fill="none"/>
    <ellipse cx="50" cy="56" rx="24" ry="6" fill="oklch(0.72 0.03 70)"/><ellipse cx="50" cy="56.6" rx="19" ry="4" fill="oklch(0.2 0.05 240)"/>
    ${glow(k, 52, 57, 8, 'oklch(0.92 0.14 85)', 0.35)}
    <path d="M26 26Q40 16 46 28" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    ${glow(k, 50, 37, 10, 'oklch(0.92 0.15 88)', 0.55)}<ellipse cx="50" cy="37" rx="4.2" ry="6.4" transform="rotate(24 50 37)" fill="oklch(0.84 0.15 85)" stroke="oklch(0.64 0.13 70)" stroke-width="1.2"/>`],
  // A float bobs on a lake at dawn, its line rising out of frame.
  ['Float', 1, k => `${sky(k, 225, 0.36, 0.64, 0.9, 30)}${SUN(k, 30, 58, 6)}
    <path d="M-70 60L-10 52L20 58L56 50L100 58L170 54V62H-70Z" fill="oklch(0.42 0.06 250)"/>
    <rect x="-70" y="61" width="240" height="120" fill="${k.lin([[0, 'oklch(0.66 0.08 240)'], [0.5, 'oklch(0.36 0.08 250)']])}"/>
    <path d="M26 64h8M24 69h12" stroke="oklch(0.95 0.1 80 / 0.6)" stroke-width="1.2" stroke-linecap="round"/>
    <ellipse cx="54" cy="72" rx="18" ry="3.6" fill="none" stroke="oklch(0.92 0.04 230 / 0.6)" stroke-width="1"/><ellipse cx="54" cy="72" rx="26" ry="5.4" fill="none" stroke="oklch(0.92 0.04 230 / 0.35)" stroke-width="0.9"/>
    <path d="M54 46Q60 20 84 -20" stroke="oklch(0.98 0.01 90 / 0.8)" stroke-width="0.7" fill="none"/>
    <path d="M54 46V50" stroke="${SIL}" stroke-width="1.4"/>
    <path d="M46 60Q46 50 54 50Q62 50 62 60Z" fill="oklch(0.62 0.22 25)"/><path d="M46 60Q46 72 54 72Q62 72 62 60Z" fill="oklch(0.97 0.01 90)"/>
    <path d="M45 61H63" stroke="${SIL}" stroke-width="1"/>${hl('M49 56Q50 52 54 51.4', 1.2, 0.6)}`],
];
