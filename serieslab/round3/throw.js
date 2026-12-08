import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A ball drops through a hoop at sundown.
  ['Basket', 1, k => `${sky(k, 225, 0.3, 0.6, 0.9, 50)}${SUN(k, 27, 68, 5)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.34 0.04 250)"/><path d="M-70 88L170 82" stroke="oklch(0.9 0.02 90 / 0.5)" stroke-width="1.2"/>
    <g transform="translate(1 6)"><path d="M67 30H73V170H67Z" fill="${SIL}"/>
    <rect x="31" y="22" width="38" height="24" rx="1.4" fill="oklch(0.97 0.01 220)"/><rect x="42" y="31" width="16" height="12" fill="none" stroke="oklch(0.62 0.2 30)" stroke-width="1.6"/>
    <circle cx="50" cy="38" r="7.4" fill="oklch(0.68 0.18 48)"/><path d="M42.8 37Q50 34 57.2 39M50 30.6Q46 38 50 45.4" stroke="oklch(0.32 0.08 40)" stroke-width="0.9" fill="none"/>${hl('M45 34Q47 32 50 31.6', 1.2, 0.6)}
    <path d="M39 48L42.6 62H57.4L61 48M43 48L46 62M50 48V62M57 48L54 62M40.6 55H59.4" stroke="oklch(0.98 0.01 220)" stroke-width="0.9" fill="none"/>
    <ellipse cx="50" cy="48" rx="11" ry="2.6" fill="none" stroke="oklch(0.62 0.2 30)" stroke-width="2"/></g>`],
  // A horseshoe turns in the air toward its stake at dusk.
  ['Horseshoe', -1, k => `${sky(k, 225, 0.2, 0.42, 0.74, 300)}${SUN(k, 74, 74, 7, 'oklch(0.9 0.12 60)')}
    <path d="M-70 76Q50 72 170 78V170H-70Z" fill="oklch(0.34 0.06 290)"/><ellipse cx="67" cy="80" rx="14" ry="3.4" fill="oklch(0.58 0.06 70)"/>
    <rect x="65.6" y="58" width="3" height="22" rx="1" fill="${SIL}"/>
    <path d="M26 74Q34 74 40 68" stroke="oklch(1 0 0 / 0.45)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    <g transform="translate(54 51) scale(0.84) rotate(-24) translate(-42 -40)"><path d="M30 24Q28 52 42 54Q56 52 54 24" stroke="oklch(0.66 0.03 250)" stroke-width="7" fill="none"/><path d="M26.4 21.6H33.6V25H26.4ZM50.4 21.6H57.6V25H50.4Z" fill="oklch(0.66 0.03 250)"/>
      ${[[30, 36.4], [32, 45.5], [54, 36.4], [52, 45.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="${SIL}"/>`).join('')}${hl('M28 30Q28 44 33 49', 1.2, 0.55)}</g>`],
  // A cup and ball: the ball swings up on its string toward the cup.
  ['Cup and ball', 1, k => `${sky(k, 225, 0.42, 0.66, 0.9, 190)}${SUN(k, 72, 24, 4.6)}
    <path d="M-70 78Q0 70 50 76T170 72V170H-70Z" fill="oklch(0.56 0.12 150)"/>
    <rect x="45.6" y="60" width="8.8" height="40" rx="2" fill="oklch(0.62 0.1 60)"/>
    <path d="M34 54Q34 66 50 66Q66 66 66 54Z" fill="oklch(0.72 0.1 65)"/><ellipse cx="50" cy="54" rx="16" ry="3.6" fill="oklch(0.5 0.08 55)"/>
    <path d="M44 40Q28 60 46 72" stroke="oklch(0.98 0.01 90)" stroke-width="0.9" fill="none"/>
    <circle cx="44" cy="31" r="8.6" fill="oklch(0.6 0.22 25)"/><circle cx="45.4" cy="38" r="1.6" fill="oklch(0.32 0.1 25)"/>${hl('M38.4 28Q40 24 44 23.4', 1.4, 0.65)}`],
  // A diabolo spins high above its taut string, in a spotlight.
  ['Diabolo', -1, k => `${sky(k, 225, 0.14, 0.24, 0.4, 260)}
    ${glow(k, 50, 40, 24, 'oklch(0.9 0.08 220)', 0.4)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.22 0.04 260)"/><ellipse cx="50" cy="80" rx="24" ry="4" fill="oklch(0.9 0.06 220 / 0.25)"/>
    <path d="M28 80L37 62M72 80L63 62" stroke="oklch(0.74 0.1 70)" stroke-width="2.4" stroke-linecap="round"/><path d="M37 62H63" stroke="oklch(0.98 0.01 90)" stroke-width="0.9"/>
    <path d="M36 31L48 38.6V43.4L36 51Z" fill="oklch(0.56 0.2 20)"/><path d="M64 31L52 38.6V43.4L64 51Z" fill="oklch(0.64 0.21 22)"/><rect x="47" y="38" width="6" height="6" fill="oklch(0.3 0.04 260)"/>
    <ellipse cx="36" cy="41" rx="2.6" ry="10" fill="oklch(0.46 0.17 20)"/><ellipse cx="64" cy="41" rx="2.6" ry="10" fill="oklch(0.76 0.16 28)"/>${hl('M40 35L46 39', 1.2, 0.6)}`],
  // A coin falls, lit, toward a stone well at dusk.
  ['Wishing well', 1, k => `${sky(k, 225, 0.24, 0.46, 0.72, 180)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.38 0.08 165)"/>
    <path d="M26 56V80Q50 88 74 80V56Z" fill="oklch(0.6 0.03 70)"/>
    <path d="M26 64Q50 72 74 64M26 73Q50 81 74 73M38 59V67M58 59V68M47 69V77M66 67V76M34 77V82M56 78V84" stroke="oklch(0.42 0.03 60)" stroke-width="1.2" fill="none"/>
    <ellipse cx="50" cy="56" rx="24" ry="6" fill="oklch(0.72 0.03 70)"/><ellipse cx="50" cy="56.6" rx="19" ry="4" fill="oklch(0.2 0.05 240)"/>
    ${glow(k, 52, 57, 8, 'oklch(0.92 0.14 85)', 0.35)}
    <path d="M26 26Q40 16 46 28" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    ${glow(k, 50, 37, 10, 'oklch(0.92 0.15 88)', 0.55)}<ellipse cx="50" cy="37" rx="4.2" ry="6.4" transform="rotate(24 50 37)" fill="oklch(0.84 0.15 85)" stroke="oklch(0.64 0.13 70)" stroke-width="1.2"/>`],
  // A snowball flies past a lamp on a winter evening.
  ['Snowball', -1, k => `${sky(k, 225, 0.2, 0.4, 0.68, 260)}${dots([[30, 16, 0.8], [66, 22, 0.9], [80, 44, 0.7], [20, 42, 0.8], [70, 68, 0.7], [44, 20, 0.6]], 0.7)}
    <path d="M-70 76Q-10 66 40 74T170 70V170H-70Z" fill="oklch(0.92 0.03 240)"/><path d="M-70 88Q30 80 170 86V170H-70Z" fill="oklch(0.82 0.05 245)"/>
    <rect x="25" y="32" width="2.6" height="50" fill="${SIL}"/><path d="M21 33H32L30 28H23Z" fill="${SIL}"/>${glow(k, 26.4, 35, 9, 'oklch(0.9 0.14 75)', 0.6)}<circle cx="26.4" cy="34" r="2.2" fill="oklch(0.95 0.12 85)"/>
    <path d="M34 54H45M33 62H44M38 46H46" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="59" cy="52" r="13" fill="${k.rad([[0, 'oklch(1 0 0)'], [0.7, 'oklch(0.92 0.03 240)'], [1, 'oklch(0.74 0.06 250)']], 0.36, 0.32, 0.8)}"/>
    <path d="M53 46l3 1M61 58l3 -1M64 47l2 2" stroke="oklch(0.7 0.06 250)" stroke-width="1" stroke-linecap="round"/>`],
  // A crumpled sheet arcs toward the office bin.
  ['Wastebasket', 1, k => `${sky(k, 225, 0.46, 0.7, 0.9, 230)}${glow(k, 49, 28, 13, 'oklch(1 0.03 90)', 0.55)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.56 0.08 60)"/><path d="M-70 78H170" stroke="oklch(0.42 0.06 55)" stroke-width="1.4"/>
    <path d="M34 54H66L62 86H38Z" fill="oklch(0.36 0.04 250)"/>
    <path d="M38.5 56L40.5 86M43 56L44.4 86M47.6 56L48.2 86M52.4 56L51.8 86M57 56L55.6 86M61.5 56L59.5 86M35 65H65M36 76H64" stroke="oklch(0.64 0.03 250)" stroke-width="0.8"/>
    <circle cx="44" cy="54" r="5" fill="oklch(0.95 0.01 90)"/>
    <ellipse cx="50" cy="54" rx="16" ry="2.6" fill="none" stroke="oklch(0.68 0.03 250)" stroke-width="1.6"/>
    <path d="M26 48Q28 30 40 28" stroke="oklch(1 0 0 / 0.6)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    <path d="${P([[43, 25], [46, 21.4], [50, 22.4], [53, 20.6], [56.4, 24], [55, 27.4], [57, 31], [53, 34.4], [49, 33], [45, 34.6], [42.6, 31], [44, 28]])}" fill="oklch(0.98 0.01 90)"/>
    <path d="${P([[50, 22.4], [53, 26], [55, 27.4], [53, 34.4], [49, 33], [50, 28]])}" fill="oklch(0.86 0.02 250)"/><path d="M44 28L50 28L46 21.4M50 28L45 34.6" stroke="oklch(0.74 0.02 250)" stroke-width="0.8" fill="none" stroke-linejoin="round"/>`],
  // A fastball under the floodlights, stitches and all.
  ['Fastball', -1, k => {
    const tick = s => [0.15, 0.32, 0.5, 0.68, 0.85].map(t => {
      const x = 50 + s * (10 - 16 * t * (1 - t)), y = 41 + 26 * t;
      return `<path d="M${(x - 1.8).toFixed(1)} ${(y - 1).toFixed(1)}L${(x + 1.8).toFixed(1)} ${(y + 1).toFixed(1)}"/>`;
    }).join('');
    return `${sky(k, 225, 0.12, 0.22, 0.38, 250)}${STARS}
    <path d="M-70 82Q50 76 170 82V170H-70Z" fill="oklch(0.32 0.08 150)"/>
    <path d="M68 34V82" stroke="${SIL}" stroke-width="2"/>${glow(k, 68, 30, 13, 'oklch(0.97 0.06 95)', 0.6)}<rect x="60" y="25" width="16" height="10" rx="1" fill="${SIL}"/>
    ${[0, 1, 2].map(i => `<circle cx="${63 + i * 5}" cy="28" r="1.6" fill="oklch(0.98 0.05 95)"/><circle cx="${63 + i * 5}" cy="32" r="1.6" fill="oklch(0.98 0.05 95)"/>`).join('')}
    <path d="M18 54H30M20 46H30M22 62H32" stroke="oklch(1 0 0 / 0.4)" stroke-width="2" stroke-linecap="round"/>
    <circle cx="50" cy="54" r="16" fill="${k.rad([[0, 'oklch(1 0 0)'], [0.75, 'oklch(0.94 0.02 90)'], [1, 'oklch(0.74 0.03 250)']], 0.3, 0.3, 0.85)}"/>
    <path d="M40 41Q48 54 40 67M60 41Q52 54 60 67" stroke="oklch(0.6 0.2 25)" stroke-width="1.2" fill="none"/>
    <g stroke="oklch(0.6 0.2 25)" stroke-width="0.9" stroke-linecap="round">${tick(-1)}${tick(1)}</g>`;
  }],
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
