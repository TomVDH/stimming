// @ts-nocheck
// The briefing's later papers: the signal's printout, its dates, the counts it held, the 41 machines, a magazine, the passenger list, a sleep record and the archive's pictures of the eye.
import { FACES } from './hand.js';
import type { Page } from './pages.js';

const TYPED = '"Courier New", Courier, monospace';
/** The archive's pictures, in grey. A picture loads when a page first shows it, and the page draws again. */
// The pictures in gasgiant/photos/. A paper without one shows its text alone.
const PHOTOS = ['pod', 'well', 'observer', 'desk', 'control'];
const shots: Record<string, HTMLCanvasElement> = {};
let ring = () => {};
export const onShot = (f: () => void) => { ring = f; };
function shot(name: string) {
  if (shots[name]) return shots[name];
  const out = shots[name] = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }), img = new Image();
  if (!PHOTOS.includes(name)) return out;
  img.onload = () => {
    out.width = img.naturalWidth; out.height = img.naturalHeight;
    const c = out.getContext('2d')!;
    c.filter = 'grayscale(1)';
    c.drawImage(img, 0, 0);
    ring();
  };
  // The dev server drops some requests, so a lost picture loads again.
  let tries = 0;
  const load = () => { img.src = `./photos/${name}.jpg${tries ? `?${tries}` : ''}`; };
  img.onerror = () => { if (++tries < 8) setTimeout(load, 400 * tries); };
  load();
  return out;
}
// Lays part of a picture in a box. crop: its left, top and width as shares.
function lay(c, name, x, y, w, h, [cx, cy, cw] = [0, 0, 1], filter = 'none') {
  const p = shot(name), sw = p.width * cw, sh = sw * h / w;
  c.save();
  c.filter = filter;
  c.drawImage(p, p.width * cx, p.height * cy, sw, Math.min(sh, p.height * (1 - cy)), x, y, w, h);
  c.restore();
}
// Prints part of a picture in dots of ink.
function dots(c, name, x, y, w, h, crop = [0, 0, 1], step = 5) {
  const small = Object.assign(document.createElement('canvas'), { width: Math.ceil(w / 2), height: Math.ceil(h / 2) }), s = small.getContext('2d', { willReadFrequently: true })!;
  lay(s, name, 0, 0, small.width, small.height, crop, 'contrast(1.15) brightness(1.08)');
  const data = s.getImageData(0, 0, small.width, small.height).data;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let j = 0; j * step * 0.707 < h; j++) for (let i = 0; i * step * 1.414 < w; i++) {
    const u = (i + (j % 2) / 2) * step * 1.414, v = j * step * 0.707, light = data[4 * (Math.min(small.height - 1, v >> 1) * small.width + Math.min(small.width - 1, u >> 1))] / 255;
    c.beginPath(); c.arc(x + u, y + v, step * 0.8 * Math.sqrt(Math.max(0, 1 - light)), 0, 7); c.fill();
  }
  c.restore();
}

// Each line of the printout is a date: 12 bits for the year, 4 for the month, 5 for the day.
const bits = (y, m, d) => [y, m, d].map((v, i) => v.toString(2).padStart([12, 4, 5][i], '0'));
const DAYS = [[1979, 7, 11], [1986, 4, 26], [1981, 3, 30], [1983, 9, 26], [1985, 7, 13], [1980, 5, 18], [1987, 10, 19], [1982, 12, 3], [1989, 11, 9], [1994, 5, 3], [1990, 2, 11], [1991, 12, 25], [1997, 8, 31], [1999, 12, 31], [2001, 9, 11], [2004, 12, 26], [2008, 9, 15], [2016, 4, 2], [2011, 3, 11], [2020, 3, 11], [2031, 1, 6], [2044, 6, 8]];
// The second column runs on past the day of the printout. It ends at the last date.
const LATER = [[2039, 6, 29], [2050, 2, 1], [2050, 4, 8], [2058, 7, 25], [2064, 3, 19], [2098, 10, 29], [2141, 3, 18], [2203, 5, 17], [2203, 8, 30], [2239, 5, 26], [2290, 12, 18], [2318, 7, 7], [2321, 5, 4], [2411, 4, 2], [2436, 6, 23], [2437, 3, 8], [2438, 8, 6], [2441, 2, 19], [2443, 7, 17], [2449, 9, 27], [2456, 4, 3], [2456, 12, 17]];

// A child's pen strokes in Persian. x runs right, y runs up, in units of the letter size.
const ELAHE = [
  [[0, 0.96], [-0.03, 0.5], [0, 0.02]],
  // Lam, the two-eyed he, and the last he, in one line.
  [[-0.3, 1], [-0.32, 0.5], [-0.35, 0.12], [-0.44, 0.01], [-0.58, 0.04], [-0.62, 0.22], [-0.75, 0.38], [-0.88, 0.22], [-0.77, 0.02], [-0.63, -0.14], [-0.71, -0.32], [-0.86, -0.25], [-0.89, -0.06], [-1.02, 0.02], [-1.16, 0.04], [-1.22, 0.2], [-1.25, 0.44], [-1.4, 0.32], [-1.5, 0.12], [-1.4, -0.01], [-1.25, 0.02], [-1.18, 0.08]],
];
const DIGITS = {
  0: [[[0.2, 0.62], [0.08, 0.5], [0.18, 0.36], [0.32, 0.46], [0.22, 0.62]]], 1: [[[0.12, 1], [0.24, 0.6], [0.28, 0]]],
  2: [[[0.06, 1], [0.16, 0.56], [0.22, 0]], [[0.1, 0.8], [0.24, 0.66], [0.42, 0.72], [0.48, 0.98]]],
  3: [[[0.04, 1], [0.14, 0.56], [0.2, 0]], [[0.08, 0.8], [0.2, 0.68], [0.32, 0.74], [0.36, 0.96], [0.4, 0.74], [0.52, 0.68], [0.62, 0.76], [0.64, 1]]],
  4: [[[0.04, 1], [0.14, 0.56], [0.2, 0]], [[0.56, 0.98], [0.36, 0.96], [0.3, 0.78], [0.4, 0.66], [0.6, 0.68]], [[0.1, 0.72], [0.24, 0.66], [0.4, 0.66]]],
  7: [[[0, 1], [0.16, 0.5], [0.28, 0], [0.42, 0.5], [0.58, 1.02]]], '/': [[[0.34, 1.06], [0.06, -0.1]]],
};
const digits = text => { let x = 0; return [...text].flatMap((d, i) => { const at = x, up = 0.09 * Math.sin(i * 2.3); x += { 0: 0.44, 1: 0.42, '/': 0.44, 7: 0.7 }[d] ?? 0.76; return DIGITS[d].map(p => p.map(([a, b]) => [at + a, b + up])); }); };
// Two passes of a soft pencil, never on the same line.
const scrawl = (hand, strokes, x, y, size) => { for (const k of [0, 1]) for (const p of strokes) hand.line(p.map(([a, b], i) => [x + size * (a + 0.034 * Math.sin(i * 5.1 + k * 3 + a * 9)), y - size * (b * (1 + 0.16 * Math.sin(a * 3.1)) + 0.036 * Math.cos(i * 3.7 + k * 2 + a * 5) - 0.05 * a)]), size * 0.055); };

const HOLDS = [
  'The light of S 4417 carries numbers (Hale 2031). The first page is a list of dates (Hale 2044). The pages after it are longer, and they are counts. For six years nobody knew what was counted.',
  'We laid each count beside the public records of the same years. We did not choose them. A machine tried 214,000 records from 61 countries. Six fit so well that the two lines cannot be told apart by eye.',
  'The records are not of the sky. They are the price of a loaf, the births in one city, the share of votes for the winner, the calls at night to a help line, the marriages that ended, and the letters that hold the word home.',
  'In each case the signal came first. It came eleven years before the loaf was sold, the child was born, the vote was cast.',
  'We looked for a trick. S. Ansari sealed the tapes of 1979 in a vault in 1981, and the seal was whole. The numbers on them run to 1990.',
  'The errors are small, and they are strange. When the count at home was made badly, the signal has the true one. In 1994 a clerk in the city lost 212 births. The signal did not.',
  'We have no word for this. It is not a forecast, since a forecast is sometimes wrong.',
  'The counts go on. We hold the price of bread to the year 2061. The council has asked us not to print it.',
];
const MACHINES = [
  'Forty-one machines went down over the storm between 2321 and 2436. This paper gives the last hour of each.',
  'No two were alike. Some fell free and some flew. They came from nine yards, and three were built so that no signal could reach them.',
  'Each one worked until it was 212 km over the cloud. There it stopped. The hulls were whole, the cells were charged, and the clocks ran on.',
  'The place does not depend on the speed, the mass, the hour or the season. It is a height, and it is the same one.',
  'We asked if the air could do it. There is no air at 212 km. We asked if the field could do it. The field there is weak, and Machine 17 had no part that a field can turn.',
  'Machine 33 was told to come back at 220 km. It did not turn round. It asked for the order again, two times, and went on.',
  'The eye was shut each time.',
  'We do not think that a forty-second machine will do better. The storm does not answer machines.',
];
const LATE = [
  'Every 258 days a faint star near the pole grows brighter for three hours. It has done so since at least 1957. It has never been early, and it has never been late.',
  'P. Westergaard and C. Maridat have watched it since the first night, and S. Ansari since 1979. For each idea they asked one question: what would we see if it were true? Then they looked.',
  'We asked them to write down every cause that was ever put forward. There were eleven. We asked them to strike out the ones that are dead.',
  'It took them one afternoon. Nobody argued.',
  'The last line was not struck out. Nobody wanted to talk about it. Ansari said that she had not written it. Then each of the others said the same.',
];

export function morePages({ print, flow, middle, right, row, strip, axes, stray, noise, W, H, LEAF, eventDay }): Page[] {
  const INK = '#1f1f24', RED = '#a02a26', PEN = '#2b2b30', wide = 490;
  const typed = (c, px, bold = false) => { c.font = `${bold ? 'bold ' : ''}${px}px ${TYPED}`; };
  // A typed line. Each key lands a little off, and with its own weight.
  const type = (c, text, x, y, px, bold = false) => {
    typed(c, px, bold);
    const step = c.measureText('0').width;
    [...text].forEach((s, i) => { c.globalAlpha = 0.86 + 0.14 * stray(i * 7 + y); c.fillText(s, x + step * i, y + 0.9 * stray(i * 13 + y)); });
    c.globalAlpha = 1;
  };
  const small = (c, x, y, w, h, title, line, n) => {
    c.lineWidth = 2.5; c.strokeStyle = INK; c.strokeRect(x, y, w, h);
    print(c, 25, 'bold'); c.fillText(title, x, y - 14);
    print(c, 21);
    c.textAlign = 'center';
    ['1990', '2010', '2030', '2050'].forEach((s, i) => { c.fillRect(x + w * i / 3 - 1, y + h - 9, 2, 9); c.fillText(s, x + w * i / 3, y + h + 24); });
    c.textAlign = 'left';
    for (const [dash, off, lw] of [[[], 0, 2.6], [[9, 7], -6, 2.4]]) {
      c.setLineDash(dash); c.lineWidth = lw; c.beginPath();
      for (let i = 0; i <= 60; i++) c.lineTo(x + w * i / 60, y + h * (1 - line(i / 60)) + off + 1.1 * noise(i + n * 90) * (dash.length ? 0.2 : 1));
      c.stroke();
    }
    c.setLineDash([]);
  };
  const picture = (file, crop, at, tall, turn, slide, after, paper = '#cdcac1', age = 0.8) => ({ at, tall, turn, slide, paper, age, draw(c, hand) { after(c, hand, () => file && lay(c, file, ...crop)); } });
  // The first page read as dates. The reader adds what they know.
  const dates = (read, by, LIST, reds, ticks, ringed) => ({ at: [830, 640], tall: 980, turn: -0.03, slide: [20, 30], paper: '#d2cec2', age: 1, draw(c, hand) {
      c.fillStyle = '#25252a';
      type(c, 'S 4417.  PAGE 1 OF THE LIGHT, READ AS DATES', 110, 112, 37, true);
      type(c, `Light of 2031 January 6.  Read by ${by}, ${read}.`, 110, 162, 31);
      c.fillRect(110, 188, 1380, 2.5);
      [['AS IT CAME', 110], ['AS A DATE', 560], ['WHAT HAPPENED', 870]].forEach(([s, x]) => type(c, s, x, 226, 25));
      LIST.forEach(([y4, m, d, note], i) => {
        const y = 292 + 70 * i;
        c.fillStyle = '#25252a';
        type(c, bits(y4, m, d).join(' '), 110, y, 29);
        type(c, `${y4} ${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][m - 1]} ${String(d).padStart(2, '0')}`, 560, y, 40);
        if (!note) return;
        c.strokeStyle = reds.includes(i) ? RED : '#2c3350';
        hand.write(note, 870, y + 2, 43);
        if (i > ticks) return;
        c.strokeStyle = '#2c3350';
        hand.rule(1440, y - 16, 1453, y + 2, 5); hand.rule(1453, y + 2, 1484, y - 40, 5);
      });
      c.strokeStyle = RED;
      hand.ring(692, 292 + 70 * ringed - 13, 156, 33, 4.5);
    } });
  // The light as ones and zeros. The pen marks the first date.
  const ones = pen => ({ at: [930, 470], tall: 830, turn: 0.035, slide: [-18, 26], paper: '#d3d4cc', flat: true, age: 0.5, draw(c, hand) {
      c.fillStyle = '#bfc3ba';
      for (let y = 40; y < H; y += 104) c.fillRect(110, y, W - 220, 52);
      c.fillStyle = '#3c3c3a';
      for (let y = 30; y < H; y += 60) for (const x of [55, W - 55]) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }
      c.fillStyle = '#26262a';
      c.font = `38px ${FACES.data}, monospace`;
      c.fillText('S 4417   2031 JAN 06   LIGHT, 1 = HIGH   PAGE 1   R. HALE', 200, 76);
      // The pen's words stand in the gap between two blocks.
      const row = i => 180 + 52 * (i + (i > 5 ? 1.7 : 0));
      DAYS.forEach((d, i) => {
        c.fillText(bits(...d).join(''), 330, row(i));
        c.fillText(bits(...LATER[i]).join(''), 960, row(i));
      });
      if (!pen) return;
      // A person saw the first date in it.
      const y = row(6), step = c.measureText('0').width;
      c.strokeStyle = RED;
      hand.ring(330 + step * 10.5, y - 13, step * 11.6, 37, 5);
      for (const n of [12, 16]) hand.rule(330 + step * n, y - 42, 330 + step * n - 3, y + 14, 4.5);
      hand.write('1987', 352, y - 68, 46);
      hand.write('10', 330 + step * 12.3, y - 68, 46);
      hand.write('19', 330 + step * 17.2, y - 68, 46);
      hand.write('a date?', 1000, y - 62, 52);
    } });
  return [
    // 7. 2031: the light as ones and zeros, on fan-fold paper.
    ones(true),
    // 8. The dates, read in 2044.
    dates('2044 June 8', 'R. Hale', [[1979, 7, 11, 'a station falls'], [1987, 10, 19, 'the markets fall'], [1989, 11, 9, 'the wall opens'], [2020, 3, 11, 'the world stays in'], [2031, 1, 6, 'we see the planet'], [2044, 6, 8, 'today'], [2064, 3, 19], [2203, 5, 17], [2318, 7, 7], [2437, 3, 8], [2456, 12, 17, 'nothing after this']], [5, 10], 4, 10),
    // 9. 2051: a journal. Six counts, and the signal that came before each.
    { at: [1700, 640], tall: 1170, turn: 0.018, slide: [-30, 10], paper: '#d9d8d2', spread: true, age: 0.25, draw(c, hand) {
      c.fillStyle = c.strokeStyle = INK;
      strip(c, 'Vol. 163, No. 2', '2051 April', 210);
      middle(c, 'What the Light of S 4417 Counts', 600, 200, 60);
      middle(c, 'R. Hale and C. Abara', 600, 250, 32, '');
      print(c, 27);
      flow(c, HOLDS, [[90, 330, 1430], [620, 330, 1430]], wide, 33, 30);
      strip(c, 'What the Light of S 4417 Counts', '2051 April', 211);
      const wave = (a, b, d) => t => 0.5 + a * Math.sin(b * t + d) + 0.09 * Math.sin(17 * t + 3 * d) + 0.05 * Math.sin(41 * t + d);
      [['Price of a loaf', t => 0.12 + 0.62 * t ** 1.3 + 0.08 * Math.sin(15 * t) + 0.05 * Math.sin(37 * t)], ['Births, one city', wave(0.24, 7, 1)], ['Votes for the winner', wave(0.12, 23, 2)],
        ['Calls at night', t => 0.16 + 0.1 * Math.sin(19 * t) + 0.62 * Math.exp(-(((t - 0.5) / 0.05) ** 2)) + 0.4 * Math.exp(-(((t - 0.83) / 0.09) ** 2))], ['Marriages ended', t => 0.72 - 0.42 * t + 0.08 * Math.sin(11 * t + 1) + 0.04 * Math.sin(33 * t)], ['Letters with the word home', t => 0.1 + 0.75 * t ** 3 + 0.05 * Math.sin(21 * t)]]
        .forEach(([title, line], i) => small(c, LEAF + 95 + (i % 2) * 530, 176 + Math.floor(i / 2) * 318, 480, 232, title, line, i));
      print(c, 29, 'bold'); c.fillText('Fig. 1.', LEAF + 95, 1124);
      print(c, 29); c.fillText('Six counts, 1990 to 2050. Solid: the public record.', LEAF + 190, 1124);
      c.fillText('Dashed: the signal, received eleven years before.', LEAF + 95, 1160);
      print(c, 27); flow(c, HOLDS.slice(5), [[LEAF + 90, 1236, 1430], [LEAF + 620, 1236, 1430]], wide, 33, 30);
      c.strokeStyle = RED;
      hand.write('before?', LEAF + 800, 1166, 54);
      hand.rule(LEAF + 788, 1156, LEAF + 716, 1154, 5);
    } },
    // 10. 2436: the last hour of 41 machines, in a photocopied report.
    { at: [1690, 610], tall: 1130, turn: -0.022, slide: [24, 22], paper: '#d3d1c9', copy: true, spread: true, age: 0.25, draw(c, hand) {
      c.fillStyle = c.strokeStyle = INK;
      strip(c, 'Report 77', '2436 October', 40);
      middle(c, 'The Last Hour of 41 Machines', 600, 190, 60);
      middle(c, 'J. Sandoval and T. Eriksen', 600, 240, 32, '');
      print(c, 27);
      flow(c, MACHINES, [[90, 300, 1430]], wide, 33, 30);
      middle(c, 'Table 1. Height of the Last Word', 865, 300, 27, '');
      const ends = [90, 260, 480].map(e => 620 + e);
      print(c, 25, 'italic'); row(c, ['No.', 'Speed', 'Stopped at (km)'], ends, 344);
      c.fillRect(620, 356, wide, 1.5);
      print(c, 23);
      for (let i = 0; i < 41; i++) row(c, [String(i + 1), (0.3 + 11 * Math.abs(stray(i + 3))).toFixed(1), '212.0'], ends, 384 + 25.6 * i);
      strip(c, 'The Last Hour of 41 Machines', '2436 October', 41);
      const x = LEAF + 180, y = 150, w = 930, h = 800, foot = y + h * 0.75;
      axes(c, x, y, w, h, ['0', '10', '20', '30', '40', '50', '60'], ['0', '212', '424', '636', '848'], 'Height over the cloud (km)', 'Minutes');
      for (let i = 0; i < 41; i++) {
        const x0 = x + w * (0.03 + 0.2 * Math.abs(stray(i + 200))), long = w * (0.12 + 0.62 * Math.abs(stray(i * 3 + 11))), bow = 1.2 + 1.3 * Math.abs(stray(i + 77)), rough = 3 * Math.abs(stray(i + 31));
        c.lineWidth = 1.7 + 0.8 * Math.abs(stray(i));
        c.setLineDash(i % 5 === 3 ? [12, 6] : i % 7 === 2 ? [3, 5] : []);
        c.beginPath();
        for (let k = 0; k <= 60; k++) { const t = k / 60; c.lineTo(x0 + long * t, y + 14 + (foot - y - 14) * t ** bow + rough * noise(i * 61 + k) * t * (1 - t)); }
        c.stroke();
        c.setLineDash([]);
        c.beginPath(); c.arc(x0 + long, foot, 7.5, 0, 7); c.fill();
      }
      print(c, 29, 'bold'); c.fillText('Fig. 1.', LEAF + 90, 1096);
      print(c, 29); c.fillText('Height of each machine to its last word. Dots: the last word.', LEAF + 186, 1096);
      print(c, 27); flow(c, MACHINES.slice(5), [[LEAF + 90, 1160, 1430], [LEAF + 620, 1160, 1430]], wide, 33, 30);
      c.strokeStyle = PEN;
      hand.rule(x + 60, foot + 20, x + w - 26, foot + 15, 5);
      hand.write('all 41, here', x + 400, foot + 92, 62);
    } },
    // 11. 2004: a magazine for people who watch the sky.
    { at: [1500, 520], tall: 960, turn: 0.026, slide: [40, 14], paper: '#dcdad3', spread: true, age: 0.4, draw(c, hand) {
      // The left page: the star, printed to the paper's edge.
      c.fillStyle = '#131316'; c.fillRect(0, 0, LEAF, 1500);
      for (let i = 0; i < 520; i++) { const r = 0.8 + 3.4 * Math.abs(stray(i * 3 + 5)) ** 5; c.fillStyle = `rgb(215 215 212 / ${0.35 + 0.6 * Math.abs(stray(i + 9))})`; c.beginPath(); c.arc(LEAF * (0.5 + 0.5 * stray(i * 5)), 750 + 750 * stray(i * 5 + 2), r, 0, 7); c.fill(); }
      const glow = c.createRadialGradient(690, 560, 0, 690, 560, 210);
      [[0, 1], [0.06, 1], [0.1, 0.5], [0.3, 0.14], [1, 0]].forEach(([at, a]) => glow.addColorStop(at, `rgb(230 230 226 / ${a})`));
      c.fillStyle = glow; c.fillRect(400, 300, 600, 520);
      c.fillStyle = 'rgb(225 225 222 / .5)'; c.fillRect(480, 558.5, 420, 3); c.fillRect(688.5, 350, 3, 420);
      c.fillStyle = '#cfcdc6'; print(c, 26, 'italic'); c.fillText('S 4417, two hours into the return of 2004 March 4.', 90, 1430);
      // The right page.
      c.fillStyle = c.strokeStyle = INK;
      print(c, 24); c.fillText('THE NIGHT SKY REVIEW', LEAF + 90, 76); right(c, 'June 2004     31', LEAF + 1110, 76);
      print(c, 108, 'bold'); c.fillText('It Is Never Late', LEAF + 86, 206);
      print(c, 34, 'italic'); c.fillText('Eleven causes for one small star, and what is left of them', LEAF + 90, 262);
      c.fillRect(LEAF + 90, 290, 1020, 2.5);
      const L = ['A second star', 'Dust', 'A flare on the star', 'Dark spots', 'A lens of gravity', 'A cloud of comets', 'A fault in the plate', 'A fault in the clock', 'A fault in the count', 'Chance', 'It is meant'];
      L.forEach((s, i) => { print(c, 39); right(c, `${i + 1}`, LEAF + 150, 352 + 53 * i); c.fillText(s, LEAF + 176, 352 + 53 * i); });
      print(c, 27); flow(c, LATE, [[LEAF + 620, 346, 930]], wide, 33, 30);
      flow(c, LATE.slice(1).concat(LATE), [[LEAF + 90, 1010, 1430], [LEAF + 620, 1010, 1430]], wide, 33, 30);
      c.strokeStyle = '#26315a';
      L.slice(0, 10).forEach((s, i) => { print(c, 39); const w = c.measureText(s).width, y = 341 + 53 * i; hand.rule(LEAF + 166 + 5 * stray(i), y + 3 * stray(i + 4), LEAF + 186 + w, y - 3 + 6 * stray(i + 8), 5.5); });
      hand.write('?', LEAF + 410, 890, 74);
    } },
    // 12. 2443: a page of the ship's passenger list, copied many times.
    { at: [880, 500], tall: 850, turn: -0.03, slide: [14, 46], paper: '#d4d2ca', copy: true, age: 0.4, draw(c, hand) {
      c.fillStyle = '#222226';
      type(c, 'PASSENGERS, HOLD 4', 130, 96, 40, true); type(c, '2443 MAY 2     SHEET 17', 960, 96, 32);
      const X = [130, 270, 640, 750, 1080, 1290];
      const line = (cells, y, px, bold) => cells.forEach((s, i) => type(c, s, X[i], y, px, bold));
      c.fillRect(120, 120, 1370, 3);
      line(['BERTH', 'NAME', 'AGE', 'WORK', 'TOLD', 'SENT TO'], 160, 28, true);
      c.fillRect(120, 178, 1370, 1.5);
      [['OKAFOR, J.', 34, 'TEACHER'], ['LINDGREN, P.', 29, 'WELDER'], ['MORENO, E.', 51, 'WELL DRILLER'], ['TRAN, K.', 11, 'PUPIL'], ['NOVAK, M.', 22, 'NURSE'], ['OSEI, T.', 47, 'CLOCK REPAIR'], ['PETROV, S.', 38, 'BAKER'], ['SILVA, L.', 26, 'NONE'], ['KAUR, C.', 44, 'BUS DRIVER'], ['ROMANO, A.', 31, 'COOK'], ['HADDAD, O.', 63, 'CLERK'], ['SATO, K.', 24, 'PIANIST'], ['FISCHER, V.', 52, 'JUDGE'], ['NAIDOO, D.', 19, 'CLERK'], ['LOPEZ, H.', 41, 'DIVER'], ['BERG, U.', 58, 'PRIEST'], ['YILMAZ, F.', 27, 'CLERK']]
        .forEach(([name, age, work], i) => { const y = 230 + 60 * i; line([String(408 + i).padStart(4, '0'), name, String(age), work, 'HOME', 'S 4417'], y, 33); c.fillRect(120, y + 18, 1370, 1); });
      c.strokeStyle = PEN;
      hand.ring(1124, 440, 72, 330, 5);
      hand.rule(120, 460, 100, 480, 4);
    } },
    // 13. 2058: eight sleepers in eight cities, on one strip of chart paper.
    { at: [900, 490], tall: 860, turn: 0.022, slide: [36, 8], paper: '#cfd0c8', flat: true, age: 0.7, draw(c, hand) {
      c.strokeStyle = '#a9ada4';
      for (let x = 0; x < W; x += 24) { c.lineWidth = x % 120 ? 0.9 : 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (let y = 0; y < H; y += 24) { c.lineWidth = y % 120 ? 0.9 : 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.fillStyle = '#25252a';
      type(c, 'SLEEP RECORD   2058 JUL 25   8 PERSONS   8 CITIES', 120, 70, 34, true);
      ['LIMA', 'OSLO', 'CAIRO', 'OSAKA', 'QUITO', 'PERTH', 'OMSK', 'ACCRA'].forEach((s, i) => {
        const y = 172 + 112 * i;
        type(c, s, 120, y + 10, 30);
        c.strokeStyle = '#23263a'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 2.6;
        c.beginPath();
        // Slow deep sleep, each one alone. Then one shape in all eight.
        for (let x = 250; x < 1540; x += 2.5) {
          const own = 13 * Math.sin(x * (0.043 + 0.006 * stray(i)) + i * 2.1) + 8 * Math.sin(x * (0.101 + 0.01 * stray(i + 20)) + i) + 3.2 * noise(x * 3 + i * 1000), t = (x - 1010) / 105;
          const one = Math.abs(t) < 1 ? 52 * Math.sin(t * 9.4) * Math.cos(t * 1.57) ** 2 : 0;
          c.lineTo(x, y + own * (Math.abs(t) < 1.1 ? 0.25 : 1) + one);
        }
        c.stroke();
      });
      c.strokeStyle = RED;
      hand.rule(1010, 96, 1014, 1010, 4.5);
      hand.write('all of them. 08:36', 1050, 118, 48);
    } },
    // 14. The cave: a plate in an expedition's report.
    picture('cave', [300, 110, 1120, 760], [860, 540], 950, 0.02, [-22, 8], (c, hand, lay) => {
      c.fillStyle = INK; print(c, 26); right(c, 'PLATE VII', 1420, 80); lay(); c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(300, 110, 1120, 760);
      print(c, 30); c.fillText('Second chamber, north wall. Black pigment under crust. Older than the bones', 300, 916); c.fillText('on the floor, which are put at 19,000 years. The stick is one metre.', 300, 954);
      print(c, 28, 'italic'); c.fillText('Photograph by the expedition, 1934.', 300, 996);
    }, '#d3cfc3', 1),
    // 15. The window: a parish survey's record card.
    picture('glass', [560, 130, 930, 700], [815, 480], 890, -0.026, [16, 14], (c, hand, lay) => {
      c.strokeStyle = '#99958b'; c.lineWidth = 1.5; for (let y = 210; y < H; y += 60) { c.beginPath(); c.moveTo(60, y); c.lineTo(W - 60, y); c.stroke(); }
      c.fillStyle = '#e4e1d8'; c.fillRect(540, 110, 970, 740); lay();
      c.fillStyle = '#25252a'; type(c, 'CHURCH SURVEY 1952', 80, 120, 32, true); ['CARD    4417', 'WINDOW  END WALL', 'DATE    C. 1240', 'SHOWS   NOT KNOWN'].forEach((s, i) => type(c, s, 80, 192 + 60 * i, 32));
      c.strokeStyle = '#2c3350'; hand.write('not a saint', 90, 500, 44);
    }, '#cfcabb', 1),
    // 16. The desert: a survey aircraft's exposure, with its data along the edge.
    picture('land', [60, 60, 1480, 1000], [880, 470], 1010, 0.012, [-20, -14], (c, hand, lay) => {
      c.fillStyle = '#101012'; c.fillRect(0, 0, W, H); lay();
      c.fillStyle = '#cfcfca'; c.font = `34px ${FACES.data}, monospace`; c.fillText('RUN 14   EXP 0231   1953 AUG 09   11:42   30 000 FT', 90, 44);
      c.strokeStyle = '#d8d8d2'; hand.write('what made this?', 1040, 1010, 46);
    }, '#101012', 0.4),
    // 17. The child's drawing, on the page of a school file.
    picture('child', [330, 60, 1180, 860], [815, 490], 890, -0.018, [14, 8], (c, hand, lay) => {
      lay(); c.fillStyle = '#25252a'; type(c, 'NO. 118', 60, 120, 31, true); ['ELAHE KAMALI', 'AGE 7', 'TEHRAN', '12 MAY 61'].forEach((s, i) => type(c, s, 60, 172 + 46 * i, 29));
      c.strokeStyle = '#2c3350'; hand.write('She says', 66, 420, 44); hand.write('it looks', 66, 478, 44); hand.write('at her', 66, 536, 44);
      // The child's own name, age and date, in pencil: 1340/2/22 in the calendar of the school.
      c.strokeStyle = '#3a3a3d';
      scrawl(hand, ELAHE, 1330, 742, 98);
      scrawl(hand, digits('7'), 1030, 760, 104);
      scrawl(hand, digits('1340/2/22'), 1010, 884, 60);
    }, '#cbc6b8', 1),
    // 18. The field: the town's newspaper again.
    { at: [1560, 560], tall: 1000, turn: 0.02, slide: [-22, 16], paper: '#c8c2b0', spread: true, flat: true, age: 1, draw(c) {
      c.fillStyle = '#26241f';
      c.translate(LEAF, 0);
      middle(c, 'THE DRY LAKE COURIER', 600, 122, 84); c.fillRect(55, 142, 1090, 4); print(c, 23); c.fillText('Vol. LXI   No. 219', 60, 171); right(c, 'FIVE CENTS', 1140, 171); middle(c, 'TUESDAY, AUGUST 5, 1958', 600, 171, 23, ''); c.fillRect(55, 183, 1090, 2);
      middle(c, 'FIELD FALLS IN ON DUNMORE LAND', 600, 256, 62);
      dots(c, 'well', 55, 284, 1090, 640, [0, 0.06, 1]);
      print(c, 24, 'italic'); c.fillText('The hole on the east road Monday. The rows were straight when they were plowed, Mr. Dunmore said.', 55, 956);
      print(c, 24);
      flow(c, ['A round hole 90 feet across opened in the Dunmore bean field before light on Monday. No one was hurt.', 'The rows round it are bent. They turn out from the hole on both sides like hair from a crown.', 'The county engineer said that water must have done it. The drill struck warm water on the same land in April.', 'He could not say how water bends a row of beans and leaves the beans alive.', 'A pilot who flew over at noon asked to be left out of this story. He said that it looked back.'], [[55, 1000, 1440], [333, 1000, 1440], [611, 1000, 1440], [889, 1000, 1440]], 256, 28, 20);
    } },
    // 19. The port of a pressure chamber, in a laboratory's file.
    picture('pod', [60, 60, 1480, 1000], [880, 500], 830, 0.014, [-16, 12], (c, hand, lay) => { lay(); }, '#1b1b1d', 0.5),
    // 20. The dates, read in 2438.
    dates('2438 August 6', 'J. Sandoval', [[1979, 7, 11, 'a station falls'], [1987, 10, 19, 'the markets fall'], [1989, 11, 9, 'the wall opens'], [1994, 5, 3, '212 births, lost'], [2031, 1, 6, 'we see the planet'], [2050, 4, 8, 'the price of bread'], [2203, 8, 30, 'the vote, exact'], [2437, 3, 8, 'the eye opens'], [2441, 2, 19], [2449, 9, 27], [2456, 12, 17, 'nothing after this']], [10], 7, 10),
    // 21. The ones and zeros, not read yet.
    ones(false),
    // 22. An envelope sealed in 1979 and cut open in 2058, with its slip.
    { at: [700, 600], tall: 1120, turn: -0.012, slide: [16, 14], paper: '#6f6c66', age: 0.6, draw(c, hand) {
      const sheet = (x, y, w, h, turn, paint, body) => {
        c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(turn); c.translate(-w / 2, -h / 2);
        c.shadowColor = 'rgb(0 0 0 / .55)'; c.shadowBlur = 26; c.shadowOffsetX = -9; c.shadowOffsetY = 13;
        c.fillStyle = paint; c.fillRect(0, 0, w, h); c.shadowColor = '#0000';
        body(w, h); c.restore();
      };
      sheet(190, 110, 1240, 640, 0.018, '#bfb294', (w, h) => {
        // The paper's own fibres and its handled edges.
        for (let i = 0; i < 900; i++) { c.strokeStyle = `rgb(${stray(i) > 0 ? '92 78 52' : '226 216 190'} / .16)`; c.lineWidth = 1.2; const x = w * (0.5 + 0.5 * stray(i * 3)), y = h * (0.5 + 0.5 * stray(i * 3 + 1)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 * stray(i + 5), y + 9 * stray(i + 8)); c.stroke(); }
        // The flap and the side seams.
        const seam = (points, dark) => { for (const [off, ink] of [[0, `rgb(70 56 34 / ${dark})`], [3, 'rgb(236 226 200 / .45)']]) { c.strokeStyle = ink; c.lineWidth = 2.6; c.beginPath(); points.forEach(([x, y]) => c.lineTo(x, y + off)); c.stroke(); } };
        seam([[0, h], [w * 0.4, h * 0.52]], 0.4); seam([[w, h], [w * 0.6, h * 0.52]], 0.4);
        c.save(); c.shadowColor = 'rgb(40 30 15 / .5)'; c.shadowBlur = 12; c.shadowOffsetY = 6; c.fillStyle = '#c6b99b';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.46, h * 0.6); c.quadraticCurveTo(w * 0.5, h * 0.64, w * 0.54, h * 0.6); c.lineTo(w, 0); c.fill(); c.restore();
        // The knife's cut along the top: ragged, with the dark inside.
        c.fillStyle = '#2a241a'; c.beginPath(); c.moveTo(0, -2);
        for (let x = 0; x <= w; x += 20) c.lineTo(x, 9 + 5 * noise(x) * 0.4 + 9 * Math.sin(x / w * 3.14));
        c.lineTo(w, -2); c.fill();
        // Paper tape over the flap's point, and two names across it.
        c.save(); c.translate(w * 0.5, h * 0.6); c.rotate(-0.03); c.fillStyle = 'rgb(222 212 186 / .82)'; c.fillRect(-250, -46, 500, 92); c.strokeStyle = 'rgb(90 74 48 / .35)'; c.lineWidth = 1.5; c.strokeRect(-250, -46, 500, 92); c.restore();
        c.strokeStyle = '#26305a'; hand.write('S. Ansari', w * 0.5 - 214, h * 0.6 + 20, 74);
        c.fillStyle = '#2a2824'; type(c, 'S 4417. THE LAST LINE.', 70, h - 82, 34, true); type(c, 'NOT READ. NOT COPIED.', 70, h - 38, 30);
        // A rubber stamp, short of ink.
        c.save(); c.translate(w - 236, h - 92); c.rotate(-0.09); c.strokeStyle = c.fillStyle = 'rgb(140 34 28 / .78)'; c.lineWidth = 7; c.strokeRect(-186, -62, 372, 112);
        typed(c, 58, true); c.textAlign = 'center'; c.fillText('SEALED', 0, -4); typed(c, 32, true); c.fillText('1979 JUNE 15', 0, 34); c.textAlign = 'left';
        c.fillStyle = 'rgb(191 178 148 / .6)'; for (let i = 0; i < 240; i++) c.fillRect(190 * stray(i * 5), -6 + 58 * stray(i * 5 + 2), 2 + 5 * Math.abs(stray(i)), 2 + 3 * Math.abs(stray(i + 1)));
        c.restore();
        c.strokeStyle = RED; hand.write('opened 2058 July 25', w - 700, 78, 50);
      });
      sheet(480, 800, 1080, 268, -0.022, '#d8d7cd', (w, h) => {
        c.fillStyle = '#c3c7bd'; c.fillRect(0, 92, w, 76);
        c.fillStyle = '#26262a'; c.font = `30px ${FACES.data}, monospace`; c.fillText('S 4417   1979 JUN 14   LINE 22 OF 22', 56, 56);
        c.font = `68px ${FACES.data}, monospace`;
        const step = c.measureText('0').width, [a, b, d] = bits(2058, 7, 25);
        c.fillText(a + b + d, 56, 152);
        c.strokeStyle = RED;
        for (const n of [12, 16]) hand.rule(56 + step * n - 3, 84, 56 + step * n - 6, 176, 5);
        hand.write('2058', 56 + step * 4, 236, 62); hand.write('7', 56 + step * 13.5, 236, 62); hand.write('25', 56 + step * 17.4, 236, 62);
        hand.write('today', 56 + step * 21.8, 150, 66);
      });
    } },
    // 23. 2456: the cargo list. Its numbers are the berths of the passenger list, and so are its weights.
    { at: [880, 500], tall: 850, turn: 0.024, slide: [-14, 40], paper: '#d2d0c8', copy: true, age: 0.4, draw(c, hand) {
      c.fillStyle = '#222226';
      type(c, 'CARGO, HOLD 4', 130, 96, 40, true); type(c, '2456 DEC 16     SHEET 17', 940, 96, 32, true);
      const X = [130, 260, 590, 780, 1140, 1300];
      const line = (cells, y, px, bold) => cells.forEach((s, i) => type(c, s, X[i], y, px, bold));
      c.fillRect(120, 120, 1370, 3);
      line(['NO.', 'WHAT', 'KG', 'STATE', 'FOR', 'RETURN'], 160, 28, true);
      c.fillRect(120, 178, 1370, 1.5);
      [71.4, 83.0, 78.6, 36.2, 59.8, 90.1, 66.7, 54.3, 81.9, 63.5, 70.2, 57.7, 76.4, 68.8, 73.1, 85.6, 61.0].forEach((kg, i) => {
        const y = 230 + 60 * i;
        line([String(408 + i).padStart(4, '0'), 'INSTRUMENT', (340 + kg).toFixed(1), 'WARM', 'STORM', 'NO'], y, 33, true); c.fillRect(120, y + 18, 1370, 1);
      });
      c.strokeStyle = PEN;
      hand.ring(838, 639, 74, 34, 5);
      hand.write('awake?', 926, 648, 38);
    } },
    // 24 to 26. The observatory in three prints: a person, a desk, a room. A pencil date stands on each border.
    ...[['observer', 'July 1957', [0.032, 0.035, 0.936], -0.02], ['desk', 'June 1979', [0, 0, 1], 0.016], ['control', 'May 1996', [0, 0, 1], -0.012]].map(([name, when, crop, turn], i) => ({ at: [800, 560], tall: 1130, turn, slide: [[-16, 10], [18, -8], [-12, -12]][i], paper: '#d6d3ca', age: 0.7, draw(c, hand) {
      lay(c, name, 70, 70, 1460, 970, crop);
      c.strokeStyle = '#4a4a4c'; hand.write(when, 1040, 1126, 58);
    } })),
  ];
}
