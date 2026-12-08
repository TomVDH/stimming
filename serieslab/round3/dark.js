import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A black cat on a rooftop ridge, its eyes shining.
  ['Rooftop cat', 1, k => `${sky(k, 295, 0.18, 0.4, 0.68, 325)}${STARS}
    <path d="M-70 74H170V170H-70Z" fill="oklch(0.26 0.06 295)"/>
    ${Array.from({ length: 6 }, (_, i) => `<path d="M-70 ${82 + i * 8}H170" stroke="oklch(0.2 0.05 290)" stroke-width="1.2"/>`).join('')}
    <rect x="72" y="50" width="12" height="26" fill="${SIL}"/><rect x="70" y="47" width="16" height="4" fill="${SIL}"/>
    <path d="M-70 74H170" stroke="${SIL}" stroke-width="3"/>
    <path d="M62 72Q76 72 74 60Q72 52 78 48" stroke="${SIL}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    <path d="M36 74Q32 56 41 48Q50 44 59 48Q68 56 64 74Z" fill="${SIL}"/>
    <circle cx="50" cy="38" r="11" fill="${SIL}"/><path d="${P([[40, 34], [41, 21], [48, 29]])}M60 34L59 21L52 29Z" fill="${SIL}"/>
    ${glow(k, 45.4, 38, 4, 'oklch(0.92 0.18 115)', 0.8)}${glow(k, 54.6, 38, 4, 'oklch(0.92 0.18 115)', 0.8)}
    <ellipse cx="45.4" cy="38" rx="2.6" ry="3" fill="oklch(0.92 0.18 115)"/><ellipse cx="54.6" cy="38" rx="2.6" ry="3" fill="oklch(0.92 0.18 115)"/>
    <rect x="44.8" y="35.6" width="1.2" height="4.8" rx="0.6" fill="${SIL}"/><rect x="54" y="35.6" width="1.2" height="4.8" rx="0.6" fill="${SIL}"/>`],
];
