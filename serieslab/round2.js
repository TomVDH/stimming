// Round 2 of the series shots (stimming-hbp7): three new shots per series,
// on Dish's recipe: a sky in the series hue, one whole subject in the middle,
// one lit accent. Lab only: the shots join SHOTS on this page and nowhere else.
// Workshop and Throw & catch are proposed series; their colours live here.
import { SHOTS, shotIcon } from '../shared/series/shots.js';

export const DRAFT_SERIES = {
  workshop: { name: 'Workshop', color: 'oklch(0.76 0.12 55)' },
  throw: { name: 'Throw & catch', color: 'oklch(0.8 0.12 225)' },
};

const P = pts => 'M' + pts.map(p => p.map(n => +n.toFixed(2)).join(' ')).join('L') + 'Z';
const FIELD = 'x="-70" y="-70" width="240" height="240"';
const SIL = 'oklch(0.2 0.045 282)';
// A sky in one hue: dark at the top, light at the foot.
const sky = (k, h, top = 0.26, mid = 0.52, foot = 0.86, hf = h) => `<rect ${FIELD} fill="${k.lin([[0, `oklch(${top} 0.1 ${h})`], [0.6, `oklch(${mid} 0.13 ${h})`], [1, `oklch(${foot} 0.1 ${hf})`]])}"/>`;
const glow = (k, x, y, r, c, a = 0.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${a}" filter="${k.blur}"/>`;
const dots = (list, a = 0.85) => `<g fill="oklch(1 0 0 / ${a})">${list.map(([x, y, r = 0.7]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
const STARS = dots([[14, 18, 0.8], [30, 9, 0.6], [62, 8, 0.7], [88, 28, 0.6], [20, 44, 0.5], [84, 50, 0.6], [44, 16, 0.5], [8, 30, 0.6], [74, 14, 0.5]]);
const hl = (d, w = 1.6, a = 0.75) => `<path d="${d}" stroke="oklch(1 0 0 / ${a})" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
// A gear of n teeth, outer radius r, root radius q.
const gear = (cx, cy, r, q, n, rot = 0) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + i * 2 * Math.PI / n, s = Math.PI / n;
    for (const [rr, t] of [[q, -0.5], [r, -0.28], [r, 0.28], [q, 0.5]]) pts.push([cx + rr * Math.cos(a + t * s * 1.6), cy + rr * Math.sin(a + t * s * 1.6)]);
  }
  return P(pts);
};

const ROUND = {
  vistas: [
    // A lighthouse on its headland; the beam sweeps out over the sea.
    ['Lighthouse', -1, k => `${sky(k, 300, 0.24, 0.5, 0.86, 70)}
      <path d="M45 27L170 0L170 46Z" fill="oklch(0.97 0.1 95 / 0.22)" filter="${k.blur}"/><path d="M45 27L-70 12L-70 30Z" fill="oklch(0.97 0.1 95 / 0.1)"/>
      <rect x="-70" y="68" width="240" height="120" fill="${k.lin([[0, 'oklch(0.5 0.08 260)'], [0.4, 'oklch(0.24 0.06 270)']])}"/>
      <path d="M66 72h22M72 76h14M60 81h18M80 85h12" stroke="oklch(0.9 0.08 80 / 0.6)" stroke-width="1" stroke-linecap="round"/>
      <path d="M-70 170V70Q-10 60 22 62Q44 62 56 66Q62 70 64 78L66 170Z" fill="${SIL}"/>
      <path d="${P([[39.6, 63], [50.4, 63], [48.8, 32], [41.2, 32]])}" fill="oklch(0.95 0.015 90)"/>
      <path d="${P([[40.6, 44], [49.4, 44], [49.7, 50], [40.3, 50]])}${P([[39.9, 56], [50.1, 56], [50.3, 62], [39.7, 62]])}" fill="oklch(0.58 0.2 27)"/>
      ${glow(k, 45, 27, 11, 'oklch(0.97 0.12 95)', 0.55)}
      <rect x="38.6" y="30.4" width="12.8" height="2.6" rx="0.6" fill="${SIL}"/><rect x="41.4" y="23.4" width="7.2" height="7" fill="oklch(0.97 0.12 95)"/>
      <path d="M41.4 23.4V30.4M45 23.4V30.4M48.6 23.4V30.4" stroke="${SIL}" stroke-width="0.7"/><path d="M40 23.6L45 17.6L50 23.6Z" fill="${SIL}"/><path d="M45 17.6V14.6" stroke="${SIL}" stroke-width="0.8"/>`],
    // A bridge tower stands out of the fog; its cables fall to both corners.
    ['Bridge', 1, k => `${sky(k, 40, 0.42, 0.72, 0.94, 85)}
      ${glow(k, 76, 30, 16, 'oklch(0.98 0.08 90)', 0.5)}<circle cx="76" cy="30" r="7" fill="oklch(0.99 0.05 95)"/>
      <path d="M-70 70L-20 56L10 64L36 52L70 62L104 50L170 64V90H-70Z" fill="oklch(0.6 0.06 300)"/>
      <path d="M38 20Q20 60 -70 66M62 20Q80 60 170 66" stroke="${SIL}" stroke-width="1.3" fill="none"/>
      ${[-40, -20, 0, 20, 30].map(x => `<path d="M${x} ${(66 - (x + 70) * 0.36).toFixed(1)}V66" stroke="${SIL}" stroke-width="0.5"/>`).join('')}
      ${[70, 80, 100, 120, 140].map(x => `<path d="M${x} ${(66 - (170 - x) * 0.36).toFixed(1)}V66" stroke="${SIL}" stroke-width="0.5"/>`).join('')}
      <path d="${P([[35.6, 170], [41.4, 170], [39.8, 18], [37.2, 18]])}${P([[58.6, 170], [64.4, 170], [62.8, 18], [60.2, 18]])}" fill="${SIL}"/>
      <path d="M37 30H63V33H37ZM37 48H63V51H37Z" fill="${SIL}"/><path d="M-70 66H170V69H-70Z" fill="${SIL}"/>
      <g filter="${k.blur}"><path d="M-70 74Q0 66 40 74T170 70V170H-70Z" fill="oklch(0.95 0.03 60 / 0.85)"/><ellipse cx="20" cy="70" rx="40" ry="6" fill="oklch(0.97 0.02 60 / 0.7)"/><ellipse cx="90" cy="72" rx="36" ry="5" fill="oklch(0.97 0.02 60 / 0.7)"/></g>
      <circle cx="38.5" cy="17" r="1.4" fill="oklch(0.66 0.23 27)"/><circle cx="61.5" cy="17" r="1.4" fill="oklch(0.66 0.23 27)"/>`, { zoom: 0.9 }],
    // A balloon over hills behind hills, low sun.
    ['Balloon', -1, k => `${sky(k, 230, 0.5, 0.72, 0.93, 80)}
      ${glow(k, 22, 66, 16, 'oklch(0.98 0.08 90)', 0.5)}
      ${['M-70 66Q10 56 40 64T100 60T170 66V170H-70Z', 'M-70 74Q0 66 34 72T86 68T170 76V170H-70Z', 'M-70 84Q20 76 50 82T110 78T170 84V170H-70Z'].map((d, i) => `<path d="${d}" fill="oklch(${0.62 - i * 0.14} ${0.08 + i * 0.02} ${200 - i * 40})"/>`).join('')}
      <path d="M50 16C67 16 73 29 71 39C69 49 59 55 56 60H44C41 55 31 49 29 39C27 29 33 16 50 16Z" fill="oklch(0.66 0.21 28)"/>
      <path d="M50 16C57 16 60 32 57.6 46L55 60H45L42.4 46C40 32 43 16 50 16Z" fill="oklch(0.92 0.16 95)"/>
      <path d="M50 16C52.6 16 53.4 34 52.4 46L51.4 60H48.6L47.6 46C46.6 34 47.4 16 50 16Z" fill="oklch(0.58 0.15 245)"/>
      ${hl('M34 32C35 26 39 21 44 19.6', 2.2, 0.6)}
      <path d="M44.4 60L46.4 66M55.6 60L53.6 66" stroke="${SIL}" stroke-width="0.7"/><rect x="45.6" y="65.6" width="8.8" height="6.4" rx="1" fill="oklch(0.46 0.08 55)"/>`],
  ],
  eastvan: [
    // The train on its guideway, the North Shore behind, dusk.
    ['Guideway', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.38 0.13 290)'], [0.55, 'oklch(0.7 0.16 20)'], [1, 'oklch(0.9 0.13 85)']])}"/>
      <path d="M-70 64L-14 40L10 50L38 28L60 44L84 32L170 58V80H-70Z" fill="oklch(0.44 0.09 280)"/>
      <path d="M38 28L44.6 33.4L41 32.6L38.4 35L35 32.4ZM84 32L89 35.4L86 35L83.4 36.6L80.6 34.4ZM-14 40L-9 43.6L-12 43L-15 45L-18 42.6Z" fill="oklch(0.97 0.02 250)"/>
      <path d="M-70 76H170V170H-70Z" fill="${SIL}"/>
      <g fill="${SIL}"><rect x="-70" y="60" width="240" height="4.4"/><rect x="8" y="64" width="5" height="20"/><rect x="48" y="64" width="5" height="20"/><rect x="88" y="64" width="5" height="20"/></g>
      <path d="M22 59.6V52Q22 47 28 47H72Q79 47 80 53L81 59.6Z" fill="oklch(0.93 0.015 220)"/>
      <rect x="22" y="56" width="59" height="2" fill="oklch(0.55 0.16 255)"/>
      <g fill="oklch(0.92 0.15 92)">${[26, 34, 42, 50, 58, 66].map(x => `<rect x="${x}" y="49.6" width="5.6" height="4" rx="0.6"/>`).join('')}<path d="M74 49.6H77.6Q79 50 79.2 53.6H74Z"/></g>
      ${glow(k, 50, 52, 16, 'oklch(0.92 0.15 92)', 0.25)}`],
    // A floatplane rests on the inlet; the mountains stand behind it.
    ['Floatplane', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.48 0.11 250)'], [0.6, 'oklch(0.78 0.09 190)'], [1, 'oklch(0.93 0.09 120)']])}"/>
      <path d="M-70 62L-20 38L4 48L30 30L56 46L80 34L170 58V64H-70Z" fill="oklch(0.5 0.08 230)"/>
      <path d="M-70 62L-30 54L0 60L40 52L80 60L120 52L170 60V66H-70Z" fill="oklch(0.34 0.08 180)"/>
      <rect x="-70" y="64" width="240" height="120" fill="${k.lin([[0, 'oklch(0.62 0.09 205)'], [0.5, 'oklch(0.36 0.07 230)']])}"/>
      <g fill="oklch(0.96 0.015 90)"><path d="M25 50Q28 45 42 45H64Q73 45 76 49.6Q73 54 64 54H33Q27 54 25 50Z"/><path d="M25 50L20 37.6H26.6L34 47Z"/></g>
      <rect x="20" y="41" width="9" height="1.8" rx="0.9" fill="oklch(0.58 0.2 27)"/><rect x="38" y="41.4" width="40" height="2.6" rx="1.3" fill="oklch(0.58 0.2 27)"/>
      <path d="M62 46.4H70L72.6 49.4H62Z" fill="oklch(0.4 0.06 240)"/>
      <path d="M77 44V55M77 49.6H79" stroke="${SIL}" stroke-width="0.9"/>
      <path d="M40 54L37 60M60 54L63 60M46 44L42 54M70 44L66 54" stroke="${SIL}" stroke-width="0.8"/>
      <path d="M28 60H70Q74 60 74 62.4H32Q28 62.4 28 60Z" fill="oklch(0.88 0.02 90)"/>
      <path d="M30 66H72M36 70H64M44 74H58" stroke="oklch(0.95 0.02 90 / 0.45)" stroke-width="1.4" stroke-linecap="round"/>`],
    // A hoop over the garage door at the end of the lane; the ball is up.
    ['Hoop', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.36 0.13 300)'], [0.55, 'oklch(0.66 0.17 350)'], [1, 'oklch(0.9 0.12 70)']])}"/>
      <path d="M-70 40L-10 40L-6 36L104 36L110 40L170 40V170H-70Z" fill="oklch(0.42 0.06 40)"/>
      <path d="M-70 36H170" stroke="${SIL}" stroke-width="2"/>
      <rect x="18" y="58" width="64" height="40" fill="oklch(0.86 0.04 85)"/><path d="M18 66H82M18 74H82M18 82H82M18 90H82" stroke="oklch(0.7 0.04 80)" stroke-width="0.8"/>
      <rect x="-70" y="98" width="240" height="80" fill="oklch(0.34 0.02 270)"/>
      <rect x="34" y="18" width="32" height="22" rx="1.4" fill="oklch(0.97 0.01 90)" stroke="${SIL}" stroke-width="1"/><rect x="43" y="27" width="14" height="10" fill="none" stroke="oklch(0.58 0.2 27)" stroke-width="1.2"/>
      <path d="M50 40V44" stroke="${SIL}" stroke-width="1.6"/>
      <path d="M41.6 46L44 56H56L58.4 46" stroke="oklch(0.98 0 0 / 0.85)" stroke-width="0.6" fill="none"/><path d="M44 46L47.4 56M48 46L50 56M52 46L52.6 56M56 46L52.6 56" stroke="oklch(0.98 0 0 / 0.6)" stroke-width="0.5"/>
      <ellipse cx="50" cy="45.6" rx="8.6" ry="1.8" fill="none" stroke="oklch(0.66 0.19 40)" stroke-width="1.4"/>
      <circle cx="70" cy="12" r="6.6" fill="oklch(0.66 0.18 45)"/><path d="M63.6 12H76.4M70 5.4V18.6M65 7.6Q70 12 65 16.4M75 7.6Q70 12 75 16.4" stroke="${SIL}" stroke-width="0.6" fill="none"/>
      ${glow(k, 0, 120, 30, 'oklch(0.95 0.12 90)', 0.25)}`],
  ],
  belgian: [
    // A waffle held up to the sky, sugar on top.
    ['Waffle', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.4 0.1 220)'], [0.6, 'oklch(0.72 0.11 196)'], [1, 'oklch(0.95 0.07 172)']])}"/>
      ${glow(k, 50, 50, 28, 'oklch(0.97 0.1 90)', 0.35)}
      <path d="M44 72L40 170H62L58 72Z" fill="${SIL}"/>
      <g transform="rotate(-6 50 48)"><rect x="27" y="30" width="46" height="38" rx="5" fill="oklch(0.74 0.14 68)"/>
        <g fill="oklch(0.6 0.13 58)">${[0, 1, 2, 3, 4].flatMap(i => [0, 1, 2, 3].map(j => `<rect x="${30.6 + i * 8.2}" y="${33.6 + j * 8.2}" width="6" height="6" rx="1"/>`)).join('')}</g>
        <rect x="27" y="30" width="46" height="38" rx="5" fill="none" stroke="oklch(0.82 0.12 76)" stroke-width="1.6"/>
        ${dots([[34, 34, 1.1], [42, 32, 0.9], [52, 35, 1.2], [60, 31.6, 0.8], [66, 36, 1], [38, 40, 0.8], [56, 40, 0.9], [46, 37, 0.7], [64, 42, 0.7]], 0.92)}</g>
      <path d="M38 66Q50 74 62 66L60 80H40Z" fill="${SIL}"/>`, { zoom: 0.92 }],
    // A rider climbs the cobbles; a lion flag at the top.
    ['Cobbles', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.42 0.1 250)'], [0.6, 'oklch(0.76 0.11 60)'], [1, 'oklch(0.94 0.09 90)']])}"/>
      <path d="M-70 120L170 40V170H-70Z" fill="oklch(0.38 0.03 270)"/>
      <g fill="oklch(0.52 0.03 270)">${Array.from({ length: 40 }, (_, i) => { const x = -10 + (i % 10) * 12 + (Math.floor(i / 10) % 2) * 6, y = 100 - (x + 10) / 3 + Math.floor(i / 10) * 6; return `<rect x="${x}" y="${y.toFixed(1)}" width="9" height="4" rx="1.6" transform="rotate(-18 ${x} ${y.toFixed(1)})"/>`; }).join('')}</g>
      <path d="M78 46V18" stroke="${SIL}" stroke-width="1.1"/><path d="M78 18H92V28H78Z" fill="oklch(0.9 0.17 96)"/><path d="M83 21l3 1l-1 2l2 2h-4z" fill="${SIL}"/>
      <g fill="none" stroke="${SIL}" stroke-width="1.6"><circle cx="34" cy="74" r="8"/><circle cx="58" cy="66" r="8"/></g>
      <path d="M34 74L44 62L58 66L48 71ZM44 62L42 56M41 56H45M58 66L55 57L59 56" stroke="${SIL}" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
      <path d="M42 56Q46 44 54 46L57 50Q50 50 47 58ZM48 71L52 62L47 58" fill="${SIL}" stroke="${SIL}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="56.6" cy="43" r="3.4" fill="oklch(0.58 0.2 27)"/>`],
    // A pot of mussels, the lid up, the steam out.
    ['Mussels', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.34 0.1 265)'], [0.6, 'oklch(0.62 0.14 40)'], [1, 'oklch(0.9 0.12 82)']])}"/>
      <path d="M38 40Q32 30 40 22T40 4M52 38Q46 26 54 18T52 0M64 40Q60 32 66 26" stroke="oklch(1 0 0 / 0.45)" stroke-width="2.4" fill="none" stroke-linecap="round" filter="${k.blur}"/>
      ${[[34, 48, -30], [42, 46, 10], [50, 47, -50], [58, 45, 30], [66, 48, -10]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="6" ry="3.4" fill="oklch(0.28 0.07 262)"/><ellipse cx="${x}" cy="${y}" rx="4.4" ry="1.6" fill="oklch(0.78 0.13 60)"/></g>`).join('')}
      <path d="M26 50H74L70 78Q68 84 60 84H40Q32 84 30 78Z" fill="${SIL}"/><rect x="24" y="48.6" width="52" height="4" rx="2" fill="oklch(0.3 0.04 270)"/>
      <path d="M26 56H20M74 56H80" stroke="${SIL}" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="rotate(24 76 40)"><ellipse cx="76" cy="40" rx="22" ry="4.6" fill="oklch(0.3 0.04 270)"/><rect x="72" y="32" width="8" height="4" rx="2" fill="${SIL}"/></g>
      ${hl('M33 58Q34 70 38 78', 1.4, 0.25)}`],
  ],
  poke: [
    // A fingertip presses into a soft red dome; rings run out.
    ['Press', 1, k => `${sky(k, 28, 0.3, 0.58, 0.88, 70)}
      <g fill="none" stroke="oklch(1 0 0 / 0.35)" stroke-width="1.2"><ellipse cx="50" cy="62" rx="32" ry="10"/><ellipse cx="50" cy="62" rx="42" ry="13.4" stroke-opacity="0.5"/></g>
      <path d="M26 62Q26 48 50 48Q74 48 74 62Q62 68 50 68Q38 68 26 62Z" fill="oklch(0.62 0.22 28)"/>
      <path d="M34 60Q38 56 44 58Q50 62 56 58Q62 56 66 60" fill="none" stroke="oklch(0.45 0.18 26)" stroke-width="1.6"/>
      ${hl('M30 58Q32 52 40 51', 2)}
      <path d="M42 -70H58V48Q58 58 50 58Q42 58 42 48Z" fill="oklch(0.8 0.07 50)"/><path d="M45 50Q45 55 50 55Q55 55 55 50V45H45Z" fill="oklch(0.9 0.05 20)"/>
      ${hl('M44.6 10V40', 1.6, 0.4)}`],
    // A big toggle switch, just flicked.
    ['Toggle', -1, k => `${sky(k, 20, 0.28, 0.56, 0.86, 60)}
      <rect x="28" y="22" width="44" height="58" rx="6" fill="oklch(0.94 0.02 85)"/><rect x="28" y="22" width="44" height="58" rx="6" fill="none" stroke="oklch(0.78 0.03 80)" stroke-width="1.4"/>
      <circle cx="50" cy="28" r="1.6" fill="oklch(0.7 0.02 80)"/><circle cx="50" cy="74" r="1.6" fill="oklch(0.7 0.02 80)"/>
      <rect x="43" y="38" width="14" height="26" rx="3" fill="oklch(0.3 0.03 280)"/>
      <path d="M46 51L52 30L58 32L52 52Z" fill="oklch(0.78 0.02 260)"/><circle cx="55" cy="30" r="5" fill="oklch(0.62 0.22 28)"/>${hl('M52.4 28.4a3 3 0 0 1 2.6 -1.6', 1.2)}
      <path d="M64 24Q70 30 68 38M68 20Q76 28 74 40" stroke="oklch(0.97 0.14 95)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`],
    // A jack springs out of its box.
    ['Spring', 1, k => `${sky(k, 35, 0.32, 0.6, 0.9, 85)}
      <path d="M50 66${Array.from({ length: 7 }, (_, i) => `L${i % 2 ? 42 : 58} ${62 - i * 4.6}`).join('')}L50 32" stroke="oklch(0.85 0.02 260)" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
      <circle cx="50" cy="26" r="11" fill="oklch(0.95 0.03 80)"/><circle cx="45.6" cy="24" r="1.7" fill="${SIL}"/><circle cx="54.4" cy="24" r="1.7" fill="${SIL}"/><path d="M44 29Q50 34 56 29" stroke="${SIL}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M40 20L44 8L50 16L56 8L60 20Z" fill="oklch(0.92 0.16 95)"/>
      <path d="${P([[28, 66], [50, 60], [72, 66], [50, 72]])}" fill="oklch(0.3 0.06 260)"/><path d="${P([[28, 66], [50, 72], [50, 94], [28, 86]])}" fill="oklch(0.62 0.22 28)"/><path d="${P([[50, 72], [72, 66], [72, 86], [50, 94]])}" fill="oklch(0.48 0.19 26)"/>
      <path d="M28 66L14 58M72 66L86 58" stroke="oklch(0.92 0.16 95)" stroke-width="2.4" stroke-linecap="round"/>`],
  ],
  light: [
    // A bulb at full glow on a dark sky.
    ['Bulb', -1, k => `${sky(k, 230, 0.18, 0.34, 0.6, 200)}
      ${glow(k, 50, 40, 26, 'oklch(0.96 0.13 95)', 0.45)}
      <path d="M50 18C63 18 71 27 71 38C71 47 65 51 62.6 58V64H37.4V58C35 51 29 47 29 38C29 27 37 18 50 18Z" fill="oklch(0.97 0.08 95 / 0.35)" stroke="oklch(0.99 0.03 95)" stroke-width="1.4"/>
      <path d="M44 58V44L41 38M56 58V44L59 38" stroke="oklch(0.7 0.02 260)" stroke-width="0.8" fill="none"/>
      <path d="M41 38L44 34L47 38L50 34L53 38L56 34L59 38" stroke="oklch(0.99 0.12 90)" stroke-width="1.8" fill="none" stroke-linejoin="round" filter="${k.blur}"/><path d="M41 38L44 34L47 38L50 34L53 38L56 34L59 38" stroke="oklch(1 0.05 95)" stroke-width="0.9" fill="none" stroke-linejoin="round"/>
      ${hl('M34 34Q35 25 43 22', 2)}
      <rect x="37.6" y="64" width="24.8" height="12" rx="1.6" fill="oklch(0.72 0.02 250)"/><path d="M37.6 68H62.4M37.6 72H62.4" stroke="oklch(0.5 0.02 250)" stroke-width="1"/><path d="M44 76H56L53 81H47Z" fill="oklch(0.3 0.03 260)"/>`],
    // A lens gathers the sun to one white point.
    ['Lens', 1, k => `${sky(k, 215, 0.3, 0.55, 0.85, 190)}
      <g stroke="oklch(0.99 0.08 95 / 0.55)" stroke-width="1.2">${[34, 42, 50, 58, 66].map(x => `<path d="M${x} -70V30"/>`).join('')}</g>
      <path d="M32 42L50 78L68 42Z" fill="oklch(0.98 0.1 95 / 0.3)"/>
      <path d="${P([[-70, 82], [170, 72], [170, 170], [-70, 170]])}" fill="oklch(0.9 0.03 80)"/>
      ${glow(k, 50, 78, 8, 'oklch(1 0.1 95)', 0.9)}<circle cx="50" cy="78" r="2" fill="white"/>
      <path d="M66 52L84 74" stroke="oklch(0.36 0.06 50)" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="50" cy="38" rx="20" ry="20" fill="oklch(0.9 0.06 210 / 0.35)" stroke="oklch(0.25 0.04 260)" stroke-width="3"/>
      ${hl('M37 30Q40 23 47 21', 2.2)}`],
    // A paper lantern on its string, lit from within.
    ['Lantern', -1, k => `${sky(k, 260, 0.18, 0.34, 0.58, 220)}
      ${glow(k, 78, 70, 8, 'oklch(0.85 0.17 55)', 0.6)}<ellipse cx="78" cy="70" rx="4" ry="5" fill="oklch(0.8 0.17 50)"/>
      <path d="M-70 4Q50 22 170 0" stroke="${SIL}" stroke-width="0.8" fill="none"/><path d="M50 16V28" stroke="${SIL}" stroke-width="0.9"/>
      ${glow(k, 50, 50, 30, 'oklch(0.85 0.17 55)', 0.5)}
      <ellipse cx="50" cy="50" rx="21" ry="22" fill="${k.rad([[0, 'oklch(0.97 0.12 90)'], [0.6, 'oklch(0.8 0.17 55)'], [1, 'oklch(0.6 0.2 35)']], 0.45, 0.45, 0.6)}"/>
      <g fill="none" stroke="oklch(0.55 0.16 35 / 0.6)" stroke-width="0.8">${[-14, -6, 2, 10].map(y => `<path d="M${(50 - Math.sqrt(1 - (y / 22) ** 2) * 21).toFixed(1)} ${50 + y}Q50 ${50 + y + 3} ${(50 + Math.sqrt(1 - (y / 22) ** 2) * 21).toFixed(1)} ${50 + y}"/>`).join('')}</g>
      <rect x="42" y="26" width="16" height="4" rx="1" fill="${SIL}"/><rect x="42" y="70" width="16" height="4" rx="1" fill="${SIL}"/><path d="M50 74V82" stroke="oklch(0.58 0.2 27)" stroke-width="1.4"/>`],
  ],
  goo: [
    // Goo stretched between two thumbs, a drip on the way down.
    ['Stretch', 1, k => `${sky(k, 155, 0.24, 0.42, 0.66, 135)}
      <path d="M26 42Q50 54 74 42L74 56Q50 60 26 56Z" fill="oklch(0.86 0.21 130)"/>
      <path d="M48 57Q47 66 49 72Q51 76 53 72Q54 66 52 57Z" fill="oklch(0.86 0.21 130)"/><circle cx="51" cy="82" r="2.6" fill="oklch(0.86 0.21 130)"/>
      ${hl('M32 46Q50 53 68 46', 1.4, 0.7)}
      <path d="M-70 36H24Q32 36 32 44V54Q32 62 24 62H-70Z" fill="oklch(0.78 0.07 50)"/><path d="M170 36H76Q68 36 68 44V54Q68 62 76 62H170Z" fill="oklch(0.74 0.07 48)"/>
      <path d="M24 40Q29 41 29 47Q29 53 24 54" fill="oklch(0.9 0.05 20)"/><path d="M76 40Q71 41 71 47Q71 53 76 54" fill="oklch(0.88 0.05 20)"/>`],
    // A tube squeezed flat; the goo comes out in a curl.
    ['Tube', -1, k => `${sky(k, 160, 0.26, 0.45, 0.7, 120)}
      <path d="M8 40L52 44L52 58L8 62L4 51Z" fill="oklch(0.86 0.02 250)"/><path d="M12 44L18 52L12 58M22 44L26 50M30 56L34 48" stroke="oklch(0.64 0.02 250)" stroke-width="1" fill="none"/>
      <path d="M8 40L4 51L8 62" stroke="oklch(0.6 0.02 250)" stroke-width="2.4" fill="none"/>
      <rect x="52" y="46" width="8" height="10" rx="1.4" fill="oklch(0.62 0.22 28)"/>
      <path d="M60 48Q76 44 78 54Q80 66 66 66Q56 66 58 58Q60 52 68 54Q72 56 70 60" stroke="oklch(0.86 0.21 130)" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${hl('M63 47Q74 45 76 52', 1.4, 0.7)}
      ${hl('M10 44Q30 42 48 45', 1.6, 0.5)}`],
    // A tap lets go of one fat drop.
    ['Drip', 1, k => `${sky(k, 150, 0.22, 0.4, 0.66, 130)}
      <path d="M-70 22H40Q54 22 54 34V40H44V34Q44 32 40 32H-70Z" fill="oklch(0.8 0.02 250)"/><rect x="42" y="38" width="14" height="3" rx="1" fill="oklch(0.62 0.02 250)"/>
      <rect x="14" y="10" width="8" height="12" fill="oklch(0.62 0.02 250)"/><rect x="6" y="6" width="24" height="5" rx="2.4" fill="oklch(0.86 0.02 250)"/>
      <path d="M49 41Q49 45 47.6 46Q49 47 50.4 46Q49 45 49 41Z" fill="oklch(0.86 0.21 130)"/>
      <path d="M49 52C49 52 41 62 41 67A8 8 0 0 0 57 67C57 62 49 52 49 52Z" fill="oklch(0.86 0.21 130)"/>${hl('M45 64Q45 61 47 59', 1.6)}
      <ellipse cx="49" cy="88" rx="22" ry="4" fill="oklch(0.7 0.2 135)"/><ellipse cx="49" cy="88" rx="30" ry="6" fill="none" stroke="oklch(0.86 0.21 130 / 0.5)" stroke-width="1"/>`],
  ],
  science: [
    // A flask boils over in blue light.
    ['Flask', -1, k => `${sky(k, 262, 0.24, 0.46, 0.76, 220)}
      ${glow(k, 50, 66, 24, 'oklch(0.85 0.15 190)', 0.45)}
      <path d="M44 34Q38 24 44 16T42 -2M56 34Q62 22 56 14" stroke="oklch(1 0 0 / 0.4)" stroke-width="2.2" fill="none" stroke-linecap="round" filter="${k.blur}"/>
      <path d="M36 58L28 74Q26 80 32 80H68Q74 80 72 74L64 58Z" fill="oklch(0.78 0.15 190)"/>
      ${[[44, 70, 2], [54, 66, 1.6], [50, 61, 1.2], [58, 74, 1.4], [40, 76, 1.2], [48, 52, 1], [52, 46, 0.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.97 0.05 190)"/>`).join('')}
      <path d="M44 20H56V40L72 74Q74 80 68 80H32Q26 80 28 74L44 40Z" fill="oklch(0.95 0.02 220 / 0.18)" stroke="oklch(0.98 0.01 220)" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="42" y="17" width="16" height="4" rx="1.6" fill="oklch(0.98 0.01 220)"/>${hl('M41 46L33 64', 1.8, 0.7)}`],
    // A microscope, the slide lit from below.
    ['Microscope', 1, k => `${sky(k, 250, 0.26, 0.5, 0.82, 210)}
      <path d="M26 84H72Q74 84 74 81V78H26Z" fill="oklch(0.86 0.02 250)"/>
      <path d="M62 78V60Q62 40 48 30" stroke="oklch(0.86 0.02 250)" stroke-width="7" fill="none" stroke-linecap="round"/>
      <rect x="30" y="58" width="34" height="4" rx="1" fill="oklch(0.36 0.03 260)"/>
      ${glow(k, 44, 58, 9, 'oklch(0.95 0.12 95)', 0.7)}<rect x="38" y="56.6" width="13" height="1.8" fill="oklch(0.95 0.08 200)"/>
      <g transform="rotate(-30 44 36)"><rect x="39" y="18" width="10" height="30" rx="2" fill="oklch(0.95 0.01 250)"/><rect x="40.6" y="12" width="6.8" height="8" rx="1" fill="oklch(0.36 0.03 260)"/><rect x="41" y="47" width="6" height="7" fill="oklch(0.36 0.03 260)"/></g>
      <circle cx="66" cy="52" r="3.4" fill="oklch(0.36 0.03 260)"/>${hl('M60 66V74', 1.6, 0.6)}`],
    // A horseshoe magnet and the shape of its field.
    ['Field', -1, k => `${sky(k, 255, 0.24, 0.46, 0.78, 230)}
      <g fill="none" stroke="oklch(0.96 0.04 230 / 0.55)" stroke-width="1" stroke-dasharray="2 2.4">${[10, 18, 26, 34].map(r => `<path d="M${38 - r * 0.3} 72Q50 ${72 + r * 1.3} ${62 + r * 0.3} 72"/>`).join('')}<path d="M36 74Q14 74 14 92M64 74Q86 74 86 92"/></g>
      <path d="M32 72V46Q32 26 50 26Q68 26 68 46V72H58V46Q58 36 50 36Q42 36 42 46V72Z" fill="oklch(0.6 0.22 27)"/>
      <rect x="32" y="64" width="10" height="9" fill="oklch(0.92 0.01 250)"/><rect x="58" y="64" width="10" height="9" fill="oklch(0.92 0.01 250)"/>
      ${hl('M35 46Q35 32 47 29.6', 2)}`],
  ],
  maths: [
    // Two dice in the air, one, two and three up.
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
    // A strip with one side and one edge.
    ['Strip', -1, k => {
      const N = 72, q = [];
      const at = (u, v) => { const r = 1 + v * 0.42 * Math.cos(u / 2); return [r * Math.cos(u), r * Math.sin(u), v * 0.42 * Math.sin(u / 2)]; };
      const pr = ([x, y, z]) => [50 + 26 * x, 50 + 26 * (y * 0.42 - z * 0.9)];
      for (let i = 0; i < N; i++) {
        const u0 = i / N * 2 * Math.PI, u1 = (i + 1) / N * 2 * Math.PI;
        const a = at(u0, -1), b = at(u0, 1), c = at(u1, 1), d = at(u1, -1);
        const depth = (a[1] + b[1] + c[1] + d[1]) / 4, side = Math.cos(u0 / 2) * Math.sin(u0);
        q.push({ depth, d: P([a, b, c, d].map(pr)), l: 0.62 + 0.3 * Math.abs(Math.cos(u0 + 0.6)) });
      }
      q.sort((m, n) => m.depth - n.depth);
      return `${sky(k, 330, 0.26, 0.5, 0.8, 20)}${glow(k, 50, 50, 28, 'oklch(0.9 0.1 350)', 0.25)}
        ${q.map(s => `<path d="${s.d}" fill="oklch(${s.l.toFixed(2)} 0.15 ${(20 + s.l * 40).toFixed(0)})" stroke="oklch(${s.l.toFixed(2)} 0.15 ${(20 + s.l * 40).toFixed(0)})" stroke-width="0.4"/>`).join('')}`;
    }],
    // A set square on squared paper, a pencil line along it.
    ['Set square', 1, k => `${sky(k, 345, 0.28, 0.54, 0.84, 30)}
      <g transform="rotate(-8 50 52)"><rect x="18" y="22" width="64" height="62" rx="1.4" fill="oklch(0.97 0.01 90)"/>
        <g stroke="oklch(0.78 0.08 230 / 0.6)" stroke-width="0.4">${Array.from({ length: 15 }, (_, i) => `<path d="M${22 + i * 4} 22V84M18 ${26 + i * 4}H82"/>`).join('')}</g>
        <path d="M24 78L74 34" stroke="oklch(0.35 0.03 260)" stroke-width="0.9"/>
        <path d="M26 80H76V30Z" fill="oklch(0.74 0.18 345 / 0.5)" stroke="oklch(0.62 0.2 345)" stroke-width="1"/><path d="M58 72H70V58Z" fill="oklch(0.97 0.01 90)" stroke="oklch(0.62 0.2 345)" stroke-width="0.8"/>
        <path d="M30 80V77M34 80V78M38 80V77M42 80V78M46 80V77M50 80V78M54 80V77" stroke="oklch(0.4 0.12 345)" stroke-width="0.5"/></g>
      <g transform="rotate(-42 70 30)"><rect x="66" y="10" width="5" height="34" fill="oklch(0.88 0.16 92)"/><path d="M66 44L68.5 52L71 44Z" fill="oklch(0.86 0.06 70)"/><path d="M67.6 49L68.5 52L69.4 49Z" fill="${SIL}"/></g>`],
  ],
  dark: [
    // A street lamp in the night; its cone of light on wet ground.
    ['Lamp', -1, k => `${sky(k, 290, 0.14, 0.26, 0.44, 300)}${STARS}
      <path d="M36 32L14 90H86L64 32Z" fill="oklch(0.95 0.12 85 / 0.18)"/>
      <rect x="-70" y="84" width="240" height="90" fill="oklch(0.22 0.05 290)"/>
      <ellipse cx="50" cy="90" rx="34" ry="5" fill="oklch(0.95 0.12 85 / 0.4)" filter="${k.blur}"/>
      <path d="M47.6 170V30H52.4V170Z" fill="${SIL}"/><path d="M38 30H62L58 24H42Z" fill="${SIL}"/>
      ${glow(k, 50, 32, 12, 'oklch(0.95 0.13 85)', 0.6)}<path d="M40 30H60L57 34H43Z" fill="oklch(0.97 0.12 90)"/>
      <path d="M50 24V18M48 18H52" stroke="${SIL}" stroke-width="1.4"/>`],
    // A tent lit from inside under the stars, a fire beside it.
    ['Tent', 1, k => `${sky(k, 290, 0.12, 0.24, 0.42, 280)}${STARS}
      <path d="M-70 80Q10 70 50 74T170 72V170H-70Z" fill="${SIL}"/>
      ${glow(k, 46, 62, 22, 'oklch(0.85 0.16 60)', 0.35)}
      <path d="M22 76L46 40L70 76Z" fill="oklch(0.8 0.15 65)"/><path d="M46 40L70 76H58Z" fill="oklch(0.66 0.15 50)"/><path d="M40 76L46 54L52 76Z" fill="oklch(0.95 0.12 90)"/>
      <path d="M46 40V34" stroke="${SIL}" stroke-width="1"/>
      ${glow(k, 80, 76, 5, 'oklch(0.8 0.19 45)', 0.8)}<path d="M78 77Q76 72 80 68Q80 72 83 73Q82 76 80 77Z" fill="oklch(0.85 0.18 60)"/><path d="M75 78L85 76M75 76L85 78" stroke="oklch(0.4 0.05 50)" stroke-width="1"/>`],
    // A torch beam cuts the dark; dust in the light.
    ['Torch', -1, k => `${sky(k, 300, 0.1, 0.2, 0.34, 290)}
      <path d="M32 66L100 -10L150 50Z" fill="oklch(0.96 0.08 95 / 0.24)" filter="${k.blur}"/><path d="M32 66L88 8L118 38Z" fill="oklch(0.98 0.06 95 / 0.2)"/>
      ${dots([[60, 30, 0.6], [70, 36, 0.5], [78, 22, 0.7], [66, 18, 0.4], [84, 34, 0.5], [56, 42, 0.5], [74, 12, 0.4], [90, 20, 0.5]], 0.8)}
      <g transform="rotate(-40 30 68)"><rect x="12" y="62" width="26" height="10" rx="2" fill="oklch(0.36 0.04 280)"/><path d="M38 60H46V74H38Z" fill="oklch(0.5 0.04 280)"/><rect x="46" y="60" width="2" height="14" fill="oklch(0.98 0.08 95)"/><rect x="22" y="60" width="5" height="2" rx="1" fill="oklch(0.58 0.2 27)"/></g>`],
  ],
  wild: [
    // Toadstools on moss, a white-spotted red cap.
    ['Toadstool', 1, k => `${sky(k, 150, 0.28, 0.5, 0.8, 100)}
      ${glow(k, 50, 70, 26, 'oklch(0.95 0.12 100)', 0.25)}
      <path d="M-70 80Q0 70 50 76T170 74V170H-70Z" fill="oklch(0.42 0.12 140)"/>
      <path d="M46 78V52Q46 48 50 48Q54 48 54 52V78Z" fill="oklch(0.95 0.02 90)"/><path d="M45 60Q50 64 55 60" stroke="oklch(0.86 0.03 90)" stroke-width="1.4" fill="none"/>
      <path d="M26 52Q26 26 50 26Q74 26 74 52Q50 56 26 52Z" fill="oklch(0.6 0.22 28)"/>
      ${dots([[40, 36, 2.6], [52, 32, 2], [62, 40, 2.4], [34, 46, 1.8], [50, 44, 1.6], [68, 48, 1.4]], 0.95)}
      <path d="M68 80V68Q68 66 70 66Q72 66 72 68V80Z" fill="oklch(0.95 0.02 90)"/><path d="M62 68Q62 58 70 58Q78 58 78 68Q70 70 62 68Z" fill="oklch(0.66 0.2 35)"/>
      ${hl('M32 44Q33 32 44 29', 1.6, 0.5)}`],
    // A fern unrolls its crook.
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
    // A wave curls over, the sun low behind it.
    ['Wave', 1, k => `${sky(k, 200, 0.46, 0.72, 0.92, 90)}
      ${glow(k, 30, 46, 18, 'oklch(0.98 0.08 95)', 0.5)}<circle cx="30" cy="46" r="8" fill="oklch(0.99 0.05 95)"/>
      <path d="M-70 58H170V170H-70Z" fill="oklch(0.5 0.1 210)"/>
      <path d="M-70 82Q10 78 28 64Q42 40 62 38Q80 38 84 52Q74 46 66 52Q60 60 70 70Q90 80 170 78V170H-70Z" fill="${k.lin([[0, 'oklch(0.72 0.12 180)'], [0.6, 'oklch(0.4 0.1 220)']])}"/>
      <path d="M28 64Q42 40 62 38Q80 38 84 52Q74 46 66 52" stroke="oklch(0.98 0.02 200)" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      ${dots([[86, 48, 1.2], [88, 54, 0.9], [82, 44, 0.8], [90, 50, 0.7]], 0.9)}
      <path d="M-70 84Q30 80 80 86T170 82" stroke="oklch(0.98 0.02 200 / 0.6)" stroke-width="1.6" fill="none"/>`],
  ],
  odd: [
    // A rubber duck floats on a cloud.
    ['Duck', -1, k => `${sky(k, 320, 0.3, 0.56, 0.86, 350)}
      ${dots([[20, 22], [80, 18], [86, 40], [14, 50]])}
      <g fill="oklch(0.97 0.02 330)"><circle cx="34" cy="74" r="12"/><circle cx="50" cy="70" r="16"/><circle cx="68" cy="74" r="12"/><rect x="22" y="74" width="58" height="12" rx="6"/></g>
      <path d="M30 62Q30 48 50 50L60 52Q72 52 70 62Q68 70 50 70Q32 70 30 62Z" fill="oklch(0.9 0.17 95)"/>
      <circle cx="58" cy="40" r="11" fill="oklch(0.9 0.17 95)"/><path d="M67 40Q76 40 76 43Q72 46 66 44Z" fill="oklch(0.72 0.19 50)"/>
      <circle cx="61" cy="37" r="1.8" fill="${SIL}"/><path d="M36 58Q42 54 48 58" stroke="oklch(0.78 0.16 85)" stroke-width="1.6" fill="none" stroke-linecap="round"/>${hl('M51 35Q53 31 57 30.6', 1.4)}`],
    // A pocket watch melts over a ledge.
    ['Melt', 1, k => `${sky(k, 330, 0.32, 0.6, 0.88, 70)}
      <path d="M-70 52H60V170H-70Z" fill="${SIL}"/>
      <path d="M26 52Q24 38 40 36Q56 34 60 46V52Q64 52 64 60Q64 74 60 82Q58 88 56 82Q55 72 56 64Q54 56 46 56Z" fill="oklch(0.88 0.12 85)"/>
      <path d="M30 52Q29 41 41 39.4Q54 38 57 48V58Q58 64 58 70" fill="oklch(0.98 0.01 90)"/>
      <path d="M42 46V41M42 46L50 50" stroke="${SIL}" stroke-width="1.2" stroke-linecap="round"/><circle cx="42" cy="46" r="1" fill="${SIL}"/>
      <path d="M38 36Q38 30 42 30" stroke="oklch(0.88 0.12 85)" stroke-width="2" fill="none"/><circle cx="43" cy="30" r="2" fill="none" stroke="oklch(0.88 0.12 85)" stroke-width="1.4"/>`],
    // A door stands alone on the plain, open, light inside.
    ['Door', -1, k => `${sky(k, 300, 0.18, 0.4, 0.7, 340)}${STARS}
      <path d="M-70 74H170V170H-70Z" fill="oklch(0.3 0.08 310)"/>
      <path d="M42 74L20 170H80L58 74Z" fill="oklch(0.96 0.12 90 / 0.35)"/>
      ${glow(k, 50, 54, 18, 'oklch(0.96 0.12 90)', 0.5)}
      <rect x="38" y="30" width="24" height="44" fill="${SIL}"/><rect x="41" y="33" width="18" height="41" fill="oklch(0.97 0.1 92)"/>
      <path d="M59 33L68 29V78L59 74Z" fill="oklch(0.5 0.13 330)"/><circle cx="66" cy="54" r="1.1" fill="oklch(0.9 0.14 92)"/>`],
  ],
  workshop: [
    // An anvil with a bar just out of the fire.
    ['Anvil', 1, k => `${sky(k, 40, 0.18, 0.34, 0.6, 60)}
      ${glow(k, 50, 46, 22, 'oklch(0.75 0.2 45)', 0.4)}
      <path d="M-70 82H170V170H-70Z" fill="oklch(0.24 0.03 40)"/>
      <path d="M20 46H70Q74 46 76 42H84Q82 54 70 56H62L60 68H70L72 82H28L30 68H40L38 56H30Q22 54 20 46Z" fill="oklch(0.34 0.02 260)"/>
      ${hl('M22 47H70', 1.4, 0.4)}
      <rect x="28" y="42" width="40" height="4" rx="2" fill="oklch(0.85 0.19 60)"/><rect x="28" y="42" width="40" height="4" rx="2" fill="oklch(0.9 0.16 75)" filter="${k.blur}"/>
      <g transform="rotate(-28 62 30)"><rect x="60" y="22" width="4" height="26" rx="1" fill="oklch(0.5 0.08 55)"/><rect x="54" y="16" width="16" height="8" rx="1.4" fill="oklch(0.4 0.02 260)"/></g>`],
    // Two gears in mesh.
    ['Gears', -1, k => `${sky(k, 55, 0.26, 0.5, 0.82, 80)}
      <path d="${gear(40, 54, 22, 18, 14, 0.12)}" fill="oklch(0.78 0.08 70)"/><circle cx="40" cy="54" r="12" fill="oklch(0.66 0.08 65)"/><circle cx="40" cy="54" r="4" fill="${SIL}"/>
      <path d="${gear(68.6, 30, 14, 10.6, 9, 0.2)}" fill="oklch(0.56 0.04 260)"/><circle cx="68.6" cy="30" r="5.6" fill="oklch(0.44 0.03 260)"/><circle cx="68.6" cy="30" r="2.2" fill="${SIL}"/>
      ${hl('M25 46Q28 38 36 35', 2, 0.55)}${hl('M59 26Q61 21 66 20', 1.4, 0.5)}`],
    // A crane hook hangs over the girders at sunset.
    ['Hook', 1, k => `${sky(k, 30, 0.34, 0.62, 0.9, 80)}
      ${glow(k, 76, 70, 18, 'oklch(0.98 0.1 90)', 0.5)}<circle cx="76" cy="70" r="8" fill="oklch(0.99 0.07 92)"/>
      <g stroke="${SIL}" stroke-width="2" fill="none"><path d="M-70 76H170M-70 92H170M0 76V170M30 76V170M60 76V170M90 76V170"/><path d="M0 76L30 92M30 76L60 92M60 76L90 92" stroke-width="1"/></g>
      <path d="M50 -70V30" stroke="${SIL}" stroke-width="1.2"/><path d="M47 30H53V38H47Z" fill="${SIL}"/>
      <path d="M50 38V44Q50 50 44 50Q38 50 38 56Q38 64 48 64Q58 64 60 54" stroke="oklch(0.86 0.17 90)" stroke-width="4.4" fill="none" stroke-linecap="round"/>
      <path d="M60 54L63 50" stroke="oklch(0.86 0.17 90)" stroke-width="3" stroke-linecap="round"/>`],
  ],
  throw: [
    // A ball at the top of its arc over the park.
    ['Arc', -1, k => `${sky(k, 230, 0.5, 0.72, 0.94, 190)}
      <path d="M-70 78Q20 70 60 76T170 74V170H-70Z" fill="oklch(0.56 0.14 145)"/><path d="M-70 86Q30 80 80 86T170 84V170H-70Z" fill="oklch(0.46 0.13 148)"/>
      <path d="M6 84Q30 10 66 30Q84 42 92 84" stroke="oklch(1 0 0 / 0.75)" stroke-width="1.4" fill="none" stroke-dasharray="3 3" stroke-linecap="round"/>
      <circle cx="50" cy="28" r="9" fill="oklch(0.9 0.19 120)"/><path d="M42 24Q50 28 44 35M58 22Q50 28 57 35" stroke="oklch(0.98 0.02 100)" stroke-width="1.2" fill="none"/>${hl('M44.6 22.6Q46 20 49 19.6', 1.4)}
      <ellipse cx="92" cy="86" rx="5" ry="1.4" fill="oklch(0.3 0.08 150)"/>`],
    // A disc glides over the trees, tilted.
    ['Disc', 1, k => `${sky(k, 225, 0.44, 0.68, 0.92, 170)}
      <path d="M-70 80Q-60 58 -46 72Q-36 50 -20 70Q-10 54 4 76Q14 60 26 80Q40 64 52 82Q66 62 80 80Q92 58 108 76Q120 60 134 78Q150 62 170 80V170H-70Z" fill="oklch(0.36 0.1 160)"/>
      <path d="M8 58Q20 52 30 50M12 64Q22 60 32 57" stroke="oklch(1 0 0 / 0.6)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <g transform="rotate(-14 54 44)"><ellipse cx="54" cy="47" rx="20" ry="6" fill="oklch(0.5 0.2 25)"/><ellipse cx="54" cy="44" rx="20" ry="6" fill="oklch(0.66 0.22 28)"/><ellipse cx="54" cy="43.4" rx="13" ry="3.6" fill="none" stroke="oklch(0.78 0.16 40)" stroke-width="1"/>${hl('M40 42Q46 39 54 38.6', 1.4, 0.7)}</g>`],
    // A dart on its way into the board.
    ['Board', -1, k => {
      const R = [22, 18, 13, 9, 3.6, 1.6], C = ['oklch(0.2 0.02 270)', 'oklch(0.95 0.05 90)'];
      let wedges = '';
      for (let i = 0; i < 20; i++) {
        const a0 = (i - 0.5) * Math.PI / 10, a1 = (i + 0.5) * Math.PI / 10;
        for (let j = 0; j < 4; j++) {
          const ro = R[j], ri = R[j + 1], ring = j === 0 || j === 2;
          const fill = ring ? (i % 2 ? 'oklch(0.55 0.2 27)' : 'oklch(0.55 0.15 150)') : C[i % 2];
          const p = (r, a) => [44 + r * Math.cos(a), 50 + r * Math.sin(a)];
          wedges += `<path d="${P([p(ro, a0), p(ro, a1), p(ri, a1), p(ri, a0)])}" fill="${fill}"/>`;
        }
      }
      return `${sky(k, 220, 0.26, 0.48, 0.78, 200)}
        <circle cx="44" cy="50" r="28" fill="oklch(0.2 0.02 270)"/>${wedges}
        <circle cx="44" cy="50" r="3.6" fill="oklch(0.55 0.15 150)"/><circle cx="44" cy="50" r="1.6" fill="oklch(0.55 0.2 27)"/>
        <path d="M46 48L70 24" stroke="oklch(0.85 0.02 250)" stroke-width="1.6"/><path d="M62 30L74 20" stroke="oklch(0.4 0.04 260)" stroke-width="3" stroke-linecap="round"/>
        <path d="M72 22L82 18L78 26ZM74 20L78 10L80 18Z" fill="oklch(0.88 0.16 95)"/>
        <path d="M80 34L90 28M84 40L94 34" stroke="oklch(1 0 0 / 0.5)" stroke-width="1" stroke-linecap="round"/>`;
    }],
  ],
};

// Five more per series (Tom, 2026-12-08: "add 5 more varieties per rubric").
const SUN = (k, x, y, r, c = 'oklch(0.99 0.06 92)') => `${glow(k, x, y, r * 2.2, c, 0.45)}<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const MOON = (k, x, y, r) => `${glow(k, x, y, r * 2.4, 'oklch(0.95 0.06 95)', 0.3)}<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.96 0.05 95)"/>`;
const HILL = (y, c) => `<path d="M-70 ${y}Q10 ${y - 8} 50 ${y - 2}T170 ${y - 4}V170H-70Z" fill="${c}"/>`;
const MORE = {
  vistas: [
    ['Pier', 1, k => `${sky(k, 30, 0.42, 0.7, 0.93, 80)}${SUN(k, 50, 54, 8)}
      <rect x="-70" y="60" width="240" height="120" fill="${k.lin([[0, 'oklch(0.62 0.12 40)'], [0.5, 'oklch(0.3 0.08 285)']])}"/>
      <path d="M44 64h12M40 70h20M46 76h8" stroke="oklch(0.95 0.1 90 / 0.7)" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-70 82L50 60H58L-30 170H-70Z" fill="${SIL}"/>${[[-10, 80], [12, 74], [30, 68], [42, 64]].map(([x, y]) => `<rect x="${x}" y="${y}" width="${(4 - (x + 10) / 20).toFixed(1)}" height="${(14 - (x + 10) / 6).toFixed(1)}" fill="${SIL}"/>`).join('')}
      <path d="M56 60V52M54 52H58" stroke="${SIL}" stroke-width="1"/>${glow(k, 56, 51, 3, 'oklch(0.95 0.14 90)', 0.9)}`],
    ['Butte', -1, k => `${sky(k, 40, 0.48, 0.72, 0.92, 70)}${SUN(k, 72, 30, 7)}
      <path d="M-70 72H170V170H-70Z" fill="oklch(0.66 0.14 45)"/><path d="M24 72V48L30 44H66L72 48V72Z" fill="oklch(0.5 0.15 35)"/><path d="M50 44H66L72 48V72H58Z" fill="oklch(0.4 0.13 30)"/>
      <path d="M24 56H72M24 62H72" stroke="oklch(0.6 0.13 40)" stroke-width="0.8"/><path d="M-70 80Q20 74 50 82T170 78V170H-70Z" fill="oklch(0.56 0.13 40)"/>
      <path d="M18 92V80M14 84V78M18 84H22V80" stroke="oklch(0.34 0.08 140)" stroke-width="2" stroke-linecap="round" fill="none"/>`],
    ['Falls', 1, k => `${sky(k, 200, 0.5, 0.72, 0.92, 160)}
      <path d="M-70 30L30 34V170H-70ZM70 34L170 26V170H70Z" fill="oklch(0.38 0.08 160)"/>
      <rect x="30" y="34" width="40" height="60" fill="${k.lin([[0, 'oklch(0.95 0.03 210)'], [1, 'oklch(0.75 0.07 210)']])}"/>
      <g stroke="oklch(1 0 0 / 0.7)" stroke-width="0.9">${[34, 40, 46, 52, 58, 64].map(x => `<path d="M${x} 36V${80 + x % 7}"/>`).join('')}</g>
      <g filter="${k.blur}" fill="oklch(1 0 0 / 0.85)"><ellipse cx="50" cy="92" rx="30" ry="7"/></g><rect x="-70" y="94" width="240" height="80" fill="oklch(0.5 0.08 210)"/>`],
    ['Island', -1, k => `${sky(k, 210, 0.5, 0.74, 0.94, 180)}${SUN(k, 74, 26, 6)}
      <rect x="-70" y="66" width="240" height="120" fill="oklch(0.62 0.1 200)"/>
      <path d="M24 68Q50 56 76 68Z" fill="oklch(0.86 0.08 85)"/>
      <path d="M50 64Q48 46 54 34" stroke="oklch(0.45 0.06 60)" stroke-width="2.4" fill="none"/>
      ${[-40, -10, 20, 160, 200].map(a => `<path d="M54 34q${(14 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(14 * Math.sin(a * Math.PI / 180) - 4).toFixed(1)} ${(22 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(22 * Math.sin(a * Math.PI / 180) + 6).toFixed(1)}" stroke="oklch(0.55 0.15 145)" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}
      <path d="M20 72h16M60 74h20" stroke="oklch(1 0 0 / 0.6)" stroke-width="1" stroke-linecap="round"/>`],
    ['Fire tower', 1, k => `${sky(k, 50, 0.4, 0.68, 0.92, 90)}
      ${['M-70 70Q0 60 40 66T170 62V170H-70Z', 'M-70 80Q20 70 60 78T170 74V170H-70Z'].map((d, i) => `<path d="${d}" fill="oklch(${0.5 - i * 0.14} 0.08 160)"/>`).join('')}
      ${Array.from({ length: 14 }, (_, i) => `<path d="M${-14 + i * 9} 90l4 -14l4 14z" fill="oklch(0.26 0.06 160)"/>`).join('')}
      <path d="M40 90L46 40M60 90L54 40M42 76H58M44 62H56M40 90L56 62M60 90L44 62" stroke="${SIL}" stroke-width="1.2"/>
      <rect x="40" y="30" width="20" height="10" fill="${SIL}"/><rect x="42" y="32" width="16" height="5" fill="oklch(0.92 0.14 85)"/><path d="M38 30L50 22L62 30Z" fill="${SIL}"/>`],
  ],
  eastvan: [
    ['Blossom', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.6 0.1 240)'], [0.6, 'oklch(0.85 0.06 200)'], [1, 'oklch(0.94 0.05 120)']])}"/>
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.4 0.02 270)"/><path d="M47 90L48 54L40 42M48 60L58 46" stroke="oklch(0.3 0.04 40)" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${[[40, 34, 14], [58, 36, 13], [50, 26, 14], [30, 44, 9], [68, 46, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.86 0.1 350)"/>`).join('')}
      ${dots([[36, 30, 1.6], [56, 28, 1.4], [46, 40, 1.4], [62, 40, 1.2], [30, 46, 1.2], [70, 86, 1.2], [24, 88, 1], [80, 60, 1]], 0.9)}`],
    ['Specials', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.4 0.12 290)'], [0.55, 'oklch(0.72 0.15 30)'], [1, 'oklch(0.92 0.12 85)']])}"/>
      ${[[-6, 'oklch(0.62 0.1 160)'], [30, 'oklch(0.86 0.06 90)'], [66, 'oklch(0.6 0.13 30)']].map(([x, c]) => `<path d="M${x} 80V48L${x + 18} 36L${x + 36} 48V80Z" fill="${c}"/><rect x="${x + 6}" y="52" width="9" height="8" fill="oklch(0.92 0.14 92)"/><rect x="${x + 21}" y="52" width="9" height="8" fill="oklch(0.92 0.14 92)"/><rect x="${x + 4}" y="64" width="28" height="3" fill="${SIL}"/>`).join('')}
      <path d="M-70 80H170V170H-70Z" fill="oklch(0.42 0.1 150)"/><path d="M-70 28Q50 40 170 24" stroke="${SIL}" stroke-width="0.8" fill="none"/>`],
    ['Freighter', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.24 0.08 280)'], [0.6, 'oklch(0.44 0.12 330)'], [1, 'oklch(0.7 0.13 40)']])}"/>
      <path d="M-70 60L-20 40L10 50L40 34L70 48L100 36L170 56V64H-70Z" fill="oklch(0.3 0.06 280)"/><rect x="-70" y="64" width="240" height="120" fill="oklch(0.22 0.05 270)"/>
      <path d="M18 56H86L80 66H24Z" fill="${SIL}"/>${[24, 34, 44, 54].map((x, i) => `<rect x="${x}" y="48" width="9" height="8" fill="${['oklch(0.58 0.2 27)', 'oklch(0.55 0.13 240)', 'oklch(0.75 0.15 80)', 'oklch(0.55 0.12 160)'][i]}"/>`).join('')}
      <rect x="68" y="40" width="10" height="16" fill="oklch(0.9 0.01 90)"/><g fill="oklch(0.92 0.14 92)"><rect x="70" y="43" width="2" height="2"/><rect x="74" y="43" width="2" height="2"/></g>
      <path d="M26 70h50M32 74h40" stroke="oklch(0.92 0.14 92 / 0.4)" stroke-width="1"/>`],
    ['Umbrella', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.34 0.06 250)'], [0.6, 'oklch(0.5 0.08 220)'], [1, 'oklch(0.66 0.08 190)']])}"/>
      <g stroke="oklch(1 0 0 / 0.4)" stroke-width="0.7">${Array.from({ length: 22 }, (_, i) => `<path d="M${(i * 31) % 120 - 10} ${(i * 47) % 110 - 10}l-3 9"/>`).join('')}</g>
      <path d="M22 46Q22 20 50 20Q78 20 78 46Q71 41 64 46Q57 41 50 46Q43 41 36 46Q29 41 22 46Z" fill="oklch(0.62 0.2 25)"/><path d="M50 20Q40 30 36 46M50 20Q60 30 64 46" stroke="oklch(0.5 0.18 25)" stroke-width="0.8" fill="none"/>
      <path d="M50 46V76Q50 82 44 82Q40 82 40 78" stroke="${SIL}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-70 88H170V170H-70Z" fill="oklch(0.28 0.04 250)"/><ellipse cx="50" cy="92" rx="18" ry="2.6" fill="oklch(0.62 0.2 25 / 0.4)"/>`],
    ['Truss', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.4 0.12 280)'], [0.55, 'oklch(0.72 0.15 20)'], [1, 'oklch(0.92 0.12 85)']])}"/>${SUN(k, 50, 54, 8)}
      <rect x="-70" y="62" width="240" height="120" fill="oklch(0.4 0.08 260)"/>
      <path d="M-70 60H170M-10 60Q50 20 110 60" stroke="${SIL}" stroke-width="2.6" fill="none"/>
      ${Array.from({ length: 12 }, (_, i) => { const x = -10 + i * 10, y = 60 - 40 * (1 - ((x - 50) / 60) ** 2); return `<path d="M${x} 60L${x} ${y.toFixed(1)}L${x + 10} 60" stroke="${SIL}" stroke-width="1" fill="none"/>`; }).join('')}
      <rect x="-12" y="60" width="6" height="40" fill="${SIL}"/><rect x="106" y="60" width="6" height="40" fill="${SIL}"/>`],
  ],
  belgian: [
    ['Lace', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.4 0.1 220)'], [0.6, 'oklch(0.7 0.11 196)'], [1, 'oklch(0.94 0.07 172)']])}"/>
      <circle cx="50" cy="50" r="26" fill="none" stroke="oklch(0.98 0.01 90)" stroke-width="1.2"/>
      <g fill="none" stroke="oklch(0.98 0.01 90)" stroke-width="1">${Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 50 50)"><path d="M50 50Q44 38 50 26Q56 38 50 50"/><circle cx="50" cy="22" r="3"/></g>`).join('')}<circle cx="50" cy="50" r="6"/><circle cx="50" cy="50" r="14"/></g>
      ${[[20, 84, -30], [32, 88, -10], [80, 84, 30]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 1.6}" y="${y - 12}" width="3.2" height="16" rx="1.6" fill="oklch(0.6 0.1 55)"/><circle cx="${x}" cy="${y + 5}" r="2.4" fill="oklch(0.5 0.1 50)"/></g>`).join('')}`],
    ['Coast tram', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.5 0.1 230)'], [0.6, 'oklch(0.8 0.08 200)'], [1, 'oklch(0.94 0.06 90)']])}"/>
      <path d="M-70 66H170V76H-70Z" fill="oklch(0.86 0.06 85)"/><rect x="-70" y="56" width="240" height="10" fill="oklch(0.55 0.08 220)"/>
      <path d="M-70 26L170 26" stroke="${SIL}" stroke-width="0.6"/><path d="M50 26L44 40M50 26L56 40" stroke="${SIL}" stroke-width="0.7"/>
      <path d="M14 70V46Q14 40 22 40H78Q86 40 86 46V70Z" fill="oklch(0.92 0.16 95)"/><rect x="14" y="62" width="72" height="5" fill="oklch(0.58 0.2 27)"/>
      <g fill="oklch(0.6 0.08 230)">${[18, 32, 46, 60, 74].map(x => `<rect x="${x}" y="45" width="10" height="10" rx="1.4"/>`).join('')}</g>
      <rect x="-70" y="72" width="240" height="2" fill="${SIL}"/>`],
    ['Poplars', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.5 0.04 240)'], [0.6, 'oklch(0.74 0.04 220)'], [1, 'oklch(0.9 0.04 100)']])}"/>
      <path d="M-70 72H170V170H-70Z" fill="oklch(0.56 0.11 140)"/><path d="M-70 80H170M-70 90H170" stroke="oklch(0.66 0.06 220)" stroke-width="1.6"/>
      ${[10, 24, 38, 52, 66, 80, 94].map((x, i) => `<ellipse cx="${x}" cy="${46 + i * 1.6}" rx="${4 - i * 0.2}" ry="${22 - i * 1.4}" fill="oklch(0.32 0.07 150)"/><rect x="${x - 0.6}" y="${64 + i * 0.6}" width="1.2" height="8" fill="${SIL}"/>`).join('')}
      <g stroke="oklch(1 0 0 / 0.35)" stroke-width="0.6">${Array.from({ length: 16 }, (_, i) => `<path d="M${(i * 29) % 110} ${(i * 41) % 70}l-2 7"/>`).join('')}</g>`],
    ['Sax', -1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.26 0.08 280)'], [0.6, 'oklch(0.5 0.14 330)'], [1, 'oklch(0.8 0.12 60)']])}"/>${glow(k, 50, 50, 28, 'oklch(0.9 0.14 80)', 0.3)}
      <path d="M50 14V58Q50 76 38 76Q26 76 26 64V58H34V64Q34 68 38 68Q42 68 42 60V18Z" fill="oklch(0.82 0.15 82)"/><path d="M22 58H38L36 52H24Z" fill="oklch(0.86 0.14 85)"/>
      <path d="M50 14L60 8" stroke="${SIL}" stroke-width="2" stroke-linecap="round"/>${[26, 34, 42, 50].map(y => `<circle cx="46" cy="${y}" r="2" fill="oklch(0.62 0.12 70)"/>`).join('')}${hl('M47.6 20V56', 1.2, 0.6)}
      <path d="M66 30q4 -4 8 0M70 44q4 -4 8 0" stroke="oklch(0.95 0.08 90)" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="66" cy="34" r="1.6" fill="oklch(0.95 0.08 90)"/>`],
    ['Speculoos', 1, k => `<rect ${FIELD} fill="${k.lin([[0, 'oklch(0.42 0.1 220)'], [0.6, 'oklch(0.72 0.11 196)'], [1, 'oklch(0.94 0.07 172)']])}"/>
      <g transform="rotate(-10 50 50)"><rect x="26" y="24" width="48" height="54" rx="3" fill="oklch(0.66 0.13 58)"/><rect x="29" y="27" width="42" height="48" rx="2" fill="none" stroke="oklch(0.54 0.12 52)" stroke-width="1.4"/>
        <path d="M44 70V44H56V70ZM42 44L50 36L58 44Z" fill="oklch(0.54 0.12 52)"/>${[30, 120, 210, 300].map(a => `<rect x="49" y="26" width="2.4" height="12" fill="oklch(0.54 0.12 52)" transform="rotate(${a} 50 40)"/>`).join('')}
        <path d="M30 32h4M66 32h4M30 70h4M66 70h4" stroke="oklch(0.54 0.12 52)" stroke-width="1.4"/></g>`],
  ],
  poke: [
    ['Fader', 1, k => `${sky(k, 28, 0.3, 0.56, 0.86, 60)}
      <rect x="24" y="20" width="52" height="64" rx="4" fill="oklch(0.26 0.03 280)"/>${[36, 50, 64].map((x, i) => `<rect x="${x - 1.2}" y="28" width="2.4" height="48" rx="1.2" fill="oklch(0.14 0.02 280)"/><rect x="${x - 6}" y="${[60, 36, 50][i]}" width="12" height="8" rx="1.4" fill="${i === 1 ? 'oklch(0.66 0.22 28)' : 'oklch(0.86 0.02 260)'}"/>`).join('')}
      ${[30, 40, 50, 60, 70].map(y => `<path d="M27 ${y}h3M70 ${y}h3" stroke="oklch(0.6 0.02 260)" stroke-width="0.8"/>`).join('')}`],
    ['Dial', -1, k => `${sky(k, 25, 0.3, 0.58, 0.88, 70)}
      <circle cx="50" cy="50" r="28" fill="oklch(0.3 0.03 280)"/>${Array.from({ length: 11 }, (_, i) => { const a = (135 + i * 27) * Math.PI / 180; return `<path d="M${(50 + 24 * Math.cos(a)).toFixed(1)} ${(50 + 24 * Math.sin(a)).toFixed(1)}L${(50 + 27 * Math.cos(a)).toFixed(1)} ${(50 + 27 * Math.sin(a)).toFixed(1)}" stroke="oklch(0.96 0.14 95)" stroke-width="1.4"/>`; }).join('')}
      <circle cx="50" cy="50" r="18" fill="oklch(0.86 0.02 260)"/><circle cx="50" cy="50" r="15" fill="none" stroke="oklch(0.74 0.02 260)" stroke-width="0.8" stroke-dasharray="1 1.4"/>
      <path d="M50 50L62 38" stroke="oklch(0.62 0.22 28)" stroke-width="3" stroke-linecap="round"/>${hl('M38 42Q40 36 46 34', 1.6)}`],
    ['Bubble', 1, k => `${sky(k, 30, 0.32, 0.6, 0.9, 80)}
      <circle cx="50" cy="48" r="24" fill="oklch(0.95 0.06 200 / 0.18)" stroke="oklch(0.98 0.04 200 / 0.9)" stroke-width="1.2"/>
      <path d="M32 36Q36 28 46 26" stroke="oklch(0.9 0.1 320 / 0.8)" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M64 60Q68 56 70 50" stroke="oklch(0.9 0.12 140 / 0.7)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="38" r="3" fill="white" fill-opacity="0.85"/><path d="M60 80L64 70L68 80M54 86h20" stroke="oklch(0.86 0.02 260)" stroke-width="1.4" fill="none"/>
      ${dots([[78, 30, 1.6], [24, 72, 1.2], [82, 64, 1]], 0.7)}`],
    ['Keycap', -1, k => `${sky(k, 20, 0.28, 0.56, 0.86, 60)}
      <path d="${P([[22, 56], [50, 72], [78, 56], [50, 40]])}" fill="oklch(0.3 0.04 280)"/><path d="${P([[22, 56], [50, 72], [50, 80], [22, 64]])}" fill="oklch(0.2 0.03 280)"/><path d="${P([[50, 72], [78, 56], [78, 64], [50, 80]])}" fill="oklch(0.25 0.03 280)"/>
      <path d="${P([[30, 48], [50, 60], [70, 48], [50, 36]])}" fill="oklch(0.94 0.02 85)"/><path d="${P([[30, 48], [50, 60], [50, 66], [30, 54]])}" fill="oklch(0.82 0.03 85)"/><path d="${P([[50, 60], [70, 48], [70, 54], [50, 66]])}" fill="oklch(0.74 0.03 85)"/>
      <path d="${P([[34, 46], [50, 55], [66, 46], [50, 38]])}" fill="oklch(0.66 0.22 28)"/>`],
    ['Bounce', 1, k => `${sky(k, 35, 0.32, 0.6, 0.9, 85)}
      <path d="M-70 82H170V170H-70Z" fill="oklch(0.36 0.06 30)"/><path d="M14 30Q20 76 28 76Q36 76 42 52Q48 76 52 76" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" fill="none" stroke-dasharray="2 2.6"/>
      <circle cx="60" cy="66" r="11" fill="oklch(0.66 0.22 28)"/><path d="M49.6 64Q60 60 70.4 64" stroke="oklch(0.92 0.16 95)" stroke-width="2.4" fill="none"/>${hl('M53 61Q55 57 60 56.4', 1.6)}
      <ellipse cx="60" cy="83" rx="12" ry="1.6" fill="${SIL}" fill-opacity="0.5"/>`],
  ],
  light: [
    ['Rainbow', -1, k => `${sky(k, 220, 0.4, 0.6, 0.85, 200)}
      ${['oklch(0.66 0.22 28)', 'oklch(0.78 0.17 60)', 'oklch(0.9 0.17 98)', 'oklch(0.76 0.18 148)', 'oklch(0.66 0.15 245)', 'oklch(0.6 0.2 300)'].map((c, i) => `<path d="M${14 + i * 3.4} 74A${36 - i * 3.4} ${36 - i * 3.4} 0 0 1 ${86 - i * 3.4} 74" stroke="${c}" stroke-width="3.6" fill="none"/>`).join('')}
      <g fill="oklch(0.97 0.01 250)"><circle cx="20" cy="76" r="8"/><circle cx="30" cy="78" r="7"/><circle cx="80" cy="76" r="8"/><circle cx="70" cy="79" r="6"/></g>
      <g stroke="oklch(1 0 0 / 0.35)" stroke-width="0.7">${Array.from({ length: 10 }, (_, i) => `<path d="M${20 + i * 7} ${10 + (i * 13) % 20}l-2 6"/>`).join('')}</g>`],
    ['Window beam', 1, k => `${sky(k, 230, 0.16, 0.24, 0.34, 240)}
      <path d="M26 20L46 20L86 90L40 90Z" fill="oklch(0.96 0.1 90 / 0.26)"/><rect x="24" y="16" width="24" height="26" fill="oklch(0.97 0.1 92)"/><path d="M36 16V42M24 29H48" stroke="${SIL}" stroke-width="2"/>
      <path d="M-70 82H170V170H-70Z" fill="oklch(0.24 0.04 250)"/><path d="M48 82L90 82L96 92L54 92Z" fill="oklch(0.9 0.1 85 / 0.5)"/>
      ${dots([[52, 44, 0.6], [60, 56, 0.5], [46, 60, 0.6], [66, 66, 0.5], [56, 34, 0.4], [70, 74, 0.6]], 0.9)}`],
    ['Candle', -1, k => `${sky(k, 240, 0.14, 0.22, 0.34, 260)}${glow(k, 50, 34, 24, 'oklch(0.85 0.16 60)', 0.5)}
      <path d="M50 18Q44 30 46 36Q50 42 54 36Q56 30 50 18Z" fill="oklch(0.86 0.17 70)"/><path d="M50 26Q47.6 32 48.6 35Q50 38 51.4 35Q52.4 32 50 26Z" fill="oklch(0.99 0.08 95)"/>
      <path d="M50 38V42" stroke="${SIL}" stroke-width="1"/><rect x="41" y="42" width="18" height="38" rx="1.4" fill="oklch(0.94 0.03 90)"/><path d="M41 44Q44 48 44 52Q46 48 50 44Q54 50 56 46Q58 44 59 44" fill="oklch(0.98 0.02 90)"/>
      <ellipse cx="50" cy="82" rx="18" ry="3" fill="oklch(0.6 0.04 260)"/>${hl('M44 50V74', 1.4, 0.5)}`],
    ['Spotlight', 1, k => `${sky(k, 270, 0.14, 0.24, 0.36, 250)}
      <path d="M34 24L16 88H84L44 22Z" fill="oklch(0.96 0.08 95 / 0.42)" filter="${k.blur}"/><ellipse cx="50" cy="86" rx="34" ry="6" fill="oklch(0.96 0.08 95 / 0.55)"/>
      <path d="M-70 88H170V170H-70Z" fill="oklch(0.26 0.06 20)"/><path d="M-70 92H170" stroke="oklch(0.36 0.08 25)" stroke-width="2"/>
      <g transform="rotate(30 32 22)"><rect x="22" y="14" width="20" height="14" rx="3" fill="oklch(0.32 0.03 270)"/><rect x="40" y="14" width="3" height="14" fill="oklch(0.98 0.08 95)"/></g>`],
    ['Straw', -1, k => `${sky(k, 205, 0.3, 0.55, 0.85, 190)}
      <rect x="32" y="26" width="36" height="58" rx="3" fill="oklch(0.95 0.02 210 / 0.2)" stroke="oklch(0.98 0.01 210)" stroke-width="1.4"/>
      <rect x="33" y="48" width="34" height="35" fill="oklch(0.75 0.1 210 / 0.5)"/><path d="M33 48H67" stroke="oklch(0.98 0.02 210)" stroke-width="1"/>
      <path d="M58 14L50 48" stroke="oklch(0.66 0.22 28)" stroke-width="4" stroke-linecap="round"/><path d="M46 48L40 80" stroke="oklch(0.66 0.22 28)" stroke-width="4" stroke-linecap="round"/>${hl('M36 30V78', 1.6, 0.6)}`],
  ],
  goo: [
    ['Jar', 1, k => `${sky(k, 150, 0.24, 0.44, 0.68, 130)}
      <rect x="30" y="22" width="40" height="8" rx="2" fill="oklch(0.62 0.22 28)"/><path d="M30 30H70V78Q70 84 64 84H36Q30 84 30 78Z" fill="oklch(0.95 0.02 200 / 0.2)" stroke="oklch(0.98 0.01 200)" stroke-width="1.2"/>
      <path d="M31 50Q40 46 50 52Q60 58 69 48V78Q69 83 64 83H36Q31 83 31 78Z" fill="oklch(0.8 0.22 330)"/><circle cx="42" cy="66" r="2" fill="white" fill-opacity="0.7"/><circle cx="58" cy="72" r="1.4" fill="white" fill-opacity="0.7"/>${hl('M34 34V76', 1.6, 0.6)}`],
    ['Gum', -1, k => `${sky(k, 160, 0.26, 0.46, 0.7, 120)}
      <circle cx="54" cy="44" r="24" fill="oklch(0.82 0.15 350)"/>${hl('M40 32Q44 24 54 22', 2.4, 0.6)}<circle cx="44" cy="34" r="3" fill="white" fill-opacity="0.6"/>
      <path d="M20 68Q30 62 38 66Q36 72 28 74Q20 74 20 68Z" fill="oklch(0.8 0.07 50)"/><path d="M34 66Q38 62 40 58" stroke="oklch(0.76 0.15 350)" stroke-width="4" stroke-linecap="round"/>`],
    ['Jelly', 1, k => `${sky(k, 140, 0.24, 0.44, 0.68, 120)}
      <ellipse cx="50" cy="80" rx="32" ry="6" fill="oklch(0.92 0.02 90)"/><path d="M28 78Q26 50 32 40Q50 34 68 40Q74 50 72 78Q50 84 28 78Z" fill="oklch(0.66 0.24 20 / 0.85)"/>
      <path d="M32 40Q50 46 68 40" stroke="oklch(0.8 0.18 25)" stroke-width="1.6" fill="none"/>${hl('M34 48Q34 62 36 72', 2.4, 0.6)}<path d="M24 50l-6 2M24 60l-6 0M76 50l6 2M76 60l6 0" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" stroke-linecap="round"/>`],
    ['Pour', -1, k => `${sky(k, 155, 0.24, 0.44, 0.7, 125)}
      <g transform="rotate(-50 30 26)"><rect x="18" y="16" width="24" height="22" rx="2" fill="oklch(0.86 0.02 250)"/><rect x="18" y="16" width="24" height="5" fill="oklch(0.7 0.02 250)"/></g>
      <path d="M38 34Q46 40 48 58Q50 70 50 80" stroke="oklch(0.86 0.21 130)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M26 84Q30 76 50 76Q72 76 76 84Q60 90 50 88Q34 90 26 84Z" fill="oklch(0.86 0.21 130)"/>${hl('M34 80Q44 78 56 78', 1.2, 0.6)}`],
    ['Snail', 1, k => {
      const pts = []; for (let t = 0; t < 12; t += 0.3) { const r = 1.6 * Math.exp(0.17 * t); pts.push([56 + r * Math.cos(t), 48 + r * Math.sin(t)]); }
      return `${sky(k, 145, 0.26, 0.48, 0.74, 115)}<path d="M-70 76H170V170H-70Z" fill="oklch(0.36 0.1 145)"/>
        <path d="M-70 76H26" stroke="oklch(0.9 0.05 140 / 0.7)" stroke-width="3" stroke-linecap="round"/>
        <path d="M24 76Q24 66 34 66H76Q82 66 84 72Q84 76 80 76Z" fill="oklch(0.78 0.09 80)"/><path d="M30 66Q28 56 26 52M36 66Q36 58 36 52" stroke="oklch(0.78 0.09 80)" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="26" cy="51" r="1.8" fill="${SIL}"/><circle cx="36" cy="51" r="1.8" fill="${SIL}"/>
        <circle cx="56" cy="50" r="18" fill="oklch(0.62 0.13 55)"/><path d="M${pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}" stroke="oklch(0.44 0.1 45)" stroke-width="2" fill="none"/>${hl('M42 42Q46 34 54 32', 1.6, 0.5)}`;
    }],
  ],
  science: [
    ['Rack', -1, k => `${sky(k, 250, 0.24, 0.46, 0.76, 220)}
      ${[['oklch(0.7 0.2 27)', 50], ['oklch(0.86 0.17 95)', 40], ['oklch(0.7 0.18 150)', 56], ['oklch(0.62 0.18 300)', 46]].map(([c, h], i) => { const x = 28 + i * 13; return `<path d="M${x} 24V${24 + h}A4 4 0 0 0 ${x + 8} ${24 + h}V24" fill="oklch(0.95 0.02 220 / 0.2)" stroke="oklch(0.98 0.01 220)" stroke-width="1"/><path d="M${x + 0.6} ${44 + (60 - h) / 2}V${24 + h}A3.4 3.4 0 0 0 ${x + 7.4} ${24 + h}V${44 + (60 - h) / 2}Z" fill="${c}"/>`; }).join('')}
      <rect x="22" y="50" width="56" height="5" rx="1" fill="oklch(0.62 0.1 60)"/><rect x="22" y="80" width="56" height="5" rx="1" fill="oklch(0.52 0.1 55)"/><path d="M24 55V80M76 55V80" stroke="oklch(0.52 0.1 55)" stroke-width="3"/>`],
    ['Rocket', 1, k => `${sky(k, 255, 0.24, 0.48, 0.8, 210)}
      <path d="M50 14Q60 26 60 50V66H40V50Q40 26 50 14Z" fill="oklch(0.96 0.01 250)"/><path d="M50 14Q55 20 57 28H43Q45 20 50 14Z" fill="oklch(0.62 0.22 28)"/><circle cx="50" cy="40" r="4.6" fill="oklch(0.6 0.12 230)" stroke="oklch(0.86 0.02 250)" stroke-width="1.4"/>
      <path d="M40 54L30 70H40ZM60 54L70 70H60Z" fill="oklch(0.62 0.22 28)"/>${glow(k, 50, 76, 10, 'oklch(0.85 0.17 60)', 0.7)}<path d="M44 66Q50 92 56 66Z" fill="oklch(0.88 0.16 80)"/>
      <path d="M-70 90Q50 80 170 90V170H-70Z" fill="oklch(0.95 0.01 250 / 0.8)" filter="${k.blur}"/>`],
    ['Circuit', -1, k => `${sky(k, 245, 0.24, 0.46, 0.76, 215)}
      <path d="M30 70V30H70V70Z" stroke="oklch(0.86 0.12 60)" stroke-width="1.6" fill="none"/>
      <rect x="22" y="58" width="16" height="20" rx="1.6" fill="oklch(0.3 0.04 260)"/><rect x="26" y="55" width="8" height="3" fill="oklch(0.7 0.02 260)"/><rect x="22" y="58" width="16" height="6" fill="oklch(0.86 0.15 95)"/>
      ${glow(k, 50, 30, 10, 'oklch(0.96 0.13 95)', 0.6)}<circle cx="50" cy="28" r="7" fill="oklch(0.97 0.1 95)"/><rect x="46" y="34" width="8" height="5" fill="oklch(0.7 0.02 260)"/>
      <path d="M62 70L72 64" stroke="oklch(0.86 0.12 60)" stroke-width="1.6"/><circle cx="62" cy="70" r="1.6" fill="oklch(0.86 0.12 60)"/><circle cx="72" cy="70" r="1.6" fill="oklch(0.86 0.12 60)"/>`],
    ['Thermometer', 1, k => `${sky(k, 260, 0.26, 0.5, 0.8, 230)}
      <rect x="43" y="14" width="14" height="60" rx="7" fill="oklch(0.97 0.01 250 / 0.9)"/><circle cx="50" cy="78" r="10" fill="oklch(0.97 0.01 250 / 0.9)"/>
      <rect x="47" y="34" width="6" height="44" rx="3" fill="oklch(0.62 0.22 28)"/><circle cx="50" cy="78" r="7" fill="oklch(0.62 0.22 28)"/>
      ${[22, 30, 38, 46, 54, 62].map(y => `<path d="M58 ${y}h5" stroke="oklch(0.97 0.01 250)" stroke-width="1"/>`).join('')}${hl('M46 18V66', 1.4, 0.8)}`],
    ['Goggles', -1, k => `${sky(k, 250, 0.26, 0.5, 0.8, 220)}
      <path d="M14 48Q30 44 50 50Q70 44 86 48" stroke="oklch(0.3 0.04 260)" stroke-width="4" fill="none"/>
      ${[34, 66].map(x => `<rect x="${x - 15}" y="38" width="30" height="24" rx="10" fill="oklch(0.72 0.1 200 / 0.6)" stroke="oklch(0.86 0.15 95)" stroke-width="2.4"/><path d="M${x - 10} 44Q${x - 6} 40 ${x} 41" stroke="white" stroke-width="1.8" fill="none" stroke-linecap="round"/>`).join('')}
      <path d="M48 52Q50 48 52 52" stroke="oklch(0.86 0.15 95)" stroke-width="2.4" fill="none"/>`],
  ],
  maths: [
    ['Shell', 1, k => {
      return `${sky(k, 345, 0.28, 0.54, 0.84, 20)}
        <path d="M50 50 ${(() => { const p = []; for (let t = 0; t < 4 * Math.PI; t += 0.1) { const r = 1.4 * Math.exp(0.306 * t); p.push(`L${(50 + r * Math.cos(-t)).toFixed(1)} ${(50 + r * Math.sin(-t)).toFixed(1)}`); } return p.join(''); })()}" fill="none" stroke="oklch(0.97 0.04 60)" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M50 50 ${(() => { const p = []; for (let t = 0; t < 4 * Math.PI; t += 0.1) { const r = 1.4 * Math.exp(0.306 * t); p.push(`L${(50 + r * Math.cos(-t)).toFixed(1)} ${(50 + r * Math.sin(-t)).toFixed(1)}`); } return p.join(''); })()}Z" fill="oklch(0.86 0.08 60 / 0.35)"/>
        ${[0.5, 1.5, 2.5, 3.5].map(f => { const t = f * Math.PI, r = 1.4 * Math.exp(0.306 * t); return `<path d="M50 50L${(50 + r * Math.cos(-t)).toFixed(1)} ${(50 + r * Math.sin(-t)).toFixed(1)}" stroke="oklch(0.97 0.04 60 / 0.6)" stroke-width="0.8"/>`; }).join('')}`;
    }],
    ['Graph', -1, k => `${sky(k, 340, 0.28, 0.52, 0.82, 10)}
      <g stroke="oklch(1 0 0 / 0.18)" stroke-width="0.5">${Array.from({ length: 12 }, (_, i) => `<path d="M${16 + i * 6} 16V84M16 ${16 + i * 6}H84"/>`).join('')}</g>
      <path d="M20 80H82M20 80V18" stroke="oklch(0.98 0.01 90)" stroke-width="1.4"/><path d="M82 80l-3 -2v4zM20 18l-2 3h4z" fill="oklch(0.98 0.01 90)"/>
      <path d="M20 ${(() => '74' + Array.from({ length: 31 }, (_, i) => { const x = 20 + i * 2; return ` L${x} ${(50 - 22 * Math.sin(i / 4.6)).toFixed(1)}`; }).join(''))()}" stroke="oklch(0.92 0.16 95)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="${(20 + 7 * 2)}" cy="${(50 - 22 * Math.sin(7 / 4.6)).toFixed(1)}" r="2.6" fill="oklch(0.66 0.22 28)"/>`],
    ['Tangram', 1, k => `${sky(k, 345, 0.28, 0.54, 0.84, 30)}
      <g stroke="oklch(0.2 0.04 340)" stroke-width="0.8" stroke-linejoin="round"><path d="${P([[26, 26], [74, 26], [50, 50]])}" fill="oklch(0.66 0.22 28)"/><path d="${P([[26, 26], [50, 50], [26, 74]])}" fill="oklch(0.88 0.16 95)"/><path d="${P([[74, 26], [74, 50], [62, 38]])}" fill="oklch(0.7 0.18 150)"/>
        <path d="${P([[62, 38], [74, 50], [62, 62], [50, 50]])}" fill="oklch(0.66 0.15 245)"/><path d="${P([[50, 50], [62, 62], [38, 62]])}" fill="oklch(0.62 0.2 300)"/><path d="${P([[26, 74], [38, 62], [62, 62], [50, 74]])}" fill="oklch(0.78 0.15 60)"/><path d="${P([[74, 50], [74, 74], [50, 74]])}" fill="oklch(0.9 0.04 340)"/></g>`],
    ['Solid', -1, k => {
      const V = [[50, 18], [76, 34], [76, 66], [50, 82], [24, 66], [24, 34]], C = [50, 50];
      return `${sky(k, 345, 0.26, 0.5, 0.8, 20)}${V.map((v, i) => `<path d="${P([C, v, V[(i + 1) % 6]])}" fill="oklch(${0.6 + 0.06 * ((i + 4) % 6)} 0.16 ${340 + i * 6})" stroke="oklch(0.98 0.02 340)" stroke-width="0.8" stroke-linejoin="round"/>`).join('')}
        ${hl('M30 36L48 24', 1.4, 0.7)}`;
    }],
    ['Chalkboard', 1, k => `${sky(k, 340, 0.28, 0.54, 0.84, 30)}
      <rect x="16" y="24" width="68" height="46" rx="2" fill="oklch(0.36 0.06 160)" stroke="oklch(0.56 0.1 60)" stroke-width="3"/>
      <path d="M24 40Q28 32 32 40T40 40M46 36h6M49 33v6M58 40h10M24 56H44M50 50l6 12l6 -12" stroke="oklch(0.95 0.01 90 / 0.9)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M34 70L30 86M66 70L70 86" stroke="oklch(0.56 0.1 60)" stroke-width="2.4"/><rect x="60" y="66" width="8" height="3" rx="1" fill="oklch(0.98 0 0)"/>`],
  ],
  dark: [
    ['Window', -1, k => `${sky(k, 290, 0.12, 0.22, 0.38, 300)}${STARS}${MOON(k, 78, 20, 5)}
      <path d="M22 86V46L50 26L78 46V86Z" fill="${SIL}"/><rect x="58" y="30" width="7" height="12" fill="${SIL}"/>
      ${glow(k, 40, 58, 10, 'oklch(0.9 0.15 80)', 0.6)}<rect x="34" y="52" width="12" height="12" fill="oklch(0.92 0.14 85)"/><path d="M40 52V64M34 58H46" stroke="${SIL}" stroke-width="1"/>
      <rect x="56" y="52" width="12" height="12" fill="oklch(0.28 0.05 290)"/><path d="M-70 86H170V170H-70Z" fill="oklch(0.16 0.04 290)"/>`],
    ['Moonpath', 1, k => `${sky(k, 285, 0.12, 0.24, 0.42, 270)}${STARS}${MOON(k, 50, 34, 10)}
      <rect x="-70" y="60" width="240" height="120" fill="oklch(0.18 0.06 280)"/>
      ${[[62, 6], [66, 10], [70, 8], [75, 14], [80, 11], [86, 18]].map(([y, w]) => `<path d="M${50 - w} ${y}h${w * 2}" stroke="oklch(0.95 0.05 95 / 0.8)" stroke-width="1.4" stroke-linecap="round"/>`).join('')}`],
    ['Headlights', -1, k => `${sky(k, 295, 0.1, 0.18, 0.3, 300)}
      <path d="M-70 64H170V170H-70Z" fill="oklch(0.14 0.03 290)"/><path d="M46 64L20 170H80L54 64Z" fill="oklch(0.26 0.02 270)"/><path d="M50 70V76M50 84V94M50 104V120" stroke="oklch(0.9 0.14 90)" stroke-width="1.4"/>
      <path d="M38 60L-20 100L10 110ZM62 60L120 100L90 110Z" fill="oklch(0.96 0.08 95 / 0.2)"/>${glow(k, 38, 60, 5, 'oklch(0.98 0.06 95)', 0.9)}${glow(k, 62, 60, 5, 'oklch(0.98 0.06 95)', 0.9)}
      <circle cx="38" cy="60" r="2.6" fill="white"/><circle cx="62" cy="60" r="2.6" fill="white"/><path d="M34 56H66V58H34Z" fill="${SIL}"/>`],
    ['Midnight', 1, k => `${sky(k, 290, 0.12, 0.24, 0.42, 290)}${STARS}
      <path d="M36 170V40H64V170Z" fill="${SIL}"/><path d="M34 40L50 22L66 40Z" fill="${SIL}"/>
      ${glow(k, 50, 54, 14, 'oklch(0.92 0.12 85)', 0.4)}<circle cx="50" cy="54" r="10" fill="oklch(0.94 0.1 88)"/><path d="M50 54V45.6M50 54V45" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(50 + 8 * Math.sin(a)).toFixed(1)}" cy="${(54 - 8 * Math.cos(a)).toFixed(1)}" r="0.6" fill="${SIL}"/>`; }).join('')}`],
    ['Bat', -1, k => `${sky(k, 295, 0.12, 0.24, 0.42, 310)}${MOON(k, 50, 46, 20)}
      <path d="M50 44Q46 40 40 42Q34 38 28 40Q20 36 14 40Q22 44 22 50Q28 46 34 50Q40 46 46 50L50 52L54 50Q60 46 66 50Q72 46 78 50Q78 44 86 40Q80 36 72 40Q66 38 60 42Q54 40 50 44Z" fill="${SIL}"/>
      <path d="M47 42L48 38L50 41L52 38L53 42Z" fill="${SIL}"/>${dots([[20, 20], [80, 22], [84, 70], [16, 72]])}`],
  ],
  wild: [
    ['Cactus', 1, k => `${sky(k, 70, 0.5, 0.74, 0.92, 90)}${SUN(k, 74, 26, 7)}
      <path d="M-70 78H170V170H-70Z" fill="oklch(0.76 0.11 70)"/>
      <path d="M44 80V30Q44 24 50 24Q56 24 56 30V80Z" fill="oklch(0.56 0.14 145)"/><path d="M44 56H36Q32 56 32 52V40Q32 36 35 36Q38 36 38 40V50H44M56 50H62V36Q62 32 65 32Q68 32 68 36V50Q68 56 62 56H56" fill="oklch(0.56 0.14 145)"/>
      <path d="M48 30V78M52 30V78" stroke="oklch(0.46 0.12 145)" stroke-width="0.8"/><circle cx="50" cy="23" r="3" fill="oklch(0.7 0.2 350)"/>`],
    ['Pines', -1, k => `${sky(k, 120, 0.5, 0.74, 0.92, 90)}
      ${[[20, 60, 0.42], [80, 58, 0.42], [34, 72, 0.32], [66, 70, 0.32], [50, 80, 0.24]].map(([x, b, l]) => `<path d="M${x} ${b - 46}L${x + 14} ${b}H${x - 14}Z" fill="oklch(${l} 0.08 160)"/><rect x="${x - 1.4}" y="${b}" width="2.8" height="6" fill="${SIL}"/>`).join('')}
      <path d="M-70 86H170V170H-70Z" fill="oklch(0.3 0.06 150)"/>`],
    ['Lily', 1, k => `${sky(k, 160, 0.4, 0.6, 0.84, 120)}
      <rect x="-70" y="40" width="240" height="140" fill="oklch(0.38 0.09 190)"/>
      <path d="M50 60m-24 0a24 8 0 1 0 48 0a24 8 0 1 0 -48 0" fill="oklch(0.56 0.15 145)"/><path d="M50 60L74 58L72 62Z" fill="oklch(0.38 0.09 190)"/>
      ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="52" rx="3.6" ry="9" fill="oklch(0.9 0.08 350)" transform="rotate(${a * 0.4 - 60} 50 56)"/>`).join('')}<circle cx="50" cy="54" r="3" fill="oklch(0.9 0.16 95)"/>
      <ellipse cx="50" cy="60" rx="32" ry="11" fill="none" stroke="oklch(1 0 0 / 0.3)" stroke-width="0.8"/>`],
    ['Leaf', -1, k => `${sky(k, 90, 0.44, 0.7, 0.92, 70)}
      <path d="M50 16Q76 30 74 54Q70 80 50 86Q30 80 26 54Q24 30 50 16Z" fill="oklch(0.68 0.18 45)"/><path d="M50 16V92" stroke="oklch(0.5 0.13 40)" stroke-width="1.6"/>
      ${[30, 42, 54, 66].map(y => `<path d="M50 ${y}L${30 + (y - 30) * 0.1} ${y - 10}M50 ${y}L${70 - (y - 30) * 0.1} ${y - 10}" stroke="oklch(0.5 0.13 40)" stroke-width="1"/>`).join('')}${hl('M34 40Q36 28 46 22', 1.6, 0.5)}`],
    ['Hive', 1, k => `${sky(k, 100, 0.48, 0.72, 0.92, 80)}
      <path d="M50 14V22" stroke="oklch(0.36 0.06 50)" stroke-width="2"/>${[[22, 24], [30, 32], [36, 38], [36, 44], [30, 50], [22, 56]].map(([w], i) => `<rect x="${50 - w * 0.8}" y="${22 + i * 10}" width="${w * 1.6}" height="10" rx="5" fill="oklch(${0.8 - (i % 2) * 0.06} 0.15 80)"/>`).join('')}
      <ellipse cx="50" cy="72" rx="5" ry="3.4" fill="oklch(0.3 0.04 60)"/>${[[72, 36], [78, 50], [24, 44]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="oklch(0.88 0.17 95)"/><path d="M${x - 1} ${y - 1}v2M${x + 1} ${y - 1}v2" stroke="${SIL}" stroke-width="0.8"/><ellipse cx="${x}" cy="${y - 2.6}" rx="2" ry="1.2" fill="white" fill-opacity="0.7"/>`).join('')}`],
  ],
  odd: [
    ['Floating isle', 1, k => `${sky(k, 320, 0.3, 0.56, 0.86, 350)}
      <path d="M26 50H74L62 66L54 82L48 70L40 74Z" fill="oklch(0.44 0.08 40)"/><path d="M26 50Q50 44 74 50Q50 54 26 50Z" fill="oklch(0.6 0.15 145)"/>
      <path d="M52 50V36" stroke="oklch(0.4 0.06 50)" stroke-width="2"/><circle cx="52" cy="30" r="9" fill="oklch(0.6 0.16 145)"/><rect x="36" y="42" width="8" height="8" fill="oklch(0.9 0.04 90)"/><path d="M35 42L40 37L45 42Z" fill="oklch(0.58 0.2 27)"/>
      ${dots([[20, 24], [80, 20], [84, 70], [18, 76]])}`],
    ['Eye', -1, k => `${sky(k, 315, 0.24, 0.5, 0.82, 340)}
      <path d="M14 50Q50 18 86 50Q50 82 14 50Z" fill="oklch(0.98 0.005 90)"/><circle cx="50" cy="50" r="15" fill="oklch(0.6 0.15 200)"/><circle cx="50" cy="50" r="7" fill="${SIL}"/><circle cx="45" cy="45" r="3" fill="white"/>
      <path d="M14 50Q50 18 86 50" stroke="${SIL}" stroke-width="2" fill="none"/>${[20, 32, 50, 68, 80].map((x, i) => `<path d="M${x} ${[44, 34, 30, 34, 44][i]}l${(x - 50) * 0.1} -6" stroke="${SIL}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}`],
    ['Teacup', 1, k => `${sky(k, 325, 0.28, 0.56, 0.86, 20)}
      <path d="M30 40H68Q68 66 49 66Q30 66 30 40Z" fill="oklch(0.96 0.02 90)"/><path d="M68 44Q78 44 76 52Q74 58 66 56" stroke="oklch(0.96 0.02 90)" stroke-width="3" fill="none"/>
      <ellipse cx="49" cy="40" rx="19" ry="4" fill="oklch(0.56 0.1 50)"/><path d="M36 50Q42 54 46 50" stroke="oklch(0.62 0.2 345)" stroke-width="1.6" fill="none"/>
      <ellipse cx="49" cy="70" rx="26" ry="4.6" fill="oklch(0.92 0.02 90)"/><path d="M40 34Q36 28 40 22M54 32Q58 26 54 20" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M24 80q4 4 8 0M66 82q4 4 8 0" stroke="oklch(1 0 0 / 0.4)" stroke-width="1.2" fill="none"/>`],
    ['Umbrella up', -1, k => `${sky(k, 310, 0.2, 0.42, 0.72, 330)}${STARS}
      <path d="M22 50Q22 76 50 76Q78 76 78 50Q71 55 64 50Q57 55 50 50Q43 55 36 50Q29 55 22 50Z" fill="oklch(0.86 0.15 95)"/><path d="M50 76V40Q50 34 56 34" stroke="${SIL}" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${[[40, 62], [56, 66], [48, 58], [62, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="white"/>`).join('')}${[[34, 30], [60, 22], [44, 14]].map(([x, y]) => `<path d="M${x} ${y}l2 6" stroke="white" stroke-width="0.8"/><circle cx="${x + 2}" cy="${y + 6}" r="1" fill="white"/>`).join('')}`],
    ['Cheese moon', 1, k => `${sky(k, 300, 0.16, 0.32, 0.6, 330)}${STARS}
      <path d="M26 40A26 26 0 0 0 74 40Z" fill="oklch(0.88 0.15 90)"/><path d="M26 40H74" stroke="oklch(0.76 0.15 80)" stroke-width="2"/>
      ${[[40, 50, 4], [56, 46, 3], [50, 58, 2.6], [64, 52, 2], [34, 44, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="oklch(0.76 0.15 80)"/>`).join('')}
      <path d="M58 64L60 76L56 80" stroke="oklch(0.86 0.02 260)" stroke-width="1.6" fill="none"/><rect x="54" y="80" width="6" height="3" fill="oklch(0.86 0.02 260)"/>`],
  ],
  workshop: [
    ['Wrench', -1, k => `${sky(k, 50, 0.26, 0.5, 0.82, 75)}
      <g transform="rotate(-40 50 50)"><rect x="46" y="30" width="8" height="48" rx="3" fill="oklch(0.8 0.02 260)"/><path d="M40 30Q40 18 50 16L50 24H54V16Q60 18 60 30Q60 36 50 36Q40 36 40 30Z" fill="oklch(0.8 0.02 260)"/><circle cx="50" cy="80" r="7" fill="oklch(0.8 0.02 260)"/><circle cx="50" cy="80" r="3" fill="oklch(0.5 0.12 55)"/>${hl('M48 34V74', 1.2, 0.7)}</g>`],
    ['Saw', 1, k => `${sky(k, 55, 0.26, 0.5, 0.82, 80)}
      <path d="M20 40H74L80 58H20Z" fill="oklch(0.85 0.01 260)"/><path d="M20 58${Array.from({ length: 15 }, (_, i) => `L${22 + i * 4} 62L${24 + i * 4} 58`).join('')}" fill="oklch(0.85 0.01 260)"/>
      <path d="M72 36H88Q92 36 92 42V56Q92 62 86 62H76L72 40Z" fill="oklch(0.6 0.16 45)"/><rect x="78" y="44" width="8" height="10" rx="3" fill="oklch(0.26 0.04 50)"/>${hl('M24 44H70', 1.2, 0.8)}`],
    ['Vice', -1, k => `${sky(k, 45, 0.24, 0.46, 0.78, 70)}
      <rect x="-70" y="70" width="240" height="100" fill="oklch(0.44 0.08 55)"/><rect x="22" y="56" width="56" height="14" rx="2" fill="oklch(0.42 0.1 250)"/>
      <rect x="26" y="34" width="12" height="22" fill="oklch(0.42 0.1 250)"/><rect x="58" y="34" width="12" height="22" fill="oklch(0.42 0.1 250)"/><rect x="38" y="36" width="20" height="10" fill="oklch(0.7 0.1 70)"/>
      <path d="M70 44H88M88 36V52" stroke="oklch(0.8 0.02 260)" stroke-width="2.4" stroke-linecap="round"/>`],
    ['Screw', 1, k => `${sky(k, 60, 0.26, 0.5, 0.82, 85)}
      <g transform="rotate(20 50 50)"><ellipse cx="50" cy="24" rx="14" ry="5" fill="oklch(0.8 0.02 260)"/><path d="M42 24H58V26L54 74L50 84L46 74L42 26Z" fill="oklch(0.72 0.02 260)"/><path d="M43 24H57" stroke="oklch(0.4 0.02 260)" stroke-width="2"/>
        ${Array.from({ length: 9 }, (_, i) => `<path d="M${42 + i * 0.4} ${32 + i * 5}L${58 - i * 0.4} ${36 + i * 5}" stroke="oklch(0.5 0.02 260)" stroke-width="1.4"/>`).join('')}</g>`],
    ['Toolbox', -1, k => `${sky(k, 40, 0.26, 0.5, 0.82, 70)}
      <path d="M38 40V32Q38 28 42 28H58Q62 28 62 32V40" stroke="oklch(0.3 0.04 260)" stroke-width="3" fill="none"/><rect x="20" y="40" width="60" height="40" rx="3" fill="oklch(0.62 0.21 27)"/><rect x="20" y="52" width="60" height="3" fill="oklch(0.48 0.18 27)"/><rect x="46" y="50" width="8" height="7" rx="1" fill="oklch(0.85 0.02 260)"/>
      <path d="M30 40L34 26M66 40L74 22" stroke="oklch(0.8 0.02 260)" stroke-width="2.4" stroke-linecap="round"/>${hl('M24 44H76', 1.4, 0.5)}`],
  ],
  throw: [
    ['Bowling', 1, k => `${sky(k, 230, 0.36, 0.6, 0.86, 200)}
      <path d="M-70 76H170V170H-70Z" fill="oklch(0.7 0.1 70)"/>${[[60, 50], [70, 46], [80, 52], [66, 56]].map(([x, y]) => `<path d="M${x} ${y - 16}Q${x + 4} ${y - 16} ${x + 3} ${y - 9}Q${x + 6} ${y} ${x + 3} ${y + 20}H${x - 3}Q${x - 6} ${y} ${x - 3} ${y - 9}Q${x - 4} ${y - 16} ${x} ${y - 16}Z" fill="oklch(0.97 0.01 90)"/><path d="M${x - 3} ${y - 8}H${x + 3}" stroke="oklch(0.6 0.2 27)" stroke-width="1.4"/>`).join('')}
      <circle cx="32" cy="66" r="12" fill="oklch(0.36 0.1 280)"/><circle cx="28" cy="62" r="1.4" fill="${SIL}"/><circle cx="33" cy="60" r="1.4" fill="${SIL}"/><circle cx="31" cy="66" r="1.4" fill="${SIL}"/>${hl('M24 60Q26 56 30 55', 1.4, 0.6)}
      <path d="M6 66H16M8 72H18" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" stroke-linecap="round"/>`],
    ['Mitt', -1, k => `${sky(k, 225, 0.44, 0.68, 0.92, 180)}
      <path d="M28 76Q20 60 24 44Q28 30 40 30Q42 22 50 22Q58 22 60 30Q72 30 74 44Q76 62 66 76Z" fill="oklch(0.58 0.13 50)"/><path d="M36 74Q34 56 38 46M50 72V38M62 74Q66 56 62 46" stroke="oklch(0.44 0.11 45)" stroke-width="1.2" fill="none"/>
      <circle cx="50" cy="50" r="10" fill="oklch(0.98 0.01 90)"/><path d="M42 46Q50 50 42 56M58 44Q50 50 58 56" stroke="oklch(0.6 0.2 27)" stroke-width="1" fill="none"/>`],
    ['Rings', 1, k => `${sky(k, 220, 0.4, 0.64, 0.9, 190)}
      <path d="M-70 80H170V170H-70Z" fill="oklch(0.52 0.13 150)"/><rect x="48" y="40" width="4" height="40" fill="oklch(0.6 0.1 55)"/>
      <ellipse cx="50" cy="74" rx="12" ry="3.4" fill="none" stroke="oklch(0.66 0.22 28)" stroke-width="3"/><ellipse cx="50" cy="68" rx="12" ry="3.4" fill="none" stroke="oklch(0.88 0.16 95)" stroke-width="3"/>
      <g transform="rotate(-30 30 30)"><ellipse cx="30" cy="30" rx="12" ry="4" fill="none" stroke="oklch(0.6 0.15 245)" stroke-width="3"/></g><path d="M14 40l-6 4M18 44l-6 4" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" stroke-linecap="round"/>`],
    ['Shuttle', -1, k => `${sky(k, 230, 0.4, 0.64, 0.9, 200)}
      <g transform="rotate(35 50 50) translate(0 4)"><path d="M42 30L58 30L54 54H46Z" fill="oklch(0.98 0.01 90)"/><path d="M44 30V54M50 30V54M56 30V54" stroke="oklch(0.82 0.01 250)" stroke-width="0.8"/><path d="M42 36H58M43 44H57" stroke="oklch(0.82 0.01 250)" stroke-width="0.8"/>
        <path d="M45 54H55V58Q55 64 50 64Q45 64 45 58Z" fill="oklch(0.62 0.22 28)"/></g><path d="M12 22l10 6M10 30l10 6" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" stroke-linecap="round"/>`],
    ['Javelin', 1, k => `${sky(k, 215, 0.44, 0.68, 0.92, 170)}${SUN(k, 76, 26, 6)}
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.6 0.15 30)"/><path d="M-70 88H170" stroke="oklch(0.98 0.01 90)" stroke-width="1"/>
      <path d="M14 68L80 36" stroke="oklch(0.95 0.01 260)" stroke-width="2.8" stroke-linecap="round"/><path d="M80 36L86 33" stroke="oklch(0.3 0.02 260)" stroke-width="2.8" stroke-linecap="round"/><path d="M40 55.4L48 51.6" stroke="oklch(0.62 0.22 28)" stroke-width="3.4"/>
      <path d="M12 60l-8 4M16 74l-8 4" stroke="oklch(1 0 0 / 0.5)" stroke-width="1.2" stroke-linecap="round"/>`],
  ],
};
for (const [key, list] of Object.entries(MORE)) ROUND[key].push(...list);

// The live pick stays first in each series; the new shots follow it.
export const NEW = {};
for (const [key, list] of Object.entries(ROUND)) {
  SHOTS[key] = [...(SHOTS[key] || []), ...list];
  NEW[key] = list.map(([m]) => m);
}
export { SHOTS, shotIcon };
