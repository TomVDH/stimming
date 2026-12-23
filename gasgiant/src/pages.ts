// The briefing's papers on the star: a logbook, a printout, a circular and two figures. Each is drawn on one canvas at its cut.
import type { CanvasTexture, RenderTarget, WebGPURenderer } from 'three/webgpu';
import { h13, vn } from '../../shared/star/noise.js';
import { FACES, loadFaces, makeHand } from './hand.js';

// A page in pixels.
const W = 1600, H = 1200;
// The scientific papers. The device supplies this face.
const TIMES = '"Times New Roman", Times, serif';
// The camera on a page: the frame's middle and height in page pixels, its tilt in radians, and how far it slides in the shot.
interface Page { at: [number, number]; tall: number; turn: number; slide: [number, number]; paper: string; draw(c: CanvasRenderingContext2D, hand: ReturnType<typeof makeHand>): void }

const print = (c: CanvasRenderingContext2D, px: number, style = '') => { c.font = `${style} ${px}px ${TIMES}`; };
// Sets a paragraph to a full measure. Returns the next line's foot.
function set(c: CanvasRenderingContext2D, text: string, x: number, y: number, wide: number, lead: number) {
  const lines: string[][] = [[]];
  let indent = 44;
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
const EVENT = 258, FIRST = Date.UTC(1957, 6, 21);
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const eventDay = (n: number) => {
  const d = new Date(FIRST + n * EVENT * 864e5);
  return `${d.getUTCFullYear()} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}`;
};
// A fixed scatter from -1 to 1.
const stray = (n: number) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return 2 * (s - Math.floor(s)) - 1; };

function axes(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, across: string[], up: string[]) {
  c.lineWidth = 3;
  c.strokeRect(x, y, w, h);
  print(c, 34);
  c.textAlign = 'center';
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

const PAGES: Page[] = [
  // 1957: the observer's logbook.
  { at: [885, 545], tall: 800, turn: 0.05, slide: [26, 14], paper: '#cfcbc0', draw(c, hand) {
    c.strokeStyle = '#8f8d88';
    c.lineWidth = 1.5;
    for (let y = 150; y < H; y += 74) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (const x of [190, 520, 740, 980]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    c.strokeStyle = '#2b2b30';
    const row = (y: number, cells: string[]) => cells.forEach((s, i) => s && hand.write(s, [220, 545, 765, 1010][i], y, 42));
    hand.write('S 4417', 220, 66, 52);
    row(140, ['Night', 'Hour', 'Sky', 'Light']);
    [['11 July', '1.40', 'clear', '1.00'], ['14 July', '1.35', 'clear', '1.00'], ['17 July', '2.10', 'thin cloud', '1.00'], ['19 July', '1.30', 'clear', '1.00'],
      ['21 July', '1.30', 'clear', '1.04'], ['21 July', '2.00', 'clear', '1.04'], ['21 July', '2.45', 'clear', '1.04'], ['22 July', '1.30', 'clear', '1.00'],
      ['25 July', '1.50', 'clear', '1.00'], ['28 July', '1.30', 'poor', '1.00']].forEach((cells, i) => row(214 + 74 * i, cells));
    // The first figure was not believed.
    hand.rule(1000, 502, 1110, 488, 5);
    hand.write('1.04', 1140, 508, 42);
    hand.ring(1100, 570, 150, 106, 4.5);
    hand.write('Not the plate.', 1262, 520, 42);
    hand.write('Not the lens.', 1262, 588, 42);
  } },
  // 1979: every event so far, on fan-fold paper.
  { at: [880, 600], tall: 780, turn: -0.04, slide: [-10, 30], paper: '#d6d6d0', draw(c, hand) {
    c.fillStyle = '#c2c5bd';
    for (let y = 40; y < H; y += 104) c.fillRect(110, y, W - 220, 52);
    c.fillStyle = '#4a4a48';
    for (let y = 30; y < H; y += 60) for (const x of [55, W - 55]) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }
    c.fillStyle = '#26262a';
    c.font = `38px ${FACES.data}, monospace`;
    c.fillText('S 4417   ALL EVENTS   1957 TO 1979', 200, 128);
    c.fillText('EVENT   DATE          DAYS SINCE   LIGHT   LATE BY', 200, 232);
    for (let i = 0; i < 18; i++) {
      const n = 14 + i;
      c.fillText(`${String(n + 1).padStart(5)}   ${eventDay(n)}   ${`${EVENT}.000`.padStart(10)}   1.041    0.000`, 200, 284 + 52 * i);
    }
    c.strokeStyle = '#2b2b30';
    hand.ring(1085, 690, 100, 440, 5);
    hand.write('never late', 1210, 660, 48);
  } },
  // 1979: the circular to the other observatories.
  { at: [790, 500], tall: 860, turn: 0.025, slide: [-24, -18], paper: '#d2cfc6', draw(c, hand) {
    c.fillStyle = '#222226';
    print(c, 40);
    c.fillText('Circular No. 3317', 190, 150);
    c.textAlign = 'right';
    c.fillText('1979 July 2', 1400, 150);
    c.fillRect(190, 178, 1210, 3);
    c.textAlign = 'center';
    print(c, 66, 'bold');
    c.fillText('An Anomalous Brightening of S 4417', 795, 280);
    c.textAlign = 'left';
    print(c, 46);
    let y = set(c, 'A world that crosses its star takes light away. This star gains light. The gain is 4.1 percent, the same each time, to the last figure that we can measure.', 190, 380, 1210, 60);
    y = set(c, 'It lasts 3 hours and 12 minutes. It comes back after 258 days. The plates of 1957 show the same event.', 190, y, 1210, 60);
    set(c, 'We know of no natural source that keeps such time. We ask all observatories to look again.', 190, y, 1210, 60);
    c.strokeStyle = '#2b2b30';
    hand.rule(236, y + 12, 1160, y + 6, 5);
    hand.rule(240, y + 24, 1150, y + 17, 4);
    hand.write('?', 1290, y + 170, 110);
  } },
  // 1996: one event, against the dip that a world makes.
  { at: [820, 535], tall: 900, turn: -0.03, slide: [22, -12], paper: '#dadad6', draw(c, hand) {
    c.fillStyle = c.strokeStyle = '#1f1f24';
    const x = 260, y = 120, w = 1140, h = 700, px = (t: number) => x + w * (t + 4) / 8, py = (v: number) => y + h * (1.06 - v) / 0.12;
    axes(c, x, y, w, h, ['\u22124', '\u22123', '\u22122', '\u22121', '0', '1', '2', '3', '4'], ['0.94', '0.96', '0.98', '1.00', '1.02', '1.04', '1.06']);
    // The event lasts 3.2 hours, with an edge of a quarter of an hour.
    const step = (t: number) => Math.min(1, Math.max(0, (1.6 - Math.abs(t)) / 0.25 + 0.5));
    c.setLineDash([16, 13]);
    c.lineWidth = 3;
    c.beginPath();
    for (let t = -4; t <= 4; t += 0.05) c.lineTo(px(t), py(1 - 0.041 * step(t) * (1 - 0.08 * t * t)));
    c.stroke();
    c.setLineDash([]);
    // Air moves every point, but not the ones in the event.
    for (let i = 0; i < 97; i++) {
      const t = -4 + i / 12, up = step(t);
      c.beginPath();
      c.arc(px(t), py(1 + 0.041 * up + 0.0042 * stray(i) * (up > 0.99 ? 0 : 1)), 6.5, 0, 7);
      c.fill();
    }
    print(c, 40, 'italic');
    c.fillText('measured', px(-3.7), py(1.03));
    c.fillText('a world', px(-3.7), py(0.966));
    print(c, 40, 'bold');
    c.fillText('Fig. 3.', 260, 930);
    print(c, 40);
    c.fillText('Light of S 4417 on 1996 May 27, in hours from mid-event.', 400, 930);
    hand.ring(px(0), py(1.041), 300, 46, 5);
    hand.write('no scatter', px(1.95), py(1.047), 42);
  } },
  // 1996: how late each event came.
  { at: [800, 520], tall: 780, turn: 0.035, slide: [-26, 8], paper: '#dadad6', draw(c, hand) {
    c.fillStyle = c.strokeStyle = '#1f1f24';
    const x = 260, y = 140, w = 1140, h = 560, mid = y + h / 2;
    c.save();
    c.fillStyle = '#b4b4b2';
    c.fillRect(x, mid - 150, w, 300);
    c.restore();
    axes(c, x, y, w, h, ['1957', '1967', '1977', '1987', '1997'], ['\u22124', '\u22122', '0', '2', '4']);
    for (let n = 0; n < 56; n++) {
      c.beginPath();
      c.arc(x + w * (0.55 + n * EVENT / 365.25) / 40, mid, 7, 0, 7);
      c.fill();
    }
    print(c, 40, 'bold');
    c.fillText('Fig. 4.', 260, 812);
    print(c, 40);
    c.fillText('Hours late, for 56 events from 1957 to 1996.', 400, 812);
    c.fillText('Grey: the error that we expect.', 260, 862);
    hand.write('a clock?', 1010, mid - 60, 62);
    hand.rule(1000, mid - 52, 930, mid - 14, 4.5);
  } },
];
export type PageId = 0 | 1 | 2 | 3 | 4;

export function makePages(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, texture, Fn, uv, dot, smoothstep, length, abs, min, mix } = T;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), map: CanvasTexture = new G.CanvasTexture(canvas);
  const c = canvas.getContext('2d')!;
  let shown = -1, ready = false;
  void loadFaces().then(() => { ready = true; shown = -1; });
  const U = { asp: uniform(1), at: uniform(new G.Vector2()), tall: uniform(1), turn: uniform(new G.Vector2(1, 0)), page: uniform(0) };
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = Fn(() => {
    // Row zero is the foot of the picture. A page's y runs down.
    const q = uv().sub(0.5).mul(vec2(U.asp, 1)).toVar(), r = vec2(dot(q, vec2(U.turn.x, U.turn.y.negate())), dot(q, vec2(U.turn.y, U.turn.x)));
    const p = U.at.add(r.mul(U.tall)).toVar(), at = vec2(p.x.div(W), p.y.div(H).oneMinus()).toVar();
    // The lens is sharp in the middle and soft at the sides.
    const ink = texture(map, at).level(smoothstep(0.35, 1.05, length(q)).mul(1.7)).r;
    const edge = min(min(p.x, p.y), min(p.x.oneMinus().add(W - 1), p.y.oneMinus().add(H - 1))), on = smoothstep(-2, 2, edge);
    // Old paper: fibres, damp and a slow buckle in the light.
    const fibre = h13(vec3(p.div(2.2).floor(), U.page.add(1))).sub(0.5).mul(0.035), damp = vn(vec3(p.div(260), U.page.mul(5).add(2))).sub(0.5).mul(0.13);
    const lamp = smoothstep(1.25, 0.05, length(q.sub(vec2(-0.32, -0.24)).mul(vec2(0.8, 1)))).mul(0.62).add(0.2);
    const paper = ink.add(fibre).add(damp.mul(smoothstep(0.2, 0.7, ink))).mul(lamp);
    return vec4(vec3(mix(vn(vec3(p.div(40), 1)).mul(0.03).add(0.02), paper, on)), 1);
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
      // A narrow picture steps back to the page's middle until most of the width shows.
      const back = Math.max(0, 1.45 / asp - 1), side = Math.min(1, back);
      U.tall.value = page.tall * (1 + 1.5 * back) * (1.02 - 0.04 * k);
      U.at.value.set(page.at[0] + (W / 2 - page.at[0]) * side + page.slide[0] * (k - 0.5), page.at[1] + page.slide[1] * (k - 0.5));
      U.turn.value.set(Math.cos(page.turn), Math.sin(page.turn));
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
  };
}
