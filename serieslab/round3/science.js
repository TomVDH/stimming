import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A papier-mache volcano on the fair table, red foam boiling over.
  ['Volcano', 1, k => `${sky(k, 250, 0.4, 0.66, 0.9, 215)}
    <path d="M-70 78H170V170H-70Z" fill="oklch(0.52 0.08 60)"/><path d="M-70 78H170" stroke="oklch(0.64 0.07 65)" stroke-width="1.4"/>
    ${glow(k, 52, 30, 16, 'oklch(0.88 0.16 70)', 0.5)}
    <path d="M22 80L41 42Q50 37 59 42L78 80Z" fill="oklch(0.5 0.09 45)"/><path d="M50 40L59 42L78 80H58Z" fill="oklch(0.42 0.08 40)"/>
    <path d="M42 42Q34 34 40 26Q42 18 50 20Q56 13 62 21Q70 27 62 36L58 42Z" fill="oklch(0.66 0.21 30)"/>
    <path d="M43 41Q38 52 41 60Q45 63 46 55L48 42ZM56 42Q62 50 60 56Q57 59 55 52L53 42Z" fill="oklch(0.66 0.21 30)"/>
    <path d="M46 34Q42 28 46 24Q50 20 54 24" stroke="oklch(0.86 0.12 60)" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${[[56, 28, 1.8], [52, 33, 1.2], [44, 30, 1], [59, 34, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.88 0.1 50)"/>`).join('')}`],
  // A glass prism on the lab bench splits a low sunbeam into a rainbow.
  ['Prism', -1, k => `${sky(k, 250, 0.3, 0.56, 0.86, 215)}${SUN(k, 14, 46, 6)}
    <path d="M-70 68H170V170H-70Z" fill="oklch(0.9 0.02 90)"/><path d="M-70 68H170" stroke="oklch(0.76 0.03 90)" stroke-width="1.4"/>
    <path d="${P([[14, 44], [14, 48], [41, 52], [41, 49.6]])}" fill="oklch(0.99 0.05 95 / 0.9)"/>
    ${['oklch(0.62 0.22 27)', 'oklch(0.74 0.18 60)', 'oklch(0.86 0.17 100)', 'oklch(0.66 0.18 145)', 'oklch(0.58 0.17 245)', 'oklch(0.5 0.2 300)'].map((c, i) => {
      const t0 = 0.5 + i * 0.03, t1 = t0 + 0.03;
      return `<path d="${P([[50 + 24 * t0, 26 + 42 * t0], [50 + 24 * t1, 26 + 42 * t1], [170, 62 + (i + 1) * 14], [170, 62 + i * 14]])}" fill="${c}" fill-opacity="0.85"/>`;
    }).join('')}
    <path d="M41 51L63 49" stroke="oklch(1 0 0 / 0.6)" stroke-width="2.4"/>
    <path d="${P([[50, 26], [74, 68], [26, 68]])}" fill="oklch(0.9 0.04 230 / 0.3)" stroke="oklch(0.98 0.02 230)" stroke-width="1.4" stroke-linejoin="round"/>
    ${hl('M47 33L33 60', 1.6, 0.6)}`],
  // A potato battery: copper and zinc stakes light a bulb at dusk.
  ['Potato', 1, k => `${sky(k, 250, 0.28, 0.48, 0.72, 290)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.42 0.06 50)"/><path d="M-70 80H170" stroke="oklch(0.54 0.06 55)" stroke-width="1.4"/>
    ${glow(k, 60, 26, 18, 'oklch(0.94 0.14 88)', 0.55)}
    <path d="M33.5 58Q28 44 55 41" stroke="oklch(0.6 0.2 27)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M45.5 58Q56 52 65 41" stroke="${SIL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="40" cy="70" rx="19" ry="11" fill="oklch(0.66 0.09 70)"/>
    ${[[30, 72], [46, 76], [52, 66], [36, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="oklch(0.5 0.07 60)"/>`).join('')}
    <rect x="32" y="56" width="3" height="10" fill="oklch(0.66 0.14 50)"/><rect x="44" y="56" width="3" height="10" fill="oklch(0.72 0.02 260)"/>
    <circle cx="60" cy="26" r="10" fill="oklch(0.97 0.1 92)"/><path d="M56 33H64V36H56Z" fill="oklch(0.97 0.1 92)"/>
    <path d="M56 29Q60 22 64 29" stroke="oklch(0.74 0.17 55)" stroke-width="1.1" fill="none"/>
    <rect x="55" y="35" width="10" height="7" rx="1" fill="oklch(0.62 0.02 260)"/><path d="M55 37.4H65M55 39.8H65" stroke="oklch(0.46 0.02 260)" stroke-width="0.8"/>
    ${hl('M26 66Q30 61 37 60', 1.6, 0.5)}`],
  // A petri dish on a lightbox, round colonies growing on the agar.
  ['Petri dish', -1, k => `${sky(k, 250, 0.24, 0.46, 0.72, 200)}
    ${glow(k, 50, 56, 32, 'oklch(0.95 0.08 200)', 0.4)}
    <ellipse cx="50" cy="59" rx="31" ry="22" fill="oklch(0.9 0.03 220 / 0.35)" stroke="oklch(0.96 0.02 220)" stroke-width="1.2"/>
    <ellipse cx="50" cy="54" rx="31" ry="22" fill="oklch(0.86 0.1 95)" stroke="oklch(0.98 0.01 220)" stroke-width="1.6"/>
    ${[[40, 50, 5.4, 'oklch(0.7 0.17 20)'], [59, 46, 4, 'oklch(0.97 0.02 90)'], [54, 63, 4.6, 'oklch(0.62 0.14 150)'], [37, 63, 2.8, 'oklch(0.97 0.02 90)'], [68, 56, 2.6, 'oklch(0.7 0.17 20)'], [48, 41, 2.2, 'oklch(0.62 0.14 150)'], [30, 54, 1.8, 'oklch(0.7 0.17 20)']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${(r * 0.5).toFixed(1)}" fill="oklch(1 0 0 / 0.3)"/>`).join('')}
    ${hl('M25 48Q30 38 44 34', 1.8, 0.65)}`],
  // A DNA double helix rises through a night-blue sky.
  ['Helix', 1, k => {
    const X = (y, s) => (50 + s * 14 * Math.sin((y - 14) * Math.PI / 18)).toFixed(1);
    const strand = s => 'M' + Array.from({ length: 37 }, (_, i) => `${X(14 + i * 2, s)} ${14 + i * 2}`).join('L');
    const rungs = Array.from({ length: 11 }, (_, i) => {
      const y = 17 + i * 6.2, a = +X(y, 1), b = +X(y, -1), m = ((a + b) / 2).toFixed(1);
      return `<path d="M${a} ${y.toFixed(1)}H${m}" stroke="${['oklch(0.72 0.18 30)', 'oklch(0.86 0.15 95)'][i % 2]}" stroke-width="2.4"/><path d="M${m} ${y.toFixed(1)}H${b}" stroke="${['oklch(0.7 0.15 160)', 'oklch(0.66 0.17 300)'][i % 2]}" stroke-width="2.4"/>`;
    }).join('');
    return `${sky(k, 250, 0.16, 0.3, 0.52, 280)}${STARS}${glow(k, 50, 50, 22, 'oklch(0.85 0.12 220)', 0.4)}${rungs}
      <path d="${strand(-1)}" stroke="oklch(0.6 0.12 250)" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${strand(1)}" stroke="oklch(0.94 0.05 220)" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }],
  // A magnifying glass over a leaf; inside the lens, a big ladybird.
  ['Magnifier', -1, k => `${sky(k, 250, 0.42, 0.68, 0.92, 160)}${SUN(k, 78, 20, 5)}
    <path d="M-70 86Q20 78 50 84T170 80V170H-70Z" fill="oklch(0.5 0.13 145)"/>
    <path d="M14 76Q40 52 86 62Q62 88 14 76Z" fill="oklch(0.62 0.16 140)"/><path d="M16 75Q50 66 84 62" stroke="oklch(0.78 0.12 130)" stroke-width="1.2" fill="none"/>
    <path d="M59 57L76 76" stroke="oklch(0.42 0.08 50)" stroke-width="6" stroke-linecap="round"/><path d="M58 56L63 61.6" stroke="oklch(0.62 0.02 260)" stroke-width="6.4"/>
    <circle cx="46" cy="44" r="18" fill="oklch(0.74 0.15 135)" stroke="oklch(0.32 0.03 260)" stroke-width="3.4"/>
    <path d="M30 52Q46 44 62 38" stroke="oklch(0.86 0.1 125)" stroke-width="1.6" fill="none"/>
    <ellipse cx="47" cy="44" rx="8.6" ry="9.6" fill="oklch(0.6 0.22 27)"/><path d="M47 34.4V53.6" stroke="${SIL}" stroke-width="1"/>
    <path d="M40.6 37.6Q47 30 53.4 37.6Z" fill="${SIL}"/><circle cx="47" cy="33" r="3.4" fill="${SIL}"/>
    ${[[43, 42, 1.6], [51, 42, 1.6], [43.6, 49, 1.4], [50.4, 49, 1.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SIL}"/>`).join('')}
    ${hl('M33 36Q36 29 43 27.4', 2, 0.7)}`],
  // A first-prize rosette pinned on a white trifold board.
  ['Rosette', 1, k => `${sky(k, 250, 0.46, 0.7, 0.92, 70)}
    <path d="${P([[-70, 30], [22, 22], [22, 170], [-70, 170]])}" fill="oklch(0.86 0.02 250)"/><path d="${P([[78, 22], [170, 30], [170, 170], [78, 170]])}" fill="oklch(0.86 0.02 250)"/>
    <rect x="22" y="18" width="56" height="152" fill="oklch(0.96 0.01 250)"/>
    <rect x="6" y="40" width="12" height="9" fill="oklch(0.78 0.12 145)"/><rect x="82" y="44" width="12" height="14" fill="oklch(0.8 0.12 60)"/>
    <path d="M44 50L36 86L42 82L45 88L50 54ZM56 50L64 86L58 82L55 88L50 54Z" fill="oklch(0.48 0.17 262)"/>
    ${glow(k, 50, 42, 20, 'oklch(0.97 0.08 90)', 0.45)}
    ${Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7; return `<circle cx="${(50 + 13 * Math.cos(a)).toFixed(1)}" cy="${(42 + 13 * Math.sin(a)).toFixed(1)}" r="5.4" fill="${i % 2 ? 'oklch(0.48 0.17 262)' : 'oklch(0.56 0.18 258)'}"/>`; }).join('')}
    <circle cx="50" cy="42" r="12" fill="oklch(0.56 0.18 258)"/><circle cx="50" cy="42" r="8.6" fill="oklch(0.96 0.05 90)"/><circle cx="50" cy="42" r="5" fill="oklch(0.48 0.17 262)"/>
    ${hl('M43.6 37Q46 34 50 33.6', 1.4, 0.8)}`],
  // A bean sprouts in a glass jar on a sunny windowsill.
  ['Seedling', -1, k => `${sky(k, 250, 0.48, 0.74, 0.94, 95)}${SUN(k, 24, 22, 6)}
    <path d="M-70 84H170V170H-70Z" fill="oklch(0.92 0.02 90)"/><path d="M-70 84H170" stroke="oklch(0.8 0.02 90)" stroke-width="1.4"/>
    <path d="M36 70H64V80Q64 84 60 84H40Q36 84 36 80Z" fill="oklch(0.42 0.07 55)"/>
    <path d="M46 72Q44 78 41 81M50 72Q52 78 50 82M53 72Q57 76 60 79" stroke="oklch(0.95 0.03 90)" stroke-width="0.8" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="69" rx="6" ry="3.6" fill="oklch(0.86 0.06 80)"/>
    <path d="M50 68Q48 50 52 30" stroke="oklch(0.6 0.16 140)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M52 32Q40 30 36 20Q48 18 52 30Z" fill="oklch(0.66 0.18 140)"/><path d="M52 32Q62 26 68 30Q62 40 52 33Z" fill="oklch(0.6 0.17 145)"/>
    <path d="M34 40H66V80Q66 86 60 86H40Q34 86 34 80Z" fill="oklch(0.92 0.03 220 / 0.2)" stroke="oklch(0.98 0.01 220)" stroke-width="1.4" stroke-linejoin="round"/>
    <rect x="32" y="38" width="36" height="4" rx="1.6" fill="oklch(0.98 0.01 220 / 0.8)"/>${hl('M38 46V78', 1.6, 0.6)}`],
];
