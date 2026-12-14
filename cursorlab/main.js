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
const line = (d, c = '') => `<g class="fx ${c}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="square"/><path d="${d}" fill="none" stroke="${W}" stroke-width="2" stroke-linecap="square"/></g>`;
const box = (x, y, s, fill = W, c = '') => `<rect class="fx ${c}" x="${x}" y="${y}" width="${s}" height="${s}" ${solid(fill)}/>`;
const ring = (x, y, s, c = '') => `<g class="fx ${c}">${box(x, y, s)}<rect x="${x + 1.5}" y="${y + 1.5}" width="${s - 3}" height="${s - 3}" fill="${INK}"/></g>`;
const corners = (a, b) => `M${a} ${a + 4} V${a} H${a + 4} M${b - 4} ${a} H${b} V${a + 4} M${b} ${b - 4} V${b} H${b - 4} M${a + 4} ${b} H${a} V${b - 4}`;
const tips = r => `<g transform="rotate(${r} 16 16)"><polygon points="3,16 9,10.5 9,21.5" ${solid()}/><polygon points="29,16 23,10.5 23,21.5" ${solid()}/></g>`;
const svg = body => `<svg width="32" height="32" viewBox="0 0 32 32">${body}</svg>`;
const MID = [16, 16];

// ---------- the set: a root shape and a loading form, both switchable ----------
// Each root points up and left; at is where a role's mark sits beside it.
const ROOTS = {
  wedge: { name: 'Wedge', polys: ['3,2 3,22 8.5,16.5 16.5,16.5'], tip: [3, 2], at: [16.5, 18] },
  chevron: { name: 'Chevron', polys: ['2,2 19.5,6.5 15,11 8.5,8.5 11,15 6.5,19.5'], tip: [2, 2], at: [15, 15] },
  dart: { name: 'Dart', polys: ['2,2 20,9 11,11 9,20'], tip: [2, 2], at: [16, 16] },
  shard: { name: 'Shard', polys: ['2,2 21,15 15,21'], tip: [2, 2], at: [19, 19] },
  kite: { name: 'Kite', polys: ['2,2 15,6 19,19 6,15'], tip: [2, 2], at: [20, 20] },
  pip: { name: 'Pip', polys: ['2,2 11,2 11,11 2,11'], tip: [2, 2], at: [13, 13] },
  glitch: { name: 'Glitch', polys: ['3,2 7.7,7 3,7', '6,8 11.6,8 15.8,12.5 6,12.5', '1.5,13.5 12.2,13.5 15,16.5 1.5,16.5', '4.5,17.5 9,17.5 4.5,22'], tip: [3, 2], at: [17, 18] },
  bolt: { name: 'Bolt', polys: ['2,2 13,6 10,8.5 18,12 14.5,14 22,22 8,13.5 11.5,12 4.5,8.5 7.5,7'], tip: [2, 2], at: [5, 17] },
  comet: { name: 'Comet', polys: ['2,2 12,5.5 5.5,12', '9.2,10.6 10.6,9.2 22,20.6 20.6,22', '12.6,5.6 13.6,4.6 20.4,11.4 19.4,12.4', '5.6,12.6 4.6,13.6 11.4,20.4 12.4,19.4'], tip: [2, 2], at: [21, 6] },
  spark: { name: 'Spark', polys: ['2,2 12,9.5 18,6 14.5,12 20,20 12,14.5 6,18 9.5,12'], tip: [2, 2], at: [17, 15] },
  gem: { name: 'Gem', polys: ['3,2.6 14.2,6 10.8,10.3', '15,6.8 18.4,18 11.6,11.1', '18,18.4 6.8,15 11.1,11.6', '6,14.2 2.6,3 10.3,10.8'], tip: [2, 2], at: [20, 20] },
  swallow: { name: 'Swallow', polys: ['2,2 21,9 14,11 21,21 11,14 9,21'], tip: [2, 2], at: [3, 21] },
  hollow: { name: 'Hollow', polys: ['M3 2 V22 L8.5 16.5 H16.5 Z M5.8 8.6 V15.4 L7.6 13.6 H11.3 Z'], tip: [3, 2], at: [17, 18] },
};
const LOADS = { blocks: 'Blocks', ping: 'Ping', tracer: 'Tracer', flip: 'Flip', pour: 'Pour', count: 'Count', shuttle: 'Shuttle', stack: 'Stack', hourglass: 'Hourglass', dial: 'Dial' };
let shape = localStorage.getItem('cursorlab.shape');
if (!(shape in ROOTS)) shape = 'shard';
let load = localStorage.getItem('cursorlab.load');
if (!(load in LOADS)) load = 'flip';
const poly = (p, extra) => p[0] === 'M' ? `<path d="${p}" fill-rule="evenodd" ${extra}/>` : `<polygon points="${p}" ${extra}/>`;
const root = (fill = W, c = '') => ROOTS[shape].polys.map(p => poly(p, `class="fx ${c}" ${solid(fill)}`)).join('');
const STEP = ['', ' s2', ' s3'];
// A dim track: dark inside, a muted edge.
const track = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${INK}" stroke="${MUTED}" stroke-width="1.5"/>`;
// Five loading forms; small sits beside the root, large stands alone.
function loader(small) {
  const [ax, ay] = ROOTS[shape].at;
  switch (load) {
    case 'ping': {
      // Two rings grow out of one point, half a beat apart.
      const [x, y, sz] = small ? [ax, ay, 10] : [6, 6, 20];
      const r = c => `<rect class="fx ping${c}" x="${x}" y="${y}" width="${sz}" height="${sz}" fill="none" stroke="${W}" stroke-width="2"/>`;
      return box(x + sz / 2 - 2, y + sz / 2 - 2, 4) + r('') + r(' p2');
    }
    case 'tracer': {
      const [x, y, s] = small ? [ax, ay, 9] : [7, 7, 18];
      return track(x, y, s, s) + `<rect class="fx trace" x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="${W}" stroke-width="3" pathLength="32" stroke-dasharray="7 25"/>`;
    }
    case 'flip': {
      const [x, y, s] = small ? [ax, ay, 9] : [8, 8, 16];
      return `<g class="fx flip">${box(x, y, s, W, 'ffa')}${box(x, y, s, MUTED, 'ffb')}</g>`;
    }
    case 'pour': {
      // The shape fills from the bottom in held steps.
      const body = small ? root() : box(7, 7, 18);
      return (small ? root(MUTED) : box(7, 7, 18, MUTED)) + `<g class="fx pour">${body}</g>`;
    }
    case 'count': {
      // Slab digits tick one, two, three.
      const [tx, ty, s, a] = small ? [ax + 1, ay + 10, 11, 'start'] : [16, 23, 20, 'middle'];
      return ['1', '2', '3'].map((d, i) => `<text class="fx third t${i}" x="${tx}" y="${ty}" text-anchor="${a}" style="font:800 ${s}px var(--slab)" fill="${W}" stroke="${INK}" stroke-width="2.5" paint-order="stroke">${d}</text>`).join('');
    }
    case 'shuttle': {
      // One block runs the track and back.
      const [x, y, w, h] = small ? [ax - 3, ay + 4, 16, 6] : [4, 12, 24, 8];
      return track(x, y, w, h) + `<rect class="fx shut" x="${x + 1.5}" y="${y + 1.5}" width="${h - 3}" height="${h - 3}" fill="${W}" style="--t:${w - h}px"/>`;
    }
    case 'stack': {
      // Three blocks build upward, then clear.
      const [x, y, s, g] = small ? [ax + 2, ay + 8, 4, 5.5] : [12.5, 22, 7, 8];
      return [0, 1, 2].map(i => box(x, y - i * g, s, W, `stk k${i}`)).join('');
    }
    case 'hourglass': {
      // Sand runs down, then the glass turns over.
      const body = `<g class="fx hg"><rect x="8" y="5" width="16" height="22" fill="none"/>`
        + `<polygon points="8,5 24,5 16,15.5" fill="${INK}" stroke="${MUTED}" stroke-width="1.5"/><polygon points="16,16.5 24,27 8,27" fill="${INK}" stroke="${MUTED}" stroke-width="1.5"/>`
        + `<polygon class="fx sa" points="10,6 22,6 16,14" fill="${W}"/><polygon class="fx sb" points="16,18 22,26 10,26" fill="${W}"/></g>`;
      return small ? `<g transform="translate(${ax - 2} ${ay - 1}) scale(0.5)">${body}</g>` : body;
    }
    case 'dial': {
      // One hand turns in 45 degree steps.
      const body = ring(6, 6, 20) + `<g class="fx turn"><rect x="6" y="6" width="20" height="20" fill="none"/>${line('M16 16 V9')}</g>` + box(14.5, 14.5, 3);
      return small ? `<g transform="translate(${ax - 2} ${ay - 2}) scale(0.5)">${body}</g>` : body;
    }
    default: return small
      ? [ax - 3.5, ax + 2.5, ax + 8.5].map((x, i) => box(x, ay + 5, 4.5, W, 'step' + STEP[i])).join('')
      : [5, 13.5, 22].map((x, i) => box(x, 13.5, 5, W, 'step' + STEP[i])).join('');
  }
}

function shapes(role, down) {
  const [ax, ay] = ROOTS[shape].at;
  const tip = ROOTS[shape].tip;
  switch (role) {
    case 'pointer': return [root() + box(ax, ay, 8, W, down ? '' : 'pop'), tip];
    case 'text': return [line('M11 6 H21 M16 6 V26 M11 26 H21', 'blink'), MID];
    case 'disabled': return [`<g class="fx jolt">${root(MUTED)}${ring(ax, ay, 9)}${line(`M${ax + 2} ${ay + 7} L${ax + 7} ${ay + 2}`)}</g>`, tip];
    case 'progress': return [(load === 'pour' ? '' : root()) + loader(true), tip];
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
function drawPixels(el) {
  for (const c of el.querySelectorAll('canvas[data-src]')) {
    const im = new Image();
    im.onload = () => {
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0, 12, 12);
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
    };
    im.src = `data:image/svg+xml,${c.dataset.src}`;
  }
}

// Split: three colour channels that add to white at rest.
const CHANNELS = ['rgb(255,0,0)', 'rgb(0,255,0)', 'rgb(0,0,255)'];
function split(role, down) {
  const [b, h] = shapes(role, down);
  return [null, h, CHANNELS.map((c, i) => `<div class="ch c${i}">${svg(b.replaceAll('"#fff"', `"${c}"`))}</div>`).join('')];
}

// Mark: the wordmark's colour of the moment.
const MARK = ['oklch(0.72 0.22 328)', 'oklch(0.68 0.2 300)', 'oklch(0.74 0.16 250)', 'oklch(0.82 0.13 205)', 'oklch(0.84 0.16 150)', 'oklch(0.88 0.16 110)', 'oklch(0.86 0.16 84)', 'oklch(0.74 0.2 28)'];
const mark = (role, down) => { const [b, h] = shapes(role, down); return [b.replaceAll('fill="#fff"', 'style="fill:var(--mk)"').replaceAll('stroke="#fff"', 'style="stroke:var(--mk)"'), h]; };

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
  if (!w) return [body, hot];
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
let lastStyle = localStorage.getItem('cursorlab.style') || 'offset';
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
  split: { name: 'Split', draw: split, move: splitMove, role: splitBurst },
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

// Channels part by the move, then meet again two frames after it stops.
function splitMove(dx, dy) {
  const k = v => Math.max(-5, Math.min(5, Math.round(v * 0.6)));
  const set = (ox, oy) => {
    const c = art.querySelectorAll('.ch');
    if (c.length < 3) return;
    c[0].style.transform = `translate(${ox}px,${oy}px)`;
    c[2].style.transform = `translate(${-ox}px,${-oy}px)`;
  };
  if (reduced.matches) return;
  set(k(dx), k(dy));
  clearTimeout(splitClear);
  splitClear = setTimeout(() => set(0, 0), 70);
}
function splitBurst() { if (role === 'pointer') replay(art, 'burst'); }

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
// The held press box, on the page or on the cursor.
let held = null;
function release() {
  if (!held) return;
  const h = held;
  held = null;
  if (h === cur) beat(fbox, 'up', bd, cur);
  else beat(h.firstChild, 'up', h, null, () => h.remove());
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
function beat(box, kind, body = null, flag = null, done = () => {}) {
  clearTimeout(box.t);
  const seq = BEATS[kind];
  let f = 0;
  const step = () => {
    const e = seq[f];
    box.style.setProperty('--s', `${e.split}%`);
    box.style.clipPath = `inset(${e.clip})`;
    if (body) body.style.transform = e.sx === 1 && e.sy === 1 ? '' : `scale(${e.sx}, ${e.sy})`;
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
function flashOn(kind) {
  if (reduced.matches) return;
  beat(fbox, kind, bd, cur);
}
art.addEventListener('animationend', e => {
  if (e.animationName === 'cl-wave') art.classList.remove('wave');
  if (e.animationName === 'cl-sr') art.classList.remove('burst');
});
function leave() {
  if (gone || !LOOKS[look]) return;
  gone = true;
  if (reduced.matches) { cur.hidden = true; doc.classList.add('cl-gone'); return; }
  beat(fbox, 'leave', bd, cur, () => { cur.hidden = true; doc.classList.add('cl-gone'); });
}
function arrive() {
  gone = false;
  cur.hidden = false;
  doc.classList.remove('cl-gone');
  flashOn('arrive');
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
// Morph tweens the main outline between two drawings in held frames.
// MORPHS gives the number of in-between frames.
const MORPHS = { cut: ['Cut', 0], m3: ['3 frames', 3], m5: ['5 frames', 5] };
let morph = MORPHS[localStorage.getItem('cursorlab.morph')] ? localStorage.getItem('cursorlab.morph') : 'cut';
const NP = 48;
let mFrom = null;
let mTimer = 0;
// The outline is the largest shape, sampled at NP points round its edge.
function outline(body, hx, hy) {
  if (body === null) return null;
  meter.innerHTML = body.replace(/class="[^"]*"/g, '');
  let best = null;
  let area = 0;
  for (const el of meter.querySelectorAll('path, polygon, polyline, rect, circle, ellipse')) {
    const b = el.getBBox();
    if (b.width * b.height > area) { area = b.width * b.height; best = el; }
  }
  const len = best?.getTotalLength() ?? 0;
  if (!len) return null;
  const mx = best.getCTM();
  return Array.from({ length: NP }, (_, i) => {
    const p = best.getPointAtLength(len * i / NP).matrixTransform(mx);
    return [p.x - hx, p.y - hy];
  });
}
// The new outline starts at the point that keeps the tween shortest.
function align(a, b) {
  let best = b;
  let cost = Infinity;
  for (const run of [b, [...b].reverse()]) {
    for (let s = 0; s < NP; s += 1) {
      let c = 0;
      for (let i = 0; i < NP; i += 1) {
        const q = run[(i + s) % NP];
        c += (a[i][0] - q[0]) ** 2 + (a[i][1] - q[1]) ** 2;
      }
      if (c < cost) { cost = c; best = run.map((_, i) => run[(i + s) % NP]); }
    }
  }
  return best;
}
const tween = (a, b, t) => a.map((p, i) => `${(p[0] + (b[i][0] - p[0]) * t).toFixed(1)},${(p[1] + (b[i][1] - p[1]) * t).toFixed(1)}`).join(' ');
// Each in-between frame is one plain shape on the hotspot.
function morphTo(to, show) {
  clearTimeout(mTimer);
  const from = mFrom;
  mFrom = to;
  const n = MORPHS[morph][1];
  if (!n || !from || !to || reduced.matches) { show(); return; }
  const b = align(from, to);
  let k = 1;
  const step = () => {
    if (k > n) { show(); return; }
    art.innerHTML = `<svg width="64" height="64" viewBox="-32 -32 64 64" style="position:absolute;left:-32px;top:-32px"><polygon points="${tween(from, b, k / (n + 1))}" ${solid()}/></svg>`;
    k += 1;
    mTimer = setTimeout(step, 1000 / fps);
  };
  step();
}

function paint() {
  const L = LOOKS[look];
  if (!L) return;
  cur.className = `l-${look} r-${role}${down ? ' down' : ''}`;
  for (const g of ghosts) g.className = `ghost l-${look}`;
  layer.className = cur.className;
  const k = L.html ? 'html' : `${role}|${down}|${glyph}|${shape}|${load}`;
  if (k === key) return;
  key = k;
  if (L.html) {
    art.innerHTML = L.html;
    cur.style.setProperty('--fbx', '0px');
    cur.style.setProperty('--fby', '0px');
    cur.style.setProperty('--fbs', '32px');
  } else {
    const [body, [hx, hy], extra = ''] = L.draw(role, down);
    const html = `<div style="position:absolute;left:${-hx}px;top:${-hy}px">${body === null ? '' : svg(body)}${extra}</div>`;
    morphTo(outline(body, hx, hy), () => {
      art.innerHTML = html;
      drawPixels(art);
      for (const g of ghosts) g.innerHTML = L.trail ? art.innerHTML.replace(/class="fx [^"]*"/g, '') : '';
    });
    const bb = fit(body);
    cur.style.setProperty('--fbx', `${bb.x + bb.width / 2 - hx}px`);
    cur.style.setProperty('--fby', `${bb.y + bb.height / 2 - hy}px`);
    cur.style.setProperty('--fbs', `${Math.round(Math.max(bb.width, bb.height) + 10)}px`);
    return;
  }
  for (const g of ghosts) g.innerHTML = L.trail ? art.innerHTML.replace(/class="fx [^"]*"/g, '') : '';
}

function setLook(id) {
  look = id;
  localStorage.setItem('cursorlab.look', id);
  if (!LEGACY.includes(id)) { lastStyle = id; localStorage.setItem('cursorlab.style', id); }
  const L = LOOKS[id];
  doc.classList.toggle('cl-on', !!L);
  key = '';
  mFrom = null;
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
  L.move?.(dx, dy);
  moveTrail(e.timeStamp);
});
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || !LOOKS[look]) return;
  down = true;
  paint();
  LOOKS[look].down?.();
  if (LOOKS[look].role === bracketPlace) bracketPlace();
  clickAt(x, y);
});
// ---------- the click layer ----------
const CLICKS = { flash: 'Flash', ring: 'Ring', burst: 'Burst', stamp: 'Stamp', blip: 'Blip', none: 'None' };
let click = localStorage.getItem('cursorlab.click');
if (!(click in CLICKS)) click = 'flash';
function clickAt(px, py) {
  if (click === 'none' || reduced.matches) return;
  release();
  // Off a control, a click plays the entry flash; on one, the bar's press.
  const kind = role === 'default' ? 'arrive' : 'down';
  if (click === 'flash') { flashOn(kind); if (kind === 'down') held = cur; return; }
  if (click === 'stamp') { const s = stamp(px - 14, py - 14, 28, 28, kind); if (kind === 'down') held = s; return; }
  const el = document.createElement('div');
  el.className = `ck ck-${click}`;
  el.style.transform = `translate(${px}px,${py}px)`;
  el.innerHTML = '<i></i>'.repeat(click === 'burst' ? 4 : 1);
  el.firstChild.addEventListener('animationend', () => el.remove());
  // A hidden tab runs no animation, so a timer removes it too.
  setTimeout(() => el.remove(), 1000);
  document.body.append(el);
}
function setClick(c) { click = c; localStorage.setItem('cursorlab.click', c); marks(); }
addEventListener('pointerup', () => {
  release();
  if (!down) return;
  down = false;
  if (!LOOKS[look]) return;
  paint();
  if (LOOKS[look].role === bracketPlace) bracketPlace();
});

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
  if (b.dataset.fps) setFps(+b.dataset.fps);
  if (b.dataset.gnd) setGround(b.dataset.gnd);
  if (b.dataset.click) setClick(b.dataset.click);
  if (b.dataset.morph) setMorph(b.dataset.morph);
});
// Tom's shortlist; the other options park in an Expand dropdown.
// Picks kept in the lab join the shortlist, per list.
const SHORTLIST = { look: ['offset'], shape: ['wedge', 'chevron', 'shard', 'kite', 'swallow', 'hollow'], load: ['flip'] };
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
  for (const b of document.querySelectorAll('.rail [data-gnd]')) b.setAttribute('aria-pressed', String(b.dataset.gnd === ground));
  shortlist();
  document.getElementById('note').textContent = NOTE[look] ?? '';
  // The pick reads as one line of codes, to quote back.
  const at = (keys, k) => keys.indexOf(k) + 1;
  document.getElementById('pick').innerHTML = [
    LEGACY.includes(look) ? code('LG', at(LEGACY, look)) : LOOKS[look] ? code('ST', at(SHORT, look)) : 'ST-00',
    code('SH', at(Object.keys(ROOTS), shape)),
    code('LD', at(Object.keys(LOADS), load)),
    code('CL', at(Object.keys(CLICKS), click)),
    code('MO', at(Object.keys(MORPHS), morph)),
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
if (!FPS.includes(fps)) fps = 30;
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
document.getElementById('fps').innerHTML = FPS.map(f => `<button class="w" data-fps="${f}">${f}</button>`).join('');
document.getElementById('morph').innerHTML = Object.entries(MORPHS).map(([k, [n]], i) => word('morph', k, i + 1, n)).join('');
function setMorph(s) { morph = s; localStorage.setItem('cursorlab.morph', s); marks(); }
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
setLook(saved in LOOKS || saved === 'system' ? saved : 'offset');
