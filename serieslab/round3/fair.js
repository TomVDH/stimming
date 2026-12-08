import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const RED = 'oklch(0.62 0.22 20)', CREAM = 'oklch(0.97 0.01 90)', YELLOW = 'oklch(0.9 0.16 95)';

export default [
  // A goldfish won at the fair, in a tied bag of water, a lamp behind it.
  ['Goldfish', -1, k => `${sky(k, 8, 0.22, 0.42, 0.68, 40)}
    ${dots([[18, 70, 1.6], [80, 22, 1.4], [84, 76, 1.8], [20, 30, 1.2]], 0.5)}
    ${glow(k, 50, 56, 24, 'oklch(0.95 0.12 85)', 0.45)}
    <path d="M50 26V-10" stroke="${CREAM}" stroke-width="1"/>
    <path d="M28.4 50Q50 45 71.6 50Q78 74 50 82Q22 74 28.4 50Z" fill="oklch(0.78 0.1 215 / 0.7)"/>
    <path d="M50 30Q42 34 30 50Q22 74 50 82Q78 74 70 50Q58 34 50 30Z" fill="oklch(0.98 0.01 220 / 0.16)" stroke="${CREAM}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M45 24L50 30L55 24Z" fill="oklch(0.98 0.01 220 / 0.3)" stroke="${CREAM}" stroke-width="1.2" stroke-linejoin="round"/><rect x="47.6" y="28" width="4.8" height="3.4" rx="1" fill="${RED}"/>
    <path d="M60 64L67 58V71Z" fill="oklch(0.72 0.19 50)"/><ellipse cx="51" cy="64" rx="10" ry="6" fill="oklch(0.72 0.19 50)"/><path d="M48 58Q52 54 55 58Z" fill="oklch(0.66 0.19 45)"/>
    <circle cx="45" cy="63" r="1.3" fill="${SIL}"/>
    ${[[40, 56, 1.6], [42, 50, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${CREAM}" stroke-width="0.8"/>`).join('')}
    ${hl('M33 54Q30 66 36 74', 1.8, 0.6)}`],
];
