import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A ball drops through a hoop at sundown.
  ['Hoop', 1, k => `${sky(k, 225, 0.3, 0.6, 0.9, 50)}${SUN(k, 27, 68, 5)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.34 0.04 250)"/><path d="M-70 92L170 86" stroke="oklch(0.9 0.02 90 / 0.5)" stroke-width="1.2"/>
    <path d="M67 30H73V170H67Z" fill="${SIL}"/>
    <rect x="31" y="22" width="38" height="24" rx="1.4" fill="oklch(0.97 0.01 220)"/><rect x="42" y="31" width="16" height="12" fill="none" stroke="oklch(0.62 0.2 30)" stroke-width="1.6"/>
    <circle cx="50" cy="38" r="7.4" fill="oklch(0.68 0.18 48)"/><path d="M42.8 37Q50 34 57.2 39M50 30.6Q46 38 50 45.4" stroke="oklch(0.32 0.08 40)" stroke-width="0.9" fill="none"/>${hl('M45 34Q47 32 50 31.6', 1.2, 0.6)}
    <path d="M39 48L42.6 62H57.4L61 48M43 48L46 62M50 48V62M57 48L54 62M40.6 55H59.4" stroke="oklch(0.98 0.01 220)" stroke-width="0.9" fill="none"/>
    <ellipse cx="50" cy="48" rx="11" ry="2.6" fill="none" stroke="oklch(0.62 0.2 30)" stroke-width="2"/>`],
  // A horseshoe turns in the air toward its stake at dusk.
  ['Horseshoe', -1, k => `${sky(k, 225, 0.2, 0.42, 0.74, 300)}${SUN(k, 74, 74, 7, 'oklch(0.9 0.12 60)')}
    <path d="M-70 76Q50 72 170 78V170H-70Z" fill="oklch(0.34 0.06 290)"/><ellipse cx="62" cy="80" rx="14" ry="3.4" fill="oklch(0.58 0.06 70)"/>
    <rect x="60.6" y="58" width="3" height="22" rx="1" fill="${SIL}"/>
    <path d="M18 70Q28 72 36 62" stroke="oklch(1 0 0 / 0.45)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    <g transform="rotate(-24 42 40)"><path d="M30 24Q28 52 42 54Q56 52 54 24" stroke="oklch(0.66 0.03 250)" stroke-width="7" fill="none"/><path d="M26.4 21.6H33.6V25H26.4ZM50.4 21.6H57.6V25H50.4Z" fill="oklch(0.66 0.03 250)"/>
      ${[[30, 36.4], [32, 45.5], [54, 36.4], [52, 45.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="${SIL}"/>`).join('')}${hl('M28 30Q28 44 33 49', 1.2, 0.55)}</g>`],
  // A cup and ball: the ball swings up on its string toward the cup.
  ['Cup and ball', 1, k => `${sky(k, 225, 0.42, 0.66, 0.9, 190)}${SUN(k, 72, 24, 4.6)}
    <path d="M-70 82Q0 74 50 80T170 76V170H-70Z" fill="oklch(0.56 0.12 150)"/>
    <rect x="45.6" y="60" width="8.8" height="40" rx="2" fill="oklch(0.62 0.1 60)"/>
    <path d="M34 54Q34 66 50 66Q66 66 66 54Z" fill="oklch(0.72 0.1 65)"/><ellipse cx="50" cy="54" rx="16" ry="3.6" fill="oklch(0.5 0.08 55)"/>
    <path d="M43 37Q26 58 46 72" stroke="oklch(0.98 0.01 90)" stroke-width="0.9" fill="none"/>
    <circle cx="42" cy="28" r="9" fill="oklch(0.6 0.22 25)"/><circle cx="43.6" cy="35.4" r="1.6" fill="oklch(0.32 0.1 25)"/>${hl('M36 25Q38 21 42 20.4', 1.4, 0.65)}`],
  // A diabolo spins high above its taut string, in a spotlight.
  ['Diabolo', -1, k => `${sky(k, 225, 0.14, 0.24, 0.4, 260)}
    <path d="M38 -70H62L84 90H16Z" fill="oklch(0.95 0.06 220 / 0.12)"/>${glow(k, 50, 38, 22, 'oklch(0.9 0.08 220)', 0.35)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.22 0.04 260)"/><ellipse cx="50" cy="86" rx="26" ry="4" fill="oklch(0.9 0.06 220 / 0.25)"/>
    <path d="M24 84L35 64M76 84L65 64" stroke="oklch(0.74 0.1 70)" stroke-width="2.4" stroke-linecap="round"/><path d="M35 64H65" stroke="oklch(0.98 0.01 90)" stroke-width="0.9"/>
    <path d="M33 26L48 35V41L33 50Z" fill="oklch(0.56 0.2 20)"/><path d="M67 26L52 35V41L67 50Z" fill="oklch(0.64 0.21 22)"/><rect x="47" y="34.4" width="6" height="7.2" fill="oklch(0.3 0.04 260)"/>
    <ellipse cx="33" cy="38" rx="3" ry="12" fill="oklch(0.46 0.17 20)"/><ellipse cx="67" cy="38" rx="3" ry="12" fill="oklch(0.76 0.16 28)"/>${hl('M38 31L46 36', 1.2, 0.6)}`],
  // A coin falls, lit, toward a stone well at dusk.
  ['Wishing well', 1, k => `${sky(k, 225, 0.24, 0.46, 0.72, 180)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.38 0.08 165)"/>
    <path d="M26 56V80Q50 88 74 80V56Z" fill="oklch(0.6 0.03 70)"/>
    <path d="M26 64Q50 72 74 64M26 73Q50 81 74 73M38 59V67M58 59V68M47 69V77M66 67V76M34 77V82M56 78V84" stroke="oklch(0.42 0.03 60)" stroke-width="1.2" fill="none"/>
    <ellipse cx="50" cy="56" rx="24" ry="6" fill="oklch(0.72 0.03 70)"/><ellipse cx="50" cy="56.6" rx="19" ry="4" fill="oklch(0.2 0.05 240)"/>
    ${glow(k, 52, 57, 8, 'oklch(0.92 0.14 85)', 0.35)}
    <path d="M22 22Q42 14 52 30" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    ${glow(k, 55, 38, 10, 'oklch(0.92 0.15 88)', 0.55)}<ellipse cx="55" cy="38" rx="4.2" ry="6.4" transform="rotate(24 55 38)" fill="oklch(0.84 0.15 85)" stroke="oklch(0.64 0.13 70)" stroke-width="1.2"/>`],
  // A snowball flies past a lamp on a winter evening.
  ['Snowball', -1, k => `${sky(k, 225, 0.2, 0.4, 0.68, 260)}${dots([[30, 16, 0.8], [66, 22, 0.9], [80, 44, 0.7], [20, 42, 0.8], [70, 68, 0.7], [44, 20, 0.6]], 0.7)}
    <path d="M-70 76Q-10 66 40 74T170 70V170H-70Z" fill="oklch(0.92 0.03 240)"/><path d="M-70 88Q30 80 170 86V170H-70Z" fill="oklch(0.82 0.05 245)"/>
    <rect x="25" y="32" width="2.6" height="50" fill="${SIL}"/><path d="M21 33H32L30 28H23Z" fill="${SIL}"/>${glow(k, 26.4, 35, 9, 'oklch(0.9 0.14 75)', 0.6)}<circle cx="26.4" cy="34" r="2.2" fill="oklch(0.95 0.12 85)"/>
    <path d="M34 54H45M33 62H44M38 46H46" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="59" cy="52" r="13" fill="${k.rad([[0, 'oklch(1 0 0)'], [0.7, 'oklch(0.92 0.03 240)'], [1, 'oklch(0.74 0.06 250)']], 0.36, 0.32, 0.8)}"/>
    <path d="M53 46l3 1M61 58l3 -1M64 47l2 2" stroke="oklch(0.7 0.06 250)" stroke-width="1" stroke-linecap="round"/>`],
  // A crumpled sheet arcs toward the office bin.
  ['Wastebasket', 1, k => `${sky(k, 225, 0.5, 0.72, 0.9, 70)}${glow(k, 74, 24, 14, 'oklch(0.97 0.08 85)', 0.6)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.56 0.08 60)"/><path d="M-70 80H170" stroke="oklch(0.42 0.06 55)" stroke-width="1.4"/>
    <path d="M34 54H66L62 86H38Z" fill="oklch(0.36 0.04 250)"/>
    <path d="M38.5 56L40.5 86M43 56L44.4 86M47.6 56L48.2 86M52.4 56L51.8 86M57 56L55.6 86M61.5 56L59.5 86M35 65H65M36 76H64" stroke="oklch(0.64 0.03 250)" stroke-width="0.8"/>
    <circle cx="44" cy="54" r="5" fill="oklch(0.95 0.01 90)"/>
    <ellipse cx="50" cy="54" rx="16" ry="2.6" fill="none" stroke="oklch(0.68 0.03 250)" stroke-width="1.6"/>
    <path d="M22 46Q26 24 40 26" stroke="oklch(1 0 0 / 0.6)" stroke-width="1.2" fill="none" stroke-dasharray="2 3" stroke-linecap="round"/>
    <path d="${P([[44, 22], [50, 19.6], [55.4, 22.6], [56.4, 29], [52, 33.6], [46, 33], [42, 28]])}" fill="oklch(0.98 0.01 90)"/><path d="M45 25L50 28L54 24M50 28L49 33" stroke="oklch(0.72 0.02 250)" stroke-width="0.8" fill="none"/>`],
  // A fastball under the floodlights, stitches and all.
  ['Fastball', -1, k => {
    const tick = s => [0.15, 0.32, 0.5, 0.68, 0.85].map(t => {
      const x = 50 + s * (10 - 16 * t * (1 - t)), y = 41 + 26 * t;
      return `<path d="M${(x - 1.8).toFixed(1)} ${(y - 1).toFixed(1)}L${(x + 1.8).toFixed(1)} ${(y + 1).toFixed(1)}"/>`;
    }).join('');
    return `${sky(k, 225, 0.12, 0.22, 0.38, 250)}${STARS}
    <path d="M-70 82Q50 76 170 82V170H-70Z" fill="oklch(0.32 0.08 150)"/>
    <path d="M70 28V82" stroke="${SIL}" stroke-width="2"/>${glow(k, 70, 24, 13, 'oklch(0.97 0.06 95)', 0.6)}<rect x="62" y="19" width="16" height="10" rx="1" fill="${SIL}"/>
    ${[0, 1, 2].map(i => `<circle cx="${65 + i * 5}" cy="22" r="1.6" fill="oklch(0.98 0.05 95)"/><circle cx="${65 + i * 5}" cy="26" r="1.6" fill="oklch(0.98 0.05 95)"/>`).join('')}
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
