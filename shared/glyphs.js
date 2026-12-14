// The way back's glyphs: twenty-three small line shapes.
// Each page load picks one at random.
// Every shape is a path in a 16 by 16 box, centred on 8, 8.

const C = 8;
const f = n => +n.toFixed(2);
/** A point at radius r and angle a in degrees, 0 at the top. */
const pt = (r, a) => `${f(C + r * Math.sin(a * Math.PI / 180))} ${f(C - r * Math.cos(a * Math.PI / 180))}`;
/** A closed shape through the given [radius, angle] corners. @param {[number, number][]} v */
const loop = v => `M${v.map(([r, a]) => pt(r, a)).join('L')}Z`;
const poly = (n, r, rot = 0) => loop(Array.from({ length: n }, (_, i) => [r, rot + i * 360 / n]));
const star = (n, r1, r2, rot = 0) => loop(Array.from({ length: n * 2 }, (_, i) => [i % 2 ? r2 : r1, rot + i * 180 / n]));
const spokes = (n, r, rot = 0) => Array.from({ length: n }, (_, i) => `M${pt(r, rot + i * 180 / n)}L${pt(r, rot + i * 180 / n + 180)}`).join('');
const ring = (r, x = C, y = C) => `M${f(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const dot = (x, y) => ring(0.9, x, y);

export const GLYPHS = [
  poly(3, 6), poly(3, 6, 180), poly(4, 6), poly(4, 6.4, 45), poly(5, 6), poly(6, 6), poly(6, 6, 30), poly(8, 6, 22.5), ring(5.5),
  star(4, 6, 3.2, 45), star(8, 6.5, 3.8),
  spokes(4, 6),
  ring(5.5) + dot(8, 8), poly(4, 6.5) + poly(4, 3.2), ring(6) + ring(3), poly(4, 6.5) + dot(8, 8), poly(4, 6.5) + poly(4, 3.2, 45),
  'M3.5 2.5H12.5L3.5 13.5H12.5Z',
  'M2.5 3.5V12.5L13.5 3.5V12.5Z',
  'M2 9.4C4 5.6 6 5.6 8 8S12 10.4 14 6.6',
  'M2 10.5L4.4 5.5L6.8 10.5L9.2 5.5L11.6 10.5L14 5.5',
  'M8 8.2C8.8 8.2 9 7.2 8.4 6.8C7.4 6.1 6 7 6 8.3C6 10.2 8.4 11.2 10 10C11.9 8.6 11.6 5.6 9.6 4.5C7.2 3.2 3.9 4.6 3.6 7.6C3.2 10.8 5.6 13.4 8.6 13.2',
  ring(2.4, 8, 4.6) + ring(2.4, 11.4, 8) + ring(2.4, 8, 11.4) + ring(2.4, 4.6, 8),
];

// The page's pick: the way back and the annex fleuron show the same glyph.
export const PICK = Math.floor(Math.random() * GLYPHS.length);

/** One glyph as an SVG: a white line over a wider ink casing. */
export const glyphSvg = (i = PICK) =>
  `<svg viewBox="0 0 16 16" aria-hidden="true"><path class="case" d="${GLYPHS[i]}"/><path d="${GLYPHS[i]}"/></svg>`;

// The full keyboard: a case and three rows of keys in a 40 by 24 box.
// The desk and the nudge show the same drawing.
const KEYS = 'M4 5h3v3H4zM8 5h3v3H8zM12 5h3v3h-3zM16 5h3v3h-3zM20 5h3v3h-3zM24 5h3v3h-3zM28 5h3v3h-3zM32 5h3v3h-3zM5 10h3v3H5zM9 10h3v3H9zM13 10h3v3h-3zM17 10h3v3h-3zM21 10h3v3h-3zM25 10h3v3h-3zM29 10h3v3h-3zM7 15h3v3H7zM11 15h3v3h-3zM15 15h10v3H15zM26 15h3v3h-3zM30 15h3v3h-3z';
/**
 * The keyboard as an SVG string; its lines take currentColor.
 * A label makes it an image; no label hides it from screen readers.
 * @param {string} [label] @param {string} [cls]
 */
export const keyboardSvg = (label = '', cls = '') =>
  `<svg viewBox="0 0 40 24"${cls ? ` class="${cls}"` : ''} fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>`
  + `<rect x="1" y="2" width="38" height="20" rx="2.5"/><g class="kb-keys"><path d="${KEYS}"/></g></svg>`;

// Icons for nudges that are not about a control, in a 16 box, centred on 8, 8.
/** @type {Record<string, string>} */
export const NUDGE_ICONS = {
  info: '<circle cx="8" cy="8" r="6.5"/><path d="M8 7v4.5"/><circle class="solid" cx="8" cy="4.8" r="0.9"/>',
  sound: '<path d="M2 6h2.5L8 3v10L4.5 10H2zM10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.4 6.4 0 0 1 0 9"/>',
  look: '<path d="M1.5 8.2C3.3 5.2 5.5 3.7 8 3.7s4.7 1.5 6.5 4.5c-1.8 2.9-4 4.3-6.5 4.3S3.3 11.1 1.5 8.2z"/><circle cx="8" cy="8" r="2.8"/><circle class="solid" cx="8.5" cy="7.5" r="1.3"/>',
  wait: '<path d="M4 1.5h8M4 14.5h8M5 1.5c0 3.6 3 4.4 3 6.5s-3 2.9-3 6.5M11 1.5c0 3.6-3 4.4-3 6.5s3 2.9 3 6.5"/><path class="solid" d="M6.1 13.6c.5-1.4 1.1-2.1 1.9-2.3.8.2 1.4.9 1.9 2.3z"/>',
  settings: '<path d="M1.5 5h13M1.5 11h13"/><circle class="solid" cx="5" cy="5" r="2"/><circle class="solid" cx="11" cy="11" r="2"/>',
  slowtv: '<path d="M5 1.5 8 4.5l3-3"/><rect x="1.5" y="4.5" width="13" height="10" rx="2.2"/><path d="M4.5 8.8q3.5 3.4 7 0"/>',
  spark: '<path class="solid" d="M8 1.5 9.4 6.6 14.5 8 9.4 9.4 8 14.5 6.6 9.4 1.5 8 6.6 6.6z"/>',
  time: '<circle cx="8" cy="8" r="6.5"/><path d="M8 4v4l2.8 1.8"/>',
  daytime: '<path d="M1.5 11.5h13M4.5 11.5a3.5 3.5 0 0 1 7 0M8 3v2M3.2 5.2l1.4 1.4M12.8 5.2l-1.4 1.4"/>',
  shuffle: '<path d="M1.5 4.5h3l6 7h4M1.5 11.5h3l1.8-2.1M9.7 6.6l1.8-2.1h3M12.5 2.5l2 2-2 2M12.5 9.5l2 2-2 2"/>',
  loop: '<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M12.5 1.5v3h-3"/>',
  auto: '<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M12.5 1.5v3h-3"/><path class="solid" d="M6.6 5.6v4.8L10.4 8z"/>',
  rest: '<path d="M13.5 10A6 6 0 1 1 6 2.5a5 5 0 0 0 7.5 7.5z"/>',
  live: '<path d="M1.5 8.5h3l1.8-4 3 7.5 1.8-3.5h3.4"/>',
  camera: '<rect x="1.5" y="4.5" width="13" height="9" rx="2"/><path d="M5.5 4.5 6.5 2.5h3l1 2"/><circle cx="8" cy="9" r="2.5"/>',
  headphones: '<path d="M2.5 10V8a5.5 5.5 0 0 1 11 0v2"/><rect x="1.5" y="9.5" width="3" height="5" rx="1.2"/><rect x="11.5" y="9.5" width="3" height="5" rx="1.2"/>',
  tilt: '<rect x="4.5" y="2.5" width="7" height="11" rx="1.5" transform="rotate(-18 8 8)"/><path d="M1.5 13a6 6 0 0 0 3 1.5M14.5 3a6 6 0 0 0-3-1.5"/>',
  fullscreen: '<path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4"/>',
  science: '<path d="M6 1.5h4M6.5 1.5v4.5L2.5 13a1 1 0 0 0 .9 1.5h9.2a1 1 0 0 0 .9-1.5L9.5 6V1.5M4.3 10h7.4"/>',
  secret: '<circle cx="8" cy="8" r="6.5"/><circle class="solid" cx="8" cy="6.6" r="1.6"/><path class="solid" d="M7.2 7.2h1.6l.6 3.8H6.6z"/>',
  egg: '<path d="M8 1.5c-2.8 0-5 4.4-5 7.6a5 5 0 0 0 10 0c0-3.2-2.2-7.6-5-7.6z"/><path d="M3.2 8.8 5 10.2l1.5-1.5L8 10.2l1.5-1.5 1.5 1.5 1.8-1.4"/>',
};
/**
 * A nudge icon as an SVG string; its lines take currentColor.
 * @param {string} name A key of NUDGE_ICONS.
 */
export const nudgeIconSvg = name =>
  `<svg class="nudge-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NUDGE_ICONS[name.trim().toLowerCase()] ?? ''}</svg>`;
