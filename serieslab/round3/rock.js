import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

export default [
  // A cairn of stacked stones on a hill at first light.
  ['Cairn', 1, k => `${sky(k, 35, 0.42, 0.7, 0.92, 80)}${SUN(k, 28, 66, 5)}
    <path d="M-70 82Q50 76 170 84V170H-70Z" fill="oklch(0.36 0.05 40)"/>
    ${[[50, 79, 20, 7, 0.42], [47, 67, 15, 6.2, 0.52], [52, 56, 12, 5.6, 0.45], [49, 46, 9, 4.8, 0.55], [51, 37.4, 6, 4, 0.44]].map(([x, y, rx, ry, l]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="oklch(${l} 0.03 50)"/>`).join('')}
    ${hl('M33 76Q36 72.6 43 72M35 64.6Q37 61.6 43 61M43 53.6Q45 51 50 50.6M42.6 44.6Q44 42.6 48 42.2M47 35.8Q48 34.4 50.6 34', 1.4, 0.6)}`],
  // A burning rock falling through the night towards the hills.
  ['Meteor', -1, k => `${sky(k, 35, 0.1, 0.2, 0.36, 290)}${STARS}
    <path d="${P([[45.1, 62.8], [88, 8], [34.9, 53.2]])}" fill="oklch(0.7 0.2 40 / 0.7)" filter="${k.blur}"/>
    <path d="${P([[43.6, 60.4], [80, 16], [36.4, 55.6]])}" fill="oklch(0.74 0.19 45)"/>
    <path d="${P([[42.2, 59], [70, 26], [37.8, 57]])}" fill="oklch(0.9 0.14 80)"/>
    ${glow(k, 40, 58, 11, 'oklch(0.8 0.18 55)', 0.6)}
    <path d="M33 58Q33 51 40 51Q47 51 47 58Q47 65 40 65Q33 65 33 58Z" fill="oklch(0.34 0.04 30)" stroke="oklch(0.86 0.15 70)" stroke-width="1.4"/>
    <path d="M-70 84Q20 74 56 80T170 76V170H-70Z" fill="${SIL}"/>`],
];
