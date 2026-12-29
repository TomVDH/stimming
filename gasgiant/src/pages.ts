// The briefing's papers on the star: a logbook, a printout, a circular, two figures, a newspaper and a journal's page. Each is drawn on one canvas at its cut.
import type { CanvasTexture, RenderTarget, WebGPURenderer } from 'three/webgpu';
import { h13, vn } from '../../shared/star/noise.js';
import { FACES, loadFaces, makeHand, makeWriter } from './hand.js';
import type { Pen } from './hand.js';
import * as PRESS from './press.js';
import { morePages, onShot } from './more.js';
import { pagesAbroad } from './abroad.js';

// A single page and an open spread in pixels. The book's fold is at the middle of a spread.
const SIZES = [[1600, 1200], [2400, 1500]], [W, H] = SIZES[0], LEAF = 1200;
// The scientific papers. The device supplies this face.
const TIMES = '"Times New Roman", Times, serif';
// A page is a scan, or a photocopy with `copy`. A `spread` has two pages. A `flat` one has creases and no spine. Its age, 0 to 1, stains it.
// The lamp shows a `lit` page's surface. Ink darkens its paper, and the pen dents it.
// The camera on a page: the frame's middle and height in page pixels, its tilt in radians, and how far it slides in the shot.
export interface Page { at: [number, number]; tall: number; turn: number; slide: [number, number]; paper: string; copy?: boolean; spread?: boolean; flat?: boolean; lit?: boolean; age: number; draw(c: CanvasRenderingContext2D, hand: ReturnType<typeof makeHand>): void }

const print = (c: CanvasRenderingContext2D, px: number, style = '') => { c.font = `${style} ${px}px ${TIMES}`; };
// Splits a long word between two consonants, at the last place that fits. Null: no such place.
function split(c: CanvasRenderingContext2D, word: string, room: number) {
  if (!/^[a-z]{6,}[.,;]?$/.test(word)) return null;
  for (let i = word.length - 3; i >= 3; i--) {
    if (!/[aeiouy][^aeiouy.,;]$/.test(word.slice(0, i)) || !/^[^aeiouy][aeiouylr]/.test(word.slice(i)) || /[tscpwg]h|ck|qu/.test(word.slice(i - 1, i + 1))) continue;
    if (c.measureText(`${word.slice(0, i)}-`).width <= room) return [`${word.slice(0, i)}-`, word.slice(i)];
  }
  return null;
}
// Breaks a paragraph into lines of words.
function wrap(c: CanvasRenderingContext2D, text: string, wide: number, indent: number) {
  const lines: string[][] = [[]];
  for (const word of text.split(' ')) {
    const line = lines.at(-1)!, room = wide - (lines.length === 1 ? indent : 0);
    if (!line.length || c.measureText([...line, word].join(' ')).width <= room) { line.push(word); continue; }
    const left = room - c.measureText(`${line.join(' ')} `).width, parts = left > 0.12 * wide ? split(c, word, left) : null;
    if (parts) line.push(parts[0]);
    lines.push([parts ? parts[1] : word]);
  }
  return lines;
}
// Sets one line. A full line reaches both edges.
function place(c: CanvasRenderingContext2D, words: string[], x: number, y: number, wide: number, full: boolean) {
  const gap = full && words.length > 1 ? (wide - c.measureText(words.join('')).width) / (words.length - 1) : c.measureText(' ').width;
  for (const word of words) { c.fillText(word, x, y); x += c.measureText(word).width + gap; }
}
// Sets a paragraph to a full measure. Returns the next line's foot.
function set(c: CanvasRenderingContext2D, text: string, x: number, y: number, wide: number, lead: number, indent = 44) {
  wrap(c, text, wide, indent).forEach((words, i, all) => {
    const inset = i ? 0 : indent;
    place(c, words, x + inset, y, wide - inset, i < all.length - 1);
    y += lead;
  });
  return y;
}
// Sets a story down a row of columns, each from its first line's foot to its last. A short story opens its lines, then its columns end level.
// Text past the last column is cut. Returns the lowest line's foot.
function flow(c: CanvasRenderingContext2D, text: string[], cols: [x: number, top: number, foot: number][], wide: number, lead: number, indent = 22, more = '') {
  const lines = text.flatMap(part => wrap(c, part, wide, indent).map((words, i, all) => ({ words, inset: i ? 0 : indent, full: i < all.length - 1 })));
  const room = (l: number, less = 0) => cols.reduce((n, [, top, foot]) => n + Math.max(0, Math.floor((foot - less - top) / l) + 1), 0);
  let step = lead, less = 0, low = 0;
  while (step < lead * 1.14 && room(step + 0.2) >= lines.length) step += 0.2;
  while (room(step, less + step) >= lines.length) less += step;
  const cut = lines.length > room(step, less);
  let i = 0;
  for (const [x, top, foot] of cols) for (let y = top; y <= foot - less && i < lines.length; y += step, i++) {
    const { words, inset, full } = lines[i];
    low = Math.max(low, y);
    if (cut && more && i === room(step, less) - 1) c.fillText(more, x + (wide - c.measureText(more).width) / 2, y);
    else place(c, words, x + inset, y, wide - inset, full);
  }
  return low;
}
const middle = (c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, style = 'bold') => {
  print(c, px, style);
  c.textAlign = 'center';
  c.fillText(text, x, y);
  c.textAlign = 'left';
};
const right = (c: CanvasRenderingContext2D, text: string, x: number, y: number) => {
  c.textAlign = 'right';
  c.fillText(text, x, y);
  c.textAlign = 'left';
};
// A row of a table: each cell ends at its column's edge.
const row = (c: CanvasRenderingContext2D, cells: string[], ends: number[], y: number) => cells.forEach((s, i) => right(c, s, ends[i], y));
// Draws a part of a page at its own scale, from its own corner.
function inset(c: CanvasRenderingContext2D, x: number, y: number, k: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  draw();
  c.restore();
}
// The list at a paper's end.
function sources(c: CanvasRenderingContext2D, list: string[], x: number, y: number, wide: number) {
  middle(c, 'REFERENCES', x + wide / 2, y, 23, '');
  list.forEach((s, i) => c.fillText(s, x, y + 34 + 28 * i));
}
// The middle of an event: the first one's time, and the days between two.
const EVENT = 258, FIRST = Date.UTC(1957, 6, 21, 8, 36);
const julian = (n: number) => (FIRST / 864e5 + 2440587.5 + n * EVENT).toFixed(3);
// The events that cloud hid.
const LOST = [3, 8, 16, 19, 24, 27, 34, 41, 45, 50];
// The error of one timing in days: plates, then a photoelectric cell, then a digital camera.
const timing = (n: number) => (n < 18 ? 0.011 : n < 40 ? 0.004 : 0.001) * (1 + 0.25 * stray(n));
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const eventDay = (n: number) => {
  const d = new Date(FIRST + n * EVENT * 864e5);
  return `${d.getUTCFullYear()} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}`;
};
// A fixed scatter from -1 to 1.
const stray = (n: number) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return 2 * (s - Math.floor(s)) - 1; };

// Near a normal spread, with a width of 1.
const noise = (n: number) => stray(n) + stray(n + 101) + stray(n + 211);

function axes(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, across: string[], up: string[], side: string, foot: string) {
  c.lineWidth = 3;
  c.strokeRect(x, y, w, h);
  print(c, 34);
  c.textAlign = 'center';
  c.fillText(foot, x + w / 2, y + h + 82);
  c.save();
  c.translate(x - 108, y + h / 2);
  c.rotate(-Math.PI / 2);
  c.fillText(side, 0, 0);
  c.restore();
  across.forEach((s, i) => {
    const at = x + w * i / (across.length - 1);
    c.fillRect(at - 1, y + h - 16, 2.5, 16);
    c.fillText(s, at, y + h + 38);
  });
  c.textAlign = 'right';
  up.forEach((s, i) => {
    const at = y + h - h * i / (up.length - 1);
    c.fillRect(x, at - 1, 16, 2.5);
    c.fillText(s, x - 14, at + 10);
  });
  c.textAlign = 'left';
}

// A news photograph of the star field, in dots of ink. An arrow points at the star.
function halftone(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const field = Array.from({ length: 46 }, (_, i) => [w * (0.5 + 0.5 * stray(i * 3 + 1)), h * (0.5 + 0.5 * stray(i * 3 + 2)), 3 + 6 * Math.abs(stray(i * 3 + 3)) ** 4]);
  const sx = 0.45 * w, sy = 0.52 * h, step = 5;
  field.push([sx, sy, 15]);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let j = 0; j * step * 0.707 < h; j++) for (let i = 0; i * step * 1.414 < w; i++) {
    const u = (i + (j % 2) / 2) * step * 1.414, v = j * step * 0.707;
    let light = 0.2 + 0.05 * stray(j * 211 + i);
    for (const [a, b, r] of field) light += Math.exp(-((u - a) ** 2 + (v - b) ** 2) / (r * r));
    const ink = step * 0.8 * Math.sqrt(Math.max(0, 1 - light));
    c.beginPath();
    c.arc(x + u, y + v, ink, 0, 7);
    c.fill();
  }
  c.restore();
  // The printer cut the arrow in white.
  const ink = c.fillStyle;
  c.fillStyle = c.strokeStyle = '#c8c2b0';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(x + sx + 118, y + sy - 88);
  c.lineTo(x + sx + 42, y + sy - 31);
  c.stroke();
  c.beginPath();
  c.moveTo(x + sx + 22, y + sy - 16);
  c.lineTo(x + sx + 56, y + sy - 26);
  c.lineTo(x + sx + 40, y + sy - 47);
  c.fill();
  c.fillStyle = ink;
}

// The star's path round its middle, in the figure's pixels, and its mean place at each step.
const path = (a: number, k = 1) => [k * 152 * Math.cos(a) + 34 * Math.sin(a), k * 108 * Math.sin(a) - 30 * Math.cos(a)];
const orbit = (i: number) => path(i * 0.2417 + 0.05 * stray(i), 1 + 0.028 * noise(i + 40));

// The line at the head of a journal's page. An even page is on the left.
function strip(c: CanvasRenderingContext2D, name: string, date: string, page: number) {
  const x = page % 2 ? LEAF : 0;
  print(c, 27);
  c.fillText(x ? name : String(page), x + 90, 86);
  right(c, x ? String(page) : name, x + 1110, 86);
  middle(c, date, x + 600, 86, 27, '');
  c.fillRect(x + 90, 102, 1020, 2);
}
function clockPaper(c: CanvasRenderingContext2D, hand: ReturnType<typeof makeHand>) {
  c.fillStyle = c.strokeStyle = '#1f1f24';
  const wide = 490, text = (parts: string[], x: number, top: number, foot: number, less = 0) => {
    print(c, 27);
    return flow(c, parts, [[x + 90, top, foot], [x + 620, top, foot - less]], wide, 33, 30);
  };
  strip(c, 'Vol. 108, No. 6', '1996 December', 1874);
  middle(c, 'Forty Years of S 4417', 600, 186, 62);
  middle(c, 'P. Westergaard, C. Maridat and S. Ansari', 600, 236, 32, '');
  inset(c, 0, 200, 0.8, () => {
  c.fillStyle = c.strokeStyle = '#1f1f24';
  const x = 260, y = 100, w = 1140, h = 700, px = (t: number) => x + w * (t + 3) / 6, py = (v: number) => y + h * (1.06 - v) / 0.12;
  axes(c, x, y, w, h, ['\u22123', '\u22122', '\u22121', '0', '1', '2', '3'], ['0.94', '0.96', '0.98', '1.00', '1.02', '1.04', '1.06'], 'Relative flux', 'Hours from mid-event');
  // The event lasts 3.2 hours, with an edge of half an hour.
  const step = (t: number) => Math.min(1, Math.max(0, (1.6 - Math.abs(t)) / 0.5));
  c.setLineDash([16, 13]);
  c.lineWidth = 3;
  c.beginPath();
  for (let t = -3; t <= 3.01; t += 0.05) c.lineTo(px(t), py(1 - 0.041 * step(t) * (1 - 0.08 * t * t)));
  c.stroke();
  c.setLineDash([]);
  // One picture each four minutes. Air and the camera scatter each point by 0.25 percent, but not the ones in the event.
  for (let i = 0; i < 90; i++) {
    const t = -2.97 + i / 15, up = step(t);
    c.beginPath();
    c.arc(px(t), py(1 + 0.041 * up + 0.0025 * noise(i) * (up === 1 ? 0 : 1)), 6.5, 0, 7);
    c.fill();
  }
  // The error of one point.
  c.fillRect(px(-2.7) - 1.5, py(1.0225), 3, py(1.0175) - py(1.0225));
  for (const v of [1.0225, 1.0175]) c.fillRect(px(-2.7) - 8, py(v) - 1.5, 16, 3);
  print(c, 40, 'italic');
  c.fillText('measured', px(-2.8), py(1.036));
  c.fillText('a planet', px(-2.8), py(0.966));
  print(c, 40, 'bold');
  c.fillText('Fig. 3.', 260, 950);
  print(c, 40);
  c.fillText('S 4417 on 1996 May 27. Dashed: a planet of the same size.', 400, 950);
  hand.ring(px(0), py(1.041), 290, 44, 5);
  hand.write('no scatter', px(1.58), py(1.047), 40);
  });
  text(PRESS.CLOCK_A, 0, 1014, 1430);
  strip(c, 'Forty Years of S 4417', '1996 December', 1875);
  inset(c, LEAF, 40, 0.8, () => {
  c.fillStyle = c.strokeStyle = '#1f1f24';
  const x = 260, y = 140, w = 1140, h = 560, mid = y + h / 2;
  axes(c, x, y, w, h, ['1957', '1967', '1977', '1987', '1997'], ['\u221230', '\u221215', '0', '15', '30'], 'O \u2212 C (minutes)', 'Year');
  for (let n = 0; n < 56; n++) {
    if (LOST.includes(n)) continue;
    const at = x + w * (0.55 + n * EVENT / 365.25) / 40, bar = timing(n) * 1440 * h / 60;
    c.fillRect(at - 1.5, mid - bar, 3, 2 * bar);
    for (const s of [-1, 1]) c.fillRect(at - 6, mid + s * bar - 1.5, 12, 3);
    c.beginPath();
    c.arc(at, mid, 7, 0, 7);
    c.fill();
  }
  print(c, 40, 'bold');
  c.fillText('Fig. 4.', 260, 860);
  print(c, 40);
  c.fillText('Observed minus calculated times of 46 events.', 400, 860);
  c.fillText('Bars: the error of one timing.', 260, 910);
  hand.write('a clock?', 1010, mid - 120, 62);
  hand.rule(1000, mid - 112, 930, mid - 58, 4.5);
  });
  text(PRESS.CLOCK_B, LEAF, 830, 1430, 190);
  sources(c, PRESS.REFS_96, LEAF + 620, 1330, wide);
}

// The two observers' hands, through all the years. P. Westergaard has a dip pen, C. Maridat a ballpoint.
const WESTERGAARD: Pen = { ink: [0.17, 0.17, 0.19], face: FACES[1957], width: 0.055, lean: 0.03, wide: 1.03, loose: 1.4, flow: 1 };
const MARIDAT: Pen = { ink: [0.17, 0.2, 0.31], face: FACES.later, width: 0.045, lean: 0.1, wide: 0.94, loose: 1.1, flow: 0.25, own: true };
const RED: Partial<Pen> = { ink: [0.72, 0.2, 0.18], flow: 0.6 };
// Ink on top of a photocopy. Only the blue of the sheet carries it, so it takes no toner.
const BIRO: Partial<Pen> = { ink: [1, 1, 0.24], flow: 0.1, width: 0.055 };
// One night's entry: how the pen and the writer are, and the cell with a smear or a bleed.
interface Night { load?: number; tired?: number; smear?: number; bleed?: number }

// Drawings in the logbook's margin, as lines of points. y runs down.
const turned = (lines: number[][][], a: number) => lines.map(line => line.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]));
const CHAIR = [[[0.08, 0], [0.11, 0.3], [0.12, 0.63]], [[0.09, 0.02], [0.09, 0.4]], [[0.42, 0.03], [0.4, 0.32], [0.45, 0.6]], [[0.08, 0.08], [0.25, 0.13], [0.42, 0.09]], [[0.1, 0.22], [0.26, 0.25], [0.41, 0.21]], [[0.1, 0.36], [0.26, 0.38], [0.42, 0.35]],
  [[0.1, 0.63], [0.46, 0.6]], [[0.44, 0.59], [0.7, 0.75]], [[0.7, 0.73], [0.3, 0.79]], [[0.32, 0.8], [0.11, 0.62]], [[0.22, 0.64], [0.4, 0.76]], [[0.32, 0.63], [0.5, 0.75]], [[0.4, 0.62], [0.59, 0.74]],
  [[0.13, 0.65], [0.08, 1.2], [-0.06, 2.1], [-0.16, 2.12]], [[0.31, 0.79], [0.3, 1.4], [0.2, 2.28], [0.08, 2.31]], [[0.67, 0.75], [0.78, 1.3], [0.98, 2.1], [1.1, 2.1]], [[0.68, 0.8], [0.8, 1.34]], [[0.46, 0.79], [0.5, 1.1], [0.44, 1.5], [0.62, 1.9], [0.74, 1.88]],
  [[0.56, 0.77], [0.66, 1.2], [0.58, 1.6], [0.72, 2.36], [0.84, 2.38]], [[0.04, 1.46], [0.31, 1.5]]];
const CUP = [[[0, 0.1], [0.32, 0.18], [0.64, 0.1], [0.32, 0.03], [0, 0.1]], [[0, 0.1], [0.05, 0.4], [0.2, 0.56], [0.45, 0.56], [0.59, 0.4], [0.64, 0.1]], [[0.63, 0.2], [0.8, 0.16], [0.78, 0.38], [0.57, 0.42]],
  [[0.2, 0.56], [0.13, 0.76], [0.22, 0.98], [0.06, 1.02]], [[0.22, 0.98], [0.32, 1.04]], [[0.44, 0.56], [0.55, 0.72], [0.44, 0.94], [0.32, 0.92]], [[0.44, 0.94], [0.56, 1]], [[0.3, -0.06], [0.24, -0.2], [0.35, -0.32], [0.28, -0.48]]];
// It has one finger too many.
const HAND = [[[0.02, 1.02], [0.03, 0.76], [-0.12, 0.6], [-0.25, 0.42], [-0.17, 0.35], [0, 0.52], [0.01, 0.22], [0.06, 0.14], [0.1, 0.22], [0.12, 0.46], [0.13, 0.08], [0.18, 0], [0.23, 0.08], [0.23, 0.45], [0.26, 0.07], [0.31, 0], [0.35, 0.08], [0.34, 0.46], [0.39, 0.14], [0.44, 0.08], [0.47, 0.17], [0.44, 0.5], [0.51, 0.3], [0.57, 0.27], [0.58, 0.36], [0.5, 0.68], [0.44, 0.82], [0.46, 1.04]], [[0.1, 0.72], [0.24, 0.66], [0.38, 0.7]]];
const SHOE = [[[0, 1], [0.02, 0.62]], [[0.02, 0.62], [0.18, 0.65], [0.34, 0.62]], [[0.34, 0.62], [0.38, 0.8], [0.62, 0.87], [0.74, 1]], [[0, 1], [0.36, 1.02], [0.74, 1]], [[0.02, 1.01], [0.02, 1.08]], [[0.02, 1.08], [0.2, 1.08]], [[0.2, 1.08], [0.2, 1.02]], [[0.33, 0.71], [0.44, 0.68]], [[0.38, 0.8], [0.49, 0.74]],
  [[0.12, 0.63], [0.13, 0.4], [0.08, 0.2], [-0.08, 0.04], [-0.12, -0.14]], [[0.24, 0.63], [0.22, 0.42], [0.27, 0.22], [0.4, 0.06], [0.42, -0.12]], [[0.1, 0.26], [0.16, 0.02], [0.12, -0.2]], [[0.25, 0.3], [0.46, 0.18], [0.6, 0.17]], [[-0.04, 0.08], [-0.2, 0.06]], [[0.15, 0.04], [0.25, -0.1]], [[0.37, 0.09], [0.54, -0.02]], [[0.14, -0.06], [0.04, -0.17]]];
// Blocks in a pile. One side of each is dark.
const BLOCKS = [[0, 0], [1, 0.02], [0.5, -0.75], [0.53, -1.52]].flatMap(([x, y]) => {
  const p = [[0, 0.25], [0.5, 0], [1, 0.25], [0.5, 0.5], [0, 0.75], [0.5, 1], [1, 0.75]].map(([a, b]) => [x + a, y + b]), edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [3, 5], [2, 6], [4, 5], [5, 6]];
  return [...edges.map(([a, b]) => [p[a], p[b]]), ...[1, 2, 3, 4].map(i => [[x + 0.12 * i, y + 0.31 + 0.06 * i], [x + 0.12 * i - 0.05, y + 0.72 + 0.06 * i]])];
});

const PAGES: Page[] = [
  // 1957: the observer's logbook.
  { at: [835, 545], tall: 880, turn: 0.05, slide: [26, 14], paper: '#cfccc4', lit: true, age: 1, draw(c) {
    c.strokeStyle = '#8f8d88';
    c.lineWidth = 1.5;
    for (let y = 150; y < H; y += 74) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (const x of [190, 520, 740, 980]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    // Two observers keep the book. The second writes every other line.
    const first = makeWriter(c, 5, WESTERGAARD), second = makeWriter(c, 71, MARIDAT);
    const row = (y: number, cells: string[], pen = first, night: Night = {}) => cells.forEach((s, i) => pen.write(s, [220, 545, 765, 1010][i] + 7 * stray(y + i), y, 42, { load: i ? undefined : night.load, tired: night.tired, smear: night.smear === i, bleed: night.bleed === i, room: [290, 180, 215, 130][i] }));
    first.write('S 4417', 220, 66, 52);
    // Photoelectric magnitudes: a smaller number is a brighter star. The moon was full on 11 July.
    row(140, ['Date', 'P.S.T.', 'Sky', 'Mag.'], first, { load: 0.95 });
    ([[['11 July', '1:40', 'moon', '8.42'], { load: 1.15, bleed: 0 }], [['14 July', '1:35', 'moon', '8.43'], {}], [['17 July', '2:10', 'thin cloud', '8.4~21'], { load: 0.3, tired: 0.3 }], [['19 July', '1:30', 'clear', '8.42'], { smear: 2 }],
      [['21 July', '0:40', 'clear', '8.38'], { load: 0.7 }], [['21 July', '1:15', 'clear', '8.38'], { tired: 0.4 }], [['21 July', '1:50', 'clear', '8.38'], { load: 1.2, tired: 0.8, smear: 1, bleed: 3 }], [['2~12 July', '1:30', 'clear', '8.42'], {}],
      [['25 July', '1:50', 'clear', '8.42'], { load: 0.25 }], [['28 July', '1:30', 'poor', '8.44'], { tired: 0.9 }]] as [string[], Night][]).forEach(([cells, night], i) => {
      const pen = i % 2 ? second : first, y = 214 + 74 * i;
      row(y, cells, pen, night);
      pen.write(i % 2 ? 'C.M.' : 'P.W.', 96, y, 34, { tired: night.tired });
    });
    // The first figure was not believed.
    const red = makeWriter(c, 23, { ...WESTERGAARD, ...RED }), other = makeWriter(c, 47, { ...MARIDAT, ...RED, width: 0.055 });
    red.rule(1000, 502, 1110, 488, 5);
    red.rule(1006, 494, 1104, 497, 3.5);
    first.write('8.38', 1132, 508, 42, { load: 1.1 });
    red.ring(1105, 562, 158, 122, 4.5, 1.3);
    red.write('Not the plate.', 1272, 520, 42, { load: 1, room: 315 });
    other.write('Not the lens.', 1274, 588, 42, { tired: 0.3, room: 315 });
    // Two people wait for the sky to clear.
    const pencil = makeWriter(c, 88, { ink: [0.4, 0.4, 0.42], flow: 0, loose: 1.3 });
    pencil.sketch(turned(BLOCKS, -0.1), 1172, 236, 35, 2.2);
    first.sketch(turned(CHAIR, 0.09), 1345, 166, 82, 2, 0.75);
    second.sketch(turned(CUP, 0.12), 1482, 348, 70, 2.2, 0.8);
    first.sketch(turned(SHOE, -0.07), 1226, 752, 98, 2.1, 0.8);
    pencil.sketch(turned(HAND, 0.3), 1470, 676, 104, 2.4);
  } },
  // 1979: every event so far, on fan-fold paper.
  { at: [850, 570], tall: 860, turn: -0.04, slide: [-10, 30], paper: '#d6d6d0', copy: true, lit: true, age: 0.25, draw(c) {
    c.fillStyle = '#c2c5bd';
    for (let y = 40; y < H; y += 104) c.fillRect(110, y, W - 220, 52);
    c.fillStyle = '#4a4a48';
    for (let y = 30; y < H; y += 60) for (const x of [55, W - 55]) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }
    c.fillStyle = '#26262a';
    c.font = `38px ${FACES.data}, monospace`;
    c.fillText(`S 4417   MID-EVENT = J.D. ${julian(0)} + ${EVENT}.000 E`, 200, 180);
    c.fillText('  E   DATE (UT)     HEL. J.D.    REL. INT.    O-C    M.E.', 160, 284);
    Array.from({ length: 32 }, (_, n) => n).filter(n => n > 9 && !LOST.includes(n)).forEach((n, i) => {
      c.fillText(`${String(n).padStart(3)}   ${eventDay(n)}   ${julian(n)}     1.041    0.000   ${timing(n).toFixed(3)}`, 160, 336 + 52 * i);
    });
    // One reader rings the column before the copy. Another writes on the copy.
    // A third ticks the lines in pencil.
    makeWriter(c, 18, { ...WESTERGAARD, width: 0.06 }).ring(1062, 720, 78, 430, 5, 1.2);
    makeWriter(c, 31, { ...MARIDAT, ...BIRO }).write('never late', 1270, 660, 41, { tired: 0.3, room: 205 });
    const pencil = makeWriter(c, 64, { ink: [0.36, 0.36, 0.36], flow: 0, loose: 1.6 });
    for (let i = 0; i < 16; i++) if (i % 7 !== 4) pencil.sketch([[[0, 0], [0.28, 0.36], [0.4, 0.42], [1, -0.5 - 0.3 * stray(i)]]], 126 + 6 * stray(i + 9), 318 + 52 * i, 22, 3);
  } },
  // 1979: two circulars to the other observatories, in their binder. The left star is a common one: its times scatter.
  { at: [1230, 735], tall: 1380, turn: 0.012, slide: [-24, -18], paper: '#d2cfc6', copy: true, spread: true, lit: true, age: 0.25, draw(c) {
    c.fillStyle = '#222226';
    const head = (x: number, no: number, date: string, title: string, by: string) => {
      print(c, 34);
      c.fillText(`Circular No. ${no}`, x + 110, 124);
      right(c, date, x + 1090, 124);
      c.fillRect(x + 110, 144, 980, 3);
      middle(c, title, x + 600, 232, 58);
      middle(c, by, x + 600, 284, 32, 'italic');
      print(c, 35);
    };
    const table = (x: number, y: number, title: string, ends: number[], names: string[], rows: string[][]) => {
      middle(c, title, x + 600, y, 31, '');
      c.fillRect(x + 150, y + 16, 900, 2.5);
      print(c, 28, 'italic');
      row(c, names, ends.map(e => x + e), y + 50);
      c.fillRect(x + 150, y + 64, 900, 1.5);
      print(c, 28);
      rows.forEach((cells, i) => row(c, cells, ends.map(e => x + e), y + 98 + 34 * i));
      c.fillRect(x + 150, y + 78 + 34 * rows.length, 900, 2.5);
    };
    const story = (text: string[], x: number, y: number) => text.reduce((at, part) => set(c, part, x + 110, at, 980, 44), y);
    head(0, 411, '1979 June 18', 'The Eclipsing Star S 3902', 'C. Maridat');
    let y = story(PRESS.CIRCULAR_411, 0, 350);
    table(0, y + 34, 'Times of the Main Eclipse', [260, 520, 800, 1030], ['E', 'Date (UT)', 'Hel. J.D.', 'O \u2212 C'], Array.from({ length: 12 }, (_, i) => {
      const n = [0, 3, 5, 8, 12, 15, 17, 22, 29, 34, 41, 48][i], off = 0.0021 * noise(i + 7), jd = 2443790.6418 + 4.2106 * n, d = new Date((jd - 2440587.5) * 864e5);
      return [String(n), `${d.getUTCFullYear()} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}`, (jd + off).toFixed(4), `${off < 0 ? '\u2212' : '+'}${Math.abs(off).toFixed(4)}`];
    }));
    print(c, 35);
    story(PRESS.CIRCULAR_411B, 0, y + 600);
    head(LEAF, 412, '1979 July 2', 'Periodic Brightenings of S 4417', 'P. Westergaard and C. Maridat');
    y = story([...PRESS.CIRCULAR_412(julian(0)), ...PRESS.CIRCULAR_412B], LEAF, 350);
    // One reader underlines the copy. The question was there before it.
    const biro = makeWriter(c, 27, { ...MARIDAT, ...BIRO });
    biro.rule(LEAF + 156, y - 78, LEAF + 890, y - 81, 4);
    biro.rule(LEAF + 160, y - 71, LEAF + 880, y - 75, 3.5);
    makeWriter(c, 44, { ...WESTERGAARD, width: 0.07 }).write('?', LEAF + 908, y - 16, 50, { load: 1 });
    table(LEAF, y + 34, 'Times of the Brightening', [240, 520, 800, 1030], ['E', 'Date (UT)', 'Hel. J.D.', 'O \u2212 C'],
      Array.from({ length: 32 }, (_, n) => n).filter(n => n > 11 && !LOST.includes(n)).map(n => [String(n), eventDay(n), julian(n), '0.000']));
  } },
  // 1996: a paper on the star's clock. The left page has one event, the right page the time of every event.
  { at: [880, 700], tall: 1200, turn: -0.02, slide: [22, -12], paper: '#dadad6', spread: true, age: 0.25, draw: clockPaper },
  { at: [1610, 640], tall: 1130, turn: 0.024, slide: [-26, 8], paper: '#dadad6', spread: true, age: 0.25, draw: clockPaper },
  // 1958: a newspaper's outer sheet, open flat: its last page, then its front page. The star brightened again two days before.
  { at: [1250, 715], tall: 1370, turn: 0.014, slide: [-22, 20], paper: '#c8c2b0', spread: true, flat: true, age: 1, draw(c) {
    c.fillStyle = '#26241f';
    const wide = 206, lead = 24, foot = 1446, col = (n: number) => 55 + 221 * n;
    const head = (text: string[], x: number, y: number, across = wide) => text.forEach((s, i) => middle(c, s, x + across / 2, y + 27 * i, 24));
    const story = (text: string[], ...cols: [number, number, number][]) => { print(c, 21); return flow(c, text, cols, wide, lead, 18); };
    const rule = (x: number, y: number, w: number, h = 2) => c.fillRect(x, y, w, h);
    const box = (x: number, y: number, w: number, h: number) => { c.lineWidth = 5; c.strokeStyle = c.fillStyle; c.strokeRect(x, y, w, h); c.lineWidth = 1.5; c.strokeRect(x + 9, y + 9, w - 18, h - 18); };

    // The last page: notices, the radio, the crossword.
    print(c, 25);
    c.fillText('Page 8', 55, 72);
    right(c, 'Monday, April 7, 1958', 1145, 72);
    middle(c, 'THE DRY LAKE COURIER', 600, 72, 27);
    rule(55, 86, 1090, 3);
    box(58, 108, 421, 292);
    middle(c, 'CLOCKS AND WATCHES', 268, 168, 31);
    middle(c, 'Cleaned. Set. Made to keep time.', 268, 210, 25, 'italic');
    middle(c, 'HALE & SON', 268, 290, 58);
    middle(c, '12 Main Street, next to the bank', 268, 334, 25, '');
    middle(c, 'Telephone 258', 268, 370, 25, '');
    middle(c, 'CLASSIFIED', 268, 452, 40);
    rule(55, 466, 427);
    story(PRESS.NOTICES, [col(0), 498, 1226], [col(1), 498, 1226]);
    rule(col(1) - 8, 474, 1.5, 766);
    box(58, 1254, 421, 189);
    middle(c, 'MOUNTAIN ROAD GARAGE', 268, 1312, 28);
    middle(c, 'Lost? Follow the light.', 268, 1358, 32, 'italic');
    middle(c, 'Open all night. Chains, gas, coffee.', 268, 1406, 24, '');
    rule(col(2) - 8, 100, 1.5, foot - 100);
    head(['WELL IS IN ON', 'DUNMORE LAND'], col(2), 126);
    let y = story(PRESS.WELL, [col(2), 184, 520]);
    rule(col(2) + 55, y + 22, 96);
    head(['SENIOR PLAY', 'IS FRIDAY'], col(2), y + 58);
    y = story(PRESS.PLAY, [col(2), y + 116, y + 420]);
    rule(col(2) + 55, y + 22, 96);
    const list = (title: string, items: string[], x: number, at: number, step: number) => {
      head([title], x, at);
      print(c, 19);
      items.forEach((s, i) => c.fillText(s, x, at + 34 + step * i));
      return at + 34 + step * items.length;
    };
    y = list('ON THE RADIO', PRESS.RADIO, col(2), y + 58, 27);
    rule(col(2) + 55, y, 96);
    list('SUNDAY SCORES', PRESS.SCORES, col(2), y + 38, 27);
    rule(col(3) - 8, 100, 1.5, foot - 100);
    middle(c, 'TODAY\u2019S CROSSWORD', col(3) + 213, 130, 30);
    const cell = 28.4, black = (i: number, j: number) => [[3, 0], [3, 1], [11, 0], [6, 3], [7, 3], [0, 4], [1, 4], [10, 4], [4, 5], [5, 6], [12, 3], [8, 7]].some(([a, b]) => (a === i && b === j) || (a === 14 - i && b === 14 - j));
    c.lineWidth = 1.2;
    c.strokeStyle = c.fillStyle;
    print(c, 9);
    for (let j = 0, n = 1; j < 15; j++) for (let i = 0; i < 15; i++) {
      const a = col(3) + cell * i, b = 146 + cell * j;
      if (black(i, j)) { c.fillRect(a, b, cell, cell); continue; }
      c.strokeRect(a, b, cell, cell);
      if (!i || !j || black(i - 1, j) || black(i, j - 1)) c.fillText(String(n++), a + 2, b + 9);
    }
    list('ACROSS', PRESS.ACROSS, col(3), 608, 25);
    list('DOWN', PRESS.DOWN, col(4), 608, 25);
    box(col(3) + 3, 866, 421, 260);
    middle(c, 'DRY LAKE SAVINGS BANK', col(3) + 213, 934, 28);
    middle(c, 'It will be here', col(3) + 213, 996, 44, 'italic');
    middle(c, 'when you come for it.', col(3) + 213, 1042, 44, 'italic');
    middle(c, 'Main and Second. Since 1904.', col(3) + 213, 1094, 24, '');
    box(col(3) + 3, 1146, 421, 296);
    middle(c, 'ORPHEUM', col(3) + 213, 1216, 60);
    middle(c, 'TONIGHT AND TUESDAY', col(3) + 213, 1258, 26, '');
    middle(c, 'THE QUIET SHORE', col(3) + 213, 1324, 40);
    middle(c, 'Also a cartoon and the news', col(3) + 213, 1366, 25, 'italic');
    middle(c, 'Doors at 6:30. Balcony 35 cents.', col(3) + 213, 1406, 24, '');

    // The front page.
    c.translate(LEAF, 0);
    middle(c, 'THE DRY LAKE COURIER', 600, 122, 84);
    rule(55, 142, 1090, 4);
    print(c, 23);
    c.fillText('Vol. LXI   No. 97', 60, 171);
    right(c, 'FIVE CENTS', 1140, 171);
    middle(c, 'MONDAY, APRIL 7, 1958', 600, 171, 23, '');
    rule(55, 183, 1090);
    middle(c, 'STAR KEEPS', 600, 296, 122);
    middle(c, 'ITS APPOINTMENT', 600, 404, 112);
    middle(c, 'Light Returns After 258 Days; Cause Is Not Known', 600, 456, 42, '');
    rule(55, 474, 1090);
    story(PRESS.STAR_STORY, [col(0), 508, 1252], [col(1), 508, 1252], [col(2), 508, 1252]);
    for (const n of [1, 2]) rule(col(n) - 8, 482, 1.5, 776);
    rule(col(3) - 8, 482, 1.5, foot - 482);
    box(col(0) + 3, 1282, 636, 161);
    middle(c, 'THE NEXT HOURS OF THE STAR', col(0) + 321, 1330, 32);
    middle(c, 'Dec. 19, 1958      Sept. 3, 1959      May 18, 1960      Jan. 31, 1961', col(0) + 321, 1376, 23, '');
    middle(c, 'Each at 12:36 a.m., Standard Time', col(0) + 321, 1414, 23, 'italic');
    halftone(c, col(3), 486, 427, 268);
    print(c, 18, 'italic');
    c.fillText('The star, at the arrow, on a plate made early Saturday.', col(3), 776);
    rule(col(3), 790, 427);
    rule(col(4) - 8, 790, 1.5, foot - 790);
    head(['COUNCIL VOTES', 'FUNDS FOR NEW', 'WATER LINE'], col(3), 824);
    story(PRESS.COUNCIL, [col(3), 912, foot]);
    head(['PASS ROAD', 'IS CLEARED'], col(4), 824);
    y = story(PRESS.PASS_ROAD, [col(4), 884, 1150]);
    rule(col(4) + 55, y + 20, 96);
    head(['BAKERY IS SOLD'], col(4), y + 54);
    story(PRESS.BAKERY, [col(4), y + 86, foot]);
  } },
  // 1986: a journal, open at the star. It goes round a point where no light is.
  { at: [1215, 706], tall: 1356, turn: -0.012, slide: [20, 16], paper: '#d8d7d0', spread: true, age: 0.25, draw(c, hand) {
    c.fillStyle = c.strokeStyle = '#1f1f24';
    const cols = [90, 620, LEAF + 90, LEAF + 620], wide = 490;
    strip(c, 'Vol. 98, No. 4', '1986 October', 1106);
    middle(c, 'The Path of S 4417 on the Sky', 600, 196, 66);
    middle(c, 'P. Westergaard and C. Maridat', 600, 250, 33, '');
    middle(c, 'Received 1986 June 3', 600, 290, 26, 'italic');
    print(c, 27);
    set(c, PRESS.ABSTRACT_86, 170, 348, 860, 34, 0);
    c.fillRect(400, 500, 400, 1.5);
    // The mean places of the star, from the figure's own points.
    middle(c, 'Table 1. Mean Places of S 4417', cols[1] + wide / 2, 566, 27, '');
    c.fillRect(cols[1], 580, wide, 2.5);
    const ends = [90, 220, 355, 490].map(e => cols[1] + e);
    print(c, 25, 'italic');
    row(c, ['Turn', 'East', 'North', 'Plates'], ends, 612);
    c.fillRect(cols[1], 624, wide, 1.5);
    print(c, 25);
    const sign = (v: number) => `${v < 0 ? '\u2212' : '+'}${Math.abs(v).toFixed(2)}`;
    for (let i = 0; i < 13; i++) {
      const [a, b] = orbit(2 * i);
      row(c, [(i / 13).toFixed(2), sign(-a / 23.5), sign(-b / 23.5), String(16 + Math.round(3 * stray(i + 60)))], ends, 656 + 32 * i);
    }
    c.fillRect(cols[1], 1054, wide, 2.5);
    print(c, 27);
    flow(c, [...PRESS.PATH_A, ...PRESS.PATH_B], [[cols[0], 566, 1430], [cols[1], 1106, 1430], [cols[2], 992, 1430], [cols[3], 992, 1240]], wide, 33, 30);
    sources(c, PRESS.REFS_86, cols[3], 1306, wide);
    strip(c, 'The Path of S 4417', '1986 October', 1107);
    inset(c, LEAF + 300, 150, 1.34, () => {
      const x = 0, top = 0, w = 470, mid = [x + w / 2, top + w / 2];
      axes(c, x, top, w, w, ['10', '5', '0', '\u22125', '\u221210'], ['\u221210', '\u22125', '0', '5', '10'], 'North (0.001 arcsec)', 'East (0.001 arcsec)');
      c.setLineDash([3, 9]);
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i <= 60; i++) { const [a, b] = path(i * Math.PI / 30); c.lineTo(mid[0] + a, mid[1] + b); }
      c.stroke();
      c.setLineDash([]);
      // The mean of the plates at each tenth of a turn, with its error.
      for (let i = 0; i < 26; i++) {
        const at = orbit(i), a = mid[0] + at[0], b = mid[1] + at[1], bar = 13 + 3 * stray(i + 7);
        c.fillRect(a - 1.25, b - bar, 2.5, 2 * bar);
        c.fillRect(a - bar, b - 1.25, 2 * bar, 2.5);
        c.beginPath();
        c.arc(a, b, 6.5, 0, 7);
        c.fill();
      }
      // The middle of the path.
      c.fillRect(mid[0] - 13, mid[1] - 2, 26, 4);
      c.fillRect(mid[0] - 2, mid[1] - 13, 4, 26);
      c.strokeStyle = '#2b2b30';
      hand.ring(mid[0], mid[1], 44, 40, 4.5);
      hand.write('empty', mid[0] + 96, top + 62, 42);
      hand.rule(mid[0] + 104, top + 74, mid[0] + 32, mid[1] - 40, 4);
    });
    print(c, 29, 'bold');
    c.fillText('Fig. 2.', LEAF + 90, 936);
    print(c, 29);
    c.fillText('Path of the star, 1979 to 1986. Cross: the middle. No light is seen there.', LEAF + 190, 936);
  } },
];
PAGES.push(...morePages({ print, flow, middle, right, row, strip, axes, stray, noise, W, H, LEAF, eventDay }));
// 27 to 32: six pages from other countries.
PAGES.push(...pagesAbroad({ stray, noise, timing, julian, lost: LOST, orbit, path, halftone, pencil: { ink: [0.36, 0.36, 0.38], face: FACES.later, width: 0.05, lean: 0.06, wide: 1, loose: 1.3, flow: 0 },
  day(n) { const d = new Date(FIRST + n * EVENT * 864e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; } }));
export type PageId = number;

// Papers whose best part needs its own place in the film reader's window: its middle and the frame's height, in page pixels.
const READER: Record<number, [number, number, number]> = { 0: [845, 600, 1710], 1: [830, 600, 1690], 2: [1790, 480, 1330], 5: [1800, 510, 1330], 6: [1800, 520, 1330], 9: [1790, 640, 1400], 10: [1790, 640, 1400], 11: [1790, 520, 1330], 14: [860, 560, 1460], 16: [810, 560, 1720], 17: [900, 530, 1420] };
export function makePages(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, float, texture, Fn, uv, dot, length, smoothstep, step, exp, abs, max, min, mix } = T;
  // One sheet for single pages, one for spreads. Each keeps its last drawing.
  const sheets = SIZES.map(([width, height]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width, height }), map: CanvasTexture = new G.CanvasTexture(canvas);
    return { map, c: canvas.getContext('2d')!, shown: null as Page['draw'] | null };
  });
  const map: any = texture(sheets[0].map);
  let ready = false;
  onShot(() => { for (const s of sheets) s.shown = null; });
  void loadFaces().then(() => { ready = true; for (const s of sheets) s.shown = null; });
  const U = { asp: uniform(1), at: uniform(new G.Vector2()), tall: uniform(1), turn: uniform(new G.Vector2(1, 0)), page: uniform(0), copy: uniform(0), age: uniform(0), size: uniform(new G.Vector2(1, 1)), fold: uniform(0), book: uniform(0), flat: uniform(0), lit: uniform(0), kin: uniform(new G.Vector2()), fine: uniform(0.6), aim: uniform(0), how: uniform(0) };
  const wide = U.size.x, high = U.size.y;
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = Fn(() => {
    // Row zero is the foot of the picture. A page's y runs down.
    const q = uv().sub(0.5).mul(vec2(U.asp, 1)).sub(vec2(U.aim, 0)).toVar(), r = vec2(dot(q, vec2(U.turn.x, U.turn.y.negate())), dot(q, vec2(U.turn.y, U.turn.x)));
    const p = U.at.add(r.mul(U.tall)).toVar();
    // The distance from the fold, and its side: -1 is the left page.
    const d = p.x.sub(U.fold).toVar(), bend = abs(d).toVar(), side = step(0, d).mul(2).sub(1).toVar();
    // Near the spine the paper turns down: the print closes up, and its lines bend toward the middle of the page.
    const print = vec2(p.x.add(side.mul(exp(bend.div(-52)).oneMinus()).mul(20).mul(U.book)), p.y.add(p.y.sub(high.mul(0.5)).mul(exp(bend.div(-74))).mul(0.026).mul(U.book))).toVar();
    const at = vec2(print.x.div(wide), print.y.div(high).oneMinus()).toVar();
    const edge = min(min(p.x, p.y), min(wide.sub(p.x), high.sub(p.y))), on = smoothstep(-1.5, 1.5, edge);
    const speck = (size: number, seed: number) => h13(vec3(p.div(size).floor().add(64), U.page.mul(7).add(seed)));
    const cloud = (size: number, seed: number) => vn(vec3(p.div(size).add(64), U.page.mul(5).add(seed)));
    // Round marks, one to a cell at most: the cell's size, the share that has one, and the least and greatest radius.
    const marks = (size: number, share: number, least: number, most: number, soft: number, seed: number) => {
      const id = p.div(size).floor().add(64).toVar(), draw = (k: number) => h13(vec3(id, U.page.mul(7).add(seed + k)));
      const r = draw(3).pow(3).mul(most - least).add(least), room = most * 1.3 / size;
      const away = length(p.div(size).add(64).sub(id).sub(vec2(draw(1), draw(2)).mul(1 - 2 * room).add(room)).mul(size)).mul(cloud(most * 0.9, seed).mul(0.6).add(0.7));
      return smoothstep(r, r.mul(1 - soft), away).mul(step(draw(4), share));
    };
    // The paper's fibres. Ink creeps a little way along them.
    const fibre = vn(vec3(p.x.add(p.y.mul(0.35)).div(2.2).add(64), p.y.sub(p.x.mul(0.35)).div(13).add(64), U.page.add(41))).sub(0.5).toVar();
    const flecks = cloud(7, 3).toVar();
    at.addAssign(vec2(fibre.mul(2.6).div(wide), flecks.sub(0.5).mul(2.2).div(high)).mul(U.lit.mul(U.copy.oneMinus())));
    const tone = map.sample(at).level(U.fine).rgb.toVar(), near = tone.r, soft = map.sample(at).level(U.fine.add(1.6)).r.toVar();
    // A second sample: toward the lamp on paper, up the page on a copy.
    const kin = map.sample(at.add(U.kin)).level(U.fine.add(1.6)).r.toVar(), patch = cloud(240, 50).toVar();

    // The photocopy: toner takes dark marks whole and breaks pale ones.
    // On a lit copy it starves some patches, and floods and slips in others.
    const dark = near.mul(0.7).add(soft.mul(0.3)).div(0.83).oneMinus().add(patch.sub(0.52).mul(0.7).mul(U.lit).mul(smoothstep(0.8, 0.55, soft))).toVar();
    const slip = kin.div(0.83).oneMinus().max(0).mul(smoothstep(0.5, 0.72, patch)).mul(0.58).mul(U.lit);
    const rough = cloud(2.6, 1).sub(0.5).mul(0.34).add(speck(1.4, 2).sub(0.5).mul(0.12));
    const toner = smoothstep(0.3, 0.46, dark.add(rough)).mul(flecks.mul(0.3).add(0.76).min(1));
    const pale = dark.clamp(0, 0.3).mul(step(0.45, speck(2.4, 4))).mul(1.5);
    // Loose toner is thicker near the edges of the glass.
    const loose = step(speck(3, 5), smoothstep(260, 0, edge).mul(0.012).add(0.0011)).mul(0.75);
    const blot = marks(120, 0.4, 1.5, 7, 0.4, 20).mul(0.8);
    // The gap at the lid prints a ragged black band down one side.
    const lid = smoothstep(0.35, 0.75, exp(p.x.sub(wide).add(14).div(26)).add(cloud(70, 8).sub(0.5).mul(0.3)).add(cloud(4, 19).sub(0.5).mul(0.14)));
    // A scratch on the drum prints a thin broken line.
    const drum = smoothstep(1.6, 0.4, abs(p.x.sub(1236).add(cloud(300, 9).mul(3)))).mul(smoothstep(0.42, 0.6, vn(vec3(p.y.div(46), 3, U.page)))).mul(0.4);
    const copy = mix(cloud(420, 10).mul(0.05).add(0.89).add(speck(1.8, 11).sub(0.5).mul(0.03)), float(0.07).add(speck(1.8, 12).mul(0.05)), max(max(max(toner, pale), slip), max(max(loose, blot), max(lid, drum))).clamp(0, 1));

    // The scan: even light, and the scanner's own sharpening round the ink.
    const crisp = tone.add(near.sub(soft).mul(0.45));
    // The paper's own surface under a low lamp: fibres, a fine tooth, and slow waves. A newspaper is rougher.
    const relief = (size: number, seed: number) => cloud(size, seed).sub(vn(vec3(p.add(vec2(size * 0.3, size * 0.22)).div(size).add(64), U.page.mul(5).add(seed))));
    const waves = relief(120, 44).mul(0.12).add(relief(300, 45).mul(0.1)).toVar();
    const tooth = relief(3.2, 42).mul(0.2).add(relief(9, 43).mul(0.13)).add(fibre.mul(0.1)).add(waves).mul(U.flat.mul(0.55).add(0.75)).toVar();
    // Ink lies thin where the press or the type is worn.
    const thin = cloud(26, 46).mul(0.6).add(cloud(4.5, 47).mul(0.4)).sub(0.36).max(0).mul(0.5);
    // The print on the back shows through, but not through solid ink.
    const back = map.sample(vec2(at.x.oneMinus(), at.y)).level(2.4).r.sub(0.78).min(0).mul(U.flat.mul(0.03).add(0.13)).mul(smoothstep(0.2, 0.7, near));
    const pulp = speck(1.6, 13).sub(0.5).mul(0.035).add(cloud(3.4, 14).sub(0.5).mul(0.05)).add(cloud(340, 15).sub(0.5).mul(0.07));
    const spots = marks(150, 0.45, 3, 17, 0.9, 30).mul(U.age).mul(0.14);
    // A single page curves up into its spine, away from the glass.
    const leaf = exp(bend.div(-95)).mul(0.62).add(exp(bend.div(-330)).mul(0.13));
    // An open book: a thin black groove, a short shadow, and a page on the left that turns from the light.
    const book = exp(bend.div(-3.5)).mul(0.8).add(exp(bend.div(-17)).mul(0.3)).add(exp(bend.div(-58)).mul(mix(0.26, 0.09, side.mul(0.5).add(0.5)))).sub(exp(d.sub(105).div(62).pow(2).negate()).mul(0.05));
    // A newspaper: two creases. Each has a lit side and a dark side, and the ink is rubbed off it.
    const crease = (away: any, along: any, seed: number) => {
      const drift = vn(vec3(along.div(90), seed, 2)).sub(0.5).mul(5), e = away.add(drift).toVar();
      return smoothstep(0, 3, e).mul(exp(e.max(0).div(-11))).mul(0.42).sub(smoothstep(0, 3, e.negate()).mul(exp(e.min(0).div(7))).mul(0.26)).add(exp(abs(e).div(-60)).mul(0.12)).mul(vn(vec3(along.div(34), seed, 5)).mul(0.7).add(0.5));
    };
    const folds = crease(d, p.y, 3).add(crease(p.y.sub(high.mul(0.5)), p.x, 6).mul(0.8));
    const spine = mix(leaf, book, U.book).mul(U.flat.oneMinus()).add(folds.mul(U.flat));
    const rub = smoothstep(5, 1, min(bend, abs(p.y.sub(high.mul(0.5))))).mul(step(0.45, cloud(5, 21))).mul(U.flat).mul(0.5);
    // Handling darkens the free edges of an old page.
    const worn = exp(min(p.y, min(wide.sub(p.x), high.sub(p.y))).max(0).div(-46)).mul(U.age).mul(0.17);
    // Dirt on the scanner's glass draws one line along its travel.
    const track = smoothstep(1.3, 0.3, abs(p.x.sub(1328))).mul(0.055);
    const sheet = mix(crisp, vec3(0.76), rub).add(near.oneMinus().mul(thin).mul(0.45)).sub(0.5).mul(1.3).add(0.55);
    const flat = sheet.add(back).add(tooth).add(pulp.mul(smoothstep(0.2, 0.7, near))).sub(spots).sub(worn).add(track);
    // Fibres, waves and the pen's dents slope the lit sheet to the lamp.
    const slope = tooth.mul(1.1).add(waves.mul(1.6)).add(soft.sub(kin).mul(0.55)).toVar();
    // Thin ink breaks on the tooth. The rest darkens the light that the sheet returns.
    const broken = smoothstep(0.2, 0.42, near).mul(smoothstep(0.74, 0.55, near)).mul(tooth.add(fibre.mul(0.5))).mul(1.1);
    const soaked = sheet.add(broken).max(0.015).mul(slope.add(pulp).add(back.mul(1.35)).sub(spots).sub(worn).add(1));
    // Pooled ink dries with a skin, and catches the lamp.
    const skin = smoothstep(0.14, 0.05, near).mul(smoothstep(0.02, 0.16, slope)).mul(0.2);
    const scan = mix(flat, soaked.add(skin).add(track), U.lit).mul(spine.oneMinus());

    // The lid is dark behind the page, darker in the page's shadow.
    // The other leaves of a book show past its two sides, one thin edge each.
    const past = max(p.x.negate(), p.x.sub(wide)).toVar(), tall = smoothstep(-1.5, 1.5, min(p.y, high.sub(p.y)));
    const leaves = h13(vec3(past.div(2.6).floor().add(9), 4, U.page)).mul(0.22).add(0.34).sub(past.mul(0.008)).mul(smoothstep(24, 21, past)).mul(step(0, past)).mul(tall).mul(U.book);
    const under = max(smoothstep(0, 46, edge.negate()).mul(0.05).add(0.05).add(speck(2, 18).mul(0.015)), leaves);
    // A copy is a sheet too. A pen on it leaves clean ink over the toner.
    const pen = smoothstep(0.1, 0.72, tone.b.div(near.max(0.05)).oneMinus()).mul(U.lit).toVar();
    const inked = vec3(copy).mul(slope.mul(0.55).mul(U.lit).add(1)).mul(mix(vec3(1), vec3(0.2, 0.21, 0.27), pen));
    const paper = mix(scan, inked, U.copy).toVar();
    // The film reader's window: round corners, a soft edge, and the lamp's bright middle.
    const w = abs(q.add(vec2(0, 0.035))).sub(vec2(0.42, 0.365)).toVar(), rim = length(w.max(0)).add(min(max(w.x, w.y), 0)).sub(0.03).toVar();
    const pane = smoothstep(0.004, -0.004, rim).mul(smoothstep(0.02, -0.07, rim).mul(0.25).add(0.75)).mul(exp(dot(q, q).mul(-1.6)).mul(0.3).add(0.78));
    const spill = exp(rim.max(0).mul(-16)).mul(0.05);
    const reader = mix(vec3(under).mul(0.3), paper, on).mul(vec3(1, 0.985, 0.93)).mul(pane).add(vec3(1, 0.96, 0.88).mul(spill));
    // The negative: dark paper and pale ink.
    const film = vec3(0.93, 0.96, 1).mul(paper.r.oneMinus().max(0).mul(0.72).add(0.05)), plain = mix(vec3(under), mix(paper, film, step(5.5, U.how)), on);
    return vec4(mix(plain, reader, step(1.5, U.how)).mul(step(U.how, 3.5)).add(plain.mul(step(3.5, U.how))).clamp(0, 1), 1);
  })();
  const quad = new G.QuadMesh(material);
  return {
    /** Draws a page. k runs from 0 to 1 over its time on show. */
    draw(out: RenderTarget, id: PageId, k: number, how = 0) {
      const page = PAGES[id], n = page.spread ? 1 : 0, [wide, high] = SIZES[n], sheet = sheets[n], c = sheet.c;
      if (sheet.shown !== page.draw && ready) {
        sheet.shown = page.draw;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.textAlign = 'left';
        c.fillStyle = page.paper;
        c.fillRect(0, 0, wide, high);
        page.draw(c, makeHand(c, 5 + id * 13, id ? FACES.later : FACES[1957]));
        sheet.map.needsUpdate = true;
      }
      map.value = sheet.map;
      U.size.value.set(wide, high);
      U.fold.value = n ? LEAF : 0;
      U.flat.value = page.flat ? 1 : 0;
      U.book.value = n && !page.flat ? 1 : 0;
      U.fine.value = n ? 0.35 : 0.6;
      const asp = U.asp.value = out.width / out.height;
      U.page.value = id;
      U.copy.value = page.copy ? 1 : 0;
      U.lit.value = page.lit ? 1 : 0;
      // The lamp is at the upper right. The drum turns down the page.
      U.kin.value.set(page.copy ? 0.8 / wide : 2.4 / wide, page.copy ? 7 / high : 1.8 / high);
      U.age.value = page.age;
      // A narrow picture steps back to the page's middle until most of the width shows.
      const back = Math.max(0, 1.75 / asp - 1), side = Math.min(1, back);
      U.tall.value = page.tall * (1 + back) * (1.02 - 0.04 * k);
      U.at.value.set(page.at[0] + (wide / 2 - page.at[0]) * side + page.slide[0] * (k - 0.5), page.at[1] + page.slide[1] * (k - 0.5));
      U.how.value = how;
      U.aim.value = ([0, 0.14, 0, 0.23][how] ?? 0) * asp;
      if (how === 1) U.tall.value *= 1.22;
      const [x, y, tall] = READER[id] ?? (!page.spread ? [800, 600, 1640] : page.at[0] > LEAF ? [1790, 560, 1370] : [610, 640, 1370]);
      if (how === 4) {
        // From the first framing, wider, to the paper's best part. The part ends right of the text.
        const from = page.tall * 1.04 * (1 + back), to = tall * 0.5 * (1 + back), now = from * (to / from) ** k, u = (from - now) / (from - to), aim = x - 0.12 * asp * to;
        U.tall.value = now;
        U.at.value.set((page.at[0] + (wide / 2 - page.at[0]) * side) * (1 - u) + aim * u, page.at[1] * (1 - u) + (y + 0.1 * to) * u);
      }
      if (how === 5) {
        // Close over the paper, along its lines.
        const near = tall * 0.56 * (1 + back);
        U.tall.value = near;
        U.at.value.set(x + near * 0.55 * (k - 0.5), y + 0.06 * near + near * 0.1 * (k - 0.5));
      }
      if (how === 3) {
        U.tall.value = tall * (1.02 - 0.04 * k);
        // The window stands above the picture's middle.
        U.at.value.set(x + page.slide[0] * (k - 0.5), y + 0.035 * tall + page.slide[1] * (k - 0.5));
      }
      U.turn.value.set(Math.cos(page.turn), Math.sin(page.turn));
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
  };
}
