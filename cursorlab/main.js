// Cursor lab: one Signal Stim cursor set, and styles that shade it.
// A CSS cursor image never animates, so the page draws the cursor.
// The cursor moves only on pointer events; idle, no frame work runs.

import { GLYPHS, PICK } from '../shared/glyphs.js';

const INK = 'rgb(7,6,12)';
const W = '#fff';
const MUTED = 'rgb(150,146,166)';
const PINK = 'oklch(0.84 0.17 340)';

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
  claw: { name: 'Claw', polys: ['2,2 9,3 15,6.5 19,11.5 21,18 20.5,22 17,21 16.5,16 13.5,11.5 8.5,7.5'], tip: [2, 2], at: [6, 14] },
};
const LOADS = { blocks: 'Blocks', ping: 'Ping', tracer: 'Tracer', flip: 'Flip', pour: 'Pour' };
let shape = localStorage.getItem('cursorlab.shape');
if (!(shape in ROOTS)) shape = 'wedge';
let load = localStorage.getItem('cursorlab.load');
if (!(load in LOADS)) load = 'blocks';
const root = (fill = W, c = '') => ROOTS[shape].polys.map(p => `<polygon class="fx ${c}" points="${p}" ${solid(fill)}/>`).join('');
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
    const run = frames.length > 1 ? ` pf" style="animation:cl-pf3 0.6s steps(1, end) infinite ${(-((3 - i) % 3) / 3 * 0.6).toFixed(2)}s` : '';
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

// ---------- set aside: looks with their own shapes ----------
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
cur.innerHTML = '<div class="fb"></div><div class="art"></div>';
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
  bracket: { name: 'Bracket', html: '<div class="dot"></div>', mount: bracketMount, role: bracketPlace, move: bracketPlace },
  lens: { name: 'Lens', html: '<div class="ln"></div>' },
  grid: { name: 'Grid', html: '<div class="gx"></div>', mount: gridMount, move: gridMove, role: gridMove },
  orbit: { name: 'Orbit', html: '<div class="orb"><i class="os"></i><i class="os"></i><i class="os"></i><i class="os"></i></div><div class="oc"></div>', move: orbitMove },
  glyph: { name: 'Glyph', draw: glyphLook, role: glyphNext },
};
const SHORT = ['flash', 'ink', 'diamond', 'pixel', 'split', 'mark', 'hairline', 'stamp'];
const ASIDE = ['box', 'slab', 'bracket', 'lens', 'grid', 'orbit', 'glyph'];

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

function stamp(l, t, w, h, cls) {
  if (reduced.matches) return;
  const s = document.createElement('div');
  s.className = `stmp ${cls}`;
  Object.assign(s.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
  s.addEventListener('animationend', () => s.remove());
  document.body.append(s);
}
// A new control under the cursor gets the bar's hover flash, inverted.
function stampFrame() {
  if (!target || target.classList.contains('z') || role === 'default') return;
  const r = target.getBoundingClientRect();
  stamp(r.left, r.top, r.width, r.height, role === 'disabled' ? 'frame off' : 'frame');
}
function stampPress() {
  if (!down) return;
  const s = role === 'grab' ? 22 : 30;
  stamp(x - s / 2, y - s / 2, s, s, role === 'disabled' ? 'off' : '');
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
function flashOn(kind) {
  if (reduced.matches) { delete cur.dataset.f; return; }
  delete cur.dataset.f;
  void cur.offsetWidth;
  cur.dataset.f = kind;
}
cur.querySelector('.fb').addEventListener('animationend', () => {
  if (cur.dataset.f === 'leave') { cur.hidden = true; doc.classList.add('cl-gone'); }
  delete cur.dataset.f;
});
art.addEventListener('animationend', e => {
  if (e.animationName === 'cl-wave') art.classList.remove('wave');
  if (e.animationName === 'cl-sr') art.classList.remove('burst');
});
function leave() {
  if (gone || !LOOKS[look]) return;
  gone = true;
  if (reduced.matches) { cur.hidden = true; doc.classList.add('cl-gone'); return; }
  flashOn('leave');
}
function arrive() {
  gone = false;
  cur.hidden = false;
  doc.classList.remove('cl-gone');
  flashOn('arrive');
}

// ---------- paint ----------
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
    art.innerHTML = `<div style="position:absolute;left:${-hx}px;top:${-hy}px">${body === null ? '' : svg(body)}${extra}</div>`;
    cur.style.setProperty('--fbx', `${16 - hx}px`);
    cur.style.setProperty('--fby', `${16 - hy}px`);
    cur.style.setProperty('--fbs', '34px');
    drawPixels(art);
  }
  for (const g of ghosts) g.innerHTML = L.trail ? art.innerHTML.replace(/class="fx [^"]*"/g, '') : '';
}

function setLook(id) {
  look = id;
  localStorage.setItem('cursorlab.look', id);
  const L = LOOKS[id];
  doc.classList.toggle('cl-on', !!L);
  key = '';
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

// The trail keeps one point per 33 ms frame, three frames deep.
function moveTrail(now) {
  if (!LOOKS[look]?.trail || reduced.matches) return;
  if (now - trailAt >= 33) {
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
      if (r === 'pointer' && was !== 'pointer') flashOn('hover');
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
  flashOn('press');
});
addEventListener('pointerup', () => {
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
const aside = document.getElementById('aside');
const tog = document.getElementById('tog');
const word = (id, label, n = '') => `<button class="w slab" data-look="${id}">${n !== '' ? `<b>${n}</b>` : ''}${label}</button>`;
short.innerHTML = SHORT.map((id, i) => word(id, LOOKS[id].name, i + 1)).join('') + word('system', 'System', 0);
aside.insertAdjacentHTML('beforeend', ASIDE.map(id => word(id, LOOKS[id].name)).join(''));
// A tile shows its glyph; the name is its label.
const tile = (attr, k, name, body) => `<button class="t" data-${attr}="${k}" title="${name}" aria-label="${name}">${body}</button>`;
tog.innerHTML = Object.entries(ROOTS).map(([k, r]) => tile('shape', k, r.name,
  `<svg viewBox="0 0 24 24" width="36" height="36">${r.polys.map(p => `<polygon points="${p}" ${solid()}/>`).join('')}</svg>`)).join('');
const lod = document.getElementById('lod');
for (const k of Object.keys(LOADS)) {
  const was = load;
  load = k;
  lod.insertAdjacentHTML('beforeend', tile('load', k, LOADS[k], svg(loader(false))));
  load = was;
}
document.getElementById('gnd').innerHTML = GROUNDS.map(([n, g]) => `<button class="w slab" data-gnd="${g}">${n}</button>`).join('');
document.querySelector('.rail').addEventListener('click', e => {
  const b = e.target instanceof Element ? e.target.closest('button') : null;
  if (!b) return;
  if (b.dataset.look) setLook(b.dataset.look);
  if (b.dataset.shape) setShape(b.dataset.shape);
  if (b.dataset.load) setLoad(b.dataset.load);
  if (b.dataset.fps) setFps(+b.dataset.fps);
  if (b.dataset.gnd) setGround(b.dataset.gnd);
});
function marks() {
  for (const b of document.querySelectorAll('.rail [data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === look));
  for (const b of document.querySelectorAll('.rail [data-shape]')) b.setAttribute('aria-pressed', String(b.dataset.shape === shape));
  for (const b of document.querySelectorAll('.rail [data-load]')) b.setAttribute('aria-pressed', String(b.dataset.load === load));
  for (const b of document.querySelectorAll('.rail [data-gnd]')) b.setAttribute('aria-pressed', String(b.dataset.gnd === ground));
  previews();
}
// The next key in a set; Shift steps back.
function next(set, now, back) {
  const k = Object.keys(set);
  return k[(k.indexOf(now) + (back ? k.length - 1 : 1)) % k.length];
}
// Frame rate for every stepped cursor motion; durations stay the same.
const FPS = [8, 12, 15, 24, 30, 60];
const DURS = [67, 100, 133, 200, 470, 800, 1400];
let fps = +localStorage.getItem('cursorlab.fps');
if (!FPS.includes(fps)) fps = 30;
function setFps(f) {
  fps = f;
  localStorage.setItem('cursorlab.fps', String(f));
  for (const ms of DURS) doc.style.setProperty(`--n${ms}`, String(Math.max(2, Math.round(ms / 1000 * f))));
  for (const b of document.querySelectorAll('.rail [data-fps]')) b.setAttribute('aria-pressed', String(+b.dataset.fps === fps));
}
document.getElementById('fps').innerHTML = FPS.map(f => `<button class="w slab" data-fps="${f}">${f}</button>`).join('');
function setShape(s) { shape = s; localStorage.setItem('cursorlab.shape', s); key = ''; marks(); paint(); }
function setLoad(s) { load = s; localStorage.setItem('cursorlab.load', s); key = ''; marks(); paint(); }
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;
  const i = SHORT.indexOf(look);
  if (/^[1-8]$/.test(e.key)) setLook(SHORT[+e.key - 1]);
  else if (e.key === '0') setLook('system');
  else if (e.key === 'ArrowRight') setLook(SHORT[(i + 1) % SHORT.length]);
  else if (e.key === 'ArrowLeft') setLook(SHORT[(i + SHORT.length - 1) % SHORT.length]);
  else if (e.key === 'c' || e.key === 'C') setShape(next(ROOTS, shape, e.shiftKey));
  else if (e.key === 'l' || e.key === 'L') setLoad(next(LOADS, load, e.shiftKey));
  else if (e.key === 'g' || e.key === 'G') setGround(GROUNDS[(GROUNDS.findIndex(g => g[1] === ground) + 1) % GROUNDS.length][1]);
  else if (e.key === 'f' || e.key === 'F') setFps(FPS[(FPS.indexOf(fps) + (e.shiftKey ? FPS.length - 1 : 1)) % FPS.length]);
});

// ---------- the field: twelve roles on one ground ----------
const ROLES = [
  ['Rest', 'default', ''],
  ['Hover', 'pointer', '<button class="btn slab" data-cur="pointer">Press</button>'],
  ['Text', 'text', '<input class="f" data-cur="text" placeholder="Type">'],
  ['Off', 'disabled', '<button class="btn slab" data-cur="pointer" aria-disabled="true">Off</button>'],
  ['Loading', 'progress', '<div class="busy"><i></i><i></i><i></i></div>'],
  ['Wait', 'wait', '<div class="busy"><i></i><i></i><i></i></div>'],
  ['Drag', 'grab', '<div class="chip slab" data-cur="grab">Drag</div>'],
  ['Aim', 'crosshair', '<canvas class="paint"></canvas>'],
  ['Help', 'help', '<div class="help" data-cur="help">?</div>'],
  ['Zoom', 'zoom', '<div class="zoom" data-cur="zoom"></div>'],
  ['Size', 'resize', '<div class="rs"><div class="h" data-cur="resize"></div></div>'],
  ['Move', 'move', '<div class="mv" data-cur="move"></div>'],
];
const ZONE = new Set(['progress', 'wait', 'crosshair']);
const field = document.getElementById('field');
field.innerHTML = ROLES.map(([n, r, inner]) =>
  `<section class="z"${ZONE.has(r) ? ` data-cur="${r}"` : ''}><span class="lbl">${n}</span>${inner}</section>`).join('');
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

setFps(fps);
setGround(ground);
const saved = localStorage.getItem('cursorlab.look');
for (const pv of document.querySelectorAll('.pv')) pv.style.setProperty('--mk', MARK[0]);
setLook(saved in LOOKS || saved === 'system' ? saved : 'flash');
