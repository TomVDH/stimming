import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

const puff = (x, y, s) => `<circle cx="${(x - s * 0.6).toFixed(1)}" cy="${y}" r="${(s * 0.8).toFixed(1)}"/><circle cx="${(x + s * 0.6).toFixed(1)}" cy="${y}" r="${(s * 0.8).toFixed(1)}"/><circle cx="${x}" cy="${(y - s * 0.6).toFixed(1)}" r="${(s * 0.8).toFixed(1)}"/>`;
const toast = (x, y, w, h) => `M${x} ${y + h}V${y + 6}Q${x - 1} ${y} ${x + 5} ${y}H${x + w - 5}Q${x + w + 1} ${y} ${x + w} ${y + 6}V${y + h}Z`;

export default [
  // A striped bucket of popcorn at the pictures; one kernel pops clear of the heap.
  ['Popcorn', 1, k => `${sky(k, 28, 0.18, 0.34, 0.56, 10)}
    ${glow(k, 50, 46, 28, 'oklch(0.95 0.12 85)', 0.35)}
    <path d="M-70 86H170V170H-70Z" fill="${SIL}"/>
    <g fill="oklch(0.96 0.05 92)">${[[34, 48, 6], [44, 44, 6.4], [56, 45, 6.2], [66, 48, 5.6], [40, 38, 5.4], [52, 36, 5.8], [61, 39, 5]].map(([x, y, s]) => puff(x, y, s)).join('')}</g>
    <g fill="oklch(0.86 0.13 80)">${[[44, 45], [56, 46], [52, 37], [36, 49], [65, 49]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>
    ${Array.from({ length: 5 }, (_, i) => `<path d="${P([[28 + i * 8.8, 52], [36.8 + i * 8.8, 52], [41.4 + i * 5.6, 88], [35.8 + i * 5.6, 88]])}" fill="${i % 2 ? 'oklch(0.97 0.01 90)' : 'oklch(0.6 0.22 27)'}"/>`).join('')}
    <rect x="26" y="49" width="48" height="5" rx="2" fill="oklch(0.97 0.01 90)"/>
    <g fill="oklch(0.96 0.05 92)">${puff(64, 22, 4.4)}</g><circle cx="64" cy="22.6" r="1.2" fill="oklch(0.86 0.13 80)"/>
    <path d="M58 32Q60 28 61 27M66 33Q67 30 66.6 28.6" stroke="oklch(1 0 0 / 0.6)" stroke-width="1.2" fill="none" stroke-linecap="round"/>`],
  // A bottle at midnight: the cork flies, the foam spills over the neck.
  ['Cork', -1, k => `${sky(k, 28, 0.14, 0.28, 0.48, 330)}${STARS}
    <path d="M-70 88H170V170H-70Z" fill="${SIL}"/>
    ${glow(k, 50, 38, 16, 'oklch(0.96 0.1 90)', 0.5)}
    <path d="M34 98V74Q34 64 45 60V46H55V60Q66 64 66 74V98Z" fill="oklch(0.34 0.09 155)"/>
    <rect x="37" y="74" width="26" height="12" rx="1.4" fill="oklch(0.94 0.04 85)"/><path d="M42 80H58" stroke="oklch(0.6 0.2 27)" stroke-width="2.4"/>
    <rect x="44" y="45" width="12" height="11" rx="1.4" fill="oklch(0.6 0.2 27)"/>
    <g fill="oklch(0.98 0.02 95)"><circle cx="45" cy="42" r="4.6"/><circle cx="51" cy="38" r="5"/><circle cx="56.4" cy="42.6" r="4"/><path d="M53.4 44Q56 50 55 55Q53 51 50.6 45Z"/></g>
    <path d="M53 32Q55 29 57 28M47 32Q46 29 44 27" stroke="oklch(1 0 0 / 0.65)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <g transform="rotate(24 58 21)"><rect x="53.6" y="16" width="8.8" height="10" rx="1.6" fill="oklch(0.74 0.08 70)"/><rect x="53.6" y="16" width="8.8" height="3" rx="1.4" fill="oklch(0.62 0.08 60)"/></g>
    ${hl('M38 76V92', 1.6, 0.4)}`],
  // A toaster in the morning; one slice has popped clean out.
  ['Toaster', 1, k => `${sky(k, 28, 0.5, 0.74, 0.94, 80)}${SUN(k, 80, 24, 5.6)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.66 0.07 55)"/><path d="M-70 84H170" stroke="oklch(0.78 0.05 60)" stroke-width="1.4"/>
    <path d="${toast(30, 34, 16, 22)}" fill="oklch(0.62 0.12 55)"/><path d="${toast(32, 36.4, 12, 19.6)}" fill="oklch(0.84 0.09 75)"/>
    <g transform="rotate(10 60 30)"><path d="${toast(52, 18, 16, 24)}" fill="oklch(0.62 0.12 55)"/><path d="${toast(54, 20.4, 12, 21.6)}" fill="oklch(0.84 0.09 75)"/></g>
    <path d="M56 45.6V50M61.6 46V51M67 46.6V50.6" stroke="oklch(1 0 0 / 0.7)" stroke-width="1.4" stroke-linecap="round"/>
    <rect x="22" y="50" width="56" height="34" rx="9" fill="oklch(0.62 0.2 28)"/><rect x="26" y="82" width="48" height="4" rx="1.4" fill="${SIL}"/>
    <rect x="76" y="60" width="6" height="4.4" rx="1.2" fill="${SIL}"/><circle cx="31" cy="70" r="3.2" fill="oklch(0.94 0.03 80)"/>
    ${hl('M27 60Q27 54 33 53', 1.8, 0.6)}`],
  // A desk bell on a hotel counter, still ringing.
  ['Desk bell', -1, k => `${sky(k, 28, 0.32, 0.56, 0.84, 50)}
    ${glow(k, 50, 50, 26, 'oklch(0.95 0.12 85)', 0.35)}
    <path d="M-70 74H170V170H-70Z" fill="oklch(0.42 0.09 45)"/><path d="M-70 74H170" stroke="oklch(0.56 0.09 55)" stroke-width="1.6"/>
    <ellipse cx="50" cy="74" rx="24" ry="5.6" fill="${SIL}"/><rect x="26" y="68" width="48" height="6" fill="${SIL}"/><ellipse cx="50" cy="68" rx="24" ry="5.6" fill="oklch(0.36 0.03 270)"/>
    <path d="M30 66A20 21 0 0 1 70 66Q50 71 30 66Z" fill="${k.lin([[0, 'oklch(0.94 0.02 250)'], [1, 'oklch(0.7 0.03 250)']])}"/>
    <rect x="48" y="38" width="4" height="8" fill="oklch(0.6 0.02 260)"/><ellipse cx="50" cy="38" rx="5" ry="2.6" fill="oklch(0.86 0.02 250)"/>
    ${hl('M35 58Q37 50 44 47', 2, 0.75)}
    <path d="M22 52Q18 46 21 40M78 52Q82 46 79 40M16 56Q10 46 15 36M84 56Q90 46 85 36" stroke="oklch(0.97 0.12 90)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`],
  // A bulb horn: a red rubber bulb on a brass bell, mid honk.
  ['Horn', 1, k => `${sky(k, 28, 0.42, 0.66, 0.9, 60)}${SUN(k, 24, 26, 6)}
    <path d="M-70 82Q10 74 50 80T170 76V170H-70Z" fill="oklch(0.44 0.1 40)"/>
    <g transform="translate(54 59) scale(0.88) translate(-50 -59)">
    <path d="M42 56H58V62H42Z" fill="oklch(0.66 0.12 72)"/>
    <path d="M56 56L76 42V76L56 62Z" fill="oklch(0.76 0.13 80)"/><ellipse cx="76" cy="59" rx="4" ry="17" fill="oklch(0.4 0.08 55)"/><ellipse cx="76" cy="59" rx="4" ry="17" fill="none" stroke="oklch(0.84 0.12 85)" stroke-width="1.4"/>
    <rect x="39" y="54" width="5" height="10" rx="1" fill="oklch(0.5 0.08 60)"/>
    <circle cx="30" cy="59" r="12" fill="oklch(0.6 0.22 27)"/><path d="M30 71Q24 70 21 64" stroke="oklch(0.48 0.2 26)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${hl('M24 56Q25 50 30 49', 1.8, 0.7)}</g>
    <path d="M60 46Q64 40 70 38M62 36Q68 28 76 28" stroke="oklch(1 0 0 / 0.75)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`],
  // A pinball flipper flicks the silver ball up towards a lit bumper.
  ['Flipper', -1, k => `${sky(k, 28, 0.14, 0.26, 0.42, 340)}
    <path d="M10 50L32 72M90 50L68 66" stroke="oklch(0.9 0.04 60 / 0.6)" stroke-width="1.6" stroke-linecap="round"/>
    ${glow(k, 32, 30, 16, 'oklch(0.85 0.18 40)', 0.6)}
    <circle cx="32" cy="30" r="9" fill="oklch(0.97 0.02 90)"/><circle cx="32" cy="30" r="6.4" fill="oklch(0.66 0.22 28)"/><circle cx="32" cy="30" r="2.6" fill="oklch(0.96 0.1 85)"/>
    <path d="M54 56L56 50M60 58L61 52M66 56L65.4 50.6" stroke="oklch(1 0 0 / 0.55)" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="60" cy="42" r="6.4" fill="${k.rad([[0, 'oklch(0.98 0.01 250)'], [0.6, 'oklch(0.72 0.02 250)'], [1, 'oklch(0.46 0.03 260)']], 0.36, 0.32, 0.7)}"/>
    <g transform="rotate(-18 34 72)"><path d="M34 66.4L64 70.4A2.4 2.4 0 0 1 64 75.2L34 77.6A5.6 5.6 0 0 1 34 66.4Z" fill="oklch(0.97 0.01 90)" stroke="oklch(0.62 0.22 27)" stroke-width="1.4"/></g>
    <circle cx="34" cy="72" r="1.8" fill="${SIL}"/>`],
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
