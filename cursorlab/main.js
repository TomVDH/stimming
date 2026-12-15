// Cursor lab: one Signal Stim cursor set, and styles that shade it.
// A CSS cursor image never animates, so the page draws the cursor.
// The cursor moves only on pointer events; idle, no frame work runs.

const INK = 'rgb(7,6,12)';
const W = '#fff';
const MUTED = 'rgb(150,146,166)';
const PINK = 'oklch(0.84 0.17 340)';

import { GLYPHS, PICK } from '../shared/glyphs.js';

// ---------- SVG parts, 32 px box ----------
const solid = (fill = W) => `fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="miter" paint-order="stroke"`;
const line = (d, c = '', col = W) => `<g class="fx ${c}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="square"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="square"/></g>`;
const box = (x, y, s, fill = W, c = '') => `<rect class="fx ${c}" x="${x}" y="${y}" width="${s}" height="${s}" ${solid(fill)}/>`;
const ring = (x, y, s, c = '', fill = W) => `<g class="fx ${c}">${box(x, y, s, fill)}<rect x="${x + 1.5}" y="${y + 1.5}" width="${s - 3}" height="${s - 3}" fill="${INK}"/></g>`;
const corners = (a, b) => `M${a} ${a + 4} V${a} H${a + 4} M${b - 4} ${a} H${b} V${a + 4} M${b} ${b - 4} V${b} H${b - 4} M${a + 4} ${b} H${a} V${b - 4}`;
const tips = r => `<g transform="rotate(${r} 16 16)"><polygon points="3,16 9,10.5 9,21.5" ${solid()}/><polygon points="29,16 23,10.5 23,21.5" ${solid()}/></g>`;
const svg = body => `<svg width="32" height="32" viewBox="0 0 32 32">${body}</svg>`;
const MID = [16, 16];
// A morph frame: the body and hotspot that the base draws return once.
let tween = null;

// The Shard's half width at its back, in units (Tom, 2026-12-14: "a width for the shard slider").
// The defaults below are Tom's pane of 2026-12-14 ("our current pane controls are the new default").
// Its back corners sit at (18 + SW, 18 - SW) and (18 - SW, 18 + SW).
let SW = Math.max(1.5, Math.min(5, +(localStorage.getItem('cursorlab.width') ?? 4)));
const SB = () => [18 + SW, 18 - SW];
const SC = () => [18 - SW, 18 + SW];

// ---------- the set: a root shape and a loading form, both switchable ----------
// Each root points up and left; at is where a role's mark sits beside it.
const ROOTS = {
  wedge: { name: 'Wedge', polys: ['3,2 3,22 8.5,16.5 16.5,16.5'], tip: [3, 2], at: [16.5, 18] },
  chevron: { name: 'Chevron', polys: ['2,2 19.5,6.5 15,11 8.5,8.5 11,15 6.5,19.5'], tip: [2, 2], at: [15, 15] },
  dart: { name: 'Dart', polys: ['2,2 20,9 11,11 9,20'], tip: [2, 2], at: [16, 16] },
  // The Shard's back corners follow the Width slider (SW); 3 is the drawn Shard.
  shard: { name: 'Shard', get polys() { return [`2,2 ${SB().join(',')} ${SC().join(',')}`]; }, tip: [2, 2], at: [19, 19] },
  kite: { name: 'Kite', polys: ['2,2 15,6 19,19 6,15'], tip: [2, 2], at: [20, 20] },
  pip: { name: 'Pip', polys: ['2,2 11,2 11,11 2,11'], tip: [2, 2], at: [13, 13] },
  glitch: { name: 'Glitch', polys: ['3,2 7.7,7 3,7', '6,8 11.6,8 15.8,12.5 6,12.5', '1.5,13.5 12.2,13.5 15,16.5 1.5,16.5', '4.5,17.5 9,17.5 4.5,22'], tip: [3, 2], at: [17, 18] },
  bolt: { name: 'Bolt', polys: ['2,2 13,6 10,8.5 18,12 14.5,14 22,22 8,13.5 11.5,12 4.5,8.5 7.5,7'], tip: [2, 2], at: [5, 17] },
  comet: { name: 'Comet', polys: ['2,2 12,5.5 5.5,12', '9.2,10.6 10.6,9.2 22,20.6 20.6,22', '12.6,5.6 13.6,4.6 20.4,11.4 19.4,12.4', '5.6,12.6 4.6,13.6 11.4,20.4 12.4,19.4'], tip: [2, 2], at: [21, 6] },
  spark: { name: 'Spark', polys: ['2,2 12,9.5 18,6 14.5,12 20,20 12,14.5 6,18 9.5,12'], tip: [2, 2], at: [17, 15] },
  gem: { name: 'Gem', polys: ['3,2.6 14.2,6 10.8,10.3', '15,6.8 18.4,18 11.6,11.1', '18,18.4 6.8,15 11.1,11.6', '6,14.2 2.6,3 10.3,10.8'], tip: [2, 2], at: [20, 20] },
  swallow: { name: 'Swallow', polys: ['2,2 21,9 14,11 21,21 11,14 9,21'], tip: [2, 2], at: [20, 20] },
  hollow: { name: 'Hollow', polys: ['M3 2 V22 L8.5 16.5 H16.5 Z M5.8 8.6 V15.4 L7.6 13.6 H11.3 Z'], tip: [3, 2], at: [17, 18] },
  darthollow: { name: 'Dart hollow', polys: ['M2 2 L20 9 L11 11 L9 20 Z M5.5 5.5 L13.1 8.5 L9.3 9.3 L8.5 13.1 Z'], tip: [2, 2], at: [16, 16] },
};
const LOADS = { blocks: 'Blocks', tracer: 'Tracer', flip: 'Flip', stack: 'Stack', quad: 'Quad', part: 'Part', turn: 'Turn', beat: 'Beat', levels: 'Levels' };
// A shape that scales keeps its outline at full width.
const firm = (x, y, w, h, c) => `<rect class="fx ${c}" x="${x}" y="${y}" width="${w}" height="${h}" ${solid()} vector-effect="non-scaling-stroke"/>`;
let shape = localStorage.getItem('cursorlab.shape');
if (!(shape in ROOTS)) shape = 'shard';
let load = localStorage.getItem('cursorlab.load');
if (!(load in LOADS)) load = 'flip';
const poly = (p, extra) => p[0] === 'M' ? `<path d="${p}" fill-rule="evenodd" ${extra}/>` : `<polygon points="${p}" ${extra}/>`;
const root = (fill = W, c = '') => ROOTS[shape].polys.map(p => poly(p, `class="fx ${c}" ${solid(fill)}`)).join('');
// Fit (Tom, 2026-12-14): Beside hangs a role's square off the root's back.
// Nest cuts a square notch into the Shard's back; the square sits in it.
// The notch leaves through the back edge, so the Shard keeps its full sides
// (Tom, 2026-12-14: "it shortens it on its slant -- we keep the same length").
// The square stands out past the back edge, not deep in the body.
const FITS = { beside: 'Beside', nest: 'Nest' };
let nestFit = localStorage.getItem('cursorlab.fit');
if (!(nestFit in FITS)) nestFit = 'nest';
// Grey: Off is always grey; Soft also greys the root under pick and loading.
const GREYS = { off: 'Off only', soft: 'Pick and loading' };
let grey = localStorage.getItem('cursorlab.grey');
if (!(grey in GREYS)) grey = 'soft';
const SOFT = 'rgb(196,193,208)';
// The nested square's side; it stays clear of the body at any size.
let nestSize = Math.max(4, Math.min(7, +localStorage.getItem('cursorlab.nestsq') || 7));
const nested = () => nestFit === 'nest' && shape === 'shard';
// The notch's corner (q, q) sits just behind the back corners' line (x or y 15).
const NOTCH = () => 18 - SW + 0.4;
// One gap for the nested square and the split tip (Tom, 2026-12-14: "similar offset to the square == shared control").
// The square stands OFFSET clear of the notch's corner; the split's pieces stand OFFSET apart.
let OFFSET = Math.max(0, Math.min(6, +(localStorage.getItem('cursorlab.offset') ?? 3.75)));
const nest = () => ({ x: NOTCH() + OFFSET, s: nestSize, q: NOTCH() });
// The Shard with a square notch cut into its back edge.
function crook(fill = W, c = '') {
  const { q } = nest();
  const r = 36 - q;
  return `<polygon class="fx ${c}" points="2,2 ${SB().join(',')} ${r},${q} ${q},${q} ${q},${r} ${SC().join(',')}" ${solid(fill)}/>`;
}
// The root that carries a square: the crook when nested.
const back = (fill = W, c = '') => (nested() ? crook(fill, c) : root(fill, c));
// A role's square: nested, or beside the root at an offset.
const spot = (dx, s0) => {
  if (nested()) { const { x, s } = nest(); return [x, x, s]; }
  const [ax, ay] = ROOTS[shape].at;
  return [ax + dx, ay + dx, s0];
};
// Hover (Tom, 2026-12-14: "the square is loading"): pick and hover take a split tip.
// A cut across the Shard near its point; the point stands apart, a press shuts the gap.
const HOVERS = { split: 'Split tip', straight: 'Straight', square: 'Square' };
let hover = localStorage.getItem('cursorlab.hover');
if (!(hover in HOVERS)) hover = 'straight';
// The cut follows the Shard (Tom, 2026-12-14: "have the chevron follow geometry of the shard").
// Its arms run from an apex on the axis out through the Shard's back edge.
// The front becomes a dart, the back a small shard whose tail stands past the edge; the gap is square to each arm.
// The apex sits where x + y is CUT (the Split at slider).
let CUT = Math.max(10, Math.min(28, +localStorage.getItem('cursorlab.apex') || 26));
// Tom, 2026-12-14: "it cuts through the sides rather than the bottom", "protrude backwards".
const INSET = 0.12;
const TAIL = 7;

// The line through p and q, moved by d toward point t; as a point and a direction.
function shifted(p, q, d, t) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const l = Math.hypot(dx, dy);
  let nx = -dy / l;
  let ny = dx / l;
  if ((t[0] - p[0]) * nx + (t[1] - p[1]) * ny < 0) { nx = -nx; ny = -ny; }
  return [[p[0] + nx * d, p[1] + ny * d], [dx, dy]];
}
// Where two lines cross.
function cross([p, r], [q, s]) {
  const k = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]);
  return [p[0] + r[0] * k, p[1] + r[1] * k];
}
const pt = p => p.map(v => +v.toFixed(2)).join(',');
// Straight (Tom, 2026-12-14: "make the split straight and spaced for a try out"):
// one cut square to the axis where x + y is CUT; the gap, along the axis, is OFFSET.
function straightTip(fill, down) {
  const g = (down ? 0.6 : OFFSET) * Math.SQRT2;
  // A point on the Shard's edges where x + y is c.
  const at = c => { const t = (c - 4) / 32; return [[2 + (16 + SW) * t, 2 + (16 - SW) * t], [2 + (16 - SW) * t, 2 + (16 + SW) * t]]; };
  const [a, b] = at(CUT);
  const [c, d] = at(CUT + g);
  const front = `<polygon class="fx ${down ? 'in' : 'pop'}" points="2,2 ${pt(a)} ${pt(b)}" ${solid(fill)}/>`;
  const rear = `<polygon class="fx${tailAcc === 'on' ? ' acc' : ''}" points="${pt(c)} ${SB().join(',')} ${SC().join(',')} ${pt(d)}" ${solid(fill)}/>`;
  return front + rear;
}
function splitTip(fill, down) {
  const SBv = SB();
  const SCv = SC();
  const g = down ? 0.6 : OFFSET;
  const P = [CUT / 2, CUT / 2];
  // The arms leave through the back edge, INSET of its length in from each corner.
  const bi = [SBv[0] + (SCv[0] - SBv[0]) * INSET, SBv[1] + (SCv[1] - SBv[1]) * INSET];
  const ci = [SCv[0] + (SBv[0] - SCv[0]) * INSET, SCv[1] + (SBv[1] - SCv[1]) * INSET];
  // The back's front edges: each arm moved back by the gap.
  const l1 = shifted(P, bi, g, ci);
  const l2 = shifted(P, ci, g, bi);
  // The back piece's tail stands TAIL past the back edge, along x + y.
  const tail = [[(36 + TAIL) / 2, (36 + TAIL) / 2], [1, -1]];
  const front = `<polygon class="fx ${down ? 'in' : 'pop'}" points="2,2 ${pt(SBv)} ${pt(bi)} ${pt(P)} ${pt(ci)} ${pt(SCv)}" ${solid(fill)}/>`;
  // The accent is a class: the page's CSS fills it, so a style's recolour of white leaves it be.
  const rear = `<polygon class="fx${tailAcc === 'on' ? ' acc' : ''}" points="${pt(cross(l1, l2))} ${pt(cross(l1, tail))} ${pt(cross(l2, tail))}" ${solid(fill)}/>`;
  return front + rear;
}
// Accent (Tom, 2026-12-14): the split's back piece may carry the toy's accent.
const ACCENTS = { off: 'White', on: 'Toy accent' };
let tailAcc = localStorage.getItem('cursorlab.tailacc');
if (!(tailAcc in ACCENTS)) tailAcc = 'off';
const STEP = ['', ' s2', ' s3'];
// A dim track: dark inside, a muted edge.
const track = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${INK}" stroke="${MUTED}" stroke-width="1.5"/>`;
// A loading form is small beside the root, or large and alone.
function loader(small) {
  const [ax, ay] = ROOTS[shape].at;
  switch (load) {
    case 'tracer': {
      const [x, y, s] = small ? spot(0, 9) : [7, 7, 18];
      return track(x, y, s, s) + `<rect class="fx trace" x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="${W}" stroke-width="3" pathLength="32" stroke-dasharray="7 25"/>`;
    }
    case 'flip': {
      // The small square stands clear of the root.
      const [x, y, s] = small ? spot(2, 9) : [8, 8, 16];
      return `<g class="fx flip">${box(x, y, s, W, 'ffa')}${box(x, y, s, MUTED, 'ffb')}</g>`;
    }
    case 'stack': {
      // Three blocks build upward, then clear.
      const [x, y, s, g] = small ? [ax + 2, ay + 8, 4, 5.5] : [12.5, 22, 7, 8];
      return [0, 1, 2].map(i => box(x, y - i * g, s, W, `stk k${i}`)).join('');
    }
    case 'quad': {
      // Four cells; the lit one steps round clockwise.
      const [x, y, s, g] = small ? [ax + 2, ay + 2, 4, 5.5] : [7, 7, 7.5, 10.5];
      return [[0, 0], [g, 0], [g, g], [0, g]].map(([dx, dy], i) => box(x + dx, y + dy, s, MUTED) + box(x + dx, y + dy, s, W, `qd q${i}`)).join('');
    }
    case 'part': {
      // The box parts from the middle and closes, as the bar's flash does.
      const [x, y, s] = small ? spot(2, 9) : [8, 8, 16];
      const half = (hx, c) => `<rect class="fx ${c}" x="${hx}" y="${y}" width="${s / 2}" height="${s}" fill="${W}"/>`;
      return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${INK}" stroke="${INK}" stroke-width="2.5"/>` + half(x, 'pl') + half(x + s / 2, 'pr');
    }
    case 'turn': {
      // One square turns in 45 degree steps.
      const [x, y, s] = small ? (nested() ? spot(0, 0).map((v, i) => v + (i < 2 ? 0.5 : -1)) : spot(2.5, 8)) : [9, 9, 14];
      return box(x, y, s, W, 'spin');
    }
    case 'beat': {
      // One square steps down in size and back.
      const [x, y, s] = small ? spot(2, 9) : [8, 8, 16];
      return firm(x, y, s, s, 'beat');
    }
    case 'levels': {
      // Three bars rise and fall, one step apart.
      const [x, y, w, h, g] = small ? [ax - 1, ay + 3, 3.5, 9, 5.5] : [5.5, 8, 5, 16, 8];
      return [0, 1, 2].map(i => firm(x + i * g, y, w, h, `lv l${i}`)).join('');
    }
    default: return small
      ? [ax - 3.5, ax + 2.5, ax + 8.5].map((x, i) => box(x, ay + 5, 4.5, W, 'step' + STEP[i])).join('')
      : [5, 13.5, 22].map((x, i) => box(x, 13.5, 5, W, 'step' + STEP[i])).join('');
  }
}

function shapes(role, down) {
  if (tween) return tween;
  const [ax, ay] = ROOTS[shape].at;
  const tip = ROOTS[shape].tip;
  switch (role) {
    case 'pointer': if (hover !== 'square' && shape === 'shard') return [(hover === 'straight' ? straightTip : splitTip)(grey === 'soft' ? SOFT : W, down), tip];
    { const [x, y, s] = spot(0, 8); return [back(grey === 'soft' ? SOFT : W) + box(x, y, s, W, down ? '' : 'pop'), tip]; }
    case 'text': return [line('M11 6 H21 M16 6 V26 M11 26 H21', 'blink'), MID];
    // Off is grey whole: the root, the ring and the slash.
    case 'disabled': { const [x, y, s] = spot(0, 9); return [`<g class="fx jolt">${back(MUTED)}${ring(x, y, s, '', MUTED)}${line(`M${x + 2} ${y + s - 2} L${x + s - 2} ${y + 2}`, '', SOFT)}</g>`, tip]; }
    case 'progress': return [back(grey === 'soft' ? SOFT : W) + loader(true), tip];
    case 'wait': return [loader(false), MID];
    case 'help': return [root() + `<g class="fx pop">${line(`M${ax + 1.5} ${ay} H${ax + 8.5} V${ay + 4.5} H${ax + 5} V${ay + 7}`)}${box(ax + 4, ay + 10, 2)}</g>`, tip];
    case 'crosshair': return [line('M16 4 V11 M16 21 V28 M4 16 H11 M21 16 H28', down ? 'in' : '') + box(15, 15, 2), MID];
    case 'grab': return down
      ? [box(8, 8, 16, W, 'in') + `<rect x="13.5" y="13.5" width="5" height="5" fill="${INK}"/>`, MID]
      : [line(corners(7, 25), 'out') + box(14.5, 14.5, 3), MID];
    case 'zoom': return [line(corners(6, 26), down ? 'in' : 'out') + line(down ? 'M12 16 H20' : 'M16 12 V20 M12 16 H20'), MID];
    case 'resize': return [line('M7 16 H25') + tips(0), MID];
    case 'move': return [line('M7 16 H25 M16 7 V25') + tips(0) + tips(90), MID];
    default: return [root(), tip];
  }
}

// ---------- the shaders: each takes the set and changes how it is drawn ----------
// Ink: every white part takes the toy's ink.
const ink = (role, down) => { const [b, h] = shapes(role, down); return [b.replaceAll('"#fff"', `"${PINK}"`), h]; };

// Diamond: a cut facet, lit upper left; the flash is a diamond.
const FACET = '<defs><linearGradient id="cl-facet" x1="0" y1="0" x2="1" y2="1"><stop offset="0.5" stop-color="#fff"/><stop offset="0.5" stop-color="rgb(178,174,198)"/></linearGradient></defs>';
const diamond = (role, down) => { const [b, h] = shapes(role, down); return [FACET + b.replaceAll('fill="#fff"', 'fill="url(#cl-facet)"'), h]; };

// Pixel: the set drawn into a 12 px canvas, snapped to three inks, scaled up hard.
// Strokes thicken first, so thin lines live at a third of the size.
// Loading frames are stacked canvases that swap in held steps.
function pixel(role, down) {
  const [b, h] = shapes(role, down);
  // An in-between is one path; its canvas needs no image.
  if (tween) return [null, h, `<canvas class="pxl" width="12" height="12" data-d="${b.match(/ d="([^"]*)"/)[1]}"></canvas>`];
  const frames = /class="fx stepo?/.test(b)
    ? STEP.map(s => b.replace(/class="fx (stepo?)( s[23])?"/g, (m0, k, n = '') => n === s ? m0 : `${m0} opacity="0.6"`))
    : [b];
  const blink = b.includes('blink') ? ' fx blink' : '';
  const html = frames.map((f, i) => {
    const src = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 36 36">${f.replace(/class="[^"]*"/g, '').replace(/stroke-width="2"/g, 'stroke-width="3.4"').replace(/stroke-width="4.5"/g, 'stroke-width="6.6"')}</svg>`);
    const run = frames.length > 1 ? ` pf" style="animation:cl-pf3 var(--d600, 0.6s) steps(1, end) infinite calc(var(--d600, 0.6s) * ${(-((3 - i) % 3) / 3).toFixed(3)})` : '';
    return `<canvas class="pxl${blink}${run}" width="12" height="12" data-src="${src}"${role === 'disabled' ? ' data-muted' : ''}></canvas>`;
  }).join('');
  return [null, h, html];
}
const PALETTE = [[255, 255, 255], [7, 6, 12], [150, 146, 166]];
// Each pixel takes the nearest of the inks.
function snap(c, g) {
  const d = g.getImageData(0, 0, 12, 12);
  const p = d.data;
  const pal = 'muted' in c.dataset ? PALETTE : PALETTE.slice(0, 2);
  for (let i = 0; i < p.length; i += 4) {
    const lum = (p[i] + p[i + 1] + p[i + 2]) / 765;
    if (p[i + 3] < 90) { p[i + 3] = 0; continue; }
    // A dim white, such as a resting loading step, takes the muted ink.
    if (p[i + 3] < 210 && lum > 0.5) { [p[i], p[i + 1], p[i + 2], p[i + 3]] = [...PALETTE[2], 255]; continue; }
    const near = pal.reduce((a, c) => ((c[0] - p[i]) ** 2 + (c[1] - p[i + 1]) ** 2 + (c[2] - p[i + 2]) ** 2) < ((a[0] - p[i]) ** 2 + (a[1] - p[i + 1]) ** 2 + (a[2] - p[i + 2]) ** 2) ? c : a);
    [p[i], p[i + 1], p[i + 2], p[i + 3]] = [...near, 255];
  }
  g.putImageData(d, 0, 0);
}
// old is the canvas on show before this draw.
function drawPixels(el, old = null) {
  for (const c of el.querySelectorAll('canvas[data-d]')) {
    const g = c.getContext('2d');
    g.scale(1 / 3, 1 / 3);
    const p = new Path2D(c.dataset.d);
    g.lineWidth = 2.5;
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    g.stroke(p);
    g.fillStyle = W;
    g.fill(p, 'evenodd');
    snap(c, g);
  }
  const late = el.querySelectorAll('canvas[data-src]');
  // An image loads a moment late; the old canvas stays until then.
  if (late.length && old) { old.className = 'pxl'; late[0].before(old); }
  for (const c of late) {
    const im = new Image();
    im.onload = () => {
      old?.remove();
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0, 12, 12);
      snap(c, g);
    };
    im.src = `data:image/svg+xml,${c.dataset.src}`;
  }
}

// Split: three colour channels that add to white at rest.
const CHANNELS = ['rgb(255,0,0)', 'rgb(0,255,0)', 'rgb(0,0,255)'];
function split(role, down) {
  const [b, h] = shapes(role, down);
  // The outline is thinner here: three copies add up.
  const thin = b.replaceAll('stroke-width="2.5"', 'stroke-width="1.4"').replaceAll('stroke-width="4.5"', 'stroke-width="3.4"');
  return [null, h, CHANNELS.map((c, i) => `<div class="ch c${i}">${svg(thin.replaceAll('"#fff"', `"${c}"`))}</div>`).join('')];
}

// Mark: the wordmark's colour of the moment.
const MARK = ['oklch(0.72 0.22 328)', 'oklch(0.68 0.2 300)', 'oklch(0.74 0.16 250)', 'oklch(0.82 0.13 205)', 'oklch(0.84 0.16 150)', 'oklch(0.88 0.16 110)', 'oklch(0.86 0.16 84)', 'oklch(0.74 0.2 28)'];
const mark = (role, down) => { const [b, h] = shapes(role, down); return [`<g style="color:var(--mk)">${recolor(b, 'currentColor')}</g>`, h]; };

// Offset: a copy in the toy's accent sits down and right, like a misprint.
const recolor = (b, col) => b.replaceAll('fill="#fff"', `fill="${col}"`).replaceAll('stroke="#fff"', `stroke="${col}"`);
function offset(role, down) {
  const [b, h] = shapes(role, down);
  return [`<g transform="translate(2.5 2.5)" style="color:var(--acc, ${PINK})">${recolor(b, 'currentColor')}</g>${b}`, h];
}
// Scan, Dither and Stripe fill the set with a pattern.
const PAT = {
  scan: '<pattern id="cl-scan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1.6" fill="#fff"/></pattern>',
  dither: `<pattern id="cl-dither" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${INK}"/><rect width="2" height="2" fill="#fff"/><rect x="2" y="2" width="2" height="2" fill="#fff"/></pattern>`,
  stripe: `<pattern id="cl-stripe" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="${PINK}"/><rect width="2.5" height="5" fill="#fff"/></pattern>`,
};
const patterned = id => (role, down) => {
  const [b, h] = shapes(role, down);
  return [`<defs>${PAT[id]}</defs>${recolor(b, `url(#cl-${id})`)}`, h];
};
// Negative needs no shader: the page blends it by difference.

// ---------- legacy: the first looks, each with its own shapes ----------
const WORDS = { pointer: ['Press', 'Go'], text: ['Type'], disabled: ['Off'], progress: ['Loading'], wait: ['Wait'], grab: ['Drag', 'Hold'], crosshair: ['Aim', 'Paint'], help: ['Help'], zoom: ['Zoom in', 'Zoom out'], resize: ['Size'], move: ['Move'] };
function slab(role, down) {
  const [body, hot] = shapes(role, down);
  const w = WORDS[role];
  // An in-between has no tag; the word types once, on the true drawing.
  if (!w || tween) return [body, hot];
  const word = (down && w[1]) || w[0];
  const letters = [...word].map((ch, i) => `<span style="animation-delay:${(i * 33.333).toFixed(0)}ms">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  return [body, hot, `<div class="tag" style="left:${hot[0] + 15}px;top:${hot[1] + 17}px">${letters}</div>`];
}

let glyph = PICK;
const gl = (i, k = 1, x = 16, y = 16, c = '', col = W, under = true) => {
  const s = 1.375 * k;
  const t = `translate(${x - 8 * s} ${y - 8 * s}) scale(${s})`;
  return `<g class="fx ${c}"><g transform="${t}">${under ? `<path d="${GLYPHS[i]}" fill="none" stroke="${INK}" stroke-width="4.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>` : ''}<path d="${GLYPHS[i]}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g></g>`;
};
function glyphLook(role, down) {
  if (tween) return tween;
  const g = glyph;
  switch (role) {
    case 'pointer': return [box(down ? 1 : 3, down ? 1 : 3, down ? 30 : 26, W, 'pop') + gl(g, 0.85, 16, 16, '', INK, false), MID];
    case 'text': return [line('M11 6 H21 M16 6 V26 M11 26 H21', 'blink') + gl(g, 0.45, 26, 5), MID];
    case 'disabled': return [`<g class="fx jolt">${gl(g, 1, 16, 16, '', MUTED)}${line('M9 23 L23 9')}</g>`, MID];
    case 'progress': return [gl(g, 1, 16, 16, 'turn'), MID];
    case 'wait': return [ring(4, 4, 24) + gl(g, 0.7, 16, 16, 'turn'), MID];
    case 'grab': return down ? [box(4, 4, 24, W, 'in') + gl(g, 0.8, 16, 16, '', INK, false), MID] : [line(corners(4, 28), 'out') + gl(g, 0.8), MID];
    case 'crosshair': return [line('M16 2 V8 M16 24 V30 M2 16 H8 M24 16 H30', down ? 'in' : '') + gl(g, 0.6), MID];
    case 'help': return [gl(g, 0.8, 12, 13) + `<g class="fx pop">${line('M22 18 H28 V22 H25 V24')}${box(24, 27, 2)}</g>`, MID];
    case 'zoom': return [line(corners(2, 30), down ? 'in' : 'out') + gl(g, down ? 0.6 : 1.1), MID];
    case 'resize': return [gl(g, 0.6) + tips(0), MID];
    case 'move': return [gl(g, 0.6) + tips(0) + tips(90), MID];
    default: return [gl(g), MID];
  }
}

// ---------- the engine ----------
const doc = document.documentElement;
const layer = document.createElement('div');
layer.id = 'layer';
const cur = document.createElement('div');
cur.id = 'cur';
cur.hidden = true;
cur.innerHTML = '<div class="bd"><div class="fb"><i></i></div><div class="art"></div></div>';
const art = cur.querySelector('.art');
document.body.append(layer, cur);
const ghosts = [0.5, 0.3, 0.15].map(o => {
  const g = document.createElement('div');
  g.className = 'ghost';
  g.hidden = true;
  g.style.setProperty('--o', o);
  document.body.append(g);
  return g;
});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const IDLE = 3000;

let look = 'flash';
// The last Style pick; a Legacy pick clicked again returns to it.
let lastStyle = localStorage.getItem('cursorlab.style') || 'split';
let role = 'default';
let target = null;
let down = false;
let dragging = false;
let key = '';
let x = -100;
let y = -100;
let gone = true;
let idle = 0;
let dist = 0;
let trail = [];
let trailAt = 0;
let trailClear = 0;
let splitClear = 0;
let lastX = 0;
let lastY = 0;

// Each look gives draw() or html; hooks act on the layer.
const LOOKS = {
  flash: { name: 'Flash', draw: shapes },
  ink: { name: 'Ink', draw: ink, trail: true },
  diamond: { name: 'Diamond', draw: diamond },
  pixel: { name: 'Pixel', draw: pixel },
  split: { name: 'Split', draw: split, move: splitMove },
  mark: { name: 'Mark', draw: mark, move: markMove, role: markWave, down: markWave },
  hairline: { name: 'Hairline', draw: shapes },
  stamp: { name: 'Stamp', draw: shapes, role: stampFrame, down: stampPress },
  box: { name: 'Box', html: '<div class="bx"></div>' },
  slab: { name: 'Slab', draw: slab },
  lens: { name: 'Lens', html: '<div class="ln"></div>' },
  grid: { name: 'Grid', html: '<div class="gx"></div>', mount: gridMount, move: gridMove, role: gridMove },
  orbit: { name: 'Orbit', html: '<div class="orb"><i class="os"></i><i class="os"></i><i class="os"></i><i class="os"></i></div><div class="oc"></div>', move: orbitMove },
  glyph: { name: 'Glyph', draw: glyphLook, role: glyphNext },
  bracket: { name: 'Bracket', html: '<div class="dot"></div>', mount: bracketMount, role: bracketPlace, move: bracketPlace },
  offset: { name: 'Offset', draw: offset },
  scan: { name: 'Scan', draw: patterned('scan') },
  dither: { name: 'Dither', draw: patterned('dither') },
  stripe: { name: 'Stripe', draw: patterned('stripe') },
  negative: { name: 'Negative', draw: shapes },
};
// One line per style: what it changes, nothing else.
const NOTE = {
  flash: 'White shape, dark edge. The base the other styles change.',
  ink: 'The shape in pink. Three copies trail it while it moves.',
  diamond: 'A cut-gem fill, white to lilac. The flash box is a diamond.',
  pixel: 'Drawn at a third of its size, then scaled up three times. Three colours only.',
  split: 'Three colour copies part in the direction of the move, then meet again.',
  mark: 'On hover and press the fill runs through the eight wordmark colours.',
  hairline: 'Outline only. It fills white on hover and on press.',
  stamp: 'Each press and each new control leaves a flash box on the page.',
  bracket: 'A dot. Four corners lock on to the control under it.',
  offset: 'A copy in the toy accent sits 2.5 px down and right.',
  scan: 'The fill is horizontal lines; the page shows between them.',
  dither: 'The fill is a 2 px checker of white and dark.',
  stripe: 'The fill is diagonal white and pink stripes.',
  negative: 'It inverts whatever is under it.',
  system: 'The operating system cursors. No lab drawing.',
  box: 'One white box that changes shape for each state. It morphs in held frames.',
  slab: 'The shape with a word tag beside it, typed one letter a frame.',
  lens: 'One box that inverts what it covers. It morphs for each state.',
  grid: 'Hairlines cross the page at the cursor, with a position readout.',
  orbit: 'A dot with up to four satellites. They turn as you move.',
  glyph: 'Shapes drawn from the menu glyphs. Each new control shows the next one.',
};
const LEGACY = ['box', 'slab', 'lens', 'grid', 'orbit', 'glyph'];
const SHORT = ['flash', 'ink', 'diamond', 'pixel', 'split', 'mark', 'hairline', 'stamp', 'bracket', 'offset', 'scan', 'dither', 'stripe', 'negative'];

// ---------- look hooks ----------
let brk = null;
function bracketMount() {
  layer.innerHTML = '<div class="brk"><i></i><i></i><i></i><i></i></div>';
  brk = layer.firstChild;
}
// Corners lock on to a control; on open stage they ride the cursor.
function bracketPlace() {
  const lockable = target && !target.classList.contains('z') && role !== 'default';
  let l, t, w, h;
  if (lockable) {
    const r = target.getBoundingClientRect();
    [l, t, w, h] = [r.left - 6, r.top - 6, r.width + 12, r.height + 12];
  } else {
    const s = role === 'default' ? 20 : 28;
    [l, t, w, h] = [x - s / 2, y - s / 2, s, s];
  }
  brk.className = `brk ${lockable ? 'lock' : 'follow'} r-${role}${down ? ' down' : ''}`;
  Object.assign(brk.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
}

let gv, gh, rd;
const CODES = { pointer: 'PRESS', text: 'TYPE', disabled: 'OFF', progress: 'BUSY', wait: 'WAIT', grab: 'GRAB', crosshair: 'AIM', help: '?', zoom: 'ZOOM', resize: 'SIZE', move: 'MOVE' };
function gridMount() {
  layer.innerHTML = '<div class="gv"></div><div class="gh"></div><div class="rd"></div>';
  [gv, gh, rd] = layer.children;
}
function gridMove() {
  gv.style.transform = `translateX(${x}px)`;
  gh.style.transform = `translateY(${y}px)`;
  const p = n => String(Math.max(0, Math.round(n))).padStart(4, '0');
  rd.textContent = `${p(x)} ${p(y)}${CODES[role] ? ` ${CODES[role]}` : ''}`;
  rd.style.transform = `translate(${x + 14}px,${y + 14}px)`;
}

// The orbit turns one 45 degree step per 10 px of travel.
function orbitMove(dx, dy) {
  dist += Math.hypot(dx, dy);
  cur.style.setProperty('--a', `${Math.floor(dist / 10) % 8 * 45}deg`);
}

// Channels part along the move, by its speed.
// They meet again two frames after it stops.
let splitT = 0;
// The channels part only above this speed, in px a second.
let splitAbove = Math.max(0, Math.min(2000, +(localStorage.getItem('cursorlab.splitAbove') ?? 50)));
function splitMove(dx, dy, t) {
  const set = (ox, oy) => {
    const c = art.querySelectorAll('.ch');
    if (c.length < 3) return;
    c[0].style.transform = `translate(${ox}px,${oy}px)`;
    c[2].style.transform = `translate(${-ox}px,${-oy}px)`;
  };
  if (reduced.matches) return;
  const dt = Math.max(4, Math.min(40, t - splitT));
  splitT = t;
  const d = Math.hypot(dx, dy);
  if (!d) return;
  // Speed below the limit counts as none, so a slow move stays white.
  const over = Math.max(0, d / dt - splitAbove / 1000);
  // The gap rises fast at low speed and stops at 10 px.
  const gap = Math.min(10, 5 * over ** 0.7);
  // A moving gap takes no transition, so it does not lag.
  art.classList.add('drift');
  set(Math.round(dx / d * gap * 2) / 2, Math.round(dy / d * gap * 2) / 2);
  clearTimeout(splitClear);
  splitClear = setTimeout(() => { art.classList.remove('drift'); set(0, 0); }, 2000 / fps);
}

// The colour steps through the wordmark per 16 px of travel.
function markMove(dx, dy) {
  dist += Math.hypot(dx, dy);
  cur.style.setProperty('--mk', MARK[Math.floor(dist / 16) % 8]);
}
function markWave() { if (role === 'pointer' || down) replay(art, 'wave'); }

// Stamp leaves a Signal box on the page, then it parts.
function stamp(l, t, w, h, kind = 'up') {
  if (reduced.matches) return null;
  const s = document.createElement('div');
  s.className = 'sgb';
  s.innerHTML = '<i></i>';
  Object.assign(s.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
  document.body.append(s);
  // A down beat holds the box; release() parts it.
  beat(s.firstChild, kind, s, null, () => { if (kind !== 'down') s.remove(); });
  return s;
}
// The held press box of the Stamp style, on the page.
let held = null;
function release() {
  if (!held) return;
  const h = held;
  held = null;
  beat(h.firstChild, 'up', h, null, () => h.remove());
}
// A new control under the cursor gets the bar's hover flash, inverted.
function stampFrame() {
  if (!target || target.classList.contains('z') || role === 'default') return;
  const r = target.getBoundingClientRect();
  stamp(r.left, r.top, r.width, r.height, 'hover');
}
function stampPress() {
  if (!down) return;
  const s = role === 'grab' ? 22 : 30;
  release();
  held = stamp(x - s / 2, y - s / 2, s, s, 'down');
}

// Each new control shows the next glyph in the set.
let glyphOn = null;
function glyphNext() {
  if (role === 'pointer' && target !== glyphOn) { glyph = (glyph + 1) % GLYPHS.length; key = ''; }
  glyphOn = role === 'pointer' ? target : null;
}

// ---------- the flash ----------
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
// Signal beats, as the bar plays them in shared/signal.ts: one entry a frame.
// split 0 is the full box, 50 no box; sx and sy scale the whole cursor.
// clip opens the box from the centre, as the bar's hover does.
const B = (split, sx = 1, sy = 1, n = 1, clip = '0') => ({ split, sx, sy, n, clip });
const BEATS = {
  // The bar's first arrival: the box fills, snaps to size, holds, then parts.
  arrive: [B(0, 1.3, 1.3, 2), B(0, 0.95, 0.95), B(0, 1.03, 1.03), B(0, 1, 1, 3), B(14), B(32), B(50)],
  // The bar's exit: the box drops to a line, then the line closes.
  leave: [B(0, 1, 0.3), B(0, 1, 0.08), B(0, 0.4, 0.08), B(50)],
  // The bar's press: oversize for one frame, then the box holds at size.
  down: [B(0, 1.25, 1.25), B(0)],
  // The bar's release: the box parts in three frames.
  up: [B(17), B(33), B(50)],
  // The bar's later arrival: a line, the full box, then it parts.
  hover: [B(0, 1, 0.08), B(0), B(14), B(32), B(50)],
};
// A newer beat on the same box stops the older one.
// A click is the exit's shut alone: a bar, a line, a short line, off.
BEATS.click = BEATS.leave;
// The Signal Stim flash: oversize one frame, at size, then it parts.
BEATS.flash = [B(0, 1.25, 1.25), B(0), B(17), B(33), B(50)];
// The flash as an exit: the drawing goes when the box parts.
BEATS.flashout = [B(0, 1.25, 1.25), B(0), { ...B(17), hide: true }, { ...B(33), hide: true }, { ...B(50), hide: true }];
// A fade in held steps, with no box.
BEATS.fadein = [{ ...B(50), o: 0.33 }, { ...B(50), o: 0.66 }, B(50)];
BEATS.fadeout = [{ ...B(50), o: 0.66 }, { ...B(50), o: 0.33 }, { ...B(50), o: 0 }];
// Open is Shut in reverse: a short line, a line, a bar, then the cursor.
BEATS.open = [B(0, 0.4, 0.08), B(0, 1, 0.08), B(0, 1, 0.3), B(50)];
// Entry and exit: a name and its beat; Cut has none.
const ENTRIES = { open: ['Open', 'open'], flash: ['Flash', 'flash'], arrival: ['Arrival', 'arrive'], line: ['Line', 'hover'], fade: ['Fade', 'fadein'], cut: ['Cut', null] };
const EXITS = { shut: ['Shut', 'leave'], flash: ['Flash', 'flashout'], fade: ['Fade', 'fadeout'], cut: ['Cut', null] };
let entry = localStorage.getItem('cursorlab.entry');
if (!(entry in ENTRIES)) entry = 'open';
let exit = localStorage.getItem('cursorlab.exit');
if (!(exit in EXITS)) exit = 'shut';
function beat(box, kind, body = null, flag = null, done = () => {}) {
  clearTimeout(box.t);
  const seq = BEATS[kind];
  let f = 0;
  const step = () => {
    const e = seq[f];
    box.style.setProperty('--s', `${e.split}%`);
    box.style.clipPath = `inset(${e.clip})`;
    if (body) body.style.transform = e.sx === 1 && e.sy === 1 ? '' : `scale(${e.sx}, ${e.sy})`;
    // Only a beat on the whole cursor fades or hides the drawing.
    if (body === bd) { bd.style.opacity = e.o ?? ''; art.style.visibility = e.hide ? 'hidden' : ''; }
    // Under the box the art turns white, so the blend gives clean dark.
    flag?.classList.toggle('boxed', e.split < 50);
    f += 1;
    if (f < seq.length) box.t = setTimeout(step, e.n * 1000 / fps);
    else done();
  };
  step();
}
const fbox = cur.querySelector('.fb i');
const bd = cur.querySelector('.bd');
const fb = cur.querySelector('.fb');
function flashOn(kind) {
  if (reduced.matches) return;
  cur.classList.remove('tip');
  fb.style.transform = '';
  beat(fbox, kind, bd, cur);
}
art.addEventListener('animationend', e => {
  if (e.animationName === 'cl-wave') art.classList.remove('wave');
});
function leave() {
  if (gone || !LOOKS[look]) return;
  gone = true;
  cur.classList.remove('tip');
  fb.style.transform = '';
  const out = () => { cur.hidden = true; bd.style.opacity = ''; art.style.visibility = ''; doc.classList.add('cl-gone'); };
  if (reduced.matches || !EXITS[exit][1]) { clearTimeout(fbox.t); out(); return; }
  beat(fbox, EXITS[exit][1], bd, cur, out);
}
function arrive() {
  gone = false;
  cur.hidden = false;
  doc.classList.remove('cl-gone');
  bd.style.opacity = '';
  art.style.visibility = '';
  if (ENTRIES[entry][1]) flashOn(ENTRIES[entry][1]);
}

// ---------- paint ----------
// A hidden SVG measures each drawing, so the flash box fits it.
const meter = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
meter.setAttribute('style', 'position:fixed;left:-99px;top:0;width:32px;height:32px;visibility:hidden');
document.body.append(meter);
function fit(body) {
  if (body === null) return { x: 4, y: 4, width: 24, height: 24 };
  meter.innerHTML = body.replace(/class="[^"]*"/g, '');
  const b = meter.getBBox();
  return b.width ? b : { x: 4, y: 4, width: 24, height: 24 };
}

// ---------- morph ----------
// Morph tweens the whole drawing between two states in held frames.
// Each drawing splits into parts, each a distance field round the hotspot.
// The parts' in-between fields, joined and traced, are one in-between shape.
// shapes() hands that path to the style, so every style shades it.
// MORPHS gives the number of in-between frames, and the kind.
// Blend tweens the whole drawing as one soft shape.
// Parts tweens each piece on its own, with hard corners.
const MORPHS = { cut: ['Cut', 0], m3: ['Blend, 3', 3], m5: ['Blend, 5', 5], p3: ['Parts, 3', 3, 'parts'], p5: ['Parts, 5', 5, 'parts'] };
let morph = MORPHS[localStorage.getItem('cursorlab.morph')] ? localStorage.getItem('cursorlab.morph') : 'm3';
// The grid has MR cells a unit and reaches 32 units from the hotspot.
const MR = 3;
const MS = 64 * MR;
// The fill edge is the zero level; the path's stroke adds the ink.
const EDGE = 0;
const mCanvas = document.createElement('canvas');
mCanvas.width = mCanvas.height = MS;
const mCtx = mCanvas.getContext('2d', { willReadFrequently: true });
const fields = new Map();
let shown = null;
let mTimer = 0;

// The mask holds the light parts of a base drawing; ink is a gap.
function rasterize(body, hx, hy) {
  meter.innerHTML = body.replace(/class="[^"]*"/g, '');
  const g = mCtx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, MS, MS);
  g.fillStyle = g.strokeStyle = '#000';
  for (const el of meter.querySelectorAll('path, polygon, rect')) {
    const at = n => el.getAttribute(n);
    const fill = at('fill') === 'none' ? null : at('fill') || '#000';
    const stroke = at('stroke') && at('stroke') !== 'none' ? at('stroke') : null;
    if (!fill && !stroke) continue;
    const sw = stroke ? Number(at('stroke-width') || 1) : 0;
    const m = el.getCTM();
    g.setTransform(MR, 0, 0, MR, MR * (32 - hx), MR * (32 - hy));
    g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    g.lineCap = at('stroke-linecap') || 'butt';
    g.lineJoin = at('stroke-linejoin') || 'miter';
    // A fixed stroke keeps its width under a scaled group.
    g.lineWidth = at('vector-effect') === 'non-scaling-stroke' ? sw / Math.hypot(m.a, m.b) : sw;
    // Ink paint cuts the mask; every other paint adds to it.
    const mode = c => { g.globalCompositeOperation = c === INK ? 'destination-out' : 'source-over'; };
    let p;
    if (el.tagName === 'path') p = new Path2D(at('d'));
    else if (el.tagName === 'polygon') p = new Path2D(`M${at('points').trim().split(/\s+/).join('L')}Z`);
    else { p = new Path2D(); p.rect(Number(at('x')), Number(at('y')), Number(at('width')), Number(at('height'))); }
    const fillIt = () => g.fill(p, at('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero');
    const strokeIt = () => g.stroke(p);
    const paints = [fill && (() => { mode(fill); fillIt(); }), stroke && (() => { mode(stroke); strokeIt(); })];
    // The page paints the edge first where the drawing asks for it.
    if (at('paint-order') === 'stroke') paints.reverse();
    for (const run of paints) if (run) run();
  }
  g.globalCompositeOperation = 'source-over';
}

// One pass of the squared distance transform, along one line.
const eF = new Float64Array(MS);
const eD = new Float64Array(MS);
const eV = new Int32Array(MS);
const eZ = new Float64Array(MS + 1);
function edt1() {
  let k = 0;
  eV[0] = 0;
  eZ[0] = -Infinity;
  eZ[1] = Infinity;
  for (let q = 1; q < MS; q += 1) {
    let s;
    for (;;) {
      const p = eV[k];
      s = ((eF[q] + q * q) - (eF[p] + p * p)) / (2 * q - 2 * p);
      if (s > eZ[k]) break;
      k -= 1;
    }
    k += 1;
    eV[k] = q;
    eZ[k] = s;
    eZ[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < MS; q += 1) {
    while (eZ[k + 1] < q) k += 1;
    const p = eV[k];
    eD[q] = (q - p) * (q - p) + eF[p];
  }
}
// The transform runs over the rows, then over the columns.
function edt(a) {
  for (let j = 0; j < MS; j += 1) {
    for (let i = 0; i < MS; i += 1) eF[i] = a[j * MS + i];
    edt1();
    for (let i = 0; i < MS; i += 1) a[j * MS + i] = eD[i];
  }
  for (let i = 0; i < MS; i += 1) {
    for (let j = 0; j < MS; j += 1) eF[j] = a[j * MS + i];
    edt1();
    for (let j = 0; j < MS; j += 1) a[j * MS + i] = eD[j];
  }
}

// A state is a drawing split into parts; a part is one connected piece.
// A part has a cell count, a centre and a distance field.
// The field is a signed distance in units: negative is inside.
const BIG = 1e12;
const FAR = 64;
const MAXP = 8;
function sdfOf(label, id) {
  const n = MS * MS;
  const toOff = new Float64Array(n);
  const toOn = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    // An id below zero takes every part at once.
    const on = id < 0 ? label[i] >= 0 : label[i] === id;
    toOff[i] = on ? BIG : 0;
    toOn[i] = on ? 0 : BIG;
  }
  edt(toOff);
  edt(toOn);
  const sdf = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const d = Math.sqrt(toOn[i]) - Math.sqrt(toOff[i]);
    sdf[i] = (d > 0 ? d - 0.5 : d + 0.5) / MR;
  }
  return sdf;
}
// A solid part is thick enough to blend; line art is not.
const SOLID = 2;
function thick(p) {
  if (p.deep === undefined) {
    let low = 0;
    for (const v of fieldFor(p)) if (v < low) low = v;
    p.deep = -low;
  }
  return p.deep >= SOLID;
}
// A part's field is measured when a frame first needs it.
const fieldFor = p => (p.sdf ??= sdfOf(p.label, p.id));

function fieldOf(body, hot) {
  rasterize(body, hot[0], hot[1]);
  const px = mCtx.getImageData(0, 0, MS, MS).data;
  const n = MS * MS;
  const label = new Int8Array(n).fill(-1);
  const run = new Int32Array(n);
  const parts = [];
  for (let s = 0; s < n; s += 1) {
    if (px[s * 4 + 3] <= 127 || label[s] !== -1) continue;
    // Past the limit, a new piece joins the last part.
    const id = Math.min(parts.length, MAXP - 1);
    let head = 0;
    let tail = 0;
    let sx = 0;
    let sy = 0;
    const add = k => { if (px[k * 4 + 3] > 127 && label[k] === -1) { label[k] = id; run[tail] = k; tail += 1; } };
    add(s);
    while (head < tail) {
      const c = run[head];
      head += 1;
      const x = c % MS;
      sx += x;
      sy += (c - x) / MS;
      if (x > 0) add(c - 1);
      if (x < MS - 1) add(c + 1);
      if (c >= MS) add(c - MS);
      if (c < n - MS) add(c + MS);
    }
    // A speck is not a part.
    if (tail < 6) { for (let k = 0; k < tail; k += 1) label[run[k]] = -2; continue; }
    if (id < parts.length) { const p = parts[id]; p.count += tail; p.sx += sx; p.sy += sy; } else parts.push({ id, label, count: tail, sx, sy });
  }
  if (!parts.length) return null;
  let count = 0;
  for (const p of parts) { p.cx = p.sx / p.count; p.cy = p.sy / p.count; count += p.count; }
  return { parts, label, count, hot };
}
// An in-between cut short becomes a state of one part.
function whole(f) {
  const n = MS * MS;
  const label = new Int8Array(n).fill(-1);
  let count = 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i += 1) {
    if (f.sdf[i] >= EDGE) continue;
    label[i] = 0;
    count += 1;
    const x = i % MS;
    sx += x;
    sy += (i - x) / MS;
  }
  if (!count) return null;
  return { parts: [{ id: 0, label, count, cx: sx / count, cy: sy / count, sdf: f.sdf }], label, count, hot: f.hot };
}

// Blend: one field for the whole state, tweened straight.
const allOf = s => (s.all ??= s.parts.length === 1 ? fieldFor(s.parts[0]) : sdfOf(s.label, -1));
function blend(a, b, t) {
  const da = allOf(a);
  const db = allOf(b);
  const sdf = new Float32Array(da.length);
  for (let i = 0; i < sdf.length; i += 1) sdf[i] = da[i] + (db[i] - da[i]) * t;
  // The level keeps the area between the two shapes' areas.
  const level = levelOf(sdf, a.count + (b.count - a.count) * t);
  for (let i = 0; i < sdf.length; i += 1) sdf[i] -= level;
  return { sdf, hot: [a.hot[0] + (b.hot[0] - a.hot[0]) * t, a.hot[1] + (b.hot[1] - a.hot[1]) * t] };
}

// The plan pairs each old part with a new one.
// Parts that overlap pair first; the rest pair by distance.
// A pair that is one shape holds still; a part with no partner steps.
// A solid pair blends; a pair with line art swaps.
function plan(a, b) {
  const nb = b.parts.length;
  const ov = new Int32Array(a.parts.length * nb);
  for (let i = 0; i < a.label.length; i += 1) {
    const p = a.label[i];
    const q = b.label[i];
    if (p >= 0 && q >= 0) ov[p * nb + q] += 1;
  }
  const cand = [];
  for (const pa of a.parts) {
    for (const pb of b.parts) {
      const far = Math.hypot(pb.cx - pa.cx, pb.cy - pa.cy);
      const o = ov[pa.id * nb + pb.id];
      if (o || far < 16 * MR) cand.push({ pa, pb, o, far });
    }
  }
  cand.sort((u, v) => v.o - u.o || u.far - v.far);
  const usedA = new Set();
  const usedB = new Set();
  const pairs = [];
  for (const { pa, pb, o } of cand) {
    if (usedA.has(pa) || usedB.has(pb)) continue;
    usedA.add(pa);
    usedB.add(pb);
    pairs.push({ pa, pb, hold: pa.count + pb.count - 2 * o < 0.06 * Math.max(pa.count, pb.count) });
  }
  return { pairs, gone: a.parts.filter(p => !usedA.has(p)), come: b.parts.filter(p => !usedB.has(p)) };
}

// The level that keeps a given count of cells inside a field.
// A plain blend of thin shapes would fade to nothing halfway.
const HB = 64;
const HR = 8;
const hist = new Int32Array(2 * HR * HB);
function levelOf(f, want) {
  hist.fill(0);
  for (let i = 0; i < f.length; i += 1) if (f[i] < HR) hist[Math.max(0, Math.floor((f[i] + HR) * HB))] += 1;
  let acc = 0;
  let bin = 0;
  while (bin < hist.length - 1 && acc + hist[bin] < want) { acc += hist[bin]; bin += 1; }
  return bin / HB - HR + (hist[bin] ? (want - acc) / hist[bin] / HB : 0);
}
// A part at scale s, drawn with its centre at cx, cy.
function scaleInto(out, p, s, cx = p.cx, cy = p.cy) {
  const d = fieldFor(p);
  for (let y = 0; y < MS; y += 1) {
    const ys = Math.round(p.cy + (y - cy) / s);
    if (ys < 0 || ys >= MS) continue;
    for (let x = 0; x < MS; x += 1) {
      const xs = Math.round(p.cx + (x - cx) / s);
      if (xs < 0 || xs >= MS) continue;
      const v = d[ys * MS + xs] * s;
      if (v < out[y * MS + x]) out[y * MS + x] = v;
    }
  }
}
// One in-between: every part's field, joined into one.
const tmp = new Float32Array(MS * MS);
function inbetween(a, b, pl, t) {
  const n = MS * MS;
  const out = new Float32Array(n).fill(FAR);
  for (const { pa, pb, hold } of pl.pairs) {
    if (hold) {
      const d = fieldFor(pb);
      for (let i = 0; i < n; i += 1) if (d[i] < out[i]) out[i] = d[i];
      continue;
    }
    const mx = pb.cx - pa.cx;
    const my = pb.cy - pa.cy;
    // Line art blends to a blob, so it swaps: one shrinks, one grows.
    if (!thick(pa) || !thick(pb)) {
      scaleInto(out, pa, 1 - t, pa.cx + mx * t, pa.cy + my * t);
      scaleInto(out, pb, t, pa.cx + mx * t, pa.cy + my * t);
      continue;
    }
    const da = fieldFor(pa);
    const db = fieldFor(pb);
    // Both parts sit on one moving centre, so they blend in place.
    const ax = Math.round(mx * t);
    const ay = Math.round(my * t);
    const bx = Math.round(mx * (1 - t));
    const by = Math.round(my * (1 - t));
    for (let y = 0; y < MS; y += 1) {
      const ya = y - ay;
      const yb = y + by;
      for (let x = 0; x < MS; x += 1) {
        const xa = x - ax;
        const xb = x + bx;
        const va = xa >= 0 && xa < MS && ya >= 0 && ya < MS ? da[ya * MS + xa] : FAR;
        const vb = xb >= 0 && xb < MS && yb >= 0 && yb < MS ? db[yb * MS + xb] : FAR;
        tmp[y * MS + x] = va + (vb - va) * t;
      }
    }
    const level = Math.max(-2, Math.min(2, levelOf(tmp, pa.count + (pb.count - pa.count) * t)));
    for (let i = 0; i < n; i += 1) if (tmp[i] - level < out[i]) out[i] = tmp[i] - level;
  }
  for (const p of pl.gone) scaleInto(out, p, 1 - t);
  for (const p of pl.come) scaleInto(out, p, t);
  return { sdf: out, hot: [a.hot[0] + (b.hot[0] - a.hot[0]) * t, a.hot[1] + (b.hot[1] - a.hot[1]) * t] };
}

// A wide limit turns a soft curve into flat facets with hard corners.
const FLAT = 0.3;
// Straight runs lose their middle points.
function thin(pts, eps) {
  const keep = new Uint8Array(pts.length);
  const last = pts.length - 1;
  keep[0] = keep[last] = 1;
  // The loop's ends meet, so it splits at its far point first.
  let mid = 1;
  for (let i = 2; i < last; i += 1) {
    if (Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]) > Math.hypot(pts[mid][0] - pts[0][0], pts[mid][1] - pts[0][1])) mid = i;
  }
  keep[mid] = 1;
  const stack = [[0, mid], [mid, last]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let far = -1;
    let most = eps;
    for (let i = a + 1; i < b; i += 1) {
      const d = Math.abs((pts[i][0] - ax) * (by - ay) - (pts[i][1] - ay) * (bx - ax)) / len;
      if (d > most) { most = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// The fill edge of a field, traced as closed loops in drawing units.
// Each cell joins its edge crossings with the inside on the right.
// Bits: 1 top left, 2 top right, 4 bottom right, 8 bottom left.
// Sides: 0 top, 1 right, 2 bottom, 3 left.
const CASES = [[], [[0, 3]], [[1, 0]], [[1, 3]], [[2, 1]], [[0, 3], [2, 1]], [[2, 0]], [[2, 3]],
  [[3, 2]], [[0, 2]], [[1, 0], [3, 2]], [[1, 2]], [[3, 1]], [[0, 1]], [[3, 0]], []];
function trace(f, flat) {
  const s = f.sdf;
  const next = new Map();
  const at = new Map();
  // A crossing's id is its grid edge: across from a node, or down from it.
  const cross = (i, j, down) => {
    const id = (j * MS + i) * 2 + (down ? 1 : 0);
    if (!at.has(id)) {
      const v0 = s[j * MS + i] - EDGE;
      const v1 = (down ? s[(j + 1) * MS + i] : s[j * MS + i + 1]) - EDGE;
      const k = v0 / (v0 - v1);
      at.set(id, [((down ? i : i + k) + 0.5) / MR - 32 + f.hot[0], ((down ? j + k : j) + 0.5) / MR - 32 + f.hot[1]]);
    }
    return id;
  };
  for (let j = 0; j < MS - 1; j += 1) {
    for (let i = 0; i < MS - 1; i += 1) {
      const c = (s[j * MS + i] < EDGE ? 1 : 0) | (s[j * MS + i + 1] < EDGE ? 2 : 0)
        | (s[(j + 1) * MS + i + 1] < EDGE ? 4 : 0) | (s[(j + 1) * MS + i] < EDGE ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const side = k => (k === 0 ? cross(i, j, false) : k === 1 ? cross(i + 1, j, true) : k === 2 ? cross(i, j + 1, false) : cross(i, j, true));
      for (const [a, b] of CASES[c]) next.set(side(a), side(b));
    }
  }
  let d = '';
  for (const start of next.keys()) {
    if (!next.has(start)) continue;
    const loop = [];
    let id = start;
    while (next.has(id)) {
      loop.push(at.get(id));
      const to = next.get(id);
      next.delete(id);
      id = to;
    }
    // A loop that does not close is cut by the grid edge; it is dropped.
    if (id !== start || loop.length < 4) continue;
    const pts = thin([...loop, loop[0]], flat).slice(0, -1);
    if (pts.length < 3) continue;
    d += `M${pts.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L')}Z`;
  }
  return d;
}

// The current state's field; a state is measured once.
function fieldNow() {
  const own = look === 'glyph';
  const k = `${own ? glyph : ''}|${role}|${down}|${shape}|${load}|${nestFit}|${grey}|${nestSize}|${hover}|${CUT}|${tailAcc}|${OFFSET}|${SW}`;
  if (!fields.has(k)) {
    if (fields.size > 24) fields.clear();
    const [body, hot] = (own ? glyphLook : shapes)(role, down);
    fields.set(k, body ? fieldOf(body, hot) : null);
  }
  return fields.get(k);
}

// One draw of the current look into the art.
function drawArt(L) {
  const [body, [hx, hy], extra = ''] = L.draw(role, down);
  const old = art.querySelector('canvas.pxl');
  art.innerHTML = `<div style="position:absolute;left:${-hx}px;top:${-hy}px">${body === null ? '' : svg(body)}${extra}</div>`;
  drawPixels(art, old);
  return [body, hx, hy];
}

// Two states with one silhouette have nothing to tween.
function same(a, b) {
  let off = 0;
  for (let i = 0; i < a.label.length; i += 1) if ((a.label[i] >= 0) !== (b.label[i] >= 0)) off += 1;
  return off < 0.06 * Math.max(a.count, b.count);
}

// show() draws the true state; the in-betweens come first.
// The art has tw through the in-betweens, then mo: it does not enter again.
function morphTo(L, show, frame) {
  clearTimeout(mTimer);
  art.classList.remove('tw', 'mo');
  const n = MORPHS[morph][1];
  if (!n || reduced.matches) { shown = null; show(); return; }
  const to = fieldNow();
  const from = shown && !shown.parts ? whole(shown) : shown;
  if (!from || !to || from === to || same(from, to)) { shown = to; show(); return; }
  const parts = MORPHS[morph][2] === 'parts';
  const pl = parts ? plan(from, to) : null;
  let k = 1;
  art.classList.add('tw');
  const step = () => {
    if (k > n) {
      shown = to;
      art.classList.replace('tw', 'mo');
      show();
      return;
    }
    // The timer starts first, so the work does not stretch the frame.
    mTimer = setTimeout(step, 1000 / fps);
    const f = parts ? inbetween(from, to, pl, k / (n + 1)) : blend(from, to, k / (n + 1));
    const d = trace(f, parts ? FLAT : 0.07);
    if (d) {
      shown = f;
      tween = [`<path d="${d}" fill-rule="evenodd" ${parts ? solid() : `fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"`}/>`, f.hot];
      try { drawArt(L); } finally { tween = null; }
      frame();
    }
    k += 1;
  };
  step();
}

function paint() {
  const L = LOOKS[look];
  if (!L) return;
  const base = `l-${look} r-${role}${down ? ' down' : ''}`;
  // A flash in flight keeps its own classes through a repaint.
  cur.className = base + (cur.classList.contains('boxed') ? ' boxed' : '') + (cur.classList.contains('tip') ? ' tip' : '');
  for (const g of ghosts) g.className = `ghost l-${look}`;
  layer.className = base;
  const k = L.html ? 'html' : `${role}|${down}|${glyph}|${shape}|${load}|${nestFit}|${grey}|${nestSize}|${hover}|${CUT}|${tailAcc}|${OFFSET}|${SW}`;
  if (k === key) return;
  key = k;
  const ghost = () => { for (const g of ghosts) g.innerHTML = L.trail ? art.innerHTML.replace(/class="fx [^"]*"/g, '') : ''; };
  if (L.html) {
    clearTimeout(mTimer);
    art.classList.remove('tw', 'mo');
    shown = null;
    art.innerHTML = L.html;
    cur.style.setProperty('--fbx', '0px');
    cur.style.setProperty('--fby', '0px');
    cur.style.setProperty('--fbs', '32px');
    ghost();
    return;
  }
  // The flash box fits the true drawing, not an in-between.
  const [body, [hx, hy]] = L.draw(role, down);
  const bb = fit(body);
  cur.style.setProperty('--fbx', `${bb.x + bb.width / 2 - hx}px`);
  cur.style.setProperty('--fby', `${bb.y + bb.height / 2 - hy}px`);
  cur.style.setProperty('--fbs', `${Math.round(Math.max(bb.width, bb.height) + 10)}px`);
  morphTo(L, () => { drawArt(L); ghost(); }, ghost);
}

function setLook(id) {
  look = id;
  clearTimeout(mTimer);
  art.classList.remove('tw', 'mo');
  localStorage.setItem('cursorlab.look', id);
  if (!LEGACY.includes(id)) { lastStyle = id; localStorage.setItem('cursorlab.style', id); }
  const L = LOOKS[id];
  doc.classList.toggle('cl-on', !!L);
  key = '';
  shown = null;
  dist = 0;
  cur.style.removeProperty('--a');
  cur.style.setProperty('--mk', MARK[0]);
  layer.innerHTML = '';
  for (const g of ghosts) g.hidden = true;
  marks();
  if (!L) { cur.hidden = true; return; }
  L.mount?.();
  paint();
  if (x >= 0) { L.move?.(0, 0); arrive(); }
}

// The trail keeps one point per frame, three frames deep.
function moveTrail(now) {
  if (!LOOKS[look]?.trail || reduced.matches) return;
  if (now - trailAt >= 1000 / fps) {
    trailAt = now;
    trail = [[x, y], ...trail].slice(0, 4);
    ghosts.forEach((g, i) => {
      const p = trail[i + 1];
      g.hidden = !p;
      if (p) g.style.transform = `translate(${p[0]}px,${p[1]}px)`;
    });
  }
  clearTimeout(trailClear);
  trailClear = setTimeout(() => { trail = []; for (const g of ghosts) g.hidden = true; }, 100);
}

function roleAt(el) {
  const z = el instanceof Element ? el.closest('[data-cur]') : null;
  if (!z) return ['default', null];
  if (z.getAttribute('aria-disabled') === 'true') return ['disabled', z];
  return [z.dataset.cur, z];
}

// ---------- input ----------
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') { cur.hidden = true; return; }
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = x = e.clientX;
  lastY = y = e.clientY;
  if (!LOOKS[look]) return;
  cur.style.transform = `translate(${x}px,${y}px)`;
  if (gone) arrive();
  clearTimeout(idle);
  idle = setTimeout(leave, IDLE);
  const L = LOOKS[look];
  if (!(down && dragging)) {
    const [r, t] = roleAt(e.target);
    if (r !== role || t !== target) {
      const was = role;
      role = r;
      target = t;
      L.role?.();
      paint();
    }
  }
  L.move?.(dx, dy, e.timeStamp);
  moveTrail(e.timeStamp);
});
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || !LOOKS[look]) return;
  // A click with no move before it still shows the cursor.
  lastX = x = e.clientX;
  lastY = y = e.clientY;
  cur.style.transform = `translate(${x}px,${y}px)`;
  if (gone) arrive();
  clearTimeout(idle);
  idle = setTimeout(leave, IDLE);
  down = true;
  paint();
  LOOKS[look].down?.();
  if (LOOKS[look].role === bracketPlace) bracketPlace();
  clickAt(x, y);
});
// ---------- the click layer ----------
const CLICKS = {
  flash: 'Flash', ring: 'Ring', burst: 'Burst', stamp: 'Stamp', blip: 'Blip', none: 'None',
  cross: 'Cross', corners: 'Corners', lock: 'Lock', echo: 'Echo', diamond: 'Diamond',
  fringe: 'Fringe', chips: 'Chips', scan: 'Scan', invert: 'Invert', stair: 'Stair',
};
// The number of pieces in an effect; one when not listed.
const PIECES = { burst: 4, cross: 4, corners: 4, lock: 4, chips: 4, echo: 2, fringe: 3, stair: 3 };
let click = localStorage.getItem('cursorlab.click');
if (!(click in CLICKS)) click = 'flash';
function clickAt(px, py) {
  if (click === 'none' || reduced.matches) return;
  // The click box sits behind the pointer; the drawing does not change.
  if (click === 'flash') {
    bd.style.transform = '';
    cur.classList.remove('boxed');
    cur.classList.add('tip');
    beat(fbox, 'click', fb, null, () => cur.classList.remove('tip'));
    return;
  }
  // The Stamp style leaves its own box; a second box cancels it.
  if (click === 'stamp') { if (look !== 'stamp') stamp(px - 14, py - 14, 28, 28, 'click'); return; }
  const el = document.createElement('div');
  el.className = `ck ck-${click}`;
  el.style.transform = `translate(${px}px,${py}px)`;
  el.innerHTML = '<i></i>'.repeat(PIECES[click] || 1);
  // The last piece ends last.
  // A lead-in animation does not end the effect.
  el.lastChild.addEventListener('animationend', e => { if (!e.animationName.endsWith('-in')) el.remove(); });
  // A hidden tab runs no animation, so a timer removes it too.
  setTimeout(() => el.remove(), 1000);
  document.body.append(el);
}
function setClick(c) { click = c; localStorage.setItem('cursorlab.click', c); marks(); }
function lift() {
  release();
  if (!down) return;
  down = false;
  if (!LOOKS[look]) return;
  paint();
  if (LOOKS[look].role === bracketPlace) bracketPlace();
}
// A lost pointer or a lost window also ends the press.
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, lift);

// ---------- the picker ----------
const GROUNDS = [['Dark', 'g-dark'], ['Ink', 'g-ink'], ['Bright', 'g-bright'], ['Paper', 'g-paper'], ['White', 'g-white'], ['Mist', 'g-mist']];
let ground = localStorage.getItem('cursorlab.ground');
if (!GROUNDS.some(g => g[1] === ground)) ground = 'g-dark';
const short = document.getElementById('short');
const tog = document.getElementById('tog');
// Every option has a code: its layer, then its place, from 01.
const code = (p, i) => `${p}-${String(i).padStart(2, '0')}`;
const CODE = { look: 'ST', shape: 'SH', load: 'LD', click: 'CL', gnd: 'GR', morph: 'MO' };
// A row shows its number and its name; the full code is its title.
const word = (attr, k, i, label, p = CODE[attr]) => `<button class="w" data-${attr}="${k}" title="${code(p, i)}"><b>${String(i).padStart(2, '0')}</b>${label}</button>`;
document.getElementById('legacy').innerHTML = LEGACY.map((id, i) => word('look', id, i + 1, LOOKS[id].name, 'LG')).join('');
short.innerHTML = SHORT.map((id, i) => word('look', id, i + 1, LOOKS[id].name)).join('') + word('look', 'system', 0, 'System');
for (const b of document.querySelectorAll('.rail [data-look]')) b.title += `: ${NOTE[b.dataset.look] ?? ''}`;
// A tile shows its glyph; the name is its label.
const tile = (attr, k, i, name, body) => `<button class="t" data-${attr}="${k}" title="${code(CODE[attr], i)} ${name}" aria-label="${code(CODE[attr], i)} ${name}">${body}<span class="no">${String(i).padStart(2, '0')}</span></button>`;
tog.innerHTML = Object.entries(ROOTS).map(([k, r], i) => tile('shape', k, i + 1, r.name,
  `<svg viewBox="0 0 24 24" width="36" height="36">${r.polys.map(p => poly(p, solid())).join('')}</svg>`)).join('');
const lod = document.getElementById('lod');
for (const [i, k] of Object.keys(LOADS).entries()) {
  const was = load;
  load = k;
  lod.insertAdjacentHTML('beforeend', tile('load', k, i + 1, LOADS[k], svg(loader(false))));
  load = was;
}
document.getElementById('gnd').innerHTML = GROUNDS.map(([n, g], i) => word('gnd', g, i + 1, n)).join('');
document.querySelector('.rail').addEventListener('click', e => {
  const b = e.target instanceof Element ? e.target.closest('button') : null;
  if (!b) return;
  if (b.dataset.keep) {
    const id = b.dataset.keep;
    const v = document.getElementById(id).closest('section').querySelector('.grp [aria-pressed="true"]')?.dataset[LISTS[id]];
    const set = new Set(kept[id] || []);
    if (!set.delete(v)) set.add(v);
    kept[id] = [...set];
    document.querySelector(`[data-park="${id}"]`).open = true;
    localStorage.setItem('cursorlab.shortlist', JSON.stringify(kept));
    marks();
    return;
  }
  if (b.dataset.look) setLook(b.dataset.look === look && LEGACY.includes(look) ? lastStyle : b.dataset.look);
  if (b.dataset.shape) setShape(b.dataset.shape);
  if (b.dataset.load) setLoad(b.dataset.load);
  if (b.dataset.fit) { nestFit = b.dataset.fit; localStorage.setItem('cursorlab.fit', nestFit); key = ''; marks(); paint(); }
  if (b.dataset.hover) { hover = b.dataset.hover; localStorage.setItem('cursorlab.hover', hover); key = ''; marks(); paint(); }
  if (b.dataset.tailacc) { tailAcc = b.dataset.tailacc; localStorage.setItem('cursorlab.tailacc', tailAcc); key = ''; marks(); paint(); }
  if (b.dataset.grey) { grey = b.dataset.grey; localStorage.setItem('cursorlab.grey', grey); key = ''; marks(); paint(); }
  if (b.dataset.fps) setFps(+b.dataset.fps);
  if (b.dataset.gnd) setGround(b.dataset.gnd);
  if (b.dataset.click) setClick(b.dataset.click);
  if (b.dataset.morph) setMorph(b.dataset.morph);
  // A pick plays at once, so the rail is the test.
  if (b.dataset.entry) { entry = b.dataset.entry; localStorage.setItem('cursorlab.entry', entry); marks(); arrive(); }
  if (b.dataset.exit) { exit = b.dataset.exit; localStorage.setItem('cursorlab.exit', exit); marks(); gone = false; cur.hidden = false; leave(); }
});
// Tom's shortlist; the other options park in an Expand dropdown.
// Picks kept in the lab join the shortlist, per list.
const SHORTLIST = { look: ['offset', 'split'], shape: ['shard', 'chevron', 'kite', 'swallow', 'dart', 'darthollow'], load: ['flip'], click: ['flash', 'invert', 'none', 'scan'] };
const kept = JSON.parse(localStorage.getItem('cursorlab.shortlist') || '{}');
const LISTS = { legacy: 'look', short: 'look', tog: 'shape', lod: 'load', clk: 'click' };
const listed = (id, v) => SHORTLIST[LISTS[id]]?.includes(v) || kept[id]?.includes(v);
const open = new Set(JSON.parse(localStorage.getItem('cursorlab.open') || '[]'));
const ITEMS = {};
for (const id of Object.keys(LISTS)) {
  const grp = document.getElementById(id);
  // The keep button sits on the section's label line, at the right.
  grp.closest('section').querySelector('.lbl').insertAdjacentHTML('afterend', `<div class="lst"><button class="more" data-keep="${id}"></button></div>`);
  // The dropdown takes the list's own layout.
  grp.insertAdjacentHTML('afterend', `<details class="park" data-park="${id}"${open.has(id) ? ' open' : ''}><summary class="more">Expand</summary><div class="${grp.className} park-${id}"></div></details>`);
  grp.nextElementSibling.addEventListener('toggle', e => {
    if (e.target.open) open.add(id); else open.delete(id);
    localStorage.setItem('cursorlab.open', JSON.stringify([...open]));
  });
}
// An option never moves when picked; only the shortlist places it.
// A list with no shortlist shows whole; Legacy always parks whole.
let placed = false;
function shortlist() {
  for (const [id, attr] of Object.entries(LISTS)) {
    const grp = document.getElementById(id);
    const park = grp.nextElementSibling;
    if (!ITEMS[id] && grp.children.length) ITEMS[id] = [...grp.children];
    const items = ITEMS[id] || [];
    const any = items.some(b => listed(id, b.dataset[attr]));
    for (const b of items) {
      const on = listed(id, b.dataset[attr]);
      b.classList.toggle('kept', !!on);
      // Appending in the first order keeps each list in code order.
      (id !== 'legacy' && (on || !any) ? grp : park.lastElementChild).append(b);
    }
    park.hidden = !park.lastElementChild.children.length;
    // On load, a dropdown that holds the pick opens.
    if (!placed && park.querySelector('[aria-pressed="true"]')) park.open = true;
    // The keep button acts on this list's current pick.
    const pick = items.find(b => b.getAttribute('aria-pressed') === 'true');
    const kb = document.querySelector(`[data-keep="${id}"]`);
    kb.hidden = !pick || id === 'legacy' || !!SHORTLIST[attr]?.includes(pick.dataset[attr]);
    kb.textContent = pick && listed(id, pick.dataset[attr]) ? 'Drop pick' : 'Keep pick';
  }
  placed = ITEMS.clk !== undefined;
}
function marks() {
  for (const b of document.querySelectorAll('.rail [data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === look));
  for (const b of document.querySelectorAll('.rail [data-shape]')) b.setAttribute('aria-pressed', String(b.dataset.shape === shape));
  for (const b of document.querySelectorAll('.rail [data-load]')) b.setAttribute('aria-pressed', String(b.dataset.load === load));
  for (const b of document.querySelectorAll('.rail [data-click]')) b.setAttribute('aria-pressed', String(b.dataset.click === click));
  for (const b of document.querySelectorAll('.rail [data-morph]')) b.setAttribute('aria-pressed', String(b.dataset.morph === morph));
  for (const b of document.querySelectorAll('.rail [data-entry]')) b.setAttribute('aria-pressed', String(b.dataset.entry === entry));
  for (const b of document.querySelectorAll('.rail [data-exit]')) b.setAttribute('aria-pressed', String(b.dataset.exit === exit));
  for (const b of document.querySelectorAll('.rail [data-gnd]')) b.setAttribute('aria-pressed', String(b.dataset.gnd === ground));
  for (const b of document.querySelectorAll('.rail [data-fit]')) b.setAttribute('aria-pressed', String(b.dataset.fit === nestFit));
  for (const b of document.querySelectorAll('.rail [data-hover]')) b.setAttribute('aria-pressed', String(b.dataset.hover === hover));
  for (const b of document.querySelectorAll('.rail [data-tailacc]')) b.setAttribute('aria-pressed', String(b.dataset.tailacc === tailAcc));
  for (const b of document.querySelectorAll('.rail [data-grey]')) b.setAttribute('aria-pressed', String(b.dataset.grey === grey));
  shortlist();
  document.getElementById('note').textContent = NOTE[look] ?? '';
  // The pick reads as one line of codes, to quote back.
  const at = (keys, k) => keys.indexOf(k) + 1;
  document.getElementById('pick').innerHTML = [
    LEGACY.includes(look) ? code('LG', at(LEGACY, look)) : LOOKS[look] ? code('ST', at(SHORT, look)) : 'ST-00',
    code('SH', at(Object.keys(ROOTS), shape)) + (shape === 'shard' ? ` w${SW}` : ''),
    code('LD', at(Object.keys(LOADS), load)),
    code('FT', at(Object.keys(FITS), nestFit)) + (nestFit === 'nest' ? ` ${nestSize}` : ''),
    `GAP ${OFFSET}`,
    code('HV', at(Object.keys(HOVERS), hover)) + (hover !== 'square' ? ` ${CUT}` : ''),
    code('AT', at(Object.keys(ACCENTS), tailAcc)),
    code('GY', at(Object.keys(GREYS), grey)),
    code('CL', at(Object.keys(CLICKS), click)),
    code('MO', at(Object.keys(MORPHS), morph)),
    code('EN', at(Object.keys(ENTRIES), entry)),
    code('EX', at(Object.keys(EXITS), exit)),
    `${fps} FPS`,
    code('GR', at(GROUNDS.map(g => g[1]), ground)),
  ].map(c => `<span>${c}</span>`).join('');
  previews();
}
// The next key in a set; Shift steps back.
function next(set, now, back) {
  const k = Object.keys(set);
  return k[(k.indexOf(now) + (back ? k.length - 1 : 1)) % k.length];
}
// Frame rate for every stepped cursor motion; durations stay the same.
const FPS = [8, 12, 15, 24, 30, 60];
// The sheet names each authored length once, as --nMS or --dMS.
const DURS = new Set();
for (const s of document.styleSheets) {
  let rules;
  try { rules = s.cssRules; } catch { continue; }
  for (const r of rules) for (const mm of r.cssText.matchAll(/--[dn](\d+)/g)) DURS.add(+mm[1]);
}
DURS.add(600);
let fps = +localStorage.getItem('cursorlab.fps');
if (!FPS.includes(fps)) fps = 12;
function setFps(f) {
  fps = f;
  localStorage.setItem('cursorlab.fps', String(f));
  for (const ms of DURS) {
    // A length rounds to whole frames, two at least.
    const n = Math.max(2, Math.round(ms / 1000 * f));
    doc.style.setProperty(`--n${ms}`, String(n));
    doc.style.setProperty(`--d${ms}`, `${(n / f).toFixed(4)}s`);
  }
  for (const b of document.querySelectorAll('.rail [data-fps]')) b.setAttribute('aria-pressed', String(+b.dataset.fps === fps));
  if (typeof click === 'string') marks();
}
// The cursor's size, in percent of the drawn size.
let size = Math.max(100, Math.min(300, +localStorage.getItem('cursorlab.size') || 110));
const sizer = document.getElementById('size');
const showSize = () => {
  document.getElementById('sizev').textContent = `${size}%`;
  doc.style.setProperty('--cz', String(size / 100));
};
sizer.value = String(size);
showSize();
sizer.addEventListener('input', () => {
  size = +sizer.value;
  localStorage.setItem('cursorlab.size', sizer.value);
  showSize();
});
const travel = document.getElementById('travel');
const showTravel = () => { document.getElementById('travelv').textContent = `${splitAbove} px/s`; };
travel.value = String(splitAbove);
showTravel();
travel.addEventListener('input', () => {
  splitAbove = +travel.value;
  localStorage.setItem('cursorlab.splitAbove', travel.value);
  showTravel();
});
document.getElementById('fit').innerHTML = Object.entries(FITS).map(([k, n], i) => word('fit', k, i + 1, n, 'FT')).join('');
document.getElementById('hover').innerHTML = Object.entries(HOVERS).map(([k, n], i) => word('hover', k, i + 1, n, 'HV')).join('');
document.getElementById('tailacc').innerHTML = Object.entries(ACCENTS).map(([k, n], i) => word('tailacc', k, i + 1, n, 'AT')).join('');
document.getElementById('grey').innerHTML = Object.entries(GREYS).map(([k, n], i) => word('grey', k, i + 1, n, 'GY')).join('');
const cutter = document.getElementById('cut');
const showCut = () => { document.getElementById('cutv').textContent = `${CUT}`; };
cutter.value = String(CUT);
showCut();
cutter.addEventListener('input', () => {
  CUT = +cutter.value;
  localStorage.setItem('cursorlab.apex', cutter.value);
  showCut();
  key = '';
  marks();
  paint();
});
const widther = document.getElementById('width');
const showWidth = () => { document.getElementById('widthv').textContent = `${SW}`; };
widther.value = String(SW);
showWidth();
widther.addEventListener('input', () => {
  SW = +widther.value;
  localStorage.setItem('cursorlab.width', widther.value);
  showWidth();
  key = '';
  marks();
  paint();
});
const offsetter = document.getElementById('offset');
const showOffset = () => { document.getElementById('offsetv').textContent = `${OFFSET}`; };
offsetter.value = String(OFFSET);
showOffset();
offsetter.addEventListener('input', () => {
  OFFSET = +offsetter.value;
  localStorage.setItem('cursorlab.offset', offsetter.value);
  showOffset();
  key = '';
  marks();
  paint();
});
const nester = document.getElementById('nest');
const showNest = () => { document.getElementById('nestv').textContent = `${nestSize}`; };
nester.value = String(nestSize);
showNest();
nester.addEventListener('input', () => {
  nestSize = +nester.value;
  localStorage.setItem('cursorlab.nestsq', nester.value);
  showNest();
  key = '';
  marks();
  paint();
});
document.getElementById('fps').innerHTML = FPS.map(f => `<button class="w" data-fps="${f}">${f}</button>`).join('');
document.getElementById('entry').innerHTML = Object.entries(ENTRIES).map(([k, [n]], i) => word('entry', k, i + 1, n, 'EN')).join('');
document.getElementById('exit').innerHTML = Object.entries(EXITS).map(([k, [n]], i) => word('exit', k, i + 1, n, 'EX')).join('');
document.getElementById('morph').innerHTML = Object.entries(MORPHS).map(([k, [n]], i) => word('morph', k, i + 1, n)).join('');
function setMorph(s) {
  morph = s;
  localStorage.setItem('cursorlab.morph', s);
  // The first change after Cut needs a shape to start from.
  if (MORPHS[s][1] && LOOKS[look]?.draw && !shown) shown = fieldNow();
  marks();
}
function setShape(s) { shape = s; localStorage.setItem('cursorlab.shape', s); key = ''; marks(); paint(); }
function setLoad(s) { load = s; localStorage.setItem('cursorlab.load', s); key = ''; marks(); paint(); }
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;
  const i = SHORT.indexOf(look);
  if (/^[1-9]$/.test(e.key)) setLook(SHORT[+e.key - 1]);
  else if (e.key === '0') setLook('system');
  else if (e.key === 'ArrowRight') setLook(SHORT[(i + 1) % SHORT.length]);
  else if (e.key === 'ArrowLeft') setLook(SHORT[(i + SHORT.length - 1) % SHORT.length]);
  else if (e.key === 'c' || e.key === 'C') setShape(next(ROOTS, shape, e.shiftKey));
  else if (e.key === 'l' || e.key === 'L') setLoad(next(LOADS, load, e.shiftKey));
  else if (e.key === 'k' || e.key === 'K') setClick(next(CLICKS, click, e.shiftKey));
  else if (e.key === 'g' || e.key === 'G') setGround(GROUNDS[(GROUNDS.findIndex(g => g[1] === ground) + 1) % GROUNDS.length][1]);
  else if (e.key === 'b' || e.key === 'B') barEntry();
  else if (e.key === 'm' || e.key === 'M') setMorph(next(MORPHS, morph, e.shiftKey));
  else if (e.key === 'f' || e.key === 'F') setFps(FPS[(FPS.indexOf(fps) + (e.shiftKey ? FPS.length - 1 : 1)) % FPS.length]);
});

// ---------- the field: twelve roles on one ground ----------
const ROLES = [
  ['Rest', 'default', ''],
  ['Hover', 'pointer', '<div class="sg-seg"><button class="sg-btn" data-cur="pointer" aria-pressed="true"><span>Calm</span></button><button class="sg-btn" data-cur="pointer" aria-pressed="false"><span>Wild</span></button></div>'],
  ['Pick', 'pointer', '<button class="sg-btn sg-pick" data-cur="pointer" aria-expanded="false"><span>Kind</span><i class="sg-caret"></i></button>'],
  ['Icon', 'pointer', '<button class="sg-btn sg-ico sg-snd" data-cur="pointer" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6h2.5l3.5-3v10l-3.5-3h-2.5z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5"/></svg></button>'],
  ['Text', 'text', '<input class="f" data-cur="text" placeholder="Type">'],
  ['Off', 'disabled', '<button class="sg-btn" data-cur="pointer" aria-disabled="true" data-disabled><span>Off</span></button>'],
  ['Loading', 'progress', '<div class="busy"><i></i><i></i><i></i></div>'],
  ['Wait', 'wait', '<div class="busy"><i></i><i></i><i></i></div>'],
  ['Drag', 'grab', '<label class="sg-slider" data-cur="grab" style="--v:40%"><span>Speed</span><input type="range" min="0" max="1" step="0.01" value="0.4"></label>'],
  ['Aim', 'crosshair', '<canvas class="paint"></canvas>'],
  ['Help', 'help', '<button class="sg-btn sg-ico" data-cur="help" aria-label="How to play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 4.5C6.6 3.4 4.6 3 2.5 3.2v8.6c2.1-.2 4.1.2 5.5 1.3 1.4-1.1 3.4-1.5 5.5-1.3V3.2C11.4 3 9.4 3.4 8 4.5zM8 4.5v8.6"/></svg></button>'],
  ['Zoom', 'zoom', '<div class="zoom" data-cur="zoom"></div>'],
  ['Size', 'resize', '<div class="rs"><div class="h" data-cur="resize"></div></div>'],
  ['Move', 'move', '<div class="mv" data-cur="move"></div>'],
];
const ZONE = new Set(['progress', 'wait', 'crosshair']);
const field = document.getElementById('field');
field.innerHTML = ROLES.map(([n, r, inner]) =>
  `<section class="z"${ZONE.has(r) ? ` data-cur="${r}"` : ''}><span class="lbl">${n}</span>${inner}</section>`).join('');
// The foot holds a real Signal bar; key B replays its entry beat.
field.insertAdjacentHTML('beforeend', `<section class="z zbar"><span class="lbl">Bar · key B replays the entry</span><div class="sg-bar"><div class="sg-grp"><div class="sg-seg"><button class="sg-btn" data-cur="pointer" aria-pressed="true"><span>Drop</span></button><button class="sg-btn" data-cur="pointer" aria-pressed="false"><span>Pour</span></button></div></div><div class="sg-grp sg-main"><label class="sg-slider" data-cur="grab" style="--v:60%"><span>Size</span><input type="range" min="0" max="1" step="0.01" value="0.6"></label></div><div class="sg-grp sg-sys"><button class="sg-btn sg-ico sg-snd" data-cur="pointer" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6h2.5l3.5-3v10l-3.5-3h-2.5z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5"/></svg></button></div><div class="sg-grp sg-read"><button class="sg-btn sg-ico" data-cur="help" aria-label="How to play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 4.5C6.6 3.4 4.6 3 2.5 3.2v8.6c2.1-.2 4.1.2 5.5 1.3 1.4-1.1 3.4-1.5 5.5-1.3V3.2C11.4 3 9.4 3.4 8 4.5zM8 4.5v8.6"/></svg></button></div><i class="sg-box"></i></div></section>`);
const sbar = field.querySelector('.sg-bar');
const sbox = sbar.querySelector('.sg-box');
function barEntry() {
  if (reduced.matches) return;
  beat(sbox, 'arrive', sbar, sbar);
}
barEntry();
// The parts take the bar's press: oversize one frame, held, parted on release.
let cut = null;
field.addEventListener('pointerdown', e => {
  const b = e.target instanceof Element ? e.target.closest('.sg-btn') : null;
  if (!b || e.button > 0 || b.hasAttribute('data-disabled') || b.matches('[aria-pressed="true"]:not(.sg-snd)')) return;
  cut = b;
  b.classList.add('is-cut');
  if (reduced.matches) return;
  b.style.setProperty('--sg-k', '1.25');
  setTimeout(() => b.style.removeProperty('--sg-k'), 1000 / fps);
});
addEventListener('pointerup', () => { cut?.classList.remove('is-cut'); cut = null; });
// The parts answer clicks as they do in a toy.
field.addEventListener('click', e => {
  const b = e.target instanceof Element ? e.target.closest('.sg-btn') : null;
  if (!b || b.hasAttribute('data-disabled')) return;
  if (b.classList.contains('sg-pick')) b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
  else if (b.classList.contains('sg-snd')) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  else if (b.parentElement.classList.contains('sg-seg')) for (const o of b.parentElement.children) o.setAttribute('aria-pressed', String(o === b));
});
field.addEventListener('input', e => {
  const r = e.target;
  if (r instanceof HTMLInputElement && r.type === 'range') r.parentElement.style.setProperty('--v', `${r.value * 100}%`);
});
// The strip holds every role still, in the current style.
document.getElementById('strip').innerHTML = ROLES.map(([n, r]) => `<span class="st"><span class="pv" data-role="${r}"></span><span class="lbl">${n}</span></span>`).join('');
function setGround(g) {
  ground = g;
  localStorage.setItem('cursorlab.ground', g);
  document.querySelector('main').className = g;
  marks();
}

// Each column head shows its role's cursor, held still, in the current style.
function previews() {
  const L = LOOKS[look];
  for (const pv of document.querySelectorAll('.pv')) {
    if (!L) { pv.innerHTML = ''; continue; }
    const r = pv.dataset.role;
    let inner;
    if (L.html) inner = L.html;
    else {
      const [body, , extra = ''] = L.draw(r, false);
      inner = `<div style="position:absolute;left:-16px;top:-16px">${body === null ? '' : svg(body)}${extra}</div>`;
    }
    pv.innerHTML = `<div class="l-${look} r-${r}"><div class="art">${inner}</div></div>`;
    drawPixels(pv);
  }
}

// One handler acts for every drag, paint and resize in the field.
field.addEventListener('pointerdown', e => {
  const t = e.target instanceof Element ? e.target : null;
  if (!t) return;
  if (t.classList.contains('chip')) {
    const z = t.parentElement.getBoundingClientRect();
    hold(e, t, ev => {
      t.style.left = `${Math.max(0, Math.min(z.width, ev.clientX - z.left))}px`;
      t.style.top = `${Math.max(0, Math.min(z.height, ev.clientY - z.top))}px`;
    }, () => t.classList.remove('held'));
    t.classList.add('held');
  } else if (t.classList.contains('paint')) {
    const r = t.getBoundingClientRect();
    const cx = t.getContext('2d');
    if (t.width !== Math.round(r.width * devicePixelRatio)) {
      t.width = Math.round(r.width * devicePixelRatio);
      t.height = Math.round(r.height * devicePixelRatio);
      cx.scale(devicePixelRatio, devicePixelRatio);
    }
    cx.fillStyle = PINK;
    const dot = ev => cx.fillRect(Math.round(ev.clientX - r.left) - 3, Math.round(ev.clientY - r.top) - 3, 6, 6);
    dot(e);
    hold(e, t, dot);
  } else if (t.classList.contains('h')) {
    const rs = t.parentElement;
    const left = rs.getBoundingClientRect().left;
    const max = rs.parentElement.getBoundingClientRect().right - left - 12;
    hold(e, t, ev => { rs.style.width = `${Math.max(20, Math.min(max, ev.clientX - left))}px`; });
  }
});
function hold(e, el, move, done = () => {}) {
  dragging = true;
  el.setPointerCapture(e.pointerId);
  const mv = ev => { move(ev); if (look === 'bracket') bracketPlace(); };
  const up = () => { dragging = false; done(); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
  el.addEventListener('pointermove', mv);
  el.addEventListener('pointerup', up);
}

document.getElementById('clk').innerHTML = Object.entries(CLICKS).map(([k, n], i) => word('click', k, i + 1, n)).join('');
setFps(fps);
setGround(ground);
// The accent comes from a toy's first colour in toys.json.
const sel = document.getElementById('toy');
fetch('../toys.json').then(r => r.json()).then(toys => {
  // Only main-shelf toys are test toys; Tom's saved pick stays.
  const mine = localStorage.getItem('cursorlab.toy');
  const list = Object.entries(toys)
    .filter(([id, t]) => (t.version && !t.archive) || id === mine)
    .map(([id, t]) => [id, t.name, String(t.accent ?? '').match(/oklch\([^)]*\)|#[0-9a-f]{3,8}\b|rgb\([^)]*\)/i)?.[0]])
    .filter(t => t[2])
    .sort((a, b) => a[1].localeCompare(b[1]));
  sel.insertAdjacentHTML('beforeend', list.map(([id, n, c]) => `<option value="${id}" data-c="${c}">${n}</option>`).join(''));
  sel.value = localStorage.getItem('cursorlab.toy') || '';
  if (sel.selectedIndex < 0) sel.value = '';
  setAccent();
});
function setAccent() {
  const c = sel.selectedOptions[0]?.dataset.c;
  if (c) doc.style.setProperty('--acc', c); else doc.style.removeProperty('--acc');
  const a = c || PINK;
  for (const [k, v] of [['--acc-ink', a], ['--acc-img', `linear-gradient(${a}, ${a})`], ['--acc-fill', `linear-gradient(${a}, ${a})`], ['--acc-on', 'var(--bg)']]) field.style.setProperty(k, v);
  localStorage.setItem('cursorlab.toy', sel.value);
}
sel.addEventListener('change', setAccent);
const saved = localStorage.getItem('cursorlab.look');
for (const pv of document.querySelectorAll('.pv')) pv.style.setProperty('--mk', MARK[0]);
setLook(saved in LOOKS || saved === 'system' ? saved : 'split');
