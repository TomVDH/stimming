// @ts-check
// The Shader bench's scopes: waveform, RGB parade, vectorscope and histogram of a graded picture.
// Each one counts sRGB numbers from 0 to 1, three to a pixel, as the screen gets them.
// The counts are plain maths; paint() puts them on a canvas under the figure's scale.
// A card hands over live.scope: { w, px() }, the picture's width in pixels and its numbers.
import { CLIP_COLOURS, CLIP_HIGH, CLIP_LOW, FALSE_BANDS, LUMA } from '../shared/gradecheck.js';
import { clamp, n1, path, text } from './figs.js';

/** @typedef {Record<string, any>} Values */
/** @typedef {{ scope?: { w: number, px: () => Float32Array } }} Live */
/** @typedef {{ l: number, r: number, t: number, b: number }} Box */

/* ---------- the counts ---------- */
/** How many levels a waveform tells apart. */
export const LEVELS = 128;
/** Rec.709 luma of pixel i. @param {Float32Array} px @param {number} i */
const lumaAt = (px, i) => px[i * 3] * LUMA[0] + px[i * 3 + 1] * LUMA[1] + px[i * 3 + 2] * LUMA[2];
/**
 * A waveform: how many pixels of each picture column stand at each level. Row 0 is white.
 * @param {Float32Array} px @param {number} w The picture's width. @param {number} ch A channel, or 3 for luma. @param {number} cols
 */
export function waveform(px, w, ch, cols) {
  const out = new Uint32Array(cols * LEVELS), n = px.length / 3;
  for (let i = 0; i < n; i++) {
    const y = ch === 3 ? lumaAt(px, i) : px[i * 3 + ch];
    out[(LEVELS - 1 - Math.round(y * (LEVELS - 1))) * cols + Math.floor((i % w) * cols / w)]++;
  }
  return out;
}
/** The colour-difference pair of Rec.709, each from -0.5 to 0.5. @param {number} r @param {number} g @param {number} b @returns {[number, number]} */
export function cbcr(r, g, b) {
  const y = r * LUMA[0] + g * LUMA[1] + b * LUMA[2];
  return [(b - y) / (2 - 2 * LUMA[2]), (r - y) / (2 - 2 * LUMA[0])];
}
/** A vectorscope's reach: the plot's radius as a Cb or Cr. */
export const REACH = 0.62;
/** How many pixels stand at each Cb and Cr, on an n by n plot. @param {Float32Array} px @param {number} n */
export function vectors(px, n) {
  const out = new Uint32Array(n * n);
  for (let i = 0; i < px.length; i += 3) {
    const [cb, cr] = cbcr(px[i], px[i + 1], px[i + 2]);
    out[Math.round((1 - cr / REACH) / 2 * (n - 1)) * n + Math.round((1 + cb / REACH) / 2 * (n - 1))]++;
  }
  return out;
}
/** 256 counts for red, green and blue. @param {Float32Array} px */
export function histogram(px) {
  const out = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (let i = 0; i < px.length; i++) out[i % 3][Math.round(px[i] * 255)]++;
  return out;
}
/** The share of pixels with a channel at 0, and with one at 255. @param {Float32Array} px @returns {[low: number, high: number]} */
export function clipped(px) {
  let low = 0, high = 0;
  for (let i = 0; i < px.length; i += 3) {
    if (Math.min(px[i], px[i + 1], px[i + 2]) < CLIP_LOW) low++;
    if (Math.max(px[i], px[i + 1], px[i + 2]) >= CLIP_HIGH) high++;
  }
  return [low * 3 / px.length, high * 3 / px.length];
}

/* ---------- the pictures ---------- */
/** Draws counts as light of one colour. @param {CanvasRenderingContext2D} pen @param {Uint32Array} counts @param {number} cols @param {readonly number[]} rgb @param {Box} box @param {number} gain */
function glow(pen, counts, cols, rgb, box, gain) {
  const rows = counts.length / cols, img = new ImageData(cols, rows), from = new OffscreenCanvas(cols, rows);
  for (let i = 0; i < counts.length; i++) {
    if (!counts[i]) continue;
    img.data.set([rgb[0], rgb[1], rgb[2], 255 * (0.12 + 0.88 * (1 - Math.exp(-counts[i] * gain)))], i * 4);
  }
  from.getContext('2d')?.putImageData(img, 0, 0);
  pen.drawImage(from, box.l, box.t, box.r - box.l, box.b - box.t);
}
/** Each vector in its own colour. @param {CanvasRenderingContext2D} pen @param {Uint32Array} counts @param {number} n @param {Box} box */
function wheelGlow(pen, counts, n, box) {
  const img = new ImageData(n, n), from = new OffscreenCanvas(n, n);
  for (let i = 0; i < counts.length; i++) {
    if (!counts[i]) continue;
    const cb = ((i % n) / (n - 1) * 2 - 1) * REACH, cr = (1 - Math.floor(i / n) / (n - 1) * 2) * REACH;
    const r = 0.62 + cr * (2 - 2 * LUMA[0]), b = 0.62 + cb * (2 - 2 * LUMA[2]), g = (0.62 - r * LUMA[0] - b * LUMA[2]) / LUMA[1];
    img.data.set([r * 255, g * 255, b * 255, 255 * (0.35 + 0.65 * (1 - Math.exp(-counts[i] * 0.2)))], i * 4);
  }
  from.getContext('2d')?.putImageData(img, 0, 0);
  pen.drawImage(from, box.l, box.t, box.r - box.l, box.b - box.t);
}

/* ---------- the figures ---------- */
const WAVE = { l: 32, r: 346, t: 8, b: 118 };
const percent = (/** @type {number} */ x) => `${(x * 100).toFixed(x > 0 && x < 0.0995 ? 1 : 0)} %`;
const levels = [0, 0.25, 0.5, 0.75, 1].map(y => { const at = WAVE.b - y * (WAVE.b - WAVE.t); return `<path class="grid" d="M${WAVE.l} ${n1(at)}H${WAVE.r}"/>${y % 0.5 ? '' : text(WAVE.l - 5, at + 4, String(y * 100), 'end')}`; }).join('');
const PARADE = [0, 1, 2].map(i => ({ ...WAVE, l: WAVE.l + i * 106, r: WAVE.l + i * 106 + 102 }));
const INKS = [[255, 96, 84], [90, 220, 120], [110, 150, 255]];

const wave = {
  name: 'Waveform', h: 126, hide: (/** @type {Values} */ v) => v.scope !== 1,
  tip: 'Screen luma of each picture column, left to right, in per cent of white. It shows the picture without overlay and dither; under Compare, the right side.',
  draw: (/** @type {Values} */ _v, /** @type {Live} */ live) => {
    const px = live?.scope?.px();
    if (!px) return [levels, ''];
    let lo = 1, hi = 0;
    for (let i = 0; i < px.length / 3; i++) { const y = lumaAt(px, i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return [levels, `${percent(lo)} to ${percent(hi)}`];
  },
  paint: (/** @type {CanvasRenderingContext2D} */ pen, /** @type {Values} */ _v, /** @type {Live} */ live) => {
    const s = live?.scope;
    if (s) glow(pen, waveform(s.px(), s.w, 3, 256), 256, [225, 232, 240], WAVE, 0.25);
  },
};
const parade = {
  name: 'RGB parade', h: 126, hide: (/** @type {Values} */ v) => v.scope !== 2,
  tip: 'A waveform for red, green and blue, side by side, in per cent of white. A neutral grey stands at one level in all three.',
  draw: () => [levels, ''],
  paint: (/** @type {CanvasRenderingContext2D} */ pen, /** @type {Values} */ _v, /** @type {Live} */ live) => {
    const s = live?.scope;
    if (s) PARADE.forEach((box, i) => glow(pen, waveform(s.px(), s.w, i, 128), 128, INKS[i], box, 0.12));
  },
};
const V = { x: 176, y: 88, r: 82 }, spot = (/** @type {number} */ cb, /** @type {number} */ cr) => [V.x + cb / REACH * V.r, V.y - cr / REACH * V.r];
/** The six colours of a bar chart, at 75 % and at 100 %. */
const BARS = /** @type {const} */ ([['R', 1, 0, 0], ['Yl', 1, 1, 0], ['G', 0, 1, 0], ['Cy', 0, 1, 1], ['B', 0, 0, 1], ['Mg', 1, 0, 1]]);
const bars = BARS.map(([n, r, g, b]) => {
  const [cb, cr] = cbcr(r, g, b), [x, y] = spot(cb * 0.75, cr * 0.75), [x1, y1] = spot(cb, cr), k = 1 + 11 / Math.hypot(x1 - V.x, y1 - V.y);
  return `<path class="mark" d="M${n1(x - 4)} ${n1(y - 4)}h8v8h-8z"/><circle class="mark" cx="${n1(x1)}" cy="${n1(y1)}" r="1.5"/>${text(V.x + (x1 - V.x) * k, V.y + (y1 - V.y) * k + 4, n)}`;
}).join('');
/** Skin of every tone lies near 123 degrees, the old I axis. */
export const SKIN_LINE = 123;
const skin = [Math.cos(SKIN_LINE * Math.PI / 180) * V.r, -Math.sin(SKIN_LINE * Math.PI / 180) * V.r];
const vector = {
  name: 'Vectorscope', h: 176, hide: (/** @type {Values} */ v) => v.scope !== 3,
  tip: 'Rec.709 colour difference of every pixel: grey at the centre, saturation outward. Boxes mark the colour bars at 75 %, dots at 100 %. Skin of every tone lies along the dashed line.',
  draw: () => [`<circle class="grid" cx="${V.x}" cy="${V.y}" r="${V.r}"/>${path([[V.x - V.r, V.y], [V.x + V.r, V.y]], 'grid')}${path([[V.x, V.y - V.r], [V.x, V.y + V.r]], 'grid')}${path([[V.x, V.y], [V.x + skin[0], V.y + skin[1]]], 'axis')}${bars}`, ''],
  paint: (/** @type {CanvasRenderingContext2D} */ pen, /** @type {Values} */ _v, /** @type {Live} */ live) => {
    const s = live?.scope;
    if (s) wheelGlow(pen, vectors(s.px(), 165), 165, { l: V.x - V.r, r: V.x + V.r, t: V.y - V.r, b: V.y + V.r });
  },
};
const HIST = { l: 8, r: 344, t: 6, b: 92 };
const hist = {
  name: 'Histogram', h: 110, hide: (/** @type {Values} */ v) => v.scope !== 4,
  tip: 'How many pixels stand at each level of red, green and blue. Heights are square roots, so small counts show. The reading is the share of pixels with a channel at 0 and at 255.',
  draw: (/** @type {Values} */ _v, /** @type {Live} */ live) => {
    const px = live?.scope?.px(), [lo, hi] = px ? clipped(px) : [0, 0];
    return [[0, 0.25, 0.5, 0.75, 1].map(x => { const at = HIST.l + x * (HIST.r - HIST.l); return `<path class="grid" d="M${at} ${HIST.t}V${HIST.b}"/>${text(at, 106, String(x * 100), x ? x === 1 ? 'end' : 'middle' : 'start')}`; }).join(''),
      px ? `At 0: ${percent(lo)} \u00b7 at 255: ${percent(hi)}` : ''];
  },
  paint: (/** @type {CanvasRenderingContext2D} */ pen, /** @type {Values} */ _v, /** @type {Live} */ live) => {
    if (!live?.scope) return;
    const h = histogram(live.scope.px()), sorted = h.flatMap(a => [...a]).sort((a, b) => b - a), top = Math.sqrt(Math.max(1, sorted[12]));
    pen.globalCompositeOperation = 'lighter';
    h.forEach((a, c) => {
      pen.fillStyle = `rgb(${INKS[c].map(x => x * 0.6).join()})`;
      pen.beginPath();
      pen.moveTo(HIST.l, HIST.b);
      a.forEach((q, i) => pen.lineTo(HIST.l + i / 255 * (HIST.r - HIST.l), HIST.b - clamp(Math.sqrt(q) / top, 0, 1) * (HIST.b - HIST.t)));
      pen.lineTo(HIST.r, HIST.b);
      pen.fill();
    });
  },
};
const ink = (/** @type {readonly number[]} */ c) => `rgb(${c.map(x => Math.round(x * 255)).join()})`;
const key = {
  name: 'Overlay', h: 46, hide: (/** @type {Values} */ v) => !v.check,
  tip: 'What each colour on the picture stands for. The rest of the picture is its luma in grey.',
  draw: (/** @type {Values} */ v) => {
    const list = /** @type {[string, readonly number[], string][]} */ (v.check === 1
      ? FALSE_BANDS.map(([n, a, b, c]) => [n, c, `${Math.round(a * 100)} to ${Math.round(Math.min(1, b) * 100)} %`])
      : [['Black', CLIP_COLOURS.black, 'all at 0'], ['One at 0', CLIP_COLOURS.low, 'R, G or B'], ['One at 255', CLIP_COLOURS.high, 'R, G or B'], ['White', CLIP_COLOURS.white, 'all at 255']]);
    const w = 352 / list.length;
    return [list.map(([n, c, at], i) => `<rect x="${n1(i * w)}" y="0" width="${n1(w)}" height="12" fill="${ink(c)}"/>${text((i + 0.5) * w, 26, n, 'middle', 'on small')}${text((i + 0.5) * w, 40, at, 'middle', 'small')}`).join(''), v.check === 1 ? 'Luma, % of white' : '8-bit levels'];
  },
};
/** The scopes a card may pin, in the order of SCOPE_NAMES. */
export const SCOPE_NAMES = ['Off', 'Waveform', 'RGB parade', 'Vectorscope', 'Histogram'];
export const SCOPES = [key, wave, parade, vector, hist];
