import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const f = n => n.toFixed(1);

export default [
  // A bog at dusk: one fat bubble swells out of the green muck between the reeds.
  ['Bog', 1, k => `${sky(k, 135, 0.26, 0.48, 0.78, 85)}${SUN(k, 70, 40, 5)}
    <path d="M-70 64Q10 58 50 64T170 62V170H-70Z" fill="oklch(0.44 0.12 128)"/>
    <ellipse cx="50" cy="72" rx="30" ry="5" fill="none" stroke="oklch(0.66 0.15 128)" stroke-width="1.4"/><ellipse cx="50" cy="72" rx="40" ry="7" fill="none" stroke="oklch(0.58 0.14 128)" stroke-width="1"/>
    <path d="M30 72Q30 48 50 48Q70 48 70 72Q50 76 30 72Z" fill="oklch(0.72 0.18 128)"/>
    <path d="M34 66Q34 54 46 52" stroke="oklch(1 0 0 / 0.75)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="56" r="2" fill="oklch(1 0 0 / 0.6)"/>
    <circle cx="80" cy="76" r="3.4" fill="oklch(0.66 0.17 128)"/><circle cx="22" cy="80" r="2.4" fill="oklch(0.66 0.17 128)"/>
    <g stroke="${SIL}" stroke-width="1.4" stroke-linecap="round" fill="none"><path d="M16 74Q14 50 18 30M22 76Q22 54 26 40M86 72Q86 52 82 36"/></g>
    <g fill="${SIL}"><rect x="15.6" y="30" width="4" height="12" rx="2"/><rect x="23.6" y="40" width="4" height="11" rx="2"/><rect x="80" y="36" width="4" height="11" rx="2"/></g>`],
];
