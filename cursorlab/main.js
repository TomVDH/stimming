// Cursor lab: fifteen Signal Stim cursor looks, drawn by the page.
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
const wedge = (fill = W, c = '') => `<polygon class="fx ${c}" points="3,2 3,22 8.5,16.5 16.5,16.5" ${solid(fill)}/>`;
const box = (x, y, s, fill = W, c = '') => `<rect class="fx ${c}" x="${x}" y="${y}" width="${s}" height="${s}" ${solid(fill)}/>`;
const ring = (x, y, s, c = '') => `<g class="fx ${c}">${box(x, y, s)}<rect x="${x + 1.5}" y="${y + 1.5}" width="${s - 3}" height="${s - 3}" fill="${INK}"/></g>`;
const corners = (a, b) => `M${a} ${a + 4} V${a} H${a + 4} M${b - 4} ${a} H${b} V${a + 4} M${b} ${b - 4} V${b} H${b - 4} M${a + 4} ${b} H${a} V${b - 4}`;
const tips = r => `<g transform="rotate(${r} 16 16)"><polygon points="3,16 9,10.5 9,21.5" ${solid()}/><polygon points="29,16 23,10.5 23,21.5" ${solid()}/></g>`;
const svg = body => `<svg width="32" height="32" viewBox="0 0 32 32">${body}</svg>`;
const TIP = [3, 2];
const MID = [16, 16];

// Look 1, Flash: the shipped set, with an effect per role.
function flash(role, down, fill = W) {
  switch (role) {
    case 'pointer': return [wedge(fill) + (down ? box(16.5, 18, 8) : box(16.5, 18, 8, W, 'pop')), TIP];
    case 'text': return [line('M11 6 H21 M16 6 V26 M11 26 H21', 'blink'), MID];
    case 'disabled': return [`<g class="fx jolt">${wedge(MUTED)}${ring(16.5, 18, 9)}${line('M18.5 25 L23.5 20')}</g>`, TIP];
    case 'progress': return [wedge(fill) + box(13, 23, 4.5, W, 'step') + box(19, 23, 4.5, W, 'step s2') + box(25, 23, 4.5, W, 'step s3'), TIP];
    case 'wait': return [box(5, 13.5, 5, W, 'step') + box(13.5, 13.5, 5, W, 'step s2') + box(22, 13.5, 5, W, 'step s3'), MID];
    case 'help': return [wedge(fill) + `<g class="fx pop">${line('M18 18 H25 V22.5 H21.5 V25')}${box(20.5, 28, 2)}</g>`, TIP];
    case 'crosshair': return [line('M16 4 V11 M16 21 V28 M4 16 H11 M21 16 H28', down ? 'in' : '') + box(15, 15, 2), MID];
    case 'grab': return down
      ? [box(8, 8, 16, W, 'in') + `<rect x="13.5" y="13.5" width="5" height="5" fill="${INK}"/>`, MID]
      : [line(corners(7, 25), 'out') + box(14.5, 14.5, 3, fill), MID];
    case 'zoom': return [line(corners(6, 26), down ? 'in' : 'out') + line(down ? 'M12 16 H20' : 'M16 12 V20 M12 16 H20'), MID];
    case 'resize': return [line('M7 16 H25') + tips(0), MID];
    case 'move': return [line('M7 16 H25 M16 7 V25') + tips(0) + tips(90), MID];
    default: return [wedge(fill), TIP];
  }
}

// Look 4, Diamond: the way-back diamond as the base.
const dia = (r, fill = W, c = '', cx = 16, cy = 16, ry = r) => `<polygon class="fx ${c}" points="${cx},${cy - ry} ${cx + r},${cy} ${cx},${cy + ry} ${cx - r},${cy}" ${solid(fill)}/>`;
function diamond(role, down) {
  switch (role) {
    case 'pointer': return [down ? dia(9) + dia(12, W, 'flash') : dia(9, W, 'pop') + dia(3, INK), MID];
    case 'text': return [dia(3.5, W, 'blink', 16, 16, 13), MID];
    case 'disabled': return [`<g class="fx jolt">${dia(7, MUTED)}${line('M11 21 L21 11')}</g>`, MID];
    case 'progress': return [dia(7, W, 'turn'), MID];
    case 'wait': return [dia(4, W, 'step', 7) + dia(4, W, 'step s2', 16) + dia(4, W, 'step s3', 25), MID];
    case 'help': return [dia(11, W, 'pop') + `<path d="M13 12 H19 V16 H16 V18 M16 21 V22" fill="none" stroke="${INK}" stroke-width="2"/>`, MID];
    case 'crosshair': return [`<g class="fx ${down ? 'in' : ''}">${dia(down ? 6 : 10)}${dia(down ? 4 : 8, INK)}</g>` + dia(1.5), MID];
    case 'grab': return down
      ? [dia(10, W, 'in') + dia(3, INK), MID]
      : [dia(3, W, 'out', 8, 8) + dia(3, W, 'out', 24, 8) + dia(3, W, 'out', 8, 24) + dia(3, W, 'out', 24, 24) + dia(1.5), MID];
    case 'zoom': return [`<g class="fx ${down ? 'in' : 'out'}">${dia(down ? 9 : 12)}${dia(down ? 7 : 10, INK)}</g>` + line(down ? 'M12 16 H20' : 'M16 12 V20 M12 16 H20'), MID];
    case 'resize': return [line('M8 16 H24') + dia(4, W, '', 6) + dia(4, W, '', 26), MID];
    case 'move': return [dia(3.5, W, '', 16, 6) + dia(3.5, W, '', 26) + dia(3.5, W, '', 16, 26) + dia(3.5, W, '', 6) + dia(1.5), MID];
    default: return [dia(6), MID];
  }
}

// Look 5, Slab: words for each role, as the bar speaks.
const WORDS = { pointer: ['Press', 'Go'], text: ['Type'], disabled: ['Off'], progress: ['Loading'], wait: ['Wait'], grab: ['Drag', 'Hold'], crosshair: ['Aim', 'Paint'], help: ['Help'], zoom: ['Zoom in', 'Zoom out'], resize: ['Size'], move: ['Move'] };
function slab(role, down) {
  const [body, hot] = flash(role, down);
  const w = WORDS[role];
  if (!w) return [body, hot];
  const word = (down && w[1]) || w[0];
  const letters = [...word].map((ch, i) => `<span style="animation-delay:${(i * 33.333).toFixed(0)}ms">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  return [body, hot, `<div class="tag" style="left:${hot[0] + 15}px;top:${hot[1] + 17}px">${letters}</div>`];
}

// Look 3, Ink: the toy's ink in the fill, and a trail in held frames.
const ink = (role, down) => flash(role, down, PINK);

// Look 8, Pixel: one-bit sprites, 3 px a cell, the dark edge found by neighbours.
const PX = 3;
const ARROW = ['W', 'WW', 'WWW', 'WWWW', 'WWWWW', 'WWWWWW', 'WWWWWWW', 'WWW', 'WW', 'W'];
const BOX3 = ['WWW', 'WWW', 'WWW'];
const BOX4 = ['WWWW', 'W..W', 'W..W', 'WWWW'];
const IBEAM = ['WWWWW', '..W..', '..W..', '..W..', '..W..', '..W..', '..W..', '..W..', 'WWWWW'];
const CROSS = ['W.....W', '.W...W.', '..W.W..', '...W...', '..W.W..', '.W...W.', 'W.....W'];
const GLASS_A = ['WWWWWWW', '.WWWWW.', '..WWW..', '...W...', '..W.W..', '.W...W.', 'WWWWWWW'];
const GLASS_B = ['WWWWWWW', '.W...W.', '..W.W..', '...W...', '..WWW..', '.WWWWW.', 'WWWWWWW'];
const CORNERS_OUT = ['WW.....WW', 'W.......W', '.........', '.........', '....W....', '.........', '.........', 'W.......W', 'WW.....WW'];
const CORNERS_IN = ['.........', '.WW...WW.', '.W.....W.', '.........', '....W....', '.........', '.W.....W.', '.WW...WW.', '.........'];
const BLOCK = ['WWWWWWW', 'WWWWWWW', 'WW...WW', 'WW...WW', 'WW...WW', 'WWWWWWW', 'WWWWWWW'];
const PLUS = ['....W....', '....W....', '.........', '.........', 'WW..W..WW', '.........', '.........', '....W....', '....W....'];
const ASK = ['.WWWW.', 'WW..WW', '....WW', '...WW.', '..WW..', '..WW..', '......', '..WW..'];
const ZOOM_IN = ['WW.....WW', 'W.......W', '....W....', '....W....', '..WWWWW..', '....W....', '....W....', 'W.......W', 'WW.....WW'];
const ZOOM_OUT = ['WW.....WW', 'W.......W', '.........', '.........', '..WWWWW..', '.........', '.........', 'W.......W', 'WW.....WW'];
const SIZE = ['..W.....W..', '.WW.....WW.', 'WWWWWWWWWWW', '.WW.....WW.', '..W.....W..'];
const MOVE = ['....W....', '...WWW...', '....W....', '.W..W..W.', 'WWWWWWWWW', '.W..W..W.', '....W....', '...WWW...', '....W....'];
const merge = (a, b, dx, dy) => {
  const h = Math.max(a.length, b.length + dy);
  return Array.from({ length: h }, (_, y) => {
    const row = [...(a[y] || '').padEnd(Math.max((a[y] || '').length, (b[y - dy] || '').length + dx), '.')];
    [...(b[y - dy] || '')].forEach((c, x) => { if (c === 'W') row[x + dx] = 'W'; });
    return row.join('');
  });
};
function bitmap(rows, color = W) {
  const h = rows.length;
  const w = Math.max(...rows.map(r => r.length));
  const on = (x, y) => rows[y]?.[x] === 'W';
  let lit = '';
  let edge = '';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const cell = `M${(x + 1) * PX} ${(y + 1) * PX}h${PX}v${PX}h-${PX}z`;
    if (on(x, y)) lit += cell;
    else if ([-1, 0, 1].some(dy => [-1, 0, 1].some(dx => on(x + dx, y + dy)))) edge += cell;
  }
  return { body: `<path d="${edge}" fill="${INK}"/><path d="${lit}" fill="${color}"/>`, w: (w + 2) * PX, h: (h + 2) * PX };
}
// Frames swap in held steps; a finite run ends on the first frame.
function sprite(frames, { tip = false, dur = 0.5, runs = 3, color = W } = {}) {
  const bms = frames.map(f => bitmap(f, color));
  const n = bms.length;
  const body = bms.map((b, i) => n < 2 ? `<g>${b.body}</g>`
    : `<g class="pf" style="animation:cl-pf${n} ${dur}s steps(1, end) ${runs} ${(-((n - i) % n) / n * dur).toFixed(3)}s">${b.body}</g>`).join('');
  const hot = tip ? [PX, PX] : [Math.round(bms[0].w / 2), Math.round(bms[0].h / 2)];
  return [body, hot];
}
function pixel(role, down) {
  switch (role) {
    case 'pointer': return sprite(down ? [merge(ARROW, BOX4, 7, 8)] : [merge(ARROW, BOX3, 8, 9), merge(ARROW, BOX4, 7, 8)], { tip: true });
    case 'text': return sprite([IBEAM, ['.']], { dur: 1.06, runs: 6 });
    case 'disabled': return sprite([CROSS], { color: MUTED });
    case 'progress': return sprite([merge(ARROW, ['W'], 4, 11), merge(ARROW, ['W.W'], 4, 11), merge(ARROW, ['W.W.W'], 4, 11)], { tip: true, dur: 0.6, runs: 'infinite' });
    case 'wait': return sprite([GLASS_A, GLASS_B], { dur: 0.8, runs: 'infinite' });
    case 'grab': return sprite(down ? [BLOCK] : [CORNERS_OUT, CORNERS_IN]);
    case 'crosshair': return sprite([PLUS]);
    case 'help': return sprite([merge(ARROW, ASK, 7, 6)], { tip: true });
    case 'zoom': return sprite([down ? ZOOM_OUT : ZOOM_IN]);
    case 'resize': return sprite([SIZE]);
    case 'move': return sprite([MOVE]);
    default: return sprite([ARROW], { tip: true });
  }
}

// Look 11, Split: the Flash set in three channels that add to white.
const CHANNELS = ['rgb(255,0,0)', 'rgb(0,255,0)', 'rgb(0,0,255)'];
function split(role, down) {
  const [body, hot, extra = ''] = flash(role, down);
  const chans = CHANNELS.map((c, i) => `<div class="ch c${i}">${svg(body.replaceAll('"#fff"', `"${c}"`))}</div>`).join('');
  return [null, hot, chans + extra];
}

// Look 12, Mark: the Flash set in the wordmark's colour of the moment.
const MARK = ['oklch(0.72 0.22 328)', 'oklch(0.68 0.2 300)', 'oklch(0.74 0.16 250)', 'oklch(0.82 0.13 205)', 'oklch(0.84 0.16 150)', 'oklch(0.88 0.16 110)', 'oklch(0.86 0.16 84)', 'oklch(0.74 0.2 28)'];
function mark(role, down) {
  const [body, hot] = flash(role, down);
  return [body.replaceAll('fill="#fff"', 'style="fill:var(--mk)"').replaceAll('stroke="#fff"', 'style="stroke:var(--mk)"'), hot];
}

// Look 15, Glyph: the page's way-back glyph; a hover lands it in the flash box.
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
const root = document.documentElement;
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

let look = 1;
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
const LOOKS = [
  null,
  { name: 'Flash', draw: flash },
  { name: 'Box', html: '<div class="bx"></div>' },
  { name: 'Ink', draw: ink, trail: true },
  { name: 'Diamond', draw: diamond },
  { name: 'Slab', draw: slab },
  { name: 'Bracket', html: '<div class="dot"></div>', mount: bracketMount, role: bracketPlace, move: bracketPlace },
  { name: 'Lens', html: '<div class="ln"></div>' },
  { name: 'Pixel', draw: pixel },
  { name: 'Grid', html: '<div class="gx"></div>', mount: gridMount, move: gridMove, role: gridMove },
  { name: 'Orbit', html: '<div class="orb"><i class="os"></i><i class="os"></i><i class="os"></i><i class="os"></i></div><div class="oc"></div>', move: orbitMove },
  { name: 'Split', draw: split, move: splitMove, role: splitBurst },
  { name: 'Mark', draw: mark, move: markMove, role: markWave, down: markWave },
  { name: 'Hairline', draw: flash },
  { name: 'Stamp', html: '<div class="sp"></div>', role: stampFrame, down: stampPress },
  { name: 'Glyph', draw: glyphLook, role: glyphNext },
];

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
  if (cur.dataset.f === 'leave') { cur.hidden = true; root.classList.add('cl-gone'); }
  delete cur.dataset.f;
});
art.addEventListener('animationend', e => {
  if (e.animationName === 'cl-wave') art.classList.remove('wave');
  if (e.animationName === 'cl-sr') art.classList.remove('burst');
});
function leave() {
  if (gone || look === 0) return;
  gone = true;
  if (reduced.matches) { cur.hidden = true; root.classList.add('cl-gone'); return; }
  flashOn('leave');
}
function arrive() {
  gone = false;
  cur.hidden = false;
  root.classList.remove('cl-gone');
  flashOn('arrive');
}

// ---------- paint ----------
function paint() {
  const L = LOOKS[look];
  if (!L) return;
  cur.className = `l${look} r-${role}${down ? ' down' : ''}`;
  for (const g of ghosts) g.className = `ghost l${look}`;
  layer.className = cur.className;
  const k = L.html ? 'html' : `${role}|${down}|${glyph}`;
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
  }
  for (const g of ghosts) g.innerHTML = L.trail ? art.innerHTML.replace(/class="fx [^"]*"/g, '') : '';
}

function setLook(n) {
  look = n;
  localStorage.setItem('cursorlab.look', String(n));
  root.classList.toggle('cl-on', n > 0);
  for (const b of nav.querySelectorAll('[data-it]')) b.setAttribute('aria-pressed', String(+b.dataset.it === n));
  key = '';
  dist = 0;
  cur.style.removeProperty('--a');
  cur.style.setProperty('--mk', MARK[0]);
  layer.innerHTML = '';
  for (const g of ghosts) g.hidden = true;
  if (n === 0) { cur.hidden = true; return; }
  LOOKS[n].mount?.();
  paint();
  if (x >= 0) { LOOKS[n].move?.(0, 0); arrive(); }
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
  if (look === 0) return;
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
  if (e.pointerType !== 'mouse' || look === 0) return;
  down = true;
  paint();
  LOOKS[look].down?.();
  if (LOOKS[look].role === bracketPlace) bracketPlace();
  flashOn('press');
});
addEventListener('pointerup', () => {
  if (!down) return;
  down = false;
  if (look === 0) return;
  paint();
  if (LOOKS[look].role === bracketPlace) bracketPlace();
});
document.documentElement.addEventListener('mouseleave', () => { clearTimeout(idle); leave(); });

// ---------- the picker ----------
const nav = document.querySelector('nav');
nav.innerHTML = LOOKS.map((L, i) => L ? `<button class="w slab" data-it="${i}"><b>${i}</b>${L.name}</button>` : '').join('')
  + '<span class="sep">/</span><button class="w slab" data-it="0"><b>0</b>System</button>';
for (const b of nav.querySelectorAll('[data-it]')) b.addEventListener('click', () => setLook(+b.dataset.it));
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;
  if (/^[0-9]$/.test(e.key)) setLook(+e.key);
  else if (e.key === 'ArrowRight') setLook(look % 15 + 1);
  else if (e.key === 'ArrowLeft') setLook((look + 13) % 15 + 1);
});
for (const a of document.querySelectorAll('a[href="#"]')) a.addEventListener('click', e => e.preventDefault());

// ---------- the zones that act ----------
const chip = document.querySelector('.chip');
chip.addEventListener('pointerdown', e => {
  dragging = true;
  chip.classList.add('held');
  chip.setPointerCapture(e.pointerId);
  const z = chip.parentElement.getBoundingClientRect();
  const move = ev => {
    chip.style.left = `${Math.max(0, Math.min(z.width, ev.clientX - z.left))}px`;
    chip.style.top = `${Math.max(0, Math.min(z.height, ev.clientY - z.top))}px`;
    if (look === 6) bracketPlace();
  };
  const up = () => {
    dragging = false;
    chip.classList.remove('held');
    chip.removeEventListener('pointermove', move);
    chip.removeEventListener('pointerup', up);
  };
  chip.addEventListener('pointermove', move);
  chip.addEventListener('pointerup', up);
});

const cv = document.querySelector('canvas.paint');
const cx = cv.getContext('2d');
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect();
  cv.width = r.width * devicePixelRatio;
  cv.height = r.height * devicePixelRatio;
  cx.scale(devicePixelRatio, devicePixelRatio);
  cx.fillStyle = PINK;
  cv.setPointerCapture(e.pointerId);
  const dot = ev => cx.fillRect(Math.round(ev.clientX - r.left) - 3, Math.round(ev.clientY - r.top) - 3, 6, 6);
  dot(e);
  const up = () => { cv.removeEventListener('pointermove', dot); cv.removeEventListener('pointerup', up); };
  cv.addEventListener('pointermove', dot);
  cv.addEventListener('pointerup', up);
});

const rs = document.querySelector('.rs');
document.querySelector('.rs .h').addEventListener('pointerdown', e => {
  const h = e.currentTarget;
  h.setPointerCapture(e.pointerId);
  dragging = true;
  const left = rs.getBoundingClientRect().left;
  const move = ev => { rs.style.width = `${Math.max(40, ev.clientX - left)}px`; if (look === 6) bracketPlace(); };
  const up = () => { dragging = false; h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); };
  h.addEventListener('pointermove', move);
  h.addEventListener('pointerup', up);
});

const saved = +(localStorage.getItem('cursorlab.look') ?? 1);
setLook(saved >= 0 && saved <= 15 ? saved : 1);
