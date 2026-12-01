// The way back's glyphs: forty small line shapes (Tom, 2026-11-30).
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
  star(4, 6.5, 1.8), star(4, 6, 3.2, 45), star(5, 6.5, 2.8), star(6, 6.5, 3.4), star(8, 6.5, 3.8),
  spokes(2, 6), spokes(2, 6, 45), spokes(3, 6), spokes(4, 6),
  ring(5.5) + dot(8, 8), poly(4, 6.5) + poly(4, 3.2), ring(6) + ring(3), poly(4, 6.5) + dot(8, 8), poly(4, 6.5) + poly(4, 3.2, 45),
  'M10.5 2.6A5.6 5.6 0 1 0 13.4 10.4A4.4 4.4 0 0 1 10.5 2.6Z',
  'M8 13.2L2.9 8.1A2.9 2.9 0 0 1 8 4.4A2.9 2.9 0 0 1 13.1 8.1Z',
  'M3.5 2.5H12.5L3.5 13.5H12.5Z',
  'M2.5 3.5V12.5L13.5 3.5V12.5Z',
  'M2.5 10.5A5.5 5.5 0 0 1 13.5 10.5Z',
  'M8 2.2C10.2 5.6 12.2 7.6 12.2 9.9A4.2 4.2 0 0 1 3.8 9.9C3.8 7.6 5.8 5.6 8 2.2Z',
  'M8 1.8C11.6 4.4 11.6 11.6 8 14.2C4.4 11.6 4.4 4.4 8 1.8Z',
  'M1.8 8C4.4 4.4 11.6 4.4 14.2 8C11.6 11.6 4.4 11.6 1.8 8Z' + dot(8, 8),
  'M2 9.4C4 5.6 6 5.6 8 8S12 10.4 14 6.6',
  'M2 10.5L4.4 5.5L6.8 10.5L9.2 5.5L11.6 10.5L14 5.5',
  'M8 8.2C8.8 8.2 9 7.2 8.4 6.8C7.4 6.1 6 7 6 8.3C6 10.2 8.4 11.2 10 10C11.9 8.6 11.6 5.6 9.6 4.5C7.2 3.2 3.9 4.6 3.6 7.6C3.2 10.8 5.6 13.4 8.6 13.2',
  dot(8, 4) + dot(4.4, 10.8) + dot(11.6, 10.8),
  dot(5, 5) + dot(11, 5) + dot(5, 11) + dot(11, 11),
  ring(2.6, 8, 5.2) + ring(2.6, 5.4, 9.8) + ring(2.6, 10.6, 9.8),
  ring(2.4, 8, 4.6) + ring(2.4, 11.4, 8) + ring(2.4, 8, 11.4) + ring(2.4, 4.6, 8),
  ring(2.6) + Array.from({ length: 8 }, (_, i) => `M${pt(4.6, i * 45)}L${pt(6.6, i * 45)}`).join(''),
  'M9.6 1.8L4.2 9H8L6.4 14.2L11.8 7H8Z',
];

// The page's pick: the way back and the annex fleuron show the same glyph.
export const PICK = Math.floor(Math.random() * GLYPHS.length);

/** One glyph as an SVG: a white line over a wider ink casing. */
export const glyphSvg = (i = PICK) =>
  `<svg viewBox="0 0 16 16" aria-hidden="true"><path class="case" d="${GLYPHS[i]}"/><path d="${GLYPHS[i]}"/></svg>`;
