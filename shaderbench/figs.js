// The Shader bench's control figures: small technical diagrams beside a card's knobs.
// Each one computes from the module's own functions and tables, so it shows what the shader gets.
// A figure is { name, tip, h?, hide?(v), draw(v) }; draw gives the SVG's inside and a reading.
// A figure may have paint(pen, v, live) for a canvas under its SVG; live is what the card last read.
// A figure with handles also has grab(v, x, y), drag(held, x, y) and home(x, y, v), in the drawing's units.
import { FINISH, filmIdle, filmMedium } from '../shared/film.js';
import { lensIdle, lensLook } from '../shared/lens-fx.js';
import { LENSES, coatBack, ghostChannel, lensPlace, lensShot, lensSpikes, lensWarp } from '../shared/lens.js';
import { CURVE_N, CURVE_TOP, GAUGES, SENSORS, STOCKS, bodyShot, density, readNoise, toneCurve } from '../shared/stock.js';
import { LENS_ART } from './lensart.js';

/** @typedef {Record<string, any>} Values */
/** @typedef {{ name: string, tip: string, h?: number, hide?: (v: Values) => boolean, draw: (v: Values, live?: any) => [string, string], paint?: (pen: CanvasRenderingContext2D, v: Values, live: any) => void, parts?: boolean, grab?: (v: Values, x: number, y: number) => any, drag?: (held: any, x: number, y: number) => Values, home?: (x: number, y: number, v: Values) => Values | null }} Fig */

/** The drawing's size: the panel's full width, and a plot's height. */
export const FIG_W = 352, FIG_H = 78;
const BOX = { l: 32, r: 336, t: 7, b: 60 }, ASP = 16 / 9;
export const n1 = x => (+x).toFixed(1), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const path = (ps, cls, more = '') => `<path class="${cls}" d="M${ps.map(p => `${n1(p[0])} ${n1(p[1])}`).join('L')}" ${more}/>`;
export const text = (x, y, s, at = 'middle', cls = '') => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${at}"${cls && ` class="${cls}"`}>${s}</text>`;
export const dot = (x, y, r = 3.5) => `<circle class="now" cx="${n1(x)}" cy="${n1(y)}" r="${r}"/>`;
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const sign = (x, d = 1) => `${x < -0.5 / 10 ** d ? '\u2212' : x > 0.5 / 10 ** d ? '+' : ''}${Math.abs(x).toFixed(d)}`;

/** A plot's frame and scales. Ticks are [value, label]; the first and last keep inside the box. */
export function plot(x0, x1, y0, y1, xs, ys, { l, r, t, b } = BOX) {
  const X = x => l + (x - x0) / (x1 - x0) * (r - l), Y = y => b - (clamp(y, y0, y1) - y0) / (y1 - y0) * (b - t);
  const grid = ys.map(([y, s]) => `<path class="grid" d="M${l} ${n1(Y(y))}H${r}"/>${text(l - 5, Y(y) + 4, s, 'end')}`).join('')
    + xs.map(([x, s]) => text(X(x), b + 14, s, x === x0 ? 'start' : x === x1 ? 'end' : 'middle')).join('');
  return { X, Y, grid, line: (f, cls, n = 96) => path(many(n + 1, i => { const x = x0 + (x1 - x0) * i / n; return [X(x), Y(f(x))]; }), cls) };
}
/** Letters at the right end of their lines, at least ten units apart. */
export function ends(list) {
  const e = list.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < e.length; i++) e[i][0] = Math.max(e[i][0], e[i - 1][0] + 10);
  const over = Math.max(0, e.at(-1)[0] - BOX.b);
  return e.map(([y, s]) => text(BOX.r + 4, y - over + 4, s, 'start')).join('');
}
/** Three channels: one line where they agree, else three with their letters at the end. */
function channels(p, f, x1) {
  const apart = Math.max(...many(17, i => { const x = x1 * 0.2 + i / 16 * x1 * 0.8, v = [0, 1, 2].map(c => p.Y(f(x, c))); return Math.max(...v) - Math.min(...v); }));
  if (apart < 0.8) return p.line(x => f(x, 1), 'line');
  return [0, 1, 2].map(c => p.line(x => f(x, c), `line c${c}`)).join('') + ends([0, 1, 2].map(c => [p.Y(f(x1, c)), 'RGB'[c]]));
}
/** toneCurve()'s table at a display level: row 0 is the tone, row 1 the grain. */
const look = (px, level, c, row) => {
  const at = clamp(level / CURVE_TOP, 0, 1) * (CURVE_N - 1), i = Math.min(CURVE_N - 2, Math.floor(at)), a = px[(row * CURVE_N + i) * 4 + c], b = px[(row * CURVE_N + i + 1) * 4 + c];
  return a + (b - a) * (at - i);
};
const shot = v => lensShot(lensLook(v), ASP);
/** The aperture's outline, as lensTaps() rounds it. */
const iris = (n, round, r, cx, cy, turn = 0) => many(72, i => {
  const a = i / 72 * 2 * Math.PI, step = 2 * Math.PI / n, t = a % step, flat = Math.cos(step / 2) / Math.cos(t - step / 2), k = r * (flat + (1 - flat) * round);
  return [cx + Math.cos(a + turn) * k, cy - Math.sin(a + turn) * k];
});
const poly = (ps, cls, more = '') => `<polygon class="${cls}" points="${ps.map(p => p.map(n1).join()).join(' ')}" ${more}/>`;
const bladesOf = v => (Math.round(v.blades) >= 3 ? Math.round(v.blades) : LENSES[v.lens - 1]?.blades ?? 6);
/** Frames side by side on one scale, each over its name; the picked one is lit. */
function frames(list, at) {
  const base = 64, k = Math.min(300 / list.reduce((n, f) => n + f[0], 0), 58 / Math.max(...list.map(f => f[1])));
  const room = Math.min(64, (FIG_W - 8 - list.reduce((n, f) => n + Math.max(30, f[0] * k), 0)) / list.length);
  let x = (FIG_W - list.reduce((n, f) => n + Math.max(30, f[0] * k) + room, 0)) / 2;
  return list.map(([w, h, name], i) => {
    const own = Math.max(30, w * k) + room, c = x + own / 2;
    x += own;
    return `<rect class="${i === at ? 'pick' : 'thin'}" x="${n1(c - w * k / 2)}" y="${n1(base - h * k)}" width="${n1(w * k)}" height="${n1(h * k)}"/>${text(c, base + 14, name, 'middle', i === at ? 'on' : '')}`;
  }).join('');
}

const section = {
  name: 'Optical section', h: 100, tip: 'The elements to scale, from the patent, with a traced beam from infinity to the image plane at the right. The two ticks mark the aperture stop.',
  hide: v => !LENSES[v.lens - 1],
  draw: v => {
    const l = LENSES[v.lens - 1], a = LENS_ART[l.key];
    return [`<path class="axis" d="M4 50H348"/><path class="ray" d="${a.rays}"/>${a.glass.map(d => `<path class="glass" d="${d}"/>`).join('')}<path class="line" d="${a.image}"/><path class="now-line" d="${a.stop}"/>`, `f/${l.fno}, ${a.glass.length} elements`];
  },
};
const distortion = {
  name: 'Distortion', h: 84, tip: 'Left: a straight grid as the lens images it. Right: distortion against image height, in per cent. Negative is barrel, positive is pincushion.',
  hide: v => !v.lens && !v.bend,
  draw: v => {
    const s = shot(v), hx = ASP / Math.hypot(ASP, 1), hy = 1 / Math.hypot(ASP, 1), K = 64 / hx, cx = 72, cy = 42;
    // The warp runs from picture to scene; the drawing needs its inverse.
    const at = (x, y) => { const [a, b] = lensPlace(s, [x / hx / 2 + 0.5, y / hy / 2 + 0.5], ASP); return [cx + (a - 0.5) * 2 * hx * K, cy - (b - 0.5) * 2 * hy * K]; };
    const lines = many(9, i => many(17, j => at((i / 4 - 1) * hx, (j / 8 - 1) * hy))).concat(many(7, i => many(25, j => at((j / 12 - 1) * hx, (i / 3 - 1) * hy))));
    const g = r => lensWarp(s, 0, r)[1] / r, g0 = g(0.001), f = r => (g0 / g(Math.max(0.001, r)) - 1) * 100;
    const most = Math.max(...many(21, i => Math.abs(f(i / 20)))), top = [1, 2, 5, 10, 20, 50].find(x => x >= most) ?? 100;
    const p = plot(0, 1, -top, top, [[0, 'centre'], [1, 'corner']], [[-top, `\u2212${top}`], [0, '0'], [top, `+${top}`]], { l: 182, r: 336, t: 10, b: 64 });
    const box = `x="${cx - 64}" y="${n1(cy - hy * K)}" width="128" height="${n1(2 * hy * K)}"`;
    return [`<clipPath id="fgD"><rect ${box}/></clipPath><rect class="thin" ${box}/><g clip-path="url(#fgD)">${lines.map(q => path(q, 'line slim')).join('')}</g>${p.grid}${p.line(f, 'line')}`, `${sign(f(1))} % at corner`];
  },
};
const FIELD = [0, 0.25, 0.5, 0.75, 1];
const aperture = {
  name: 'Exit pupil', tip: 'The aperture as the image sees it, from the centre of the frame to the corner, where the lens rims cut it. The thin circle is full aperture.',
  hide: v => lensIdle('blades', v) && !v.lens,
  draw: v => {
    const l = LENSES[v.lens - 1], s = 2 ** (-v.stop / 2), r = l?.rims ?? [0, 2, 0, 2], K = 27, cy = 31;
    return [FIELD.map((f, i) => {
      const cx = 38 + i * 69;
      return `<clipPath id="fgA${i}"><circle cx="${cx}" cy="${n1(cy + r[0] * K * f)}" r="${n1(r[1] * K)}"/></clipPath><clipPath id="fgB${i}"><circle cx="${cx}" cy="${n1(cy - r[2] * K * f)}" r="${n1(r[3] * K)}"/></clipPath>`
        + `<circle class="thin" cx="${cx}" cy="${cy}" r="${K}"/><g clip-path="url(#fgA${i})"><g clip-path="url(#fgB${i})">${poly(iris(bladesOf(v), v.stop < 0.5 ? 1 : 0.15, s * K, cx, cy, Math.PI / 2), 'pick')}</g></g>`
        + text(cx, 74, i === 0 ? 'centre' : i === 4 ? 'corner' : `${f * 100} %`);
    }).join(''), `${l ? `f/${n1(l.fno / s)}, ` : ''}${bladesOf(v)} blades`];
  },
};
const falloff = {
  name: 'Relative illumination', tip: 'Illuminance from the centre of the frame to the corner, in per cent. The reading is the corner, in stops.',
  hide: v => !v.lens && !v.vig,
  draw: v => {
    const s = shot(v), f = r => 1 + r * r * (s.vig[0] + r * r * s.vig[1]), p = plot(0, 1, 0, 1, [[0, 'centre'], [1, 'corner']], [[0, '0'], [0.5, '50'], [1, '100']]);
    return [p.grid + p.line(f, 'line'), `${sign(Math.log2(Math.max(0.01, f(1))))} stops`];
  },
};
const lateral = {
  name: 'Lateral colour', tip: 'Displacement of red and blue from green, from the centre to the side, in pixels of a 1920 px wide frame.',
  hide: v => !v.lens && !v.split,
  draw: v => {
    const s = shot(v), k = FINISH.split * v.split, a = -960 * (k - s.ca[0]), b = 960 * (1.4 * k + s.ca[1]), top = [1, 2, 5, 10, 20, 50].find(x => x >= Math.max(Math.abs(a), Math.abs(b))) ?? 100;
    const p = plot(0, 1, -top, top, [[0, 'centre'], [1, 'side']], [[-top, `\u2212${top}`], [0, '0'], [top, `+${top}`]]);
    return [p.grid + p.line(x => x * a, 'line c0') + p.line(x => x * b, 'line c2') + ends([[p.Y(a), 'R'], [p.Y(b), 'B']]), `${n1(Math.abs(a - b))} px`];
  },
};
/** A part of the drawing with its name, and the knob that a click goes to. */
export const part = (k, name, on, x, y, at, inside = '') => `<g data-go="${k}" tabindex="0" role="button" aria-label="${name}${on ? '' : ', off'}"${on ? '' : ' class="off"'}>${inside}<rect x="${n1(x - (at === 'end' ? 96 : at === 'middle' ? 48 : 0))}" y="${n1(y - 12)}" width="96" height="17" fill="transparent"/>${text(x, y, name, at)}</g>`;
const flare = {
  name: 'Flare geometry', h: 200, parts: true, tip: 'The parts of the flare of one light, upper left. Ghosts lie on the line through the frame centre. Click a name to go to its control.',
  draw: v => {
    const s = shot(v), hx = ASP / Math.hypot(ASP, 1), K = 172 / hx, at = [-0.46, 0.2], xy = m => [176 + at[0] * m * K, 100 - at[1] * m * K], [x, y] = xy(1), tall = 193.4;
    // A formula flare has four ghosts of its own; flare.js holds their places.
    const all = s.flare && s.flare.k[2] > 0 ? [[0.7, 0.05, 0.9], [1.4, 0.09, 0.6], [2.2, 0.15, 0.4], [-0.45, 0.03, 0.5 * s.flare.style[1]]]
      .map(([f, r, k]) => ({ m: 1 - f * s.flare.look[3] || 0.001, b: 2 * r * s.flare.ghostSize * (s.flare.model ? 1 : s.flare.size) / Math.hypot(ASP, 1), rgb: [1, 0.55, 0.25].map(c => c * k * s.flare.k[2] * 0.3) })) : s.ghosts;
    const lit = all.filter(g => Math.max(...g.rgb) > 0.002), top = Math.max(1e-6, ...lit.map(g => Math.max(...g.rgb))), strong = Math.min(1, 0.25 + top);
    const ghosts = lit.map((g, i) => {
      const rgb = s.ghostOn ? g.rgb.map((_, j) => ghostChannel(g, at[0] ** 2 + at[1] ** 2, j)) : g.rgb;
      const k = Math.max(...rgb), c = rgb.map(q => Math.round(60 + 195 * q / k)), o = (0.18 + 0.6 * (k / top)) * strong;
      const [gx, gy] = xy(g.m), wide = s.ghostOn ? 1 / s.ghostOval : 1;
      const high = !s.ghostOn && v.flare === 3 ? v.ghostOval : 1;
      let shape = poly(iris(bladesOf(v), v.stop < 0.5 ? 1 : 0.15, g.b * K, gx, gy).map(([a, b]) => [gx + (a - gx) * wide, gy + (b - gy) * high]), 'ghost', `fill="rgb(${c})" fill-opacity="${o.toFixed(2)}" stroke="rgb(${c})"`);
      // Project the same rim and aperture shadows as the camera.
      if (s.named && s.ghostOn) for (let j = 0; j < g.cuts.length; j += 2) {
        if (!g.cuts[j]) continue;
        const r = g.b * K / g.cuts[j], d = r * g.cuts[j + 1], id = `fgCut${i}_${j}`;
        shape = `<clipPath id="${id}"><ellipse cx="${n1(gx - at[0] * d * wide)}" cy="${n1(gy + at[1] * d)}" rx="${n1(r * wide)}" ry="${n1(r)}"/></clipPath><g clip-path="url(#${id})">${shape}</g>`;
      }
      return shape;
    }).join('');
    // The spikes of either model as lines: their angles and their reach.
    const list = v.star > 0 ? lensSpikes(lensLook(v), bladesOf(v), v.star, Math.hypot(ASP, 1) / 2) : [];
    const spikes = list.map(r => { const n = Math.min(r.reach, 0.95) * tall * 0.8, dx = Math.cos(r.a) * n, dy = Math.sin(r.a) * n; return path([[x - dx, y + dy], [x + dx, y - dy]], 'line slim', `opacity="${clamp(0.35 + r.k * 0.5, 0, 1).toFixed(2)}"${r.gap > 0 ? ` stroke-dasharray="${n1(r.gap * tall * 0.4)} ${n1(r.gap * tall * 0.4)}"` : ''}`); }).join('');
    const band = (dy, k) => path([[4, y + dy], [348, y + dy]], v.streakTint > 0.5 ? 'line c2' : 'line', `opacity="${(k * clamp(0.3 + v.streak, 0, 1)).toFixed(2)}"`);
    const echoes = v.flare === 3 && v.streakEcho ? band(-4, v.streakEcho) + band(4, v.streakEcho) : '';
    const streak = v.streak > 0 ? band(0, 1) + echoes : '';
    const veil = v.veil > 0 ? `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(26 * v.size + 14)}" fill="url(#fgV)" opacity="${clamp(0.35 + v.veil * 0.5, 0, 1).toFixed(2)}"/>` : '';
    const ring = v.ring > 0 && s.named ? ['c2', 'c1', 'c0'].map((c, i) => `<circle class="line slim ${c}" cx="${n1(x)}" cy="${n1(y)}" r="${n1((0.35 + i * 0.025) * v.size * tall)}"/>`).join('') : '';
    const box = 'x="4" y="3.3" width="344" height="193.4"';
    return [`<clipPath id="fgF"><rect ${box}/></clipPath><radialGradient id="fgV"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".35" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><rect class="thin" ${box}/><g clip-path="url(#fgF)"><path class="axis" d="M${xy(3).map(n1).join(' ')}L${xy(-3).map(n1).join(' ')}"/>`
      + part('veil', 'Veiling glare', v.veil > 0, 12, 190, 'start', veil) + (s.named ? part('ring', 'Spectral ring', v.ring > 0, 340, 18, 'end', ring) : '')
      + part('ghost', 'Ghosting', lit.length > 0, 340, 190, 'end', ghosts) + part('streak', 'Streak', v.streak > 0, 340, y - 6, 'end', streak)
      + part('star', 'Diffraction spikes', v.star > 0, 12, 18, 'start', spikes) + `</g>${dot(x, y, 4)}`,
      [lit.length && `${lit.length} ghosts`, list.length && `${list.length * 2} spikes`].filter(Boolean).join(', ')];
  },
};
const WAVES = [[400, '400'], [500, '500'], [600, '600'], [700, '700 nm']];
const coating = {
  name: 'Coating reflectance', tip: 'Light that one coated surface reflects, in per cent, against wavelength in nm. The thin line is bare glass. The reflected light colours the ghosts.',
  hide: v => lensIdle('coatNm', v) || !v.coatNm,
  draw: v => {
    const p = plot(400, 700, 0, 6, WAVES, [[0, '0'], [3, '3'], [6, '6']]), f = x => coatBack(v.coatNm, x) * 100;
    let low = 400;
    for (let x = 400; x <= 700; x += 5) if (f(x) < f(low)) low = x;
    return [p.grid + p.line(() => coatBack(0, 550) * 100, 'thin', 2) + p.line(f, 'line') + dot(p.X(low), p.Y(f(low))), `lowest at ${low} nm`];
  },
};
const timing = {
  name: 'Shutter timing', tip: 'Left: the rotary disc; its open sector passes light once per frame. Right: what the current frame holds over 200 ms. A bar\u2019s width is the open time, its height its share after frame blend. The line is persistence.',
  draw: v => {
    const a = v.shutter * 2 * Math.PI, r = 30, cx = 38, cy = 36, p = t => `${n1(cx + Math.sin(t) * r)} ${n1(cy - Math.cos(t) * r)}`;
    const closed = v.shutter >= 0.999 ? '' : `<path class="glass" d="M${cx} ${cy}L${p(a)}A${r} ${r} 0 ${a < Math.PI ? 1 : 0} 1 ${p(0)}Z"/>`;
    const disc = `<circle class="thin" cx="${cx}" cy="${cy}" r="${r}"/>${closed}${a > 0.01 && a < 6.28 ? `<path class="now-line" d="M${cx} ${cy}L${p(0)}M${cx} ${cy}L${p(a)}"/>` : ''}<circle class="line" cx="${cx}" cy="${cy}" r="2"/>`;
    const span = 200, q = plot(-span, 0, 0, 1, [[-span, '\u2212200 ms'], [0, 'now']], [[0, '0'], [1, '1']], { ...BOX, l: 108 }), T1 = 1000 / v.fps;
    const bars = many(Math.ceil(span / T1), i => ({ t: -i * T1, h: v.blend ** i })).filter(b => b.h > 0.01).map(b => {
      const w = Math.max(0.6, v.shutter * T1 / span * (BOX.r - 108)), x = q.X(b.t) - w;
      return x < 108 ? '' : `<rect class="bar" x="${n1(x)}" y="${n1(q.Y(b.h))}" width="${n1(Math.max(0.6, w - 0.6))}" height="${n1(BOX.b - q.Y(b.h))}"/>`;
    }).join('');
    return [disc + q.grid + bars + (v.bulb > 0 ? q.line(t => Math.exp(t / 1000 / v.bulb), 'now-line') : ''), v.shutter > 0 ? `${Math.round(v.shutter * 360)}\u00b0, 1/${Math.round(v.fps / v.shutter)} s` : 'Closed'];
  },
};
const curveOf = v => { const s = STOCKS[v.stock]; return { ...s, slope: s.slope * (1 + 0.12 * v.push), toe: s.toe + 0.35 * v.push }; };
const hd = {
  name: 'Characteristic curve', h: 100, tip: 'Density above base against exposure, in stops from 18 % grey. The dot is mid-grey at this exposure compensation.',
  hide: v => v.body !== 1,
  draw: v => {
    const s = curveOf(v), top = s.kind === 'slide' ? 3.5 : 3, p = plot(-8, 8, 0, top, [[-8, '\u22128'], [-4, '\u22124'], [0, '0'], [4, '+4'], [8, '+8']], [[0, '0'], [1, '1'], [2, '2'], [3, '3']], { ...BOX, b: 82 });
    return [p.grid + p.line(x => density(s, x), 'line') + dot(p.X(v.ev), p.Y(density(s, v.ev))), `\u03b3 ${(s.slope / Math.log10(2)).toFixed(2)}`];
  },
};
// Frame heights in millimetres, in GAUGES' order.
const TALL = [4.01, 7.41, 18.66, 24, 23, 52.6], GAUGE_TAGS = ['S8', 'S16', 'S35', '135', '65', 'IMAX'];
const format = {
  name: 'Frame size', h: 84, tip: 'The film formats to one scale. A smaller frame needs more enlargement, so grain and halation grow.',
  hide: v => v.body !== 1,
  draw: v => [frames(GAUGES.map((g, i) => [g.mm, TALL[i], GAUGE_TAGS[i]]), v.gauge), `${GAUGES[v.gauge].mm} \u00d7 ${TALL[v.gauge]} mm`],
};
const noiseFig = {
  name: 'Noise by exposure', tip: 'Standard deviation in 8-bit code values, from six stops under mid-grey to two over. Grain for film; shot and read noise for a sensor.',
  hide: v => !v.body,
  draw: v => {
    const med = filmMedium(v), b = bodyShot(med, v, 1600, FINISH.halTint), px = toneCurve(med), lv = x => (0.18 * 2 ** (x + v.ev)) ** (1 / 2.2);
    const f = (x, c) => {
      if (b.film) return 255 * look(px, lv(x), c, 1) * b.grain;
      const l = 0.18 * 2 ** (x + v.ev), sd = Math.sqrt(l * b.shot[c] + b.read[c]);
      return 255 * Math.abs(look(px, (l + sd) ** (1 / 2.2), c, 0) - look(px, Math.max(0, l - sd) ** (1 / 2.2), c, 0)) / 2;
    };
    const most = Math.max(...many(33, i => Math.max(f(i / 4 - 6, 0), f(i / 4 - 6, 1), f(i / 4 - 6, 2)))), top = [2, 5, 10, 20, 50, 100].find(x => x >= most) ?? 200;
    const p = plot(-6, 2, 0, top, [[-6, '\u22126'], [-3, '\u22123'], [0, '0'], [2, '+2']], [[0, '0'], [top / 2, `${top / 2}`], [top, `${top}`]]);
    return [p.grid + channels(p, f, 2), `${n1(f(0, 1))} at mid-grey`];
  },
};
const CHIP = [[35.6, 23.8], [35.6, 23.8], [6.29, 4.71], [35.6, 23.8], [23.6, 15.8]];
const chipSize = {
  name: 'Sensor size', h: 84, tip: 'The sensors to one scale.',
  hide: v => v.body !== 2,
  draw: v => [frames([[6.29, 4.71, '1/2.3\u2033'], [23.6, 15.8, 'APS-C'], [35.6, 23.8, 'Full frame']], CHIP[v.sensor][0] > 30 ? 2 : CHIP[v.sensor][0] > 10 ? 1 : 0), `${CHIP[v.sensor].join(' \u00d7 ')} mm`],
};
const readout = {
  name: 'Read noise by ISO', tip: 'Input-referred read noise in electrons. The step is the second native ISO of a dual-gain sensor. The dot is the current ISO.',
  hide: v => v.body !== 2,
  draw: v => {
    const s = SENSORS[v.sensor], iso = x => 100 * 2 ** x, p = plot(0, 10, 0, 14, [[0, '100'], [3, '800'], [6, '6400'], [10, '102k']], [[0, '0'], [7, '7'], [14, '14']]), x = clamp(v.iso, 0, 10);
    return [p.grid + p.line(t => readNoise(s, iso(t)), 'line', 240) + dot(p.X(x), p.Y(readNoise(s, iso(x)))), `${n1(readNoise(s, iso(v.iso)))} e\u2212`];
  },
};
const rolling = {
  name: 'Readout', tip: 'When each row of the sensor is exposed, over 100 ms. A slant is rolling shutter; upright is a global shutter.',
  hide: v => v.body !== 2 || filmIdle('rollShutter', v),
  draw: v => {
    const span = 100, p = plot(0, span, 0, 1, [[0, '0'], [span / 2, '50'], [span, '100 ms']], [[1, 'top'], [0, 'end']]), w = 1000 * v.shutter / v.fps, d = v.rollShutter, n = 9, t = BOX.t, tall = BOX.b - t;
    const bars = many(Math.ceil(span * v.fps / 1000), f => many(n, i => { const y = t + tall * i / n, t0 = f * 1000 / v.fps + d * i / (n - 1), x = p.X(t0), x2 = Math.min(BOX.r, p.X(t0 + w)); return x >= BOX.r ? '' : `<rect class="bar" x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0.6, x2 - x))}" height="${n1(tall / n - 1.2)}"/>`; }).join('')).join('');
    return [p.grid + bars, `${n1(d)} ms`];
  },
};
const tone = {
  name: 'Tone curve', h: 110, tip: 'Display output against scene exposure, in stops from mid-grey. The thin line is the curve with no medium; the dot is mid-grey.',
  draw: v => {
    const px = toneCurve(filmMedium(v)), p = plot(-6, 4, 0, 1, [[-6, '\u22126'], [-3, '\u22123'], [0, '0'], [4, '+4']], [[0, '0'], [0.5, '50'], [1, '100']], { ...BOX, b: 92 });
    const f = (x, c) => look(px, (0.18 * 2 ** (x + v.ev)) ** (1 / 2.2), c, 0);
    return [p.grid + p.line(x => Math.min(1, (0.18 * 2 ** x) ** (1 / 2.2)), 'thin') + channels(p, f, 4) + dot(p.X(0), p.Y(f(0, 1))), `${Math.round(f(0, 1) * 100)} % at mid-grey`];
  },
};

/** Lens's figures, by section of LENS_FX. @type {Record<string, Fig[]>} */
export const LENS_FIGS = {
  'Lens flare': [flare, coating],
  Glass: [section, aperture, distortion, falloff, lateral],
};
/** Film's figures, by section of FILM_FX. @type {Record<string, Fig[]>} */
export const FILM_FIGS = {
  Shutter: [timing],
  Medium: [hd, format, chipSize, readout, noiseFig, rolling],
  'Exposure and tone': [tone],
};
