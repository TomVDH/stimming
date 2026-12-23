// The briefing's papers on the star: a logbook, a printout, a circular, two figures, a newspaper and a journal's page. Each is drawn on one canvas at its cut.
import type { CanvasTexture, RenderTarget, WebGPURenderer } from 'three/webgpu';
import { h13, vn } from '../../shared/star/noise.js';
import { FACES, loadFaces, makeHand } from './hand.js';

// A page in pixels.
const W = 1600, H = 1200;
// The scientific papers. The device supplies this face.
const TIMES = '"Times New Roman", Times, serif';
// A page is a scan, or a photocopy with `copy`. Its age, 0 to 1, stains it.
// The camera on a page: the frame's middle and height in page pixels, its tilt in radians, and how far it slides in the shot.
interface Page { at: [number, number]; tall: number; turn: number; slide: [number, number]; paper: string; copy?: boolean; age: number; draw(c: CanvasRenderingContext2D, hand: ReturnType<typeof makeHand>): void }

const print = (c: CanvasRenderingContext2D, px: number, style = '') => { c.font = `${style} ${px}px ${TIMES}`; };
// Sets a paragraph to a full measure. Returns the next line's foot.
function set(c: CanvasRenderingContext2D, text: string, x: number, y: number, wide: number, lead: number, indent = 44) {
  const lines: string[][] = [[]];
  for (const word of text.split(' ')) {
    const line = lines.at(-1)!;
    if (line.length && c.measureText([...line, word].join(' ')).width > wide - (lines.length === 1 ? indent : 0)) lines.push([word]);
    else line.push(word);
  }
  lines.forEach((words, i) => {
    const room = wide - indent - c.measureText(words.join('')).width, gap = i < lines.length - 1 ? room / (words.length - 1) : c.measureText(' ').width;
    let at = x + indent;
    for (const word of words) { c.fillText(word, at, y); at += c.measureText(word).width + gap; }
    indent = 0;
    y += lead;
  });
  return y;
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

const PAGES: Page[] = [
  // 1957: the observer's logbook.
  { at: [885, 545], tall: 800, turn: 0.05, slide: [26, 14], paper: '#cfccc4', age: 1, draw(c, hand) {
    c.strokeStyle = '#8f8d88';
    c.lineWidth = 1.5;
    for (let y = 150; y < H; y += 74) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (const x of [190, 520, 740, 980]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    c.strokeStyle = '#2b2b30';
    // Two observers keep the book. The second writes every other line.
    const second = makeHand(c, 71, FACES.later);
    const row = (y: number, cells: string[], pen = hand) => cells.forEach((s, i) => s && pen.write(s, [220, 545, 765, 1010][i], y, 42));
    hand.write('S 4417', 220, 66, 52);
    // Photoelectric magnitudes: a smaller number is a brighter star. The moon was full on 11 July.
    row(140, ['Date', 'P.S.T.', 'Sky', 'Mag.']);
    [['11 July', '1:40', 'moon', '8.42'], ['14 July', '1:35', 'moon', '8.43'], ['17 July', '2:10', 'thin cloud', '8.4~21'], ['19 July', '1:30', 'clear', '8.42'],
      ['21 July', '0:40', 'clear', '8.38'], ['21 July', '1:15', 'clear', '8.38'], ['21 July', '1:50', 'clear', '8.38'], ['22 July', '1:30', 'clear', '8.42'],
      ['25 July', '1:50', 'clear', '8.42'], ['28 July', '1:30', 'poor', '8.44']].forEach((cells, i) => {
      c.strokeStyle = i % 2 ? '#2c3350' : '#2b2b30';
      row(214 + 74 * i, cells, i % 2 ? second : hand);
    });
    // The first figure was not believed.
    c.strokeStyle = '#a02a26';
    hand.rule(1000, 502, 1110, 488, 5);
    c.strokeStyle = '#2b2b30';
    hand.write('8.38', 1140, 508, 42);
    c.strokeStyle = '#a02a26';
    hand.ring(1105, 562, 158, 122, 4.5);
    hand.write('Not the plate.', 1262, 520, 42);
    hand.write('Not the lens.', 1262, 588, 42);
  } },
  // 1979: every event so far, on fan-fold paper.
  { at: [850, 570], tall: 860, turn: -0.04, slide: [-10, 30], paper: '#d6d6d0', copy: true, age: 0.25, draw(c, hand) {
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
    c.strokeStyle = '#2b2b30';
    hand.ring(1062, 720, 78, 430, 5);
    hand.write('never late', 1270, 660, 41);
  } },
  // 1979: the circular to the other observatories.
  { at: [790, 520], tall: 900, turn: 0.025, slide: [-24, -18], paper: '#d2cfc6', copy: true, age: 0.25, draw(c, hand) {
    c.fillStyle = '#222226';
    print(c, 40);
    c.fillText('Circular No. 412', 190, 150);
    c.textAlign = 'right';
    c.fillText('1979 July 2', 1400, 150);
    c.fillRect(190, 178, 1210, 3);
    c.textAlign = 'center';
    print(c, 66, 'bold');
    c.fillText('Periodic Brightenings of S 4417', 795, 280);
    c.textAlign = 'left';
    print(c, 44);
    let y = set(c, 'Photoelectric measures on 1979 June 14 show a rise of 0.044 magnitude (4.1 per cent) that lasted 3 h 12 min. A planet that crosses its star takes light away. This star gains light.', 190, 370, 1210, 58);
    y = set(c, `Archive plates and later measures show it at 26 of the 32 returns since 1957 July 21; cloud hid the others. The times fit J.D. ${julian(0)} + ${EVENT}.000 E. They scatter less than the errors of measurement allow.`, 190, y, 1210, 58);
    set(c, 'We know of no natural source that keeps such time. Observations are requested at the next return, on 1980 February 27.', 190, y, 1210, 58);
    c.strokeStyle = '#2b2b30';
    hand.rule(236, y + 12, 1130, y + 6, 5);
    hand.rule(240, y + 24, 1120, y + 17, 4);
    hand.write('?', 1300, y + 190, 100);
  } },
  // 1996: one event, against the dip that a world makes.
  { at: [790, 530], tall: 940, turn: -0.03, slide: [22, -12], paper: '#dadad6', age: 0.25, draw(c, hand) {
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
  } },
  // 1996: how late each event came.
  { at: [780, 530], tall: 860, turn: 0.035, slide: [-26, 8], paper: '#dadad6', age: 0.25, draw(c, hand) {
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
  } },
  // 1958: a front page, two days after the star brightened again.
  { at: [812, 500], tall: 850, turn: 0.03, slide: [-22, 20], paper: '#c8c2b0', age: 1, draw(c) {
    c.fillStyle = '#26241f';
    const col = (n: number) => 70 + 296 * n, wide = 276;
    const middle = (text: string, x: number, y: number, px: number, style = 'bold') => {
      print(c, px, style);
      c.textAlign = 'center';
      c.fillText(text, x, y);
      c.textAlign = 'left';
    };
    middle('THE DRY LAKE COURIER', W / 2, 152, 112);
    c.fillRect(70, 178, 1460, 4);
    print(c, 27);
    c.fillText('Vol. LXI   No. 97', 76, 212);
    middle('MONDAY, APRIL 7, 1958', W / 2, 212, 27, '');
    c.textAlign = 'right';
    c.fillText('FIVE CENTS', 1524, 212);
    c.textAlign = 'left';
    c.fillRect(70, 226, 1460, 2);
    middle('STAR KEEPS', col(1) + wide / 2, 316, 88);
    middle('ITS APPOINTMENT', col(1) + wide / 2, 402, 88);
    middle('Light Returns After 258 Days; Cause Is Not Known', col(1) + wide / 2, 452, 36, '');
    const story = (text: string[], x: number, y: number) => {
      print(c, 25);
      for (const part of text) y = set(c, part, x, y, wide, 29, 22);
    };
    story(['A faint star that grew brighter for three hours last July did so again early Saturday, observers on the mountain said yesterday.',
      'The star was watched through the night. At 36 minutes past midnight it stood 4 per cent above its common light. By half past two it had gone back.',
      'It was the hour the observers had written down in advance.'], col(0), 506);
    story(['No star is known to act in this way. The staff first took it for a fault in the plate, and then for a fault in the lens. Both were changed.',
      'The light came back all the same, and it came on time.',
      'The staff will look for it again on December 19.'], col(1), 506);
    story(['The star is too faint for the eye. It can be seen through the large telescope only.',
      'Letters on the matter may be sent to the office of this newspaper.',
      'The mountain road is closed to visitors until May.'], col(2), 506);
    c.fillRect(col(3) - 11, 244, 2, 940);
    halftone(c, col(3), 246, 572, 340);
    print(c, 23, 'italic');
    c.fillText('The star, at the arrow, on a plate made early Saturday.', col(3), 612);
    c.fillRect(col(3), 632, 572, 2);
    middle('COUNCIL VOTES FUNDS', col(3) + wide / 2, 672, 23);
    middle('FOR NEW WATER LINE', col(3) + wide / 2, 700, 23);
    story(['The council voted 5 to 2 last night to lay a new water line to the east side of town. Work will start in May and end before the first frost.',
      'Two members asked for a cheaper line of smaller pipe. The engineer said that it would not serve the school.'], col(3), 740);
    c.fillRect(col(4) - 11, 634, 2, 550);
    middle('BAKERY IS SOLD', col(4) + wide / 2, 672, 23);
    story(['The bakery on Main Street has been sold after 31 years. The new owners will keep the name and the hours.'], col(4), 712);
    c.fillRect(col(4) + 80, 880, 116, 2);
    middle('THE WEATHER', col(4) + wide / 2, 924, 23);
    story(['Clear and cold tonight, with a low of 28. Fair on Tuesday. Light wind from the north.'], col(4), 964);
  } },
  // 1986: a journal's page. The star goes round a point where no light is.
  { at: [800, 512], tall: 880, turn: -0.025, slide: [20, 16], paper: '#d8d7d0', age: 0.25, draw(c, hand) {
    c.fillStyle = c.strokeStyle = '#1f1f24';
    print(c, 30);
    c.fillText('Vol. 98, No. 4', 110, 128);
    c.textAlign = 'right';
    c.fillText('1986 October          1107', 1490, 128);
    c.textAlign = 'left';
    c.fillRect(110, 148, 1380, 2.5);
    print(c, 62, 'bold');
    c.fillText('The Path of S 4417', 110, 246);
    c.fillText('on the Sky', 110, 316);
    print(c, 32, 'italic');
    c.fillText('Received 1986 June 3', 110, 372);
    print(c, 35);
    let y = set(c, 'We measured the place of the star on 212 plates from 1979 to 1986. It moves in a closed path. One turn takes 258.0 days, which is the time from one brightening to the next.', 110, 438, 690, 46, 0);
    y = set(c, 'The star does not stand at the middle of the path. We looked there for a second light. None is seen, to one part in ten thousand of the light of the star.', 110, y, 690, 46);
    set(c, 'The brightenings come at the same place on the path each time. We have measured 9 of them. The place does not change by more than the error of one plate.', 110, y, 690, 46);
    const x = 990, top = 190, w = 470, mid = [x + w / 2, top + w / 2], place = (a: number, k = 1) => [mid[0] + k * 152 * Math.cos(a) + 34 * Math.sin(a), mid[1] + k * 108 * Math.sin(a) - 30 * Math.cos(a)];
    axes(c, x, top, w, w, ['10', '5', '0', '\u22125', '\u221210'], ['\u221210', '\u22125', '0', '5', '10'], 'North (0.001 arcsec)', 'East (0.001 arcsec)');
    c.setLineDash([3, 9]);
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i <= 60; i++) { const [a, b] = place(i * Math.PI / 30); c.lineTo(a, b); }
    c.stroke();
    c.setLineDash([]);
    // The mean of the plates at each tenth of a turn, with its error.
    for (let i = 0; i < 26; i++) {
      const [a, b] = place(i * 0.2417 + 0.05 * stray(i), 1 + 0.028 * noise(i + 40)), bar = 13 + 3 * stray(i + 7);
      c.fillRect(a - 1.25, b - bar, 2.5, 2 * bar);
      c.fillRect(a - bar, b - 1.25, 2 * bar, 2.5);
      c.beginPath();
      c.arc(a, b, 6.5, 0, 7);
      c.fill();
    }
    // The middle of the path.
    c.fillRect(mid[0] - 13, mid[1] - 2, 26, 4);
    c.fillRect(mid[0] - 2, mid[1] - 13, 4, 26);
    print(c, 34, 'bold');
    c.fillText('Fig. 2.', 870, 800);
    print(c, 34);
    c.fillText('Path of the star, 1979 to 1986.', 982, 800);
    c.fillText('Cross: the middle. No light is seen there.', 870, 846);
    c.strokeStyle = '#2b2b30';
    hand.ring(mid[0], mid[1], 44, 40, 4.5);
    hand.write('empty', mid[0] + 96, top + 62, 42);
    hand.rule(mid[0] + 104, top + 74, mid[0] + 32, mid[1] - 40, 4);
  } },
];
export type PageId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export function makePages(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, float, texture, Fn, uv, dot, length, smoothstep, step, exp, abs, max, min, mix } = T;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), map: CanvasTexture = new G.CanvasTexture(canvas);
  const c = canvas.getContext('2d')!;
  let shown = -1, ready = false;
  void loadFaces().then(() => { ready = true; shown = -1; });
  const U = { asp: uniform(1), at: uniform(new G.Vector2()), tall: uniform(1), turn: uniform(new G.Vector2(1, 0)), page: uniform(0), copy: uniform(0), age: uniform(0) };
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = Fn(() => {
    // Row zero is the foot of the picture. A page's y runs down.
    const q = uv().sub(0.5).mul(vec2(U.asp, 1)).toVar(), r = vec2(dot(q, vec2(U.turn.x, U.turn.y.negate())), dot(q, vec2(U.turn.y, U.turn.x)));
    const p = U.at.add(r.mul(U.tall)).toVar(), at = vec2(p.x.div(W), p.y.div(H).oneMinus()).toVar();
    const edge = min(min(p.x, p.y), min(p.x.oneMinus().add(W - 1), p.y.oneMinus().add(H - 1))), on = smoothstep(-1.5, 1.5, edge);
    const speck = (size: number, seed: number) => h13(vec3(p.div(size).floor().add(64), U.page.mul(7).add(seed)));
    const cloud = (size: number, seed: number) => vn(vec3(p.div(size).add(64), U.page.mul(5).add(seed)));
    // Round marks, one to a cell at most: the cell's size, the share that has one, and the least and greatest radius.
    const marks = (size: number, share: number, least: number, most: number, soft: number, seed: number) => {
      const id = p.div(size).floor().add(64).toVar(), draw = (k: number) => h13(vec3(id, U.page.mul(7).add(seed + k)));
      const r = draw(3).pow(3).mul(most - least).add(least), room = most * 1.3 / size;
      const away = length(p.div(size).add(64).sub(id).sub(vec2(draw(1), draw(2)).mul(1 - 2 * room).add(room)).mul(size)).mul(cloud(most * 0.9, seed).mul(0.6).add(0.7));
      return smoothstep(r, r.mul(1 - soft), away).mul(step(draw(4), share));
    };
    const tone = texture(map, at).level(0.6).rgb.toVar(), near = tone.r, wide = texture(map, at).level(2.2).r.toVar();

    // The photocopy: toner takes dark marks whole and breaks pale ones.
    const dark = near.mul(0.7).add(wide.mul(0.3)).div(0.83).oneMinus().toVar();
    const rough = cloud(2.6, 1).sub(0.5).mul(0.34).add(speck(1.4, 2).sub(0.5).mul(0.12));
    const toner = smoothstep(0.3, 0.46, dark.add(rough)).mul(cloud(7, 3).mul(0.3).add(0.76).min(1));
    const pale = dark.clamp(0, 0.3).mul(step(0.45, speck(2.4, 4))).mul(1.5);
    // Loose toner is thicker near the edges of the glass.
    const loose = step(speck(3, 5), smoothstep(260, 0, edge).mul(0.012).add(0.0011)).mul(0.75);
    const blot = marks(120, 0.4, 1.5, 7, 0.4, 20).mul(0.8);
    // The gap at the lid prints a ragged black band down one side.
    const lid = smoothstep(0.35, 0.75, exp(p.x.sub(W).add(14).div(26)).add(cloud(70, 8).sub(0.5).mul(0.3)).add(cloud(4, 19).sub(0.5).mul(0.14)));
    // A scratch on the drum prints a thin broken line.
    const drum = smoothstep(1.6, 0.4, abs(p.x.sub(1236).add(cloud(300, 9).mul(3)))).mul(smoothstep(0.42, 0.6, vn(vec3(p.y.div(46), 3, U.page)))).mul(0.4);
    const copy = mix(cloud(420, 10).mul(0.04).add(0.83).add(speck(1.8, 11).sub(0.5).mul(0.03)), float(0.07).add(speck(1.8, 12).mul(0.05)), max(max(toner, pale), max(max(loose, blot), max(lid, drum))).clamp(0, 1));

    // The scan: even light, and the scanner's own sharpening round the ink.
    const crisp = tone.add(near.sub(wide).mul(0.45));
    // The print on the back shows through, but not through solid ink.
    const back = texture(map, vec2(at.x.oneMinus(), at.y)).level(3).r.sub(0.82).min(0).mul(0.13).mul(smoothstep(0.2, 0.7, near));
    const pulp = speck(1.6, 13).sub(0.5).mul(0.035).add(cloud(3.4, 14).sub(0.5).mul(0.05)).add(cloud(340, 15).sub(0.5).mul(0.07));
    const spots = marks(150, 0.45, 3, 17, 0.9, 30).mul(U.age).mul(0.14);
    // The page curves up into the spine, away from the glass.
    const spine = exp(p.x.max(0).div(-95)).mul(0.62).add(exp(p.x.max(0).div(-330)).mul(0.13));
    // Handling darkens the free edges of an old page.
    const worn = exp(min(p.y, min(p.x.oneMinus().add(W - 1), p.y.oneMinus().add(H - 1))).max(0).div(-46)).mul(U.age).mul(0.17);
    // Dirt on the scanner's glass draws one line along its travel.
    const track = smoothstep(1.3, 0.3, abs(p.x.sub(1328))).mul(0.055);
    const scan = crisp.add(back).add(pulp.mul(smoothstep(0.2, 0.7, near))).sub(spots).sub(worn).add(track).mul(spine.oneMinus());

    // The lid is dark behind the page, darker in the page's shadow.
    const under = smoothstep(0, 46, edge.negate()).mul(0.05).add(0.05).add(speck(2, 18).mul(0.015));
    return vec4(vec3(mix(vec3(under), mix(scan, vec3(copy), U.copy), on).clamp(0, 1)), 1);
  })();
  const quad = new G.QuadMesh(material);
  return {
    /** Draws a page. k runs from 0 to 1 over its time on show. */
    draw(out: RenderTarget, id: PageId, k: number) {
      const page = PAGES[id];
      if (shown !== id && ready) {
        shown = id;
        c.globalAlpha = 1;
        c.textAlign = 'left';
        c.fillStyle = page.paper;
        c.fillRect(0, 0, W, H);
        page.draw(c, makeHand(c, 5 + id * 13, id ? FACES.later : FACES[1957]));
        map.needsUpdate = true;
      }
      const asp = U.asp.value = out.width / out.height;
      U.page.value = id;
      U.copy.value = page.copy ? 1 : 0;
      U.age.value = page.age;
      // A narrow picture steps back to the page's middle until most of the width shows.
      const back = Math.max(0, 1.75 / asp - 1), side = Math.min(1, back);
      U.tall.value = page.tall * (1 + back) * (1.02 - 0.04 * k);
      U.at.value.set(page.at[0] + (W / 2 - page.at[0]) * side + page.slide[0] * (k - 0.5), page.at[1] + page.slide[1] * (k - 0.5));
      U.turn.value.set(Math.cos(page.turn), Math.sin(page.turn));
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
  };
}
