import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

export default [
  // A cloud kept in a glass jar, raining on its own.
  ['Cloud jar', -1, k => `${sky(k, 322, 0.34, 0.62, 0.9, 350)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.44 0.1 330)"/><path d="M-70 82H170" stroke="oklch(0.6 0.1 330)" stroke-width="1.4"/>
    ${glow(k, 50, 46, 18, 'oklch(0.98 0.06 90)', 0.5)}
    <g stroke="oklch(0.86 0.08 230)" stroke-width="1.2" stroke-linecap="round"><path d="M42 54l-1.6 6M48 56l-1.6 6M54 54l-1.6 6M45 64l-1.6 6M51 66l-1.6 6M57 62l-1.6 6"/></g>
    <ellipse cx="50" cy="78" rx="12" ry="2.4" fill="oklch(0.7 0.1 230)"/>
    <g fill="oklch(0.99 0.01 320)"><circle cx="44" cy="46" r="6"/><circle cx="52" cy="42" r="7.4"/><circle cx="58" cy="48" r="5"/><rect x="38" y="46" width="24" height="7" rx="3.5"/></g>
    <path d="M34 30Q32 34 32 40V74Q32 82 40 82H60Q68 82 68 74V40Q68 34 66 30Z" fill="oklch(0.95 0.03 230 / 0.16)" stroke="oklch(0.98 0.01 230)" stroke-width="1.6" stroke-linejoin="round"/>
    <rect x="33" y="22" width="34" height="8" rx="2" fill="oklch(0.58 0.06 260)"/><path d="M33 26H67" stroke="oklch(0.46 0.05 260)" stroke-width="1"/>
    ${hl('M36 42V70', 2, 0.6)}`],
  // A cracked egg with the night sky inside it.
  ['Egg', 1, k => `${sky(k, 325, 0.4, 0.68, 0.92, 70)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.6 0.12 340)"/><ellipse cx="50" cy="82" rx="20" ry="3" fill="oklch(0.44 0.1 330)"/>
    <path d="M30 56Q30 82 50 82Q70 82 70 56L64 60L58 54L52 60L46 54L40 60L34 54Z" fill="oklch(0.97 0.02 80)"/>
    <path d="M34 54L40 60L46 54L52 60L58 54L64 60L70 56Q66 50 50 50Q34 50 30 56Z" fill="oklch(0.2 0.08 285)"/>
    ${glow(k, 44, 46, 12, 'oklch(0.95 0.08 95)', 0.6)}<path d="M47 40A7 7 0 1 0 47 52A5.4 5.4 0 1 1 47 40Z" fill="oklch(0.96 0.06 95)"/>
    ${dots([[36, 52, 0.7], [56, 50, 0.6], [62, 54, 0.6]], 0.9)}
    <path d="M32 34Q34 16 50 16Q66 16 68 34L62 38L56 32L50 38L44 32L38 38Z" fill="oklch(0.97 0.02 80)" transform="translate(58 26) rotate(22) scale(0.8) translate(-50 -30)"/>
    ${hl('M34 64Q36 74 44 78', 1.6, 0.5)}`, { zoom: 0.84 }],
];
