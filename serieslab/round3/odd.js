import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A wooden ladder stands on a hill and leans on the moon.
  ['Ladder', 1, k => `${sky(k, 310, 0.14, 0.28, 0.5, 285)}${STARS}${MOON(k, 62, 26, 9)}
    <path d="M-70 86Q0 74 46 78T170 82V170H-70Z" fill="${SIL}"/>
    <path d="M38 80L54 32M50 80L64 34" stroke="oklch(0.62 0.1 60)" stroke-width="2.6" stroke-linecap="round"/>
    <g stroke="oklch(0.56 0.09 55)" stroke-width="2">${Array.from({ length: 6 }, (_, i) => { const t = (i + 0.6) / 6.4; return `<path d="M${(38 + 16 * t).toFixed(1)} ${(80 - 48 * t).toFixed(1)}L${(50 + 14 * t).toFixed(1)} ${(80 - 46 * t).toFixed(1)}"/>`; }).join('')}</g>`],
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
  // A magician's top hat on a spotlit stage; ears come up out of it.
  ['Top hat', 1, k => `${sky(k, 318, 0.16, 0.3, 0.5, 300)}<g transform="translate(0 -6)">
    <path d="M38 -70L18 88H82L62 -70Z" fill="oklch(0.96 0.1 90 / 0.18)"/>
    <path d="M-70 80H170V176H-70Z" fill="oklch(0.3 0.08 320)"/>
    <ellipse cx="50" cy="84" rx="32" ry="6" fill="oklch(0.96 0.1 90 / 0.4)" filter="${k.blur}"/>
    <path d="M44 52Q38 34 42 24Q46 22 47 30Q48 42 48 52Z" fill="oklch(0.97 0.01 90)"/><path d="M44 46Q42 34 43.4 28Q45 27 45.4 32Q46 40 46 46Z" fill="oklch(0.84 0.07 10)"/>
    <path d="M53 52Q54 36 60 28Q64 28 62 36Q59 44 56 52Z" fill="oklch(0.97 0.01 90)"/><path d="M55 46Q56 38 59.4 32Q61 32 60 36Q58 42 57 46Z" fill="oklch(0.84 0.07 10)"/>
    <path d="M34 54L36 80H64L66 54Z" fill="${SIL}"/><ellipse cx="50" cy="54" rx="16" ry="3.4" fill="oklch(0.12 0.03 290)"/>
    <rect x="35.4" y="72" width="29.2" height="5" fill="oklch(0.6 0.2 20)"/>
    <ellipse cx="50" cy="81" rx="24" ry="4.4" fill="${SIL}"/>
    ${hl('M39 60L40.4 76', 1.4, 0.3)}</g>`],
  // A goldfish flies on a string like a balloon, at sunset.
  ['Fish balloon', -1, k => `${sky(k, 322, 0.3, 0.6, 0.9, 50)}${SUN(k, 70, 72, 5)}
    <path d="M-70 84Q20 76 60 82T170 80V170H-70Z" fill="oklch(0.32 0.08 320)"/>
    <path d="M46 52Q40 66 44 76T38 86" stroke="oklch(0.95 0.01 90)" stroke-width="0.8" fill="none"/>
    <path d="M66 38L80 28Q78 38 80 48Z" fill="oklch(0.74 0.17 50)"/>
    <path d="M44 28Q50 22 56 28L52 32Z" fill="oklch(0.74 0.17 50)"/>
    <ellipse cx="50" cy="38" rx="18" ry="12" fill="oklch(0.72 0.19 45)"/>
    <path d="M58 30Q62 38 58 46" stroke="oklch(0.62 0.17 40)" stroke-width="1.4" fill="none"/>
    <circle cx="40" cy="36" r="3" fill="oklch(0.98 0.01 90)"/><circle cx="39.4" cy="36" r="1.6" fill="${SIL}"/>
    <path d="M46 50L42 54L48 52Z" fill="oklch(0.74 0.17 50)"/>
    ${hl('M38 30Q44 27 50 27', 1.8, 0.6)}`],
  // A cracked egg with the night sky inside it.
  ['Egg', 1, k => `${sky(k, 325, 0.4, 0.68, 0.92, 70)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.6 0.12 340)"/><ellipse cx="50" cy="82" rx="20" ry="3" fill="oklch(0.44 0.1 330)"/>
    <path d="M30 56Q30 82 50 82Q70 82 70 56L64 60L58 54L52 60L46 54L40 60L34 54Z" fill="oklch(0.97 0.02 80)"/>
    <path d="M34 54L40 60L46 54L52 60L58 54L64 60L70 56Q66 50 50 50Q34 50 30 56Z" fill="oklch(0.2 0.08 285)"/>
    ${glow(k, 44, 46, 12, 'oklch(0.95 0.08 95)', 0.6)}<path d="M47 40A7 7 0 1 0 47 52A5.4 5.4 0 1 1 47 40Z" fill="oklch(0.96 0.06 95)"/>
    ${dots([[36, 52, 0.7], [56, 50, 0.6], [62, 54, 0.6]], 0.9)}
    <path d="M32 34Q34 16 50 16Q66 16 68 34L62 38L56 32L50 38L44 32L38 38Z" fill="oklch(0.97 0.02 80)" transform="translate(58 26) rotate(22) scale(0.8) translate(-50 -30)"/>
    ${hl('M34 64Q36 74 44 78', 1.6, 0.5)}`, { zoom: 0.84 }],
  // A soap bubble drifts over the sea with a tree growing inside it.
  ['Bubble', -1, k => `${sky(k, 322, 0.38, 0.64, 0.9, 210)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.58 0.1 220)"/><path d="M14 82h14M60 86h20M30 92h18" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="50" cy="46" r="26" fill="oklch(0.95 0.05 250 / 0.14)"/>
    <path d="M34 58Q50 50 66 58Q60 64 50 64Q40 64 34 58Z" fill="oklch(0.5 0.1 145)"/>
    <path d="M50 58V42" stroke="oklch(0.4 0.06 50)" stroke-width="2"/><circle cx="50" cy="36" r="9" fill="oklch(0.58 0.15 145)"/><circle cx="46" cy="33" r="4" fill="oklch(0.68 0.15 140)"/>
    <circle cx="50" cy="46" r="26" fill="none" stroke="oklch(0.9 0.1 200 / 0.8)" stroke-width="1.4"/>
    <path d="M28 58A26 26 0 0 0 62 69" stroke="oklch(0.8 0.15 330 / 0.8)" stroke-width="1.6" fill="none"/>
    ${glow(k, 36, 32, 6, 'oklch(1 0.03 90)', 0.8)}${hl('M32 38Q34 28 42 24', 2.2, 0.9)}`],
];
