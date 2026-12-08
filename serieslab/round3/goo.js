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
  // A rusted drum in a hazy yard; green ooze slops over its rim.
  ['Barrel', -1, k => `${sky(k, 135, 0.36, 0.6, 0.86, 100)}
    <path d="M-70 82H170V170H-70Z" fill="oklch(0.38 0.05 90)"/>
    ${glow(k, 50, 84, 24, 'oklch(0.9 0.22 130)', 0.5)}
    <ellipse cx="50" cy="86" rx="28" ry="5" fill="oklch(0.82 0.22 130)"/>
    <rect x="30" y="30" width="40" height="54" rx="3" fill="oklch(0.48 0.1 45)"/><path d="M30 46H70M30 68H70" stroke="oklch(0.36 0.08 40)" stroke-width="2.4"/>
    <ellipse cx="50" cy="30" rx="20" ry="4.6" fill="oklch(0.36 0.08 40)"/>
    <path d="M28 30Q30 24 40 26Q50 22 60 26Q70 24 72 30Q72 34 70 34V52Q70 56 67 56Q64 56 64 52V36Q58 38 56 36V44Q56 47 53 47Q50 47 50 44V37Q42 38 38 36V62Q38 66 35 66Q32 66 32 62V35Q28 34 28 30Z" fill="oklch(0.84 0.22 130)"/>
    ${hl('M34 29Q38 26 44 26.6', 1.6, 0.7)}<circle cx="35" cy="72" r="2" fill="oklch(0.84 0.22 130)"/>`],
  // A lime ice lolly melting in the noon sun.
  ['Ice lolly', 1, k => `${sky(k, 135, 0.5, 0.74, 0.94, 95)}${SUN(k, 78, 20, 6)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.72 0.06 70)"/>
    <ellipse cx="54" cy="86" rx="14" ry="3" fill="oklch(0.84 0.2 132)"/>
    <rect x="46" y="58" width="8" height="30" rx="4" fill="oklch(0.84 0.07 75)"/>
    <path d="M34 62V30Q34 18 50 18Q66 18 66 30V62Q66 66 62 66V72Q62 75 59.4 75Q57 75 57 72V66H44V69Q44 71.4 41.6 71.4Q39.4 71.4 39.4 69V66Q34 66 34 62Z" fill="oklch(0.84 0.2 132)"/>
    <path d="M34 44H66" stroke="oklch(0.72 0.18 135)" stroke-width="4"/>
    <path d="M59.4 79C59.4 79 56.6 82.4 56.6 84A2.8 2.8 0 0 0 62.2 84C62.2 82.4 59.4 79 59.4 79Z" fill="oklch(0.84 0.2 132)"/>
    ${hl('M38 56V30Q38 23 44 22', 2, 0.7)}`],
  // A sundew leaf in morning light, every hair tipped with a sticky bead.
  ['Sundew', -1, k => {
    const hairs = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9; return [50 + 12 * Math.cos(a), 42 + 11 * Math.sin(a), 50 + 22 * Math.cos(a), 42 + 20 * Math.sin(a)]; });
    return `${sky(k, 135, 0.42, 0.66, 0.9, 100)}${SUN(k, 24, 22, 5)}
      <path d="M-70 88Q20 80 60 86T170 84V170H-70Z" fill="oklch(0.4 0.1 145)"/>
      <path d="M50 54Q48 72 52 92" stroke="oklch(0.56 0.15 140)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M66 92Q70 76 76 68" stroke="oklch(0.5 0.13 140)" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="77" cy="66" r="4" fill="oklch(0.56 0.18 20)"/>
      <g stroke="oklch(0.58 0.2 20)" stroke-width="1.4" stroke-linecap="round">${hairs.map(([x0, y0, x1, y1]) => `<path d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}"/>`).join('')}</g>
      <ellipse cx="50" cy="42" rx="13" ry="12" fill="oklch(0.56 0.18 25)"/><ellipse cx="50" cy="42" rx="8" ry="7" fill="oklch(0.66 0.15 40)"/>
      ${hairs.map(([, , x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="2.4" fill="oklch(0.96 0.06 120 / 0.8)" stroke="oklch(0.99 0.02 120)" stroke-width="0.6"/>`).join('')}
      ${glow(k, 30, 34, 4, 'oklch(1 0.05 100)', 0.9)}`;
  }],
  // Amber resin weeping from a gash in a pine trunk, the low sun through it.
  ['Resin', 1, k => `${sky(k, 135, 0.34, 0.58, 0.84, 80)}
    ${glow(k, 52, 58, 22, 'oklch(0.9 0.16 75)', 0.45)}
    <path d="M-70 86Q20 80 60 86T170 84V170H-70Z" fill="oklch(0.36 0.08 140)"/>
    <path d="M34 -70H66V88Q60 84 50 88Q40 84 34 88Z" fill="oklch(0.4 0.06 45)"/>
    <path d="M40 -70V20Q42 30 40 40M58 -70V10Q56 24 59 34M42 62Q40 74 42 86M60 60V84" stroke="oklch(0.3 0.05 40)" stroke-width="1.6" fill="none"/>
    <path d="M44 36Q50 30 56 36Q54 42 50 42Q46 42 44 36Z" fill="oklch(0.26 0.04 40)"/>
    <path d="M45 38Q50 34 55 38Q55 44 54 50Q53.4 54 52 54Q50.6 54 50.4 50L50 44Q49 50 48 52Q46 54 45.4 50Q44.6 44 45 38Z" fill="oklch(0.74 0.17 65)"/>
    <path d="M51.2 60C51.2 60 47.4 65 47.4 67.6A3.8 3.8 0 0 0 55 67.6C55 65 51.2 60 51.2 60Z" fill="oklch(0.82 0.16 72)"/>
    ${hl('M47 40Q48 38 50 37.4', 1.2, 0.8)}${hl('M49.6 66Q49.6 64.6 50.6 63.6', 1, 0.8)}`],
  // A sticky hand slapped on a window pane, its stretchy string hanging down.
  ['Sticky hand', -1, k => `${sky(k, 135, 0.4, 0.64, 0.88, 160)}${SUN(k, 78, 24, 5)}
    <path d="M-70 76Q0 68 40 74T170 70V170H-70Z" fill="oklch(0.6 0.12 140)"/>
    <path d="M-70 92H170V170H-70Z" fill="oklch(0.94 0.02 90)"/><path d="M-70 92H170" stroke="oklch(0.8 0.02 90)" stroke-width="1.4"/>
    <path d="M18 -70V92M82 -70V92" stroke="oklch(0.94 0.02 90)" stroke-width="6"/>
    <path d="M42 62Q36 60 36 52L26 46Q22 42 26 40Q29 39 34 44L34 30Q34 26 37.4 26Q40.6 26 40.6 30L41 24Q41 20 44.6 20Q48 20 48 24L48.4 22Q48.4 18 52 18Q55.6 18 55.6 22L55.6 28Q56 25 59 25Q62.4 25 62.4 29V50Q62.4 60 56 62Z" fill="oklch(0.78 0.22 140 / 0.85)"/>
    <path d="M50 62Q48 72 52 80T48 98" stroke="oklch(0.78 0.22 140 / 0.85)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${hl('M38 46V32', 1.6, 0.6)}${hl('M44 30V25', 1.4, 0.6)}${hl('M28 28Q40 10 60 6', 1, 0.35)}`],
  // A toffee apple at the evening fair, its coat still running.
  ['Toffee apple', 1, k => `${sky(k, 135, 0.26, 0.5, 0.8, 60)}
    ${glow(k, 50, 54, 28, 'oklch(0.9 0.14 70)', 0.4)}
    <path d="M-70 86H170V170H-70Z" fill="${SIL}"/>
    <path d="M50 38V10" stroke="oklch(0.84 0.07 75)" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 40Q40 32 32 38Q24 46 28 60Q32 74 42 76Q46 78 50 76Q54 78 58 76Q68 74 72 60Q76 46 68 38Q60 32 50 40Z" fill="oklch(0.48 0.2 25)"/>
    <path d="M27 54Q28 64 30 66Q32 66 32 62Q34 70 38 70Q40 66 40 64Q44 74 46 74Q48 70 48 66Q52 72 54 72Q56 70 56 66Q60 72 62 70Q64 66 64 64Q68 66 70 62Q72 58 73 54Q60 62 50 60Q38 62 27 54Z" fill="oklch(0.38 0.17 28)"/>
    <path d="M45.4 72.4V80Q45.4 82 47 82Q48.6 82 48.6 80V72Z" fill="oklch(0.48 0.2 25)"/><circle cx="47" cy="86" r="1.6" fill="oklch(0.48 0.2 25)"/>
    ${hl('M33 50Q34 42 41 40', 2.4, 0.8)}`],
  // A drain grate at night; something glowing green wells up through the bars.
  ['Sewer', -1, k => `${sky(k, 135, 0.12, 0.22, 0.38, 160)}${STARS}
    <path d="M-70 56H170V170H-70Z" fill="oklch(0.24 0.02 250)"/><path d="M-70 56H170" stroke="oklch(0.34 0.02 250)" stroke-width="1.6"/>
    ${glow(k, 50, 64, 26, 'oklch(0.88 0.23 132)', 0.6)}
    <path d="${P([[26, 56], [74, 56], [84, 80], [16, 80]])}" fill="oklch(0.16 0.03 250)"/>
    <path d="M24 60Q30 48 40 54Q44 44 52 50Q58 42 64 52Q72 48 76 60Q80 74 70 76Q58 82 50 78Q38 82 28 76Q20 72 24 60Z" fill="oklch(0.84 0.23 132)"/>
    <g stroke="oklch(0.36 0.02 250)" stroke-width="3.4">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${f(30 + i * 8)} 56L${f(22 + i * 11.2)} 80"/>`).join('')}</g>
    <path d="${P([[26, 56], [74, 56], [84, 80], [16, 80]])}" fill="none" stroke="oklch(0.4 0.02 250)" stroke-width="2.4"/>
    <path d="M37 54Q38 46 44 46Q50 46 50 52" fill="oklch(0.84 0.23 132)"/><circle cx="46" cy="40" r="2.2" fill="oklch(0.84 0.23 132)"/><circle cx="58" cy="44" r="1.6" fill="oklch(0.84 0.23 132)"/>
    ${hl('M40 50Q42 47.6 45 47.6', 1.2, 0.7)}`],
];
