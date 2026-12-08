import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../round2-kit.js';

// Scissors: two straight pieces crossing at a pivot, blades up and right.
const scissors = (cx, cy) => {
  const a0 = -35 * Math.PI / 180, f = n => n.toFixed(1);
  return [-1, 1].map(s => {
    const a = a0 + s * 0.34, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const tip = [cx + 32 * d[0], cy + 32 * d[1]], ring = [cx - 19 * d[0], cy - 19 * d[1]];
    const blade = P([[cx + 4.6 * s * n[0] - 3 * d[0], cy + 4.6 * s * n[1] - 3 * d[1]], tip, [cx - 1.4 * s * n[0], cy - 1.4 * s * n[1]]]);
    return `<path d="M${f(cx)} ${f(cy)}L${f(ring[0])} ${f(ring[1])}" stroke="oklch(0.66 0.2 40)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${f(ring[0])}" cy="${f(ring[1])}" r="6.8" fill="none" stroke="oklch(0.66 0.2 40)" stroke-width="3.6"/>
      <path d="${blade}" fill="${s < 0 ? 'oklch(0.9 0.01 250)' : 'oklch(0.76 0.02 250)'}"/>`;
  }).join('');
};

export default [
  // A black binder clip holds a stack of paper, in morning light.
  ['Binder clip', 1, k => `${sky(k, 60, 0.4, 0.68, 0.9, 90)}${SUN(k, 28, 36, 4)}
    <path d="M-70 72H170V170H-70Z" fill="oklch(0.58 0.08 55)"/><path d="M-70 72H170" stroke="oklch(0.7 0.07 60)" stroke-width="1.2"/>
    <g transform="translate(0 5)"><rect x="25" y="52" width="52" height="22" rx="0.8" fill="oklch(0.86 0.02 90)"/><rect x="23" y="49" width="52" height="22" rx="0.8" fill="oklch(0.92 0.02 90)"/><rect x="25" y="46" width="52" height="22" rx="0.8" fill="oklch(0.98 0.01 90)"/>
    <path d="M42 46L37.4 27H62.6L58 46" stroke="oklch(0.84 0.01 250)" stroke-width="2.2" fill="none" stroke-linejoin="round"/>
    <path d="M37 64V46Q37 40 43 40H57Q63 40 63 46V64Z" fill="oklch(0.22 0.02 270)"/><path d="M37 46Q37 40 43 40H57Q63 40 63 46Z" fill="oklch(0.36 0.02 270)"/>
    <circle cx="42" cy="44" r="1.4" fill="oklch(0.84 0.01 250)"/><circle cx="58" cy="44" r="1.4" fill="oklch(0.84 0.01 250)"/>${hl('M40 50V60', 1.4, 0.4)}${hl('M39.4 29H50', 1, 0.7)}</g>`],
  // A tape dispenser in lamplight, the strip pulled to its teeth.
  ['Tape', -1, k => `${sky(k, 60, 0.22, 0.42, 0.7, 30)}
    <path d="M-70 74H170V170H-70Z" fill="oklch(0.38 0.05 45)"/>
    <path d="M22 74Q20 52 38 46Q54 42 62 54L80 64V74Z" fill="oklch(0.58 0.17 20)"/><path d="M22 74Q22 66 28 62" stroke="oklch(1 0 0 / 0.3)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${glow(k, 44, 48, 16, 'oklch(0.9 0.14 80)', 0.55)}
    <circle cx="44" cy="48" r="13" fill="oklch(0.86 0.11 82 / 0.9)"/><circle cx="44" cy="48" r="7.4" fill="oklch(0.9 0.04 80)"/><circle cx="44" cy="48" r="3" fill="oklch(0.42 0.12 20)"/>
    <path d="${P([[46, 35], [50, 35.6], [80, 60.4], [77.6, 62.6]])}" fill="oklch(0.93 0.08 85 / 0.9)"/><path d="M78.6 62L80.4 69" stroke="oklch(0.93 0.08 85 / 0.9)" stroke-width="3"/>
    <path d="M74 66L76 62.6L77.2 66L78.6 62.6L80 66L81.4 62.6V67.4H74Z" fill="oklch(0.84 0.01 250)"/>
    ${hl('M34 42Q36 37 41 36', 1.6, 0.75)}`],
  // A rubber stamp lifts off the ring it has just printed.
  ['Stamp', 1, k => `${sky(k, 60, 0.38, 0.64, 0.88, 20)}${SUN(k, 72, 26, 4)}
    <path d="M-70 66H170V170H-70Z" fill="oklch(0.5 0.07 50)"/>
    <path d="${P([[22, 72], [76, 68], [84, 92], [14, 96]])}" fill="oklch(0.97 0.01 90)"/>
    <ellipse cx="50" cy="80" rx="12" ry="5" fill="none" stroke="oklch(0.56 0.2 25)" stroke-width="1.8"/><ellipse cx="50" cy="80" rx="6" ry="2.4" fill="oklch(0.56 0.2 25)"/>
    <ellipse cx="50" cy="66" rx="16" ry="3" fill="oklch(0.3 0.05 50 / 0.3)" filter="${k.blur}"/><g transform="translate(0 4)">
    <rect x="34" y="46" width="32" height="8" rx="1" fill="oklch(0.56 0.1 55)"/><rect x="35" y="54" width="30" height="3" fill="oklch(0.28 0.06 25)"/>
    <path d="M43 46L45 36H55L57 46Z" fill="oklch(0.68 0.1 60)"/><rect x="47" y="28" width="6" height="9" fill="oklch(0.68 0.1 60)"/>
    <circle cx="50" cy="25" r="6.6" fill="oklch(0.58 0.2 25)"/>${hl('M46 22Q47.4 19.6 50 19.4', 1.2, 0.6)}${hl('M36 48H62', 1, 0.35)}</g>`],
  // A push pin holds a note to a cork board under a lamp.
  ['Push pin', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.42 0.07 55)'], [1, 'oklch(0.56 0.09 62)']])}"/>${glow(k, 44, 40, 30, 'oklch(0.95 0.08 80)', 0.35)}
    <g fill="oklch(0.36 0.06 50)">${[[22, 30], [30, 74], [74, 28], [78, 60], [62, 80], [20, 54], [40, 20], [70, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1"/>`).join('')}</g>
    <g transform="rotate(6 50 56)"><rect x="29" y="36" width="42" height="42" fill="oklch(0.3 0.05 50 / 0.3)" transform="translate(2 2)"/><rect x="29" y="36" width="42" height="42" fill="oklch(0.92 0.05 230)"/>
      <path d="M35 52H64M35 59H62M35 66H56" stroke="oklch(0.64 0.08 245)" stroke-width="1.2"/></g>
    <ellipse cx="55" cy="44" rx="8" ry="3" fill="oklch(0.2 0.04 50 / 0.35)" filter="${k.blur}"/>
    <ellipse cx="50" cy="41" rx="9" ry="3.8" fill="oklch(0.48 0.18 150)"/>
    <path d="M44.6 40Q47 35 45 29H55Q53 35 55.4 40Z" fill="oklch(0.58 0.18 150)"/><ellipse cx="50" cy="29" rx="6.6" ry="3" fill="oklch(0.7 0.17 150)"/>${hl('M46.4 31Q47.4 34 46.4 38', 1.2, 0.5)}`],
  // A desk lamp at night throws its cone of light on the desk.
  ['Desk lamp', 1, k => `${sky(k, 60, 0.14, 0.24, 0.38, 40)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.3 0.05 45)"/>
    <path d="${P([[59.2, 50.6], [74.8, 41.6], [96, 78], [44, 78]])}" fill="oklch(0.95 0.1 85 / 0.22)"/><ellipse cx="70" cy="78" rx="24" ry="4" fill="oklch(0.95 0.1 85 / 0.4)" filter="${k.blur}"/>
    <path d="M32 74L38 46L60 34" stroke="oklch(0.56 0.2 25)" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <ellipse cx="32" cy="76" rx="9" ry="2.6" fill="oklch(0.46 0.18 25)"/><rect x="25" y="72" width="14" height="4" rx="1" fill="oklch(0.56 0.2 25)"/>
    <circle cx="38" cy="46" r="2.2" fill="oklch(0.36 0.04 260)"/>
    ${glow(k, 67, 47, 8, 'oklch(0.97 0.12 88)', 0.8)}
    <g transform="translate(60 34) rotate(-30)"><path d="M-3.4 -1H3.4L9.6 14H-9.6Z" fill="oklch(0.6 0.2 25)"/><ellipse cx="0" cy="14" rx="9.6" ry="2.4" fill="oklch(0.97 0.1 90)"/><circle cx="0" cy="0" r="2.4" fill="oklch(0.36 0.04 260)"/></g>`],
  // Open scissors, orange-handled, on a sheet of pink paper.
  ['Scissors', -1, k => `${sky(k, 60, 0.44, 0.7, 0.92, 100)}${SUN(k, 30, 30, 3.6)}
    <path d="M-70 76L170 70V170H-70Z" fill="oklch(0.62 0.07 60)"/>
    <path d="${P([[48, 66], [96, 56], [108, 96], [56, 100]])}" fill="oklch(0.86 0.08 10)"/>
    ${scissors(54, 48)}<circle cx="54" cy="48" r="2.2" fill="oklch(0.36 0.02 260)"/>`],
  // A calculator at dusk, its display lit.
  ['Calculator', 1, k => `${sky(k, 60, 0.26, 0.5, 0.8, 30)}
    <path d="M-70 76H170V170H-70Z" fill="oklch(0.46 0.07 50)"/>
    <g transform="rotate(-6 50 51)"><rect x="34" y="23" width="32" height="56" rx="3.4" fill="oklch(0.32 0.02 260)"/>
      ${glow(k, 50, 31, 10, 'oklch(0.86 0.14 140)', 0.6)}<rect x="37.4" y="26.4" width="25.2" height="9.6" rx="1" fill="oklch(0.84 0.13 140)"/>
      ${Array.from({ length: 16 }, (_, i) => { const c = i % 4, r = Math.floor(i / 4); return `<rect x="${(37.4 + c * 6.6).toFixed(1)}" y="${(40 + r * 9.2).toFixed(1)}" width="5" height="6.8" rx="1" fill="${c === 3 ? 'oklch(0.7 0.17 45)' : r === 0 ? 'oklch(0.62 0.02 260)' : 'oklch(0.88 0.01 260)'}"/>`; }).join('')}
      ${hl('M36.4 27V70', 1, 0.3)}</g>`],
  // A desk drawer pulled open: pencil, pen and eraser inside.
  ['Drawer', -1, k => `${sky(k, 60, 0.48, 0.74, 0.92, 85)}${glow(k, 30, 22, 14, 'oklch(0.99 0.05 90)', 0.6)}
    <path d="M-70 34H170V170H-70Z" fill="oklch(0.5 0.08 50)"/><path d="M-70 30H170V36H-70Z" fill="oklch(0.62 0.08 55)"/>
    <rect x="29" y="42" width="42" height="6" fill="oklch(0.2 0.03 40)"/>
    <path d="${P([[29, 48], [71, 48], [75, 60], [25, 60]])}" fill="oklch(0.34 0.05 45)"/>
    <path d="${P([[32, 57], [56, 50.6], [56.8, 53], [33, 59.4]])}" fill="oklch(0.86 0.15 90)"/><path d="${P([[56, 50.6], [59.4, 49.8], [60, 52], [56.8, 53]])}" fill="oklch(0.78 0.1 10)"/>
    <path d="M40 52.6L62 55.6" stroke="oklch(0.5 0.15 255)" stroke-width="2.2" stroke-linecap="round"/><rect x="62" y="50" width="6" height="4" rx="0.8" fill="oklch(0.8 0.1 350)"/>
    <rect x="25" y="60" width="50" height="16" rx="1" fill="oklch(0.64 0.09 58)"/>${hl('M27 61.6H73', 1, 0.4)}
    <circle cx="50" cy="68" r="2.8" fill="oklch(0.78 0.12 85)"/>`],
];
