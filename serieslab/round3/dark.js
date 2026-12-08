import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A jar of fireflies glowing in the long grass.
  ['Fireflies', 1, k => {
    const fly = (x, y, r) => `${glow(k, x, y, r * 2.6, 'oklch(0.92 0.2 120)', 0.6)}<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.96 0.17 115)"/>`;
    return `${sky(k, 295, 0.14, 0.26, 0.44, 270)}${STARS}
      <path d="M-70 82Q0 76 50 80T170 78V170H-70Z" fill="${SIL}"/>
      ${glow(k, 50, 58, 22, 'oklch(0.9 0.18 120)', 0.4)}
      <path d="M34 34Q34 30 38 30H62Q66 30 66 34V80Q66 86 60 86H40Q34 86 34 80Z" fill="oklch(0.9 0.05 150 / 0.16)" stroke="oklch(0.92 0.04 200)" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="36" y="23" width="28" height="7" rx="1.4" fill="oklch(0.56 0.03 260)"/><path d="M38 26.4H62" stroke="oklch(0.44 0.03 260)" stroke-width="0.8"/>
      ${fly(44, 48, 1.6)}${fly(56, 58, 1.8)}${fly(46, 70, 1.4)}${fly(58, 42, 1.2)}${fly(52, 76, 1.2)}${fly(78, 30, 1)}${fly(22, 56, 1)}
      <path d="M22 86Q24 76 21 70M28 88Q28 78 32 72M72 86Q72 76 76 70M78 88Q80 80 78 74" stroke="${SIL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      ${hl('M38 38V74', 1.6, 0.5)}`;
  }],
  // A carved pumpkin on the doorstep, lit from inside.
  ['Pumpkin', -1, k => `${sky(k, 295, 0.16, 0.3, 0.5, 320)}${STARS}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.22 0.05 295)"/>
    ${glow(k, 50, 58, 30, 'oklch(0.8 0.17 60)', 0.45)}
    <ellipse cx="50" cy="84" rx="30" ry="4" fill="oklch(0.85 0.15 70 / 0.35)" filter="${k.blur}"/>
    <ellipse cx="34" cy="60" rx="14" ry="22" fill="oklch(0.56 0.17 45)"/><ellipse cx="66" cy="60" rx="14" ry="22" fill="oklch(0.56 0.17 45)"/>
    <ellipse cx="50" cy="60" rx="17" ry="24" fill="oklch(0.66 0.18 50)"/>
    <path d="M48 37Q46 28 52 24L55 26Q51 30 53 37Z" fill="oklch(0.42 0.09 120)"/>
    <path d="${P([[36, 54], [44, 54], [40, 46]])}M56 54H64L60 46ZM47 62H53L50 57Z" fill="oklch(0.95 0.15 90)"/>
    <path d="M32 66Q50 82 68 66L64 68L61 72L57 69L53 75L50 71L47 75L43 69L39 72L36 68Z" fill="oklch(0.95 0.15 90)"/>
    ${hl('M28 52Q29 44 33 40', 1.6, 0.4)}`],
  // Glowing mushrooms on a mossy log, deep in a night wood.
  ['Glow caps', 1, k => {
    const cap = (x, y, w, h) => `<path d="M${x - w * 0.2} ${y + h * 1.2}V${y}H${x + w * 0.2}V${y + h * 1.2}Z" fill="oklch(0.86 0.06 180)"/><path d="M${x - w} ${y}Q${x - w} ${y - h} ${x} ${y - h}Q${x + w} ${y - h} ${x + w} ${y}Z" fill="oklch(0.86 0.15 175)"/>`;
    return `${sky(k, 295, 0.12, 0.22, 0.38, 250)}${dots([[30, 10], [66, 14], [80, 26]], 0.7)}
      <path d="M8 -70H16V170H8ZM78 -70H88V170H78Z" fill="oklch(0.16 0.04 285)"/>
      <path d="M-70 84Q0 78 50 82T170 80V170H-70Z" fill="${SIL}"/>
      ${glow(k, 50, 58, 24, 'oklch(0.82 0.16 175)', 0.5)}
      <path d="M14 82Q12 64 24 62H80Q90 64 88 82Z" fill="oklch(0.3 0.05 40)"/><path d="M22 62H82" stroke="oklch(0.46 0.12 140)" stroke-width="2.4" stroke-linecap="round"/>
      ${cap(40, 50, 11, 10)}${cap(58, 44, 13, 12)}${cap(70, 56, 7, 6)}${cap(30, 58, 5, 4)}
      ${hl('M50 40Q53 34 58 33', 1.4, 0.6)}
      ${dots([[46, 30, 0.8], [62, 26, 0.7], [36, 36, 0.7], [70, 40, 0.6]], 0.8)}`;
  }],
  // A campfire under the stars, two logs crossed beneath the flame.
  ['Campfire', -1, k => `${sky(k, 295, 0.14, 0.28, 0.48, 330)}${STARS}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.2 0.04 290)"/>
    ${glow(k, 50, 56, 30, 'oklch(0.78 0.18 50)', 0.55)}
    <ellipse cx="50" cy="80" rx="34" ry="6" fill="oklch(0.78 0.16 55 / 0.35)" filter="${k.blur}"/>
    ${[[28, 74], [40, 82], [60, 82], [72, 74]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="3" fill="oklch(0.42 0.02 280)"/>`).join('')}
    <path d="M50 78Q32 64 38 48Q40 58 44 56Q40 40 52 26Q50 40 58 46Q60 38 62 34Q72 54 62 72Q58 78 50 78Z" fill="oklch(0.66 0.22 35)"/>
    <path d="M50 78Q40 70 44 58Q47 64 50 60Q48 50 54 42Q56 54 60 60Q62 72 50 78Z" fill="oklch(0.84 0.17 65)"/>
    <path d="M50 78Q46 72 48 66Q50 68 52 64Q55 72 50 78Z" fill="oklch(0.97 0.1 95)"/>
    <g transform="rotate(14 50 76)"><rect x="28" y="73" width="44" height="6" rx="3" fill="oklch(0.38 0.07 45)"/></g>
    <g transform="rotate(-14 50 76)"><rect x="28" y="73" width="44" height="6" rx="3" fill="oklch(0.44 0.07 50)"/></g>
    <path d="M52 22Q48 12 54 4Q58 -4 54 -12" stroke="oklch(0.8 0.03 290 / 0.35)" stroke-width="3" fill="none" stroke-linecap="round" filter="${k.blur}"/>`],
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
