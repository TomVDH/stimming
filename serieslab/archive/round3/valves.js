import { P, FIELD, SIL, sky, glow, dots, STARS, hl, gear, SUN, MOON } from '../../round2-kit.js';

export default [
  // A wooden cathedral radio on a table, its dial lit amber.
  ['Radio', -1, k => `${sky(k, 145, 0.3, 0.56, 0.86, 100)}
    <path d="M-70 80H170V170H-70Z" fill="oklch(0.4 0.06 50)"/><path d="M-70 80H170" stroke="oklch(0.52 0.07 55)" stroke-width="1.4"/>
    <path d="M24 80V46Q24 16 50 16Q76 16 76 46V80Z" fill="oklch(0.5 0.11 50)"/>
    <path d="M30 60V46Q30 24 50 24Q70 24 70 46V60Z" fill="oklch(0.28 0.05 40)"/>
    <path d="M40 26V60M50 23V60M60 26V60" stroke="oklch(0.5 0.11 50)" stroke-width="2.6"/>
    ${glow(k, 50, 69, 9, 'oklch(0.9 0.15 80)', 0.7)}<circle cx="50" cy="69" r="5.4" fill="oklch(0.92 0.12 85)"/>
    <path d="M50 69L53 65" stroke="${SIL}" stroke-width="1" stroke-linecap="round"/>
    <circle cx="34" cy="70" r="3.6" fill="oklch(0.3 0.04 40)"/><circle cx="66" cy="70" r="3.6" fill="oklch(0.3 0.04 40)"/>
    ${hl('M28 52Q28 28 42 21', 1.6, 0.5)}`, { zoom: 0.82 }],
  // A reel-to-reel tape deck, tape running past the head, the record lamp on.
  ['Reels', 1, k => {
    const reel = (x, p) => `<circle cx="${x}" cy="40" r="15" fill="oklch(0.84 0.02 250)" stroke="oklch(0.62 0.02 250)" stroke-width="1"/><circle cx="${x}" cy="40" r="${p}" fill="oklch(0.36 0.06 45)"/><circle cx="${x}" cy="40" r="4.4" fill="oklch(0.84 0.02 250)"/><circle cx="${x}" cy="40" r="1.6" fill="${SIL}"/>`;
    return `${sky(k, 150, 0.34, 0.6, 0.88, 120)}
      <path d="M-70 84H170V170H-70Z" fill="oklch(0.42 0.05 60)"/>
      <rect x="14" y="20" width="72" height="64" rx="4" fill="oklch(0.3 0.02 250)"/>
      ${reel(33, 11)}${reel(67, 6.4)}
      <path d="M25.6 48L40 66H60L71.6 44.6" stroke="oklch(0.36 0.06 45)" stroke-width="1.2" fill="none"/>
      <circle cx="40" cy="66" r="2.4" fill="oklch(0.8 0.02 250)"/><circle cx="60" cy="66" r="2.4" fill="oklch(0.8 0.02 250)"/>
      <rect x="44" y="63" width="12" height="7" rx="1" fill="oklch(0.8 0.02 250)"/>
      <rect x="62" y="74" width="7" height="4" rx="1" fill="oklch(0.55 0.02 250)"/><rect x="72" y="74" width="7" height="4" rx="1" fill="oklch(0.55 0.02 250)"/>
      ${glow(k, 24, 76, 5, 'oklch(0.66 0.24 27)', 0.8)}<circle cx="24" cy="76" r="2.2" fill="oklch(0.7 0.22 27)"/>
      ${hl('M21 32Q24 26 30 25.4', 1.4, 0.6)}`;
  }, { zoom: 0.8 }],
  // A broadcast microphone on its stand under a warm spotlight.
  ['Microphone', -1, k => `${sky(k, 155, 0.14, 0.28, 0.5, 190)}
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.22 0.04 170)"/>
    ${glow(k, 50, 38, 28, 'oklch(0.92 0.12 95)', 0.4)}
    <rect x="48.4" y="62" width="3.2" height="24" fill="${SIL}"/><ellipse cx="50" cy="86" rx="14" ry="3.4" fill="${SIL}"/>
    <path d="M33 40V54Q33 64 50 64Q67 64 67 54V40" stroke="${SIL}" stroke-width="2.6" fill="none"/>
    <circle cx="33" cy="40" r="2.4" fill="${SIL}"/><circle cx="67" cy="40" r="2.4" fill="${SIL}"/>
    <rect x="38" y="16" width="24" height="44" rx="12" fill="oklch(0.82 0.02 250)"/>
    <path d="M40.4 26H59.6M38.6 31H61.4M38 36H62M38 46H62M38.6 51H61.4" stroke="oklch(0.6 0.02 250)" stroke-width="1.6"/>
    <rect x="37" y="39" width="26" height="4" rx="1" fill="oklch(0.66 0.02 250)"/>
    ${hl('M41 26Q42 20 47 18.4', 1.6, 0.7)}`, { zoom: 0.9 }],
  // Big over-ear headphones, the cable trailing off, a green power lamp lit.
  ['Headphones', 1, k => `${sky(k, 140, 0.28, 0.52, 0.82, 70)}
    ${glow(k, 50, 50, 22, 'oklch(0.92 0.14 120)', 0.3)}
    <path d="M25 54V40Q25 16 50 16Q75 16 75 40V54" stroke="${SIL}" stroke-width="5" fill="none"/>
    <path d="M30 34Q33 22 50 21.4Q67 22 70 34" stroke="oklch(0.5 0.04 40)" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M25 76Q24 90 40 88T76 94" stroke="${SIL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <rect x="17" y="48" width="16" height="28" rx="7" fill="oklch(0.6 0.19 28)"/><rect x="30" y="50" width="6" height="24" rx="3" fill="oklch(0.28 0.03 260)"/>
    <rect x="67" y="48" width="16" height="28" rx="7" fill="oklch(0.6 0.19 28)"/><rect x="64" y="50" width="6" height="24" rx="3" fill="oklch(0.28 0.03 260)"/>
    ${glow(k, 25, 62, 4.6, 'oklch(0.85 0.2 145)', 0.9)}<circle cx="25" cy="62" r="2.2" fill="oklch(0.9 0.18 145)"/>
    ${hl('M20 56Q20 51 23 50', 1.4, 0.6)}`, { zoom: 0.84 }],
  // A loudspeaker cabinet, woofer and tweeter, sound rolling off both sides.
  ['Speaker', -1, k => `${sky(k, 155, 0.22, 0.44, 0.74, 200)}
    <path d="M-70 86H170V170H-70Z" fill="oklch(0.3 0.04 200)"/>
    <g stroke="oklch(1 0 0 / 0.5)" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M80 48A16 16 0 0 1 80 72M86 42A24 24 0 0 1 86 78"/><path d="M20 48A16 16 0 0 0 20 72M14 42A24 24 0 0 0 14 78"/></g>
    <rect x="26" y="18" width="48" height="68" rx="3" fill="oklch(0.36 0.06 45)"/>
    <circle cx="50" cy="31" r="6.4" fill="oklch(0.2 0.02 260)"/><circle cx="50" cy="31" r="3.4" fill="oklch(0.5 0.02 260)"/>
    <circle cx="50" cy="60" r="18" fill="oklch(0.2 0.02 260)"/>
    <circle cx="50" cy="60" r="14.6" fill="${k.rad([[0, 'oklch(0.52 0.02 260)'], [1, 'oklch(0.3 0.02 260)']], 0.5, 0.5, 0.5)}"/>
    <circle cx="50" cy="60" r="5.6" fill="oklch(0.42 0.02 260)"/>
    ${glow(k, 50, 81, 4, 'oklch(0.85 0.2 145)', 0.9)}<circle cx="50" cy="81" r="2" fill="oklch(0.92 0.17 145)"/>
    ${hl('M38 52Q40 46 46 44', 1.4, 0.4)}`, { zoom: 0.8 }],
];
