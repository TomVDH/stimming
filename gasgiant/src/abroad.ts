// The briefing's papers from six countries: one journal or bulletin page each, 1988 to 1995.
// Every page says what Circular No. 412 says. The device supplies the faces.
import { WORDS } from './abroad-words.js';
import { makeWriter, type Pen } from './hand.js';
import { write } from './pen.js';
import type { Page } from './pages.js';

type C = CanvasRenderingContext2D;
/** The star's numbers and the drawings that pages.ts has already. */
export interface Star {
  stray(n: number): number; noise(n: number): number; timing(n: number): number; julian(n: number): string;
  /** The event's day in UT: year, month, day. */
  day(n: number): [number, number, number];
  lost: number[]; orbit(i: number): number[]; path(a: number): number[];
  halftone(c: C, x: number, y: number, w: number, h: number): void;
  pencil: Pen;
}
const FACE = {
  japan: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif',
  china: '"Songti SC", STSong, SimSun, "Noto Serif CJK SC", "Noto Serif SC", serif',
  india: '"Devanagari MT", "ITF Devanagari", "Kohinoor Devanagari", "Nirmala UI", Mangal, "Noto Serif Devanagari", serif',
  iran: '"Times New Roman", "Geeza Pro", "Noto Naskh Arabic", serif',
  dutch: '"Times New Roman", Times, serif',
  russia: '"Courier New", Courier, monospace',
};
const INK = '#232327', RED = '#a8433b';
const face = (c: C, who: keyof typeof FACE, px: number, style = '') => { c.font = `${style} ${px}px ${FACE[who]}`; };
const put = (c: C, text: string, x: number, y: number, side: CanvasTextAlign = 'left') => { c.textAlign = side; c.fillText(text, x, y); c.textAlign = 'left'; };

// Breaks a paragraph into lines. A script without spaces breaks between signs, but no line starts with a stop or ends with an open bracket.
function lines(c: C, text: string, wide: number, indent: number, dense: boolean) {
  const parts = dense ? text.match(/[\dA-Z.%+]+(?: [\dA-Z.%+]+)*|[^]/g)!.reduce<string[]>((all, s) => { if (all.length && (/^[，。、；）)：」]$/.test(s) || all.at(-1) === '（')) all[all.length - 1] += s; else if (s !== ' ') all.push(s); return all; }, []) : text.split(' ');
  const out: string[][] = [[]], gap = dense ? '' : ' ';
  for (const part of parts) {
    const line = out.at(-1)!;
    if (line.length && c.measureText([...line, part].join(gap)).width > wide - (out.length === 1 ? indent : 0)) out.push([part]); else line.push(part);
  }
  return out;
}
// Sets paragraphs to a full measure. `back`: the lines run from the right. Returns the next line's foot.
function column(c: C, text: string[], x: number, y: number, wide: number, lead: number, { indent = 40, dense = false, back = false } = {}) {
  for (const part of text) lines(c, part.replace(/S 4417/g, 'S\u00a04417'), wide, indent, dense).forEach((words, i, all) => {
    const inset = i ? 0 : indent, room = wide - inset, sum = words.reduce((n, w) => n + c.measureText(w).width, 0);
    const gap = i < all.length - 1 && words.length > 1 ? (room - sum) / (words.length - 1) : dense ? 0 : c.measureText(' ').width;
    let at = back ? x + wide - inset : x + inset;
    for (const word of words) {
      put(c, word, at, y, back ? 'right' : 'left');
      at += (back ? -1 : 1) * (c.measureText(word).width + gap);
    }
    y += lead;
  });
  return y;
}
// Sets text from top to bottom, in lines from right to left. Returns the next line's middle.
function upright(c: C, text: string, x: number, top: number, foot: number, px: number, lead: number, indent = 1) {
  let y = top + indent * px;
  c.textAlign = 'center';
  for (const sign of text.match(/[\dA-Z]+(?: [\dA-Z]+)*|[^]/g)!) {
    const latin = /^[\dA-Z]/.test(sign), tall = latin ? c.measureText(sign).width + px * 0.24 : px, stop = /[、。]/.test(sign);
    // A stop, a long mark or a small kana never starts a line.
    if (y + tall > foot + 2 && !stop && !/[ー）っゃゅょ]/.test(sign)) { x -= lead; y = top; }
    if (latin || /[ー（）()]/.test(sign)) {
      c.save();
      c.translate(x, y + tall / 2);
      c.rotate(Math.PI / 2);
      c.fillText(sign, 0, px * 0.36);
      c.restore();
    } else if (stop) c.fillText(sign, x + px * 0.62, y + px * 0.3);
    else if (sign === '・') c.fillText(sign, x, y + px * 0.88);
    else c.fillText(sign, x + (/[っゃゅょ]/.test(sign) ? px * 0.1 : 0), y + px * (/[っゃゅょ]/.test(sign) ? 0.78 : 0.88));
    y += tall;
  }
  c.textAlign = 'left';
  return x - lead;
}
// A figure's frame with its marks and labels. `type` sets the face for a size.
function frame(c: C, x: number, y: number, w: number, h: number, across: string[], up: string[], foot: string, side: string, type: (px: number) => void, px = 26) {
  c.lineWidth = 2.5;
  c.strokeRect(x, y, w, h);
  type(px);
  across.forEach((s, i) => { const at = x + w * i / (across.length - 1); c.fillRect(at - 1, y + h - 12, 2, 12); put(c, s, at, y + h + px * 1.15, 'center'); });
  up.forEach((s, i) => { const at = y + h - h * i / (up.length - 1); c.fillRect(x, at - 1, 12, 2); put(c, s, x - 11, at + px * 0.32, 'right'); });
  put(c, foot, x + w / 2, y + h + px * 2.5, 'center');
  c.save();
  c.translate(x - px * 3.4, y + h / 2);
  c.rotate(-Math.PI / 2);
  put(c, side, 0, 0, 'center');
  c.restore();
}
// The bright event in points: a rise of 4.1 percent for 3.2 hours. The points in the event have no scatter.
function curve(c: C, star: Star, x: number, y: number, w: number, h: number, seed: number, count: number, open: boolean) {
  for (let i = 0; i < count; i++) {
    const t = -2.95 + 5.9 * i / (count - 1), up = Math.min(1, Math.max(0, (1.6 - Math.abs(t)) / 0.5)), v = 1 + 0.041 * up + 0.0028 * star.noise(i + seed) * (up === 1 ? 0 : 1);
    c.beginPath();
    c.arc(x + w * (t + 3) / 6, y + h * (1.06 - v) / 0.08, open ? 6 : 5, 0, 7);
    if (open) { c.lineWidth = 2; c.stroke(); } else c.fill();
  }
}
const FARSI = (s: string | number) => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]).replace('.', '٫'), HINDI = (s: string | number) => String(s).replace(/\d/g, d => '०१२३४५६७८९'[+d]);
const LIGHT = ['0.98', '1.00', '1.02', '1.04', '1.06'], HOURS = ['\u22123', '\u22122', '\u22121', '0', '1', '2', '3'];
const start = (c: C) => { c.fillStyle = c.strokeStyle = INK; };

export function pagesAbroad(star: Star): Page[] {
  const seen = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(n => !star.lost.includes(n));
  const page = (own: Partial<Page>, draw: (c: C) => void): Page => ({ at: [800, 600], tall: 1000, turn: 0, slide: [-16, 12], paper: '#d3d0c6', lit: true, age: 0.5, ...own, draw(c) { start(c); draw(c); c.textAlign = 'left'; } });
  return [
    // Japan, 1988: a journal's page. Its text runs down, from the right.
    page({ turn: 0.02, paper: '#d2cebf', age: 0.7 }, c => {
      const w = WORDS.japan;
      face(c, 'japan', 25);
      put(c, `${w.no}    ${w.date}`, 1490, 84, 'right');
      put(c, '87', 110, 84);
      c.fillRect(110, 104, 1380, 2);
      face(c, 'japan', 58, '600');
      upright(c, w.title, 1420, 150, 1110, 58, 80, 0);
      face(c, 'japan', 33);
      let x = 1300;
      for (const part of w.text) x = upright(c, part, x, 150, 1110, 33, 59.5);
      const type = (px: number) => face(c, 'japan', px);
      frame(c, 215, 210, 455, 740, ['\u22123', '0', '3'], LIGHT, w.across, w.up, type, 25);
      curve(c, star, 215, 210, 455, 740, 11, 52, false);
      type(29);
      put(c, w.fig, 442, 1085, 'center');
    }),
    // The Netherlands, 1989: an observers' bulletin. The time of every event.
    page({ turn: -0.03, slide: [18, 10], paper: '#d8d6cf', age: 0.3 }, c => {
      const w = WORDS.dutch, x = 220, y = 210, wide = 1240, high = 370, mid = y + high / 2;
      face(c, 'dutch', 28);
      put(c, w.no, 110, 76);
      put(c, w.date, 1490, 76, 'right');
      c.fillRect(110, 94, 1380, 2.5);
      face(c, 'dutch', 54, 'bold');
      put(c, w.title, 800, 164, 'center');
      frame(c, x, y, wide, high, ['1957', '1965', '1973', '1981', '1989'], ['\u221230', '\u221215', '0', '15', '30'], w.across, w.up, px => face(c, 'dutch', px), 27);
      for (const n of seen(0, 44)) {
        const at = x + wide * (0.55 + n * 258 / 365.25) / 32, bar = star.timing(n) * 1440 * high / 60;
        c.fillRect(at - 1.2, mid - bar, 2.4, 2 * bar);
        for (const s of [-1, 1]) c.fillRect(at - 5, mid + s * bar - 1.2, 10, 2.4);
        c.beginPath();
        c.arc(at, mid, 6, 0, 7);
        c.fill();
      }
      face(c, 'dutch', 27, 'italic');
      put(c, w.fig, 800, 702, 'center');
      face(c, 'dutch', 39);
      column(c, w.text.slice(0, 1), 110, 772, 670, 50);
      column(c, w.text.slice(1), 820, 772, 670, 50);
      const pencil = makeWriter(c, 61, star.pencil);
      pencil.write(w.hand, 1080, y + 82, 54);
      pencil.rule(1074, y + 92, 990, mid - 20, 3.5);
    }),
    // The Soviet Union, 1990: a typed circular with a drawn figure, from a copying machine.
    page({ turn: 0.035, slide: [-12, 22], paper: '#cbc6b6', age: 1 }, c => {
      const w = WORDS.russia;
      face(c, 'russia', 31, 'bold');
      put(c, w.no, 110, 88);
      put(c, w.date, 1490, 88, 'right');
      put(c, w.title, 800, 172, 'center');
      c.fillRect(800 - c.measureText(w.title).width / 2, 184, c.measureText(w.title).width, 2.5);
      face(c, 'russia', 31, 'bold');
      // A typewriter leaves its right edge uneven.
      const typed = (text: string, y: number, wide: number) => {
        for (const [i, words] of lines(c, text.replace(/(\d) г\./g, '$1\u00a0г.'), wide, 70, false).entries()) {
          let at = i ? 110 : 180;
          for (const sign of words.join(' ')) { c.globalAlpha = 0.86 + 0.14 * star.stray(at + y); put(c, sign, at, y + 0.9 * star.stray(at * 3 + y)); at += c.measureText(sign).width; }
          y += 48;
        }
        c.globalAlpha = 1;
        return y;
      };
      let y = 256;
      for (const part of w.text) y = typed(part, y, 730);
      const type = (px: number) => face(c, 'russia', px, 'bold');
      frame(c, 1010, 290, 460, 620, ['\u22123', '0', '3'], LIGHT.map(s => s.replace('.', ',')), w.across, w.up, type, 24);
      curve(c, star, 1010, 290, 460, 620, 47, 46, true);
      type(25);
      put(c, w.fig, 1240, 1026, 'center');
      const red = makeWriter(c, 34, { ...star.pencil, ink: [0.66, 0.24, 0.21] });
      red.ring(1240, 440, 168, 40, 5, 1.2);
      write(c, 'russia', 'note', 1040, 388, 42, RED, 83);
    }),
    // India, 1991: a bulletin with a printed photograph and a table.
    page({ turn: -0.022, slide: [14, -14], paper: '#cdc6b1', age: 1 }, c => {
      const w = WORDS.india;
      face(c, 'india', 29);
      put(c, w.no, 110, 84);
      put(c, w.date, 1490, 84, 'right');
      c.fillRect(110, 104, 1380, 5);
      face(c, 'india', 62, 'bold');
      put(c, w.title, 800, 194, 'center');
      c.fillRect(110, 226, 1380, 2);
      star.halftone(c, 110, 262, 600, 440);
      start(c);
      face(c, 'india', 27);
      put(c, w.fig, 410, 744, 'center');
      face(c, 'india', 30, 'bold');
      put(c, w.table, 410, 812, 'center');
      const ends = [220, 480, 690];
      face(c, 'india', 27);
      c.fillRect(110, 828, 600, 2.5);
      w.cols.forEach((s, i) => put(c, s, ends[i], 864, 'right'));
      c.fillRect(110, 878, 600, 1.5);
      seen(40, 48).slice(-7).forEach((n, i) => {
        const [year, month, day] = star.day(n);
        [HINDI(n), HINDI(`${day}-${month}-${year}`), HINDI('0.000')].forEach((s, k) => put(c, s, ends[k], 916 + 38 * i, 'right'));
      });
      face(c, 'india', 39);
      column(c, w.text, 770, 304, 720, 62);
    }),
    // Iran, 1992: a journal's page. It reads from the right.
    page({ turn: 0.016, slide: [-18, -10], paper: '#d6d2c4', age: 0.6 }, c => {
      c.save();
      c.direction = 'rtl';
      const w = WORDS.iran, left = 210, top = 250, wide = 560, mid = [left + wide / 2, top + wide / 2];
      face(c, 'iran', 31);
      put(c, w.no, 1490, 82, 'right');
      put(c, w.date, 110, 82, 'left');
      c.fillRect(110, 102, 1380, 2.5);
      face(c, 'iran', 64, 'bold');
      put(c, w.title, 1490, 200, 'right');
      face(c, 'iran', 45);
      column(c, w.text, 860, 294, 630, 67, { back: true });
      const marks = [-10, -5, 0, 5, 10].map(v => `${v < 0 ? '\u2212' : ''}${FARSI(Math.abs(v))}`);
      c.direction = 'ltr';
      frame(c, left, top, wide, wide, [...marks].reverse(), marks, w.across, w.up, px => face(c, 'iran', px), 28);
      c.save();
      c.translate(mid[0], mid[1]);
      c.scale(1.2, 1.2);
      c.setLineDash([3, 9]);
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = 0; i <= 60; i++) { const [a, b] = star.path(i * Math.PI / 30); c.lineTo(a, b); }
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 26; i++) {
        const [a, b] = star.orbit(i), bar = 12 + 3 * star.stray(i + 7);
        c.fillRect(a - 1, b - bar, 2, 2 * bar);
        c.fillRect(a - bar, b - 1, 2 * bar, 2);
        c.beginPath();
        c.arc(a, b, 5.5, 0, 7);
        c.fill();
      }
      c.fillRect(-13, -1.6, 26, 3.2);
      c.fillRect(-1.6, -13, 3.2, 26);
      c.restore();
      makeWriter(c, 52, star.pencil).ring(mid[0], mid[1], 52, 46, 4, 1.25);
      c.direction = 'rtl';
      face(c, 'iran', 31);
      lines(c, w.fig, 700, 0, false).forEach((words, i) => put(c, words.join(' '), left + wide / 2, top + wide + 126 + 42 * i, 'center'));
      c.restore();
    }),
    // China, 1995: a journal's page with the table of times.
    page({ turn: -0.014, slide: [12, 18], paper: '#d9d7d0', age: 0.25 }, c => {
      const w = WORDS.china, ends = [850, 1080, 1330, 1480];
      face(c, 'china', 27);
      put(c, w.no, 110, 80);
      put(c, w.date, 1490, 80, 'right');
      c.fillRect(110, 98, 1380, 2.5);
      face(c, 'china', 56, 'bold');
      put(c, w.title, 800, 184, 'center');
      face(c, 'china', 40);
      column(c, w.text, 110, 286, 620, 62, { indent: 80, dense: true });
      face(c, 'china', 29, 'bold');
      put(c, w.table, 1140, 268, 'center');
      face(c, 'china', 25);
      c.fillRect(790, 286, 700, 3);
      w.cols.forEach((s, i) => put(c, s, ends[i], 322, 'right'));
      c.fillRect(790, 338, 700, 1.5);
      const rows = seen(27, 53);
      rows.forEach((n, i) => {
        const [year, month, day] = star.day(n);
        [String(n), `${year}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`, star.julian(n), '0.000'].forEach((s, k) => put(c, s, ends[k], 376 + 34 * i, 'right'));
      });
      c.fillRect(790, 356 + 34 * rows.length, 700, 3);
      const pencil = makeWriter(c, 73, star.pencil);
      pencil.ring(1448, 725, 54, 400, 3.5, 1.15);
    }),
  ];
}
