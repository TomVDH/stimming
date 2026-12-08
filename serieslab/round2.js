// Round 2 of the series shots (stimming-hbp7), on Dish's recipe: a sky in the
// series hue, one whole subject in the middle, one lit accent. Lab only: the
// shots join SHOTS on this page and nowhere else. Tom's kept shots are here;
// the rest are in archive/round2-cut.js. Proposed series and their colours
// live in DRAFT_SERIES; the colours are placeholders.
import { SHOTS, shotIcon } from '../shared/series/shots.js';
import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from './round2-kit.js';
import { CUT } from './archive/round2-cut.js';
import { ROUND3 } from './round3/index.js';

export const DRAFT_SERIES = {
  workshop: { name: 'Workshop', color: 'oklch(0.76 0.12 55)' },
  throw: { name: 'Throw & catch', color: 'oklch(0.8 0.12 225)' },
  desk: { name: 'Desk drawer', color: 'oklch(0.86 0.06 60)' },
  rail: { name: 'Rail & road', color: 'oklch(0.84 0.16 95)' },
  valves: { name: 'Valves & screens', color: 'oklch(0.8 0.15 150)' },
  weather: { name: 'Weather', color: 'oklch(0.84 0.06 240)' },
  water: { name: 'Under water', color: 'oklch(0.72 0.12 215)' },
  rock: { name: 'Rock & fire', color: 'oklch(0.7 0.18 35)' },
  kitchen: { name: 'Kitchen', color: 'oklch(0.78 0.13 18)' },
  atlas: { name: 'Atlas', color: 'oklch(0.8 0.1 185)' },
  fair: { name: 'Fairground', color: 'oklch(0.72 0.2 5)' },
};

// Two first shots for each newly proposed series (Tom, 2026-12-08:
// "make two icons for all the proposed series you have").
const PROPOSED = {
  desk: [
    // A stapler, its jaw open, one staple on the way.
    ['Stapler', -1, k => `${sky(k, 60, 0.3, 0.56, 0.86, 85)}
      <path d="M-70 76H170V170H-70Z" fill="oklch(0.46 0.06 55)"/><path d="M-70 76H170" stroke="oklch(0.58 0.06 60)" stroke-width="1.4"/>
      <path d="M20 74H78Q82 74 82 70V68H20Z" fill="oklch(0.3 0.03 270)"/>
      <g transform="rotate(-16 24 64)"><path d="M22 66H80Q84 66 84 61V58Q84 54 78 54H28Q22 54 22 60Z" fill="oklch(0.62 0.21 27)"/><path d="M26 54Q28 50 34 50H74Q80 50 80 54Z" fill="oklch(0.72 0.19 30)"/>${hl('M30 52.4H72', 1.4, 0.6)}</g>
      <circle cx="24" cy="66" r="3" fill="oklch(0.7 0.02 260)"/>
      <path d="M70 72V68H76V72" stroke="oklch(0.9 0.01 260)" stroke-width="1" fill="none"/>`],
    // A paper clip, larger than life, on a sheet with one line written.
    ['Paper clip', 1, k => `${sky(k, 55, 0.32, 0.58, 0.88, 90)}
      <g transform="rotate(-8 50 52)"><rect x="22" y="20" width="56" height="70" rx="1.4" fill="oklch(0.97 0.01 90)"/>
        <path d="M30 40H70M30 48H66M30 56H60" stroke="oklch(0.78 0.05 240)" stroke-width="0.8"/><path d="M30 66Q38 60 44 66T58 66" stroke="oklch(0.4 0.1 260)" stroke-width="1.2" fill="none"/></g>
      <path d="M44 74V24Q44 16 51 16Q58 16 58 24V66Q58 72 53 72Q48 72 48 66V30" stroke="oklch(0.86 0.02 260)" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${hl('M45.4 70V26', 1, 0.8)}`],
  ],
  rail: [
    // A semaphore signal, its arm up: the line is clear.
    ['Semaphore', 1, k => `${sky(k, 80, 0.36, 0.64, 0.9, 95)}${SUN(k, 22, 70, 6)}
      <path d="M-70 82H170V170H-70Z" fill="oklch(0.42 0.06 60)"/>
      <path d="M-70 92L170 84M-70 100L170 90" stroke="oklch(0.72 0.02 260)" stroke-width="1.6"/>
      <rect x="52" y="20" width="4" height="64" fill="${SIL}"/><path d="M48 84H60L58 80H50Z" fill="${SIL}"/>
      <g transform="rotate(-40 54 30)"><rect x="54" y="26.6" width="28" height="7" fill="oklch(0.62 0.21 27)"/><rect x="72" y="26.6" width="3" height="7" fill="oklch(0.98 0.01 90)"/></g>
      <circle cx="49" cy="36" r="3.4" fill="${SIL}"/>${glow(k, 49, 36, 5, 'oklch(0.85 0.19 145)', 0.7)}<circle cx="49" cy="36" r="2" fill="oklch(0.88 0.18 145)"/>`],
    // A road cone at night, its stripes caught in headlights.
    ['Cone', -1, k => `${sky(k, 90, 0.16, 0.28, 0.46, 60)}
      <path d="M-70 74H170V170H-70Z" fill="oklch(0.26 0.02 270)"/><path d="M-20 90L120 78" stroke="oklch(0.9 0.15 92)" stroke-width="1.6" stroke-dasharray="8 6"/>
      <path d="M-70 60L50 76L-70 92Z" fill="oklch(0.96 0.06 95 / 0.2)"/>
      <path d="M50 22L66 76H34Z" fill="oklch(0.7 0.2 45)"/><path d="M45.4 38H54.6L57.6 48H42.4ZM40.2 56H59.8L62.2 64H37.8Z" fill="oklch(0.98 0.01 90)"/>
      <rect x="28" y="76" width="44" height="5" rx="1.4" fill="oklch(0.6 0.19 40)"/>${hl('M46 30L40 66', 1.4, 0.5)}`],
  ],
  valves: [
    // A needle meter, the needle hard over into the red.
    ['Meter', -1, k => `${sky(k, 150, 0.16, 0.28, 0.46, 170)}
      <rect x="20" y="26" width="60" height="46" rx="4" fill="oklch(0.3 0.03 260)"/><rect x="25" y="31" width="50" height="34" rx="2" fill="oklch(0.94 0.04 90)"/>
      <path d="M32 58A20 20 0 0 1 68 58" stroke="${SIL}" stroke-width="0.8" fill="none"/><path d="M60 46A20 20 0 0 1 68 58" stroke="oklch(0.6 0.21 27)" stroke-width="2.4" fill="none"/>
      ${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.1 + i * 0.1); return `<path d="M${(50 + 20 * Math.cos(a)).toFixed(1)} ${(66 + 20 * Math.sin(a)).toFixed(1)}L${(50 + 17 * Math.cos(a)).toFixed(1)} ${(66 + 17 * Math.sin(a)).toFixed(1)}" stroke="${SIL}" stroke-width="0.7"/>`; }).join('')}
      <path d="M50 64L66 44" stroke="${SIL}" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="64" r="2.4" fill="${SIL}"/>
      ${glow(k, 50, 48, 20, 'oklch(0.95 0.1 90)', 0.2)}<circle cx="30" cy="78" r="3.4" fill="oklch(0.6 0.02 260)"/><circle cx="70" cy="78" r="3.4" fill="oklch(0.6 0.02 260)"/>`],
    // A valve glows orange on its socket.
    ['Valve', 1, k => `${sky(k, 155, 0.14, 0.24, 0.4, 180)}
      ${glow(k, 50, 54, 22, 'oklch(0.78 0.18 50)', 0.5)}
      <path d="M36 74V36Q36 18 50 18Q64 18 64 36V74Z" fill="oklch(0.9 0.03 200 / 0.22)" stroke="oklch(0.96 0.02 200)" stroke-width="1.2"/>
      <rect x="42" y="38" width="16" height="26" rx="1" fill="oklch(0.42 0.02 260)"/><path d="M44 42V60M50 42V60M56 42V60" stroke="oklch(0.86 0.17 55)" stroke-width="1.4" filter="${k.blur}"/><path d="M44 42V60M50 42V60M56 42V60" stroke="oklch(0.95 0.12 75)" stroke-width="0.7"/>
      <path d="M48 18L50 13L52 18Z" fill="oklch(0.96 0.02 200)"/><rect x="34" y="74" width="32" height="10" rx="1.6" fill="oklch(0.32 0.03 40)"/>
      ${hl('M40 34Q40 24 46 21', 1.6, 0.8)}`],
  ],
  weather: [
    // A windsock on its pole, full of wind.
    ['Windsock', 1, k => `${sky(k, 240, 0.44, 0.68, 0.92, 210)}
      <g fill="oklch(0.97 0.01 250)"><ellipse cx="22" cy="26" rx="14" ry="5"/><ellipse cx="80" cy="68" rx="12" ry="4"/></g>
      <path d="M-70 84Q20 78 60 84T170 80V170H-70Z" fill="oklch(0.56 0.12 145)"/>
      <rect x="28" y="30" width="2.4" height="56" fill="${SIL}"/>
      <path d="M30 34L78 40L78 48L30 54Z" fill="oklch(0.7 0.2 45)"/><path d="M42 35.6V52.4M54 37V51M66 38.6V49.4" stroke="oklch(0.98 0.01 90)" stroke-width="4"/>
      <path d="M82 44h6M80 50h10M84 38h6" stroke="oklch(1 0 0 / 0.6)" stroke-width="1.2" stroke-linecap="round"/>`],
    // A weathervane on a roof ridge, a storm cloud behind it.
    ['Vane', -1, k => `${sky(k, 245, 0.3, 0.5, 0.78, 220)}
      <g fill="oklch(0.42 0.04 260)"><circle cx="70" cy="30" r="16"/><circle cx="86" cy="36" r="12"/><circle cx="54" cy="36" r="11"/><rect x="50" y="32" width="46" height="14" rx="7"/></g>
      <path d="M68 46L62 58H68L62 70" stroke="oklch(0.95 0.14 95)" stroke-width="1.8" fill="none" stroke-linejoin="round"/>
      <path d="M-70 96L20 70L110 96V170H-70Z" fill="${SIL}"/><rect x="18.6" y="30" width="2.8" height="42" fill="${SIL}"/>
      <path d="M10 40H32M20 32V48" stroke="${SIL}" stroke-width="1.2"/><path d="M8 37h3v6h-3zM30 38l5 2l-5 2z" fill="${SIL}"/>
      <path d="M10 28H34L30 24H16L14 20H10Z" fill="oklch(0.66 0.13 60)"/>`],
  ],
  water: [
    // A porthole looking out on deep water; bubbles rise.
    ['Porthole', -1, k => `${sky(k, 230, 0.3, 0.4, 0.5, 230)}
      <circle cx="50" cy="50" r="30" fill="oklch(0.7 0.06 70)"/><circle cx="50" cy="50" r="24" fill="${k.lin([[0, 'oklch(0.55 0.12 210)'], [1, 'oklch(0.22 0.08 250)']])}"/>
      <path d="M38 34L46 70M56 30L60 72" stroke="oklch(0.86 0.1 200 / 0.3)" stroke-width="3"/>
      ${[[44, 60, 2.4], [48, 50, 1.8], [44, 42, 1.4], [58, 56, 1.6], [56, 44, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="oklch(0.96 0.03 200)" stroke-width="0.8"/>`).join('')}
      ${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<circle cx="${(50 + 27 * Math.cos(a)).toFixed(1)}" cy="${(50 + 27 * Math.sin(a)).toFixed(1)}" r="1.4" fill="oklch(0.5 0.06 60)"/>`; }).join('')}
      ${hl('M32 42Q34 32 42 28', 2, 0.6)}`],
    // A diving helmet, brass, sunk in blue light.
    ['Diver', 1, k => `${sky(k, 215, 0.46, 0.34, 0.2, 240)}
      <path d="M30 18L46 -10M54 16L70 -12" stroke="oklch(0.95 0.08 200 / 0.25)" stroke-width="6"/>
      <path d="M24 78Q24 70 34 68H66Q76 70 76 78V84H24Z" fill="oklch(0.66 0.12 75)"/>
      <circle cx="50" cy="46" r="24" fill="${k.rad([[0, 'oklch(0.88 0.13 85)'], [0.7, 'oklch(0.68 0.13 70)'], [1, 'oklch(0.5 0.1 60)']], 0.36, 0.3, 0.8)}"/>
      <circle cx="50" cy="48" r="11" fill="oklch(0.26 0.06 230)" stroke="oklch(0.6 0.12 65)" stroke-width="2.4"/><path d="M50 37V59M39 48H61" stroke="oklch(0.6 0.12 65)" stroke-width="1.4"/>
      <circle cx="30" cy="46" r="5" fill="oklch(0.26 0.06 230)" stroke="oklch(0.6 0.12 65)" stroke-width="1.6"/><circle cx="70" cy="46" r="5" fill="oklch(0.26 0.06 230)" stroke="oklch(0.6 0.12 65)" stroke-width="1.6"/>
      ${[[62, 16, 2], [66, 8, 1.4], [60, 2, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="oklch(0.96 0.03 200)" stroke-width="0.8"/>`).join('')}${hl('M34 34Q38 26 46 24', 2, 0.6)}`],
  ],
  rock: [
    // A split rock, crystals inside.
    ['Crystal', 1, k => `${sky(k, 35, 0.24, 0.48, 0.8, 60)}
      <path d="M18 70Q14 44 30 32Q48 22 66 30Q84 40 82 62Q80 80 50 82Q22 82 18 70Z" fill="oklch(0.46 0.04 40)"/>
      <path d="M26 64Q24 46 36 38Q50 32 62 38Q74 46 72 62Q70 74 50 74Q30 74 26 64Z" fill="oklch(0.3 0.06 300)"/>
      ${[[36, 64, 6, 18, -10], [46, 66, 7, 26, 0], [58, 64, 6, 20, 12], [42, 68, 4, 12, -24], [64, 68, 4, 12, 24]].map(([x, y, w, h, a]) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - w / 2} ${y}V${y - h + w}L${x} ${y - h}L${x + w / 2} ${y - h + w}V${y}Z" fill="oklch(0.68 0.17 305)"/><path d="M${x} ${y - h}L${x + w / 2} ${y - h + w}V${y}H${x}Z" fill="oklch(0.56 0.18 300)"/></g>`).join('')}
      ${glow(k, 48, 50, 10, 'oklch(0.85 0.12 310)', 0.4)}`],
    // A crack in black ground, lava glowing through it.
    ['Fissure', -1, k => `${sky(k, 25, 0.16, 0.3, 0.5, 40)}
      <path d="M-70 40H170V170H-70Z" fill="oklch(0.22 0.02 30)"/>
      <path d="M10 92L30 74L26 64L44 56L40 46L58 40L56 30L72 24" stroke="oklch(0.7 0.22 35)" stroke-width="7" fill="none" stroke-linejoin="round" filter="${k.blur}"/>
      <path d="M10 92L30 74L26 64L44 56L40 46L58 40L56 30L72 24" stroke="oklch(0.88 0.17 70)" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
      <path d="M26 64L14 60M44 56L58 62M40 46L28 40" stroke="oklch(0.7 0.2 40)" stroke-width="1.2"/>
      <path d="M-70 40Q0 36 50 40T170 38" stroke="oklch(0.36 0.04 30)" stroke-width="1"/>
      <path d="M60 20Q56 10 62 2M66 18Q70 8 66 0" stroke="oklch(0.6 0.04 30 / 0.6)" stroke-width="2" fill="none" filter="${k.blur}"/>`],
  ],
  kitchen: [
    // A whisk in a bowl, cream on the wires.
    ['Whisk', -1, k => `${sky(k, 15, 0.32, 0.58, 0.88, 60)}
      <path d="M18 58H82Q80 84 50 84Q20 84 18 58Z" fill="oklch(0.9 0.04 230)"/><ellipse cx="50" cy="58" rx="32" ry="6" fill="oklch(0.97 0.02 90)"/>
      <g transform="rotate(30 50 40)"><rect x="47" y="2" width="6" height="22" rx="3" fill="oklch(0.6 0.21 27)"/>
        ${[-10, -5, 0, 5, 10].map(d => `<path d="M50 24Q${50 + d * 1.6} 42 50 58Q${50 - d * 0.2} 42 50 24" stroke="oklch(0.86 0.01 260)" stroke-width="1.2" fill="none"/>`).join('')}</g>
      ${hl('M22 62Q26 76 38 80', 1.6, 0.6)}`],
    // A kettle on the boil.
    ['Kettle', 1, k => `${sky(k, 20, 0.3, 0.56, 0.86, 70)}
      <path d="M70 34Q76 24 70 14T72 -2M78 40Q84 30 80 22" stroke="oklch(1 0 0 / 0.5)" stroke-width="2.4" fill="none" stroke-linecap="round" filter="${k.blur}"/>
      <path d="M24 80Q20 52 34 44H62Q76 52 72 80Z" fill="oklch(0.66 0.2 28)"/><path d="M68 56L80 40" stroke="oklch(0.66 0.2 28)" stroke-width="5" stroke-linecap="round"/>
      <path d="M36 44Q36 26 48 26Q60 26 60 44" stroke="${SIL}" stroke-width="3" fill="none"/><ellipse cx="48" cy="44" rx="14" ry="3" fill="oklch(0.5 0.17 26)"/>
      <rect x="20" y="80" width="56" height="4" rx="1.4" fill="${SIL}"/>${hl('M30 56Q30 50 34 48', 2, 0.6)}`],
  ],
  atlas: [
    // A globe on its stand, tilted on its axis.
    ['Globe', 1, k => `${sky(k, 190, 0.28, 0.52, 0.82, 170)}
      <path d="M30 50A20 20 0 0 0 70 58" stroke="oklch(0.66 0.12 75)" stroke-width="2.4" fill="none"/>
      <circle cx="50" cy="46" r="18" fill="oklch(0.6 0.12 230)"/>
      <g fill="oklch(0.68 0.15 145)"><path d="M40 34Q46 30 50 34Q48 40 42 40Q38 38 40 34Z"/><path d="M52 44Q60 40 62 48Q60 56 54 56Q50 50 52 44Z"/><path d="M38 50Q42 48 44 52Q42 58 38 56Z"/></g>
      <path d="M32 46Q50 52 68 46M50 28Q42 46 50 64" stroke="oklch(1 0 0 / 0.25)" stroke-width="0.6" fill="none"/>
      <path d="M44 26L56 66" stroke="oklch(0.66 0.12 75)" stroke-width="1.4"/><path d="M50 64V76M38 80H62" stroke="oklch(0.5 0.1 60)" stroke-width="3" stroke-linecap="round"/>${hl('M38 38Q40 32 46 30', 1.6, 0.6)}`],
    // A folded map with a route and a pin.
    ['Map', -1, k => `${sky(k, 185, 0.3, 0.55, 0.85, 150)}
      <path d="${P([[18, 30], [36, 24], [52, 30], [70, 24], [86, 30], [86, 78], [70, 72], [52, 78], [36, 72], [18, 78]])}" fill="oklch(0.94 0.04 95)"/>
      <path d="${P([[36, 24], [52, 30], [52, 78], [36, 72]])}${P([[70, 24], [86, 30], [86, 78], [70, 72]])}" fill="oklch(0.84 0.05 90)"/>
      <path d="M22 60Q30 40 44 50T66 44T80 36" stroke="oklch(0.6 0.21 27)" stroke-width="1.6" fill="none" stroke-dasharray="3 2"/>
      <path d="M24 40Q30 36 34 42M58 62Q64 58 70 62" stroke="oklch(0.6 0.1 220)" stroke-width="1.2" fill="none"/>
      <path d="M66 44V34" stroke="${SIL}" stroke-width="1.2"/><circle cx="66" cy="30" r="5" fill="oklch(0.6 0.21 27)"/>${hl('M64 28Q65 26 67 26', 1.2)}`],
  ],
  fair: [
    // A big wheel at dusk, its gondolas lit.
    ['Big wheel', -1, k => `${sky(k, 0, 0.28, 0.54, 0.86, 60)}
      <path d="M50 44L34 90M50 44L66 90" stroke="${SIL}" stroke-width="2.4"/>
      <circle cx="50" cy="44" r="28" fill="none" stroke="${SIL}" stroke-width="1.6"/><circle cx="50" cy="44" r="24" fill="none" stroke="${SIL}" stroke-width="0.8"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, x = 50 + 28 * Math.cos(a), y = 44 + 28 * Math.sin(a); return `<path d="M50 44L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${SIL}" stroke-width="0.6"/><rect x="${(x - 2.6).toFixed(1)}" y="${(y + 1).toFixed(1)}" width="5.2" height="4.4" rx="1.2" fill="${['oklch(0.9 0.16 95)', 'oklch(0.66 0.22 20)', 'oklch(0.7 0.15 220)'][i % 3]}"/>`; }).join('')}
      <circle cx="50" cy="44" r="3" fill="${SIL}"/><path d="M-70 90H170V170H-70Z" fill="${SIL}"/>${dots([[16, 18], [84, 14], [88, 70]])}`],
    // A striped big top, its flag flying.
    ['Big top', 1, k => `${sky(k, 10, 0.3, 0.58, 0.88, 70)}
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.46 0.12 145)"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="${P([[50, 22], [18 + i * 8, 66], [26 + i * 8, 66]])}" fill="${i % 2 ? 'oklch(0.97 0.01 90)' : 'oklch(0.62 0.22 20)'}"/>`).join('')}
      <path d="M20 66H80V84H20Z" fill="oklch(0.62 0.22 20)"/>${Array.from({ length: 4 }, (_, i) => `<rect x="${22 + i * 15}" y="66" width="7" height="18" fill="oklch(0.97 0.01 90)"/>`).join('')}
      <path d="M43 84V72Q50 66 57 72V84Z" fill="${SIL}"/><path d="M50 22V10" stroke="${SIL}" stroke-width="1"/><path d="M50 10L60 13L50 16Z" fill="oklch(0.9 0.16 95)"/>
      <path d="M18 66Q20 70 26 66Q30 70 34 66Q38 70 42 66Q46 70 50 66Q54 70 58 66Q62 70 66 66Q70 70 74 66Q78 70 82 66" stroke="oklch(0.9 0.16 95)" stroke-width="1.6" fill="none"/>`],
  ],
};

// Tom's picks, kept (round2-picks.json).
const ROUND = {
  vistas: [
    ['Pier', 1, k => `${sky(k, 30, 0.42, 0.7, 0.93, 80)}${SUN(k, 50, 54, 8)}
      <rect x="-70" y="60" width="240" height="120" fill="${k.lin([[0, 'oklch(0.62 0.12 40)'], [0.5, 'oklch(0.3 0.08 285)']])}"/>
      <path d="M44 64h12M40 70h20M46 76h8" stroke="oklch(0.95 0.1 90 / 0.7)" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-70 82L50 60H58L-30 170H-70Z" fill="${SIL}"/>${[[-10, 80], [12, 74], [30, 68], [42, 64]].map(([x, y]) => `<rect x="${x}" y="${y}" width="${(4 - (x + 10) / 20).toFixed(1)}" height="${(14 - (x + 10) / 6).toFixed(1)}" fill="${SIL}"/>`).join('')}
      <path d="M56 60V52M54 52H58" stroke="${SIL}" stroke-width="1"/>${glow(k, 56, 51, 3, 'oklch(0.95 0.14 90)', 0.9)}`],
    ['Island', -1, k => `${sky(k, 210, 0.5, 0.74, 0.94, 180)}${SUN(k, 74, 26, 6)}
      <rect x="-70" y="66" width="240" height="120" fill="oklch(0.62 0.1 200)"/>
      <path d="M24 68Q50 56 76 68Z" fill="oklch(0.86 0.08 85)"/>
      <path d="M50 64Q48 46 54 34" stroke="oklch(0.45 0.06 60)" stroke-width="2.4" fill="none"/>
      ${[-40, -10, 20, 160, 200].map(a => `<path d="M54 34q${(14 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(14 * Math.sin(a * Math.PI / 180) - 4).toFixed(1)} ${(22 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(22 * Math.sin(a * Math.PI / 180) + 6).toFixed(1)}" stroke="oklch(0.55 0.15 145)" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}
      <path d="M20 72h16M60 74h20" stroke="oklch(1 0 0 / 0.6)" stroke-width="1" stroke-linecap="round"/>`],
  ],
  eastvan: [
    ['Guideway', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.38 0.13 290)'], [0.55, 'oklch(0.7 0.16 20)'], [1, 'oklch(0.9 0.13 85)']])}"/>
      <path d="M-70 64L-14 40L10 50L38 28L60 44L84 32L170 58V80H-70Z" fill="oklch(0.44 0.09 280)"/>
      <path d="M38 28L44.6 33.4L41 32.6L38.4 35L35 32.4ZM84 32L89 35.4L86 35L83.4 36.6L80.6 34.4ZM-14 40L-9 43.6L-12 43L-15 45L-18 42.6Z" fill="oklch(0.97 0.02 250)"/>
      <path d="M-70 76H170V170H-70Z" fill="${SIL}"/>
      <g fill="${SIL}"><rect x="-70" y="60" width="240" height="4.4"/><rect x="8" y="64" width="5" height="20"/><rect x="48" y="64" width="5" height="20"/><rect x="88" y="64" width="5" height="20"/></g>
      <path d="M22 59.6V52Q22 47 28 47H72Q79 47 80 53L81 59.6Z" fill="oklch(0.93 0.015 220)"/>
      <rect x="22" y="56" width="59" height="2" fill="oklch(0.55 0.16 255)"/>
      <g fill="oklch(0.92 0.15 92)">${[26, 34, 42, 50, 58, 66].map(x => `<rect x="${x}" y="49.6" width="5.6" height="4" rx="0.6"/>`).join('')}<path d="M74 49.6H77.6Q79 50 79.2 53.6H74Z"/></g>
      ${glow(k, 50, 52, 16, 'oklch(0.92 0.15 92)', 0.25)}`],
    ['Specials', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.4 0.12 290)'], [0.55, 'oklch(0.72 0.15 30)'], [1, 'oklch(0.92 0.12 85)']])}"/>
      ${[[-6, 'oklch(0.62 0.1 160)'], [30, 'oklch(0.86 0.06 90)'], [66, 'oklch(0.6 0.13 30)']].map(([x, c]) => `<path d="M${x} 80V48L${x + 18} 36L${x + 36} 48V80Z" fill="${c}"/><rect x="${x + 6}" y="52" width="9" height="8" fill="oklch(0.92 0.14 92)"/><rect x="${x + 21}" y="52" width="9" height="8" fill="oklch(0.92 0.14 92)"/><rect x="${x + 4}" y="64" width="28" height="3" fill="${SIL}"/>`).join('')}
      <path d="M-70 80H170V170H-70Z" fill="oklch(0.42 0.1 150)"/><path d="M-70 28Q50 40 170 24" stroke="${SIL}" stroke-width="0.8" fill="none"/>`],
  ],
  belgian: [
    ['Mussels', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.34 0.1 265)'], [0.6, 'oklch(0.62 0.14 40)'], [1, 'oklch(0.9 0.12 82)']])}"/>
      <path d="M38 40Q32 30 40 22T40 4M52 38Q46 26 54 18T52 0M64 40Q60 32 66 26" stroke="oklch(1 0 0 / 0.45)" stroke-width="2.4" fill="none" stroke-linecap="round" filter="${k.blur}"/>
      ${[[34, 48, -30], [42, 46, 10], [50, 47, -50], [58, 45, 30], [66, 48, -10]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="6" ry="3.4" fill="oklch(0.28 0.07 262)"/><ellipse cx="${x}" cy="${y}" rx="4.4" ry="1.6" fill="oklch(0.78 0.13 60)"/></g>`).join('')}
      <path d="M26 50H74L70 78Q68 84 60 84H40Q32 84 30 78Z" fill="${SIL}"/><rect x="24" y="48.6" width="52" height="4" rx="2" fill="oklch(0.3 0.04 270)"/>
      <path d="M26 56H20M74 56H80" stroke="${SIL}" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="rotate(24 76 40)"><ellipse cx="76" cy="40" rx="22" ry="4.6" fill="oklch(0.3 0.04 270)"/><rect x="72" y="32" width="8" height="4" rx="2" fill="${SIL}"/></g>
      ${hl('M33 58Q34 70 38 78', 1.4, 0.25)}`],
  ],
  poke: [
    ['Press', 1, k => `${sky(k, 28, 0.3, 0.58, 0.88, 70)}
      <g fill="none" stroke="oklch(1 0 0 / 0.35)" stroke-width="1.2"><ellipse cx="50" cy="62" rx="32" ry="10"/><ellipse cx="50" cy="62" rx="42" ry="13.4" stroke-opacity="0.5"/></g>
      <path d="M26 62Q26 48 50 48Q74 48 74 62Q62 68 50 68Q38 68 26 62Z" fill="oklch(0.62 0.22 28)"/>
      <path d="M34 60Q38 56 44 58Q50 62 56 58Q62 56 66 60" fill="none" stroke="oklch(0.45 0.18 26)" stroke-width="1.6"/>
      ${hl('M30 58Q32 52 40 51', 2)}
      <path d="M42 -70H58V48Q58 58 50 58Q42 58 42 48Z" fill="oklch(0.8 0.07 50)"/><path d="M45 50Q45 55 50 55Q55 55 55 50V45H45Z" fill="oklch(0.9 0.05 20)"/>
      ${hl('M44.6 10V40', 1.6, 0.4)}`],
    ['Spring', 1, k => `${sky(k, 35, 0.32, 0.6, 0.9, 85)}
      <path d="M50 66${Array.from({ length: 7 }, (_, i) => `L${i % 2 ? 42 : 58} ${62 - i * 4.6}`).join('')}L50 32" stroke="oklch(0.85 0.02 260)" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
      <circle cx="50" cy="26" r="11" fill="oklch(0.95 0.03 80)"/><circle cx="45.6" cy="24" r="1.7" fill="${SIL}"/><circle cx="54.4" cy="24" r="1.7" fill="${SIL}"/><path d="M44 29Q50 34 56 29" stroke="${SIL}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M40 20L44 8L50 16L56 8L60 20Z" fill="oklch(0.92 0.16 95)"/>
      <path d="${P([[28, 66], [50, 60], [72, 66], [50, 72]])}" fill="oklch(0.3 0.06 260)"/><path d="${P([[28, 66], [50, 72], [50, 94], [28, 86]])}" fill="oklch(0.62 0.22 28)"/><path d="${P([[50, 72], [72, 66], [72, 86], [50, 94]])}" fill="oklch(0.48 0.19 26)"/>
      <path d="M28 66L14 58M72 66L86 58" stroke="oklch(0.92 0.16 95)" stroke-width="2.4" stroke-linecap="round"/>`],
  ],
  light: [
    ['Bulb', -1, k => `${sky(k, 230, 0.18, 0.34, 0.6, 200)}
      ${glow(k, 50, 40, 26, 'oklch(0.96 0.13 95)', 0.45)}
      <path d="M50 18C63 18 71 27 71 38C71 47 65 51 62.6 58V64H37.4V58C35 51 29 47 29 38C29 27 37 18 50 18Z" fill="oklch(0.97 0.08 95 / 0.35)" stroke="oklch(0.99 0.03 95)" stroke-width="1.4"/>
      <path d="M44 58V44L41 38M56 58V44L59 38" stroke="oklch(0.7 0.02 260)" stroke-width="0.8" fill="none"/>
      <path d="M41 38L44 34L47 38L50 34L53 38L56 34L59 38" stroke="oklch(0.99 0.12 90)" stroke-width="1.8" fill="none" stroke-linejoin="round" filter="${k.blur}"/><path d="M41 38L44 34L47 38L50 34L53 38L56 34L59 38" stroke="oklch(1 0.05 95)" stroke-width="0.9" fill="none" stroke-linejoin="round"/>
      ${hl('M34 34Q35 25 43 22', 2)}
      <rect x="37.6" y="64" width="24.8" height="12" rx="1.6" fill="oklch(0.72 0.02 250)"/><path d="M37.6 68H62.4M37.6 72H62.4" stroke="oklch(0.5 0.02 250)" stroke-width="1"/><path d="M44 76H56L53 81H47Z" fill="oklch(0.3 0.03 260)"/>`],
    ['Lens', 1, k => `${sky(k, 215, 0.3, 0.55, 0.85, 190)}
      <g stroke="oklch(0.99 0.08 95 / 0.55)" stroke-width="1.2">${[34, 42, 50, 58, 66].map(x => `<path d="M${x} -70V30"/>`).join('')}</g>
      <path d="M32 42L50 78L68 42Z" fill="oklch(0.98 0.1 95 / 0.3)"/>
      <path d="${P([[-70, 82], [170, 72], [170, 170], [-70, 170]])}" fill="oklch(0.9 0.03 80)"/>
      ${glow(k, 50, 78, 8, 'oklch(1 0.1 95)', 0.9)}<circle cx="50" cy="78" r="2" fill="white"/>
      <path d="M66 52L84 74" stroke="oklch(0.36 0.06 50)" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="50" cy="38" rx="20" ry="20" fill="oklch(0.9 0.06 210 / 0.35)" stroke="oklch(0.25 0.04 260)" stroke-width="3"/>
      ${hl('M37 30Q40 23 47 21', 2.2)}`],
    ['Rainbow', -1, k => `${sky(k, 220, 0.4, 0.6, 0.85, 200)}
      ${['oklch(0.66 0.22 28)', 'oklch(0.78 0.17 60)', 'oklch(0.9 0.17 98)', 'oklch(0.76 0.18 148)', 'oklch(0.66 0.15 245)', 'oklch(0.6 0.2 300)'].map((c, i) => `<path d="M${14 + i * 3.4} 74A${36 - i * 3.4} ${36 - i * 3.4} 0 0 1 ${86 - i * 3.4} 74" stroke="${c}" stroke-width="3.6" fill="none"/>`).join('')}
      <g fill="oklch(0.97 0.01 250)"><circle cx="20" cy="76" r="8"/><circle cx="30" cy="78" r="7"/><circle cx="80" cy="76" r="8"/><circle cx="70" cy="79" r="6"/></g>
      <g stroke="oklch(1 0 0 / 0.35)" stroke-width="0.7">${Array.from({ length: 10 }, (_, i) => `<path d="M${20 + i * 7} ${10 + (i * 13) % 20}l-2 6"/>`).join('')}</g>`],
  ],
  goo: [
    ['Drip', 1, k => `${sky(k, 150, 0.22, 0.4, 0.66, 130)}
      <path d="M-70 22H40Q54 22 54 34V40H44V34Q44 32 40 32H-70Z" fill="oklch(0.8 0.02 250)"/><rect x="42" y="38" width="14" height="3" rx="1" fill="oklch(0.62 0.02 250)"/>
      <rect x="14" y="10" width="8" height="12" fill="oklch(0.62 0.02 250)"/><rect x="6" y="6" width="24" height="5" rx="2.4" fill="oklch(0.86 0.02 250)"/>
      <path d="M49 41Q49 45 47.6 46Q49 47 50.4 46Q49 45 49 41Z" fill="oklch(0.86 0.21 130)"/>
      <path d="M49 52C49 52 41 62 41 67A8 8 0 0 0 57 67C57 62 49 52 49 52Z" fill="oklch(0.86 0.21 130)"/>${hl('M45 64Q45 61 47 59', 1.6)}
      <ellipse cx="49" cy="88" rx="22" ry="4" fill="oklch(0.7 0.2 135)"/><ellipse cx="49" cy="88" rx="30" ry="6" fill="none" stroke="oklch(0.86 0.21 130 / 0.5)" stroke-width="1"/>`],
  ],
  science: [
    ['Flask', -1, k => `${sky(k, 262, 0.24, 0.46, 0.76, 220)}
      ${glow(k, 50, 66, 24, 'oklch(0.85 0.15 190)', 0.45)}
      <path d="M44 34Q38 24 44 16T42 -2M56 34Q62 22 56 14" stroke="oklch(1 0 0 / 0.4)" stroke-width="2.2" fill="none" stroke-linecap="round" filter="${k.blur}"/>
      <path d="M36 58L28 74Q26 80 32 80H68Q74 80 72 74L64 58Z" fill="oklch(0.78 0.15 190)"/>
      ${[[44, 70, 2], [54, 66, 1.6], [50, 61, 1.2], [58, 74, 1.4], [40, 76, 1.2], [48, 52, 1], [52, 46, 0.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.97 0.05 190)"/>`).join('')}
      <path d="M44 20H56V40L72 74Q74 80 68 80H32Q26 80 28 74L44 40Z" fill="oklch(0.95 0.02 220 / 0.18)" stroke="oklch(0.98 0.01 220)" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="42" y="17" width="16" height="4" rx="1.6" fill="oklch(0.98 0.01 220)"/>${hl('M41 46L33 64', 1.8, 0.7)}`],
  ],
  maths: [
    ['Dice', 1, k => {
      const die = (cx, cy, s, a) => {
        const t = [[cx, cy - s], [cx + 0.87 * s, cy - s / 2], [cx, cy], [cx - 0.87 * s, cy - s / 2]];
        const l = [[cx - 0.87 * s, cy - s / 2], [cx, cy], [cx, cy + s], [cx - 0.87 * s, cy + s / 2]];
        const r = [[cx, cy], [cx + 0.87 * s, cy - s / 2], [cx + 0.87 * s, cy + s / 2], [cx, cy + s]];
        const pip = (x, y) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(s * 0.11).toFixed(2)}" ry="${(s * 0.08).toFixed(2)}" fill="oklch(0.3 0.06 340)"/>`;
        const lc = [cx - 0.435 * s, cy + 0.25 * s], rc = [cx + 0.435 * s, cy + 0.25 * s];
        return `<g transform="rotate(${a} ${cx} ${cy})"><path d="${P(t)}" fill="oklch(0.99 0.005 340)"/><path d="${P(l)}" fill="oklch(0.88 0.03 340)"/><path d="${P(r)}" fill="oklch(0.78 0.05 340)"/>
          ${pip(cx, cy - s / 2)}${[-0.25, 0.25].map(f => pip(lc[0] + f * 0.87 * s * 0.6, lc[1] + f * 1.5 * s * 0.6)).join('')}${[-0.28, 0, 0.28].map(f => pip(rc[0] + f * 0.87 * s, rc[1] - f * 1.5 * s * 0.55)).join('')}</g>`;
      };
      return `${sky(k, 340, 0.28, 0.54, 0.84, 20)}${die(36, 50, 15, -12)}${die(66, 38, 11, 18)}
        <path d="M18 74Q36 84 56 78M60 58Q74 62 82 54" stroke="oklch(1 0 0 / 0.4)" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-dasharray="2 3"/>`;
    }],
    ['Shell', 1, k => {
      return `${sky(k, 345, 0.28, 0.54, 0.84, 20)}
        <path d="M50 50 ${(() => { const p = []; for (let t = 0; t < 4 * Math.PI; t += 0.1) { const r = 1.4 * Math.exp(0.306 * t); p.push(`L${(50 + r * Math.cos(-t)).toFixed(1)} ${(50 + r * Math.sin(-t)).toFixed(1)}`); } return p.join(''); })()}" fill="none" stroke="oklch(0.97 0.04 60)" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M50 50 ${(() => { const p = []; for (let t = 0; t < 4 * Math.PI; t += 0.1) { const r = 1.4 * Math.exp(0.306 * t); p.push(`L${(50 + r * Math.cos(-t)).toFixed(1)} ${(50 + r * Math.sin(-t)).toFixed(1)}`); } return p.join(''); })()}Z" fill="oklch(0.86 0.08 60 / 0.35)"/>
        ${[0.5, 1.5, 2.5, 3.5].map(f => { const t = f * Math.PI, r = 1.4 * Math.exp(0.306 * t); return `<path d="M50 50L${(50 + r * Math.cos(-t)).toFixed(1)} ${(50 + r * Math.sin(-t)).toFixed(1)}" stroke="oklch(0.97 0.04 60 / 0.6)" stroke-width="0.8"/>`; }).join('')}`;
    }],
    ['Solid', -1, k => {
      const V = [[50, 18], [76, 34], [76, 66], [50, 82], [24, 66], [24, 34]], C = [50, 50];
      return `${sky(k, 345, 0.26, 0.5, 0.8, 20)}${V.map((v, i) => `<path d="${P([C, v, V[(i + 1) % 6]])}" fill="oklch(${0.6 + 0.06 * ((i + 4) % 6)} 0.16 ${340 + i * 6})" stroke="oklch(0.98 0.02 340)" stroke-width="0.8" stroke-linejoin="round"/>`).join('')}
        ${hl('M30 36L48 24', 1.4, 0.7)}`;
    }],
  ],
  dark: [
    ['Lamp', -1, k => `${sky(k, 290, 0.14, 0.26, 0.44, 300)}${STARS}
      <path d="M36 32L14 90H86L64 32Z" fill="oklch(0.95 0.12 85 / 0.18)"/>
      <rect x="-70" y="84" width="240" height="90" fill="oklch(0.22 0.05 290)"/>
      <ellipse cx="50" cy="90" rx="34" ry="5" fill="oklch(0.95 0.12 85 / 0.4)" filter="${k.blur}"/>
      <path d="M47.6 170V30H52.4V170Z" fill="${SIL}"/><path d="M38 30H62L58 24H42Z" fill="${SIL}"/>
      ${glow(k, 50, 32, 12, 'oklch(0.95 0.13 85)', 0.6)}<path d="M40 30H60L57 34H43Z" fill="oklch(0.97 0.12 90)"/>
      <path d="M50 24V18M48 18H52" stroke="${SIL}" stroke-width="1.4"/>`],
    ['Moonpath', 1, k => `${sky(k, 285, 0.12, 0.24, 0.42, 270)}${STARS}${MOON(k, 50, 34, 10)}
      <rect x="-70" y="60" width="240" height="120" fill="oklch(0.18 0.06 280)"/>
      ${[[62, 6], [66, 10], [70, 8], [75, 14], [80, 11], [86, 18]].map(([y, w]) => `<path d="M${50 - w} ${y}h${w * 2}" stroke="oklch(0.95 0.05 95 / 0.8)" stroke-width="1.4" stroke-linecap="round"/>`).join('')}`],
    ['Midnight', 1, k => `${sky(k, 290, 0.12, 0.24, 0.42, 290)}${STARS}
      <path d="M36 170V40H64V170Z" fill="${SIL}"/><path d="M34 40L50 22L66 40Z" fill="${SIL}"/>
      ${glow(k, 50, 54, 14, 'oklch(0.92 0.12 85)', 0.4)}<circle cx="50" cy="54" r="10" fill="oklch(0.94 0.1 88)"/><path d="M50 54V45.6M50 54V45" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(50 + 8 * Math.sin(a)).toFixed(1)}" cy="${(54 - 8 * Math.cos(a)).toFixed(1)}" r="0.6" fill="${SIL}"/>`; }).join('')}`],
    ['Bat', -1, k => `${sky(k, 295, 0.12, 0.24, 0.42, 310)}${MOON(k, 50, 46, 20)}
      <path d="M50 44Q46 40 40 42Q34 38 28 40Q20 36 14 40Q22 44 22 50Q28 46 34 50Q40 46 46 50L50 52L54 50Q60 46 66 50Q72 46 78 50Q78 44 86 40Q80 36 72 40Q66 38 60 42Q54 40 50 44Z" fill="${SIL}"/>
      <path d="M47 42L48 38L50 41L52 38L53 42Z" fill="${SIL}"/>${dots([[20, 20], [80, 22], [84, 70], [16, 72]])}`],
  ],
  wild: [
    ['Toadstool', 1, k => `${sky(k, 150, 0.28, 0.5, 0.8, 100)}
      ${glow(k, 50, 70, 26, 'oklch(0.95 0.12 100)', 0.25)}
      <path d="M-70 80Q0 70 50 76T170 74V170H-70Z" fill="oklch(0.42 0.12 140)"/>
      <path d="M46 78V52Q46 48 50 48Q54 48 54 52V78Z" fill="oklch(0.95 0.02 90)"/><path d="M45 60Q50 64 55 60" stroke="oklch(0.86 0.03 90)" stroke-width="1.4" fill="none"/>
      <path d="M26 52Q26 26 50 26Q74 26 74 52Q50 56 26 52Z" fill="oklch(0.6 0.22 28)"/>
      ${dots([[40, 36, 2.6], [52, 32, 2], [62, 40, 2.4], [34, 46, 1.8], [50, 44, 1.6], [68, 48, 1.4]], 0.95)}
      <path d="M68 80V68Q68 66 70 66Q72 66 72 68V80Z" fill="oklch(0.95 0.02 90)"/><path d="M62 68Q62 58 70 58Q78 58 78 68Q70 70 62 68Z" fill="oklch(0.66 0.2 35)"/>
      ${hl('M32 44Q33 32 44 29', 1.6, 0.5)}`],
    ['Fern', -1, k => {
      const pts = [];
      for (let t = 0; t <= 14; t += 0.25) { const r = 2.4 * Math.exp(0.16 * t); pts.push([48 + r * Math.cos(t - 1), 36 + r * Math.sin(t - 1)]); }
      const curl = 'M' + pts.reverse().map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');
      return `${sky(k, 160, 0.3, 0.52, 0.82, 110)}
        <path d="M-70 86Q20 78 60 84T170 80V170H-70Z" fill="oklch(0.38 0.1 150)"/>
        <path d="${curl}" stroke="oklch(0.72 0.18 135)" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}Q66 70 58 90" stroke="oklch(0.66 0.17 135)" stroke-width="3.6" fill="none"/>
        ${[[70, 50], [66, 62], [62, 74]].map(([x, y]) => `<path d="M${x} ${y}q-8 -2 -12 4M${x} ${y}q6 -6 12 -4" stroke="oklch(0.78 0.18 130)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}`;
    }],
    ['Pines', -1, k => `${sky(k, 120, 0.5, 0.74, 0.92, 90)}
      ${[[20, 60, 0.42], [80, 58, 0.42], [34, 72, 0.32], [66, 70, 0.32], [50, 80, 0.24]].map(([x, b, l]) => `<path d="M${x} ${b - 46}L${x + 14} ${b}H${x - 14}Z" fill="oklch(${l} 0.08 160)"/><rect x="${x - 1.4}" y="${b}" width="2.8" height="6" fill="${SIL}"/>`).join('')}
      <path d="M-70 86H170V170H-70Z" fill="oklch(0.3 0.06 150)"/>`],
  ],
  odd: [
    ['Door', -1, k => `${sky(k, 300, 0.18, 0.4, 0.7, 340)}${STARS}
      <path d="M-70 74H170V170H-70Z" fill="oklch(0.3 0.08 310)"/>
      <path d="M42 74L20 170H80L58 74Z" fill="oklch(0.96 0.12 90 / 0.35)"/>
      ${glow(k, 50, 54, 18, 'oklch(0.96 0.12 90)', 0.5)}
      <rect x="38" y="30" width="24" height="44" fill="${SIL}"/><rect x="41" y="33" width="18" height="41" fill="oklch(0.97 0.1 92)"/>
      <path d="M59 33L68 29V78L59 74Z" fill="oklch(0.5 0.13 330)"/><circle cx="66" cy="54" r="1.1" fill="oklch(0.9 0.14 92)"/>`],
    ['Floating isle', 1, k => `${sky(k, 320, 0.3, 0.56, 0.86, 350)}
      <path d="M26 50H74L62 66L54 82L48 70L40 74Z" fill="oklch(0.44 0.08 40)"/><path d="M26 50Q50 44 74 50Q50 54 26 50Z" fill="oklch(0.6 0.15 145)"/>
      <path d="M52 50V36" stroke="oklch(0.4 0.06 50)" stroke-width="2"/><circle cx="52" cy="30" r="9" fill="oklch(0.6 0.16 145)"/><rect x="36" y="42" width="8" height="8" fill="oklch(0.9 0.04 90)"/><path d="M35 42L40 37L45 42Z" fill="oklch(0.58 0.2 27)"/>
      ${dots([[20, 24], [80, 20], [84, 70], [18, 76]])}`],
    ['Eye', -1, k => `${sky(k, 315, 0.24, 0.5, 0.82, 340)}
      <path d="M14 50Q50 18 86 50Q50 82 14 50Z" fill="oklch(0.98 0.005 90)"/><circle cx="50" cy="50" r="15" fill="oklch(0.6 0.15 200)"/><circle cx="50" cy="50" r="7" fill="${SIL}"/><circle cx="45" cy="45" r="3" fill="white"/>
      <path d="M14 50Q50 18 86 50" stroke="${SIL}" stroke-width="2" fill="none"/>${[20, 32, 50, 68, 80].map((x, i) => `<path d="M${x} ${[44, 34, 30, 34, 44][i]}l${(x - 50) * 0.1} -6" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}`],
  ],
  workshop: [
    ['Gears', -1, k => `${sky(k, 55, 0.26, 0.5, 0.82, 80)}
      <path d="${gear(40, 54, 22, 18, 14, 0.12)}" fill="oklch(0.78 0.08 70)"/><circle cx="40" cy="54" r="12" fill="oklch(0.66 0.08 65)"/><circle cx="40" cy="54" r="4" fill="${SIL}"/>
      <path d="${gear(68.6, 30, 14, 10.6, 9, 0.2)}" fill="oklch(0.56 0.04 260)"/><circle cx="68.6" cy="30" r="5.6" fill="oklch(0.44 0.03 260)"/><circle cx="68.6" cy="30" r="2.2" fill="${SIL}"/>
      ${hl('M25 46Q28 38 36 35', 2, 0.55)}${hl('M59 26Q61 21 66 20', 1.4, 0.5)}`],
  ],
  throw: [
    ['Disc', 1, k => `${sky(k, 225, 0.44, 0.68, 0.92, 170)}
      <path d="M-70 80Q-60 58 -46 72Q-36 50 -20 70Q-10 54 4 76Q14 60 26 80Q40 64 52 82Q66 62 80 80Q92 58 108 76Q120 60 134 78Q150 62 170 80V170H-70Z" fill="oklch(0.36 0.1 160)"/>
      <path d="M8 58Q20 52 30 50M12 64Q22 60 32 57" stroke="oklch(1 0 0 / 0.6)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <g transform="rotate(-14 54 44)"><ellipse cx="54" cy="47" rx="20" ry="6" fill="oklch(0.5 0.2 25)"/><ellipse cx="54" cy="44" rx="20" ry="6" fill="oklch(0.66 0.22 28)"/><ellipse cx="54" cy="43.4" rx="13" ry="3.6" fill="none" stroke="oklch(0.78 0.16 40)" stroke-width="1"/>${hl('M40 42Q46 39 54 38.6', 1.4, 0.7)}</g>`],
  ],};

// The live pick stays first in each series; the kept shots follow it, then
// round 3's (marked new on the sheet).
export const NEW = {};
export const FRESH = {};
for (const [key, list] of Object.entries({ ...ROUND, ...PROPOSED })) {
  const more = ROUND3[key] || [];
  SHOTS[key] = [...(SHOTS[key] || []), ...list, ...more];
  NEW[key] = [...list, ...more].map(([m]) => m);
  FRESH[key] = more.map(([m]) => m);
}
// The archive, shown last on the sheet so Tom can pick from it again.
export const ARCHIVED = {};
for (const [key, list] of Object.entries(CUT)) {
  SHOTS[key] = [...(SHOTS[key] || []), ...list];
  ARCHIVED[key] = list.map(([m]) => m);
}
export { SHOTS, shotIcon };
