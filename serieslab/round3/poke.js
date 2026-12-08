import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const puff = (x, y, s) => `<circle cx="${(x - s * 0.6).toFixed(1)}" cy="${y}" r="${(s * 0.8).toFixed(1)}"/><circle cx="${(x + s * 0.6).toFixed(1)}" cy="${y}" r="${(s * 0.8).toFixed(1)}"/><circle cx="${x}" cy="${(y - s * 0.6).toFixed(1)}" r="${(s * 0.8).toFixed(1)}"/>`;
const toast = (x, y, w, h) => `M${x} ${y + h}V${y + 6}Q${x - 1} ${y} ${x + 5} ${y}H${x + w - 5}Q${x + w + 1} ${y} ${x + w} ${y + 6}V${y + h}Z`;

export default [
  // A can of fizz at a picnic, its tab just pulled.
  ['Soda can', 1, k => `${sky(k, 28, 0.46, 0.72, 0.93, 70)}${SUN(k, 76, 22, 6)}
    <path d="M-70 82Q20 76 60 80T170 78V170H-70Z" fill="oklch(0.6 0.14 140)"/>
    <ellipse cx="50" cy="84" rx="18" ry="5" fill="oklch(0.42 0.1 210)"/><rect x="32" y="36" width="36" height="48" fill="oklch(0.6 0.13 210)"/>
    <path d="M32 58Q41 52 50 58T68 58V66Q59 60 50 66T32 66Z" fill="oklch(0.97 0.01 90)"/>
    <ellipse cx="50" cy="36" rx="18" ry="5" fill="oklch(0.86 0.02 250)"/><ellipse cx="50" cy="36" rx="14.4" ry="3.6" fill="oklch(0.74 0.02 250)"/>
    <ellipse cx="54" cy="36.4" rx="4" ry="1.6" fill="${SIL}"/>
    <g transform="rotate(-55 47 36)"><rect x="37" y="33.6" width="11" height="4.8" rx="2.4" fill="none" stroke="oklch(0.9 0.02 250)" stroke-width="1.6"/></g>
    <g fill="none" stroke="oklch(0.99 0.02 90)" stroke-width="1">${[[55, 28, 1.8], [52, 21, 1.4], [57, 15, 1.6], [54, 9, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    ${dots([[38, 46, 0.9], [42, 72, 0.8], [62, 44, 0.8], [60, 74, 1]], 0.7)}${hl('M36 42V80', 1.6, 0.45)}`],
];
