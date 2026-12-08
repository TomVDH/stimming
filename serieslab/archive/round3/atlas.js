import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

const BRASS = 'oklch(0.7 0.12 75)';

export default [
  // A sextant held to a gold sunset over the sea, taking the sun's height.
  ['Sextant', -1, k => `${sky(k, 185, 0.3, 0.6, 0.9, 70)}${SUN(k, 78, 62, 6)}
    <rect x="-70" y="66" width="240" height="110" fill="${k.lin([[0, 'oklch(0.5 0.1 200)'], [0.5, 'oklch(0.24 0.06 230)']])}"/>
    <path d="M70 70h16M74 75h10" stroke="oklch(0.95 0.1 85 / 0.7)" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M50 22L29.7 66.5A48 48 0 0 0 70.3 66.5Z" fill="none" stroke="oklch(0.62 0.12 72)" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30.6 64.2A46 46 0 0 0 69.4 64.2" stroke="oklch(0.86 0.08 85)" stroke-width="5" fill="none"/>
    <path d="M50 22V69" stroke="oklch(0.62 0.12 72)" stroke-width="2"/>
    <path d="M50 22L60 68" stroke="${SIL}" stroke-width="2.4" stroke-linecap="round"/><rect x="56.6" y="66" width="7" height="5" rx="1" fill="${SIL}"/>
    <rect x="32" y="37" width="28" height="5.4" rx="1.6" fill="${SIL}"/><rect x="28" y="36" width="5" height="7.4" rx="1" fill="oklch(0.34 0.04 260)"/>
    <rect x="46" y="16" width="8" height="8" rx="1" fill="oklch(0.86 0.06 200)" stroke="${SIL}" stroke-width="1.2"/>
    <circle cx="50" cy="22" r="2.2" fill="oklch(0.86 0.08 85)"/>`],
  // A white survey pillar on a green hilltop under the noon sun.
  ['Trig point', 1, k => `${sky(k, 190, 0.42, 0.68, 0.92, 150)}${SUN(k, 76, 22, 6)}
    <g fill="oklch(0.98 0.01 200)"><ellipse cx="24" cy="30" rx="12" ry="4.4"/><ellipse cx="30" cy="26" rx="7" ry="4"/></g>
    <path d="M-70 92Q10 72 50 74T170 90V170H-70Z" fill="oklch(0.56 0.13 150)"/>
    <path d="M-70 110Q30 92 80 100T170 104V170H-70Z" fill="oklch(0.48 0.12 155)"/>
    <path d="${P([[41, 36], [59, 36], [62, 78], [38, 78]])}" fill="oklch(0.96 0.01 90)"/><path d="${P([[50, 36], [59, 36], [62, 78], [50, 78]])}" fill="oklch(0.84 0.02 220)"/>
    <rect x="39" y="32" width="22" height="5" rx="1" fill="oklch(0.86 0.02 220)"/><rect x="46" y="28.6" width="8" height="4" rx="1" fill="${BRASS}"/>
    <path d="M40.6 62L45 54L49.4 62M45 54V66M40 51H50" stroke="${SIL}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${hl('M42.6 40L40.6 74', 1.4, 0.7)}`],
  // A ship's chronometer in its open box, the dial lit by a lamp.
  ['Chronometer', -1, k => `${sky(k, 180, 0.22, 0.42, 0.68, 150)}
    <rect x="22" y="14" width="56" height="44" rx="1.6" fill="oklch(0.42 0.09 45)"/><rect x="27" y="19" width="46" height="34" rx="1" fill="oklch(0.52 0.1 50)"/>
    ${glow(k, 50, 42, 22, 'oklch(0.95 0.12 85)', 0.45)}
    <circle cx="50" cy="42" r="19" fill="${BRASS}"/><circle cx="50" cy="42" r="15.4" fill="oklch(0.97 0.02 90)"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(50 + 13 * Math.sin(a)).toFixed(1)}" cy="${(42 - 13 * Math.cos(a)).toFixed(1)}" r="${i % 3 ? 0.7 : 1.1}" fill="${SIL}"/>`; }).join('')}
    <path d="M50 42L50 31.6M50 42L57.4 46" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/><circle cx="50" cy="42" r="1.6" fill="${SIL}"/>
    <rect x="20" y="58" width="60" height="26" rx="1.6" fill="oklch(0.48 0.1 48)"/><path d="M20 58H80" stroke="oklch(0.36 0.08 42)" stroke-width="2"/>
    ${[[23, 61], [73, 61], [23, 77], [73, 77]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="4" fill="${BRASS}"/>`).join('')}
    <rect x="46" y="66" width="8" height="5" rx="1" fill="${BRASS}"/>${hl('M36 32Q40 26 47 24.6', 1.6, 0.6)}`],
  // A surveyor's measuring wheel rolling down a marked road in the afternoon.
  ['Trundle wheel', 1, k => `${sky(k, 185, 0.36, 0.62, 0.9, 80)}${SUN(k, 24, 24, 6)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.42 0.03 250)"/>
    <path d="M-70 88H170" stroke="oklch(0.92 0.14 92)" stroke-width="1.6"/>
    <path d="${Array.from({ length: 6 }, (_, i) => `M${(-4 + i * 6).toFixed(1)} 82V${i % 2 ? 85 : 87}`).join('')}" stroke="oklch(0.95 0.02 90)" stroke-width="1.2"/>
    <path d="M42 66L70 22" stroke="${SIL}" stroke-width="3" stroke-linecap="round"/>
    <g transform="rotate(-57 71 21)"><rect x="64" y="17.6" width="14" height="7" rx="3.4" fill="oklch(0.6 0.21 27)"/></g>
    <g transform="rotate(-57 58 41)"><rect x="52" y="37.6" width="12" height="7" rx="1.4" fill="oklch(0.92 0.14 92)"/><rect x="54" y="39.6" width="8" height="3" fill="oklch(0.34 0.06 160)"/></g>
    <circle cx="42" cy="66" r="15" fill="none" stroke="${SIL}" stroke-width="3.4"/><circle cx="42" cy="66" r="12.6" fill="oklch(0.92 0.14 92 / 0.25)" stroke="oklch(0.92 0.14 92)" stroke-width="1.4"/>
    ${Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.3; return `<path d="M42 66L${(42 + 12.6 * Math.cos(a)).toFixed(1)} ${(66 + 12.6 * Math.sin(a)).toFixed(1)}" stroke="oklch(0.92 0.14 92)" stroke-width="1.2"/>`; }).join('')}
    <circle cx="42" cy="66" r="2.6" fill="${SIL}"/><circle cx="31.4" cy="76.6" r="2" fill="oklch(0.6 0.21 27)"/>`],
];
