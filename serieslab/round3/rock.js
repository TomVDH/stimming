import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A campfire in a ring of stones under the night sky.
  ['Campfire', 1, k => `${sky(k, 35, 0.12, 0.2, 0.34, 20)}${STARS}
    <path d="M-70 74Q50 68 170 74V170H-70Z" fill="oklch(0.22 0.03 30)"/>
    ${glow(k, 50, 60, 24, 'oklch(0.72 0.2 45)', 0.5)}
    <path d="M36 74Q28 58 38 46Q40 54 46 54Q42 38 52 24Q54 38 60 42Q62 36 60 30Q74 46 66 74Z" fill="oklch(0.66 0.21 36)"/>
    <path d="M42 74Q38 62 45 54Q48 60 52 58Q51 48 56 42Q64 56 60 74Z" fill="oklch(0.82 0.17 65)"/>
    <path d="M46 74Q45 66 51 60Q58 66 56 74Z" fill="oklch(0.96 0.09 95)"/>
    <g transform="rotate(-16 50 74)"><rect x="28" y="71" width="44" height="6" rx="3" fill="oklch(0.38 0.07 50)"/></g>
    <g transform="rotate(16 50 74)"><rect x="28" y="71" width="44" height="6" rx="3" fill="oklch(0.44 0.07 55)"/></g>
    ${[[24, 80, 7, 4.6], [36, 83, 7, 4.4], [50, 84, 8, 4.6], [64, 83, 7, 4.4], [76, 80, 7, 4.6]].map(([x, y, rx, ry], i) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="oklch(${[0.44, 0.38, 0.42, 0.38, 0.44][i]} 0.03 40)"/>`).join('')}
    ${hl('M33 80Q36 78.6 39 79M47 81Q50 79.6 53 80M61 80Q64 78.6 67 79', 1.2, 0.35)}`],
  // A sandstone arch at sunset, the sun sitting in its hole.
  ['Arch', -1, k => `${sky(k, 35, 0.3, 0.6, 0.88, 70)}${SUN(k, 50, 66, 6)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.46 0.12 38)"/>
    <path d="M20 80L22 50Q24 28 50 26Q76 28 78 50L80 80H66L64 58Q62 42 50 42Q38 42 36 58L34 80Z" fill="oklch(0.6 0.16 38)"/>
    <path d="M64 58Q62 42 50 42Q58 46 59 58L60 80H66ZM78 50Q76 28 50 26Q70 32 72 50L74 80H80Z" fill="oklch(0.5 0.15 32)"/>
    <path d="M-70 80H170" stroke="oklch(0.6 0.12 45)" stroke-width="1"/>
    ${hl('M23 56Q24 34 44 28.4', 1.6, 0.55)}`],
  // A cairn of stacked stones on a hill at first light.
  ['Cairn', 1, k => `${sky(k, 35, 0.42, 0.7, 0.92, 80)}${SUN(k, 28, 66, 5)}
    <path d="M-70 82Q50 76 170 84V170H-70Z" fill="oklch(0.36 0.05 40)"/>
    ${[[50, 79, 20, 7, 0.42], [47, 67, 15, 6.2, 0.52], [52, 56, 12, 5.6, 0.45], [49, 46, 9, 4.8, 0.55], [51, 37.4, 6, 4, 0.44]].map(([x, y, rx, ry, l]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="oklch(${l} 0.03 50)"/>`).join('')}
    ${hl('M33 76Q36 72.6 43 72M35 64.6Q37 61.6 43 61M43 53.6Q45 51 50 50.6M42.6 44.6Q44 42.6 48 42.2M47 35.8Q48 34.4 50.6 34', 1.4, 0.6)}`],
  // A hammer raised over a red-hot bar on an anvil.
  ['Anvil', -1, k => `${sky(k, 35, 0.12, 0.2, 0.3, 25)}
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.18 0.02 30)"/>
    ${glow(k, 54, 34, 20, 'oklch(0.72 0.2 45)', 0.55)}
    <rect x="38" y="68" width="30" height="20" fill="oklch(0.36 0.06 50)"/>
    <path d="M14 40Q28 38 34 35H76V46Q66 48 62 54V62H70L74 70H32L36 62H44V54Q40 48 32 46Q22 44 14 40Z" fill="oklch(0.32 0.02 260)"/>
    <path d="M34 35H76V38H32Z" fill="oklch(0.5 0.06 40)"/>
    <rect x="40" y="30" width="30" height="5" rx="2.5" fill="oklch(0.86 0.16 70)"/>
    <g transform="translate(6 8) rotate(-34 66 26)"><rect x="64.5" y="14" width="3.4" height="28" rx="1.6" fill="oklch(0.5 0.08 55)"/><rect x="58" y="8" width="17" height="8" rx="1.6" fill="oklch(0.36 0.02 260)"/></g>
    ${hl('M20 41Q28 40 33 37.4', 1.2, 0.4)}`],
  // A saguaro cactus on the desert under a rising moon.
  ['Saguaro', 1, k => `${sky(k, 35, 0.2, 0.42, 0.68, 0)}${MOON(k, 70, 26, 5)}
    <path d="M-70 76L-10 76L-6 64H14L18 76H170V170H-70Z" fill="oklch(0.34 0.08 25)"/>
    <path d="M-70 82Q50 76 170 84V170H-70Z" fill="oklch(0.28 0.06 30)"/>
    <path d="M45 58H39Q34 58 34 53V42M55 50H61Q66 50 66 45V32" stroke="oklch(0.4 0.09 150)" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="44" y="22" width="12" height="62" rx="6" fill="oklch(0.4 0.09 150)"/>
    <path d="M50 26V82" stroke="oklch(0.32 0.08 150)" stroke-width="1.2"/>
    ${hl('M46.6 30V78M36.4 44V52', 1.2, 0.35)}`],
  // An ammonite fossil in a stone slab, lying in the sun.
  ['Ammonite', -1, k => {
    const s = (t, d = 0) => { const r = 19 * Math.exp(-0.1 * (t + d)); return [50 + r * Math.cos(t), 54 + r * Math.sin(t)]; };
    const turn = Array.from({ length: 33 }, (_, i) => s(i * 2 * Math.PI / 32));
    const coil = Array.from({ length: 97 }, (_, i) => s(i * 6 * Math.PI / 96));
    const ribs = Array.from({ length: 18 }, (_, i) => { const t = i * 2 * Math.PI / 18, a = s(t), b = s(t, 2 * Math.PI); return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }).join('');
    return `${sky(k, 35, 0.36, 0.62, 0.88, 60)}${SUN(k, 72, 28, 3.6)}
      <path d="M-70 80H170V170H-70Z" fill="oklch(0.66 0.09 60)"/>
      <path d="M18 68Q16 44 34 34Q54 26 68 34Q82 44 78 66Q72 84 48 84Q22 84 18 68Z" fill="oklch(0.58 0.05 55)"/>
      <path d="${P(turn)}" fill="oklch(0.76 0.08 70)"/>
      <path d="${ribs}" stroke="oklch(0.5 0.06 55)" stroke-width="1"/>
      <path d="M${coil.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}" stroke="oklch(0.42 0.06 50)" stroke-width="2.2" fill="none" stroke-linejoin="round"/>
      ${hl('M22 62Q22 46 34 38', 1.6, 0.45)}`;
  }],
  // A mine cart full of ore on rails, a lamp lit in the tunnel.
  ['Mine cart', 1, k => `${sky(k, 35, 0.26, 0.5, 0.8, 50)}
    <path d="M-70 60Q20 28 60 32Q100 34 170 54V170H-70Z" fill="oklch(0.42 0.07 35)"/>
    <path d="M16 86V52Q16 42 28 42Q40 42 40 52V86Z" fill="${SIL}"/>
    <path d="M14 86V44H42V86" stroke="oklch(0.52 0.08 55)" stroke-width="3.4" fill="none"/>
    ${glow(k, 28, 52, 10, 'oklch(0.9 0.15 80)', 0.7)}<circle cx="28" cy="52" r="2.4" fill="oklch(0.95 0.1 90)"/><path d="M28 45.6V47.6" stroke="oklch(0.52 0.08 55)" stroke-width="1"/>
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.3 0.05 35)"/><path d="M-70 85H170" stroke="oklch(0.7 0.02 260)" stroke-width="1.8"/>
    <path d="M38 62Q42 52 50 56Q56 48 64 54Q72 50 76 62Z" fill="oklch(0.3 0.03 40)"/>
    ${[[48, 58, 2], [62, 55, 2.2], [70, 59, 1.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.82 0.15 80)"/>`).join('')}
    <path d="M35 60H79L75 80H39Z" fill="oklch(0.56 0.1 40)"/><path d="M35 60H79L78.2 64H35.8Z" fill="oklch(0.46 0.08 40)"/>
    <circle cx="46" cy="81" r="4.4" fill="${SIL}"/><circle cx="68" cy="81" r="4.4" fill="${SIL}"/>
    ${hl('M40 70H73', 1.2, 0.35)}`],
  // A burning rock falling through the night towards the hills.
  ['Meteor', -1, k => `${sky(k, 35, 0.1, 0.2, 0.36, 290)}${STARS}
    <path d="${P([[45.1, 62.8], [88, 8], [34.9, 53.2]])}" fill="oklch(0.7 0.2 40 / 0.7)" filter="${k.blur}"/>
    <path d="${P([[43.6, 60.4], [80, 16], [36.4, 55.6]])}" fill="oklch(0.74 0.19 45)"/>
    <path d="${P([[42.2, 59], [70, 26], [37.8, 57]])}" fill="oklch(0.9 0.14 80)"/>
    ${glow(k, 40, 58, 11, 'oklch(0.8 0.18 55)', 0.6)}
    <path d="M33 58Q33 51 40 51Q47 51 47 58Q47 65 40 65Q33 65 33 58Z" fill="oklch(0.34 0.04 30)" stroke="oklch(0.86 0.15 70)" stroke-width="1.4"/>
    <path d="M-70 84Q20 74 56 80T170 76V170H-70Z" fill="${SIL}"/>`],
];
