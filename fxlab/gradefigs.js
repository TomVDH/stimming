// The Grade card's figures. Each one computes from the module's own maths (figs.js holds the parts).
import { aces2 } from '../shared/aces2.js';
import { REC709, luma, mul3, toSrgb, toXYZ } from '../shared/colourspace.js';
import { WHEELS, gradeLook } from '../shared/grade-fx.js';
import { D65_MIRED, SKIN_HUE, balance, chromaGain, gradeBefore, planckUv } from '../shared/gradecolour.js';
import { toneCurve } from '../shared/tonemap.js';
import { clamp, dot, many, n1, path, plot, text } from './figs.js';

/** @typedef {Record<string, any>} Values */
const STOPS = [[-8, '\u22128'], [-4, '\u22124'], [0, '0'], [4, '+4'], [8, '+8']], grey = (/** @type {number} */ s) => 0.18 * 2 ** s;

/** ACES 2.0's tables, from the first figure that needs them. @type {ReturnType<typeof aces2> | undefined} */
let sdr;
const curve = {
  name: 'Tone curve', h: 110, tip: 'Display output against scene light, in stops from 18 % grey, with the grading before it. The thin line has no grade; the dot is 18 % grey.',
  draw: (/** @type {Values} */ v) => {
    const look = gradeLook(v), tone = toneCurve(look, look.curve === 6 ? (sdr ??= aces2(100, REC709)) : null), first = gradeBefore(look);
    const out = (/** @type {number} */ x) => luma(tone(first ? first([x, x, x]) : [x, x, x]));
    const p = plot(-8, 8, 0, 1, STOPS, [[0, '0'], [0.5, '50'], [1, '100']], { l: 32, r: 336, t: 7, b: 92 }), mid = out(grey(look.ev));
    return [p.grid + p.line((/** @type {number} */ s) => clamp(toSrgb(grey(s)), 0, 1), 'thin') + p.line((/** @type {number} */ s) => clamp(toSrgb(out(grey(s + look.ev))), 0, 1), 'line', 160) + dot(p.X(0), p.Y(toSrgb(mid))),
      `18 % grey at ${(mid * 100).toFixed(1)} %`];
  },
};

const XYZ = toXYZ(REC709), KELVINS = [3000, 4000, 5000, 6500, 10000];
const white = {
  name: 'White', h: 116, tip: 'Where the picture\u2019s white lies against blackbody light: the CIE 1960 plane. The small circle is D65, the white of the screen.',
  draw: (/** @type {Values} */ v) => {
    const { temp, tint } = gradeLook(v), [X, Y, Z] = mul3(XYZ, mul3(balance(temp, tint), [1, 1, 1])), d = X + 15 * Y + 3 * Z;
    const px = (/** @type {number} */ u) => clamp(28 + (u - 0.165) / 0.12 * 312, 6, 346), py = (/** @type {number} */ w) => clamp(108 - (w - 0.262) / 0.108 * 100, 6, 110);
    const at = (/** @type {number} */ k) => { const [a, b] = planckUv(k); return [px(a), py(b)]; };
    const line = path(many(49, (/** @type {number} */ i) => at(1e6 / (50 + i * 6.8))), 'thin');
    const marks = KELVINS.map(k => { const [x, y] = at(k); return `<circle class="thin" cx="${n1(x)}" cy="${n1(y)}" r="1.5"/>${text(x + 5, y + 12, `${k} K`, 'start')}`; }).join('');
    const kelvin = Math.round(1e6 / (D65_MIRED + Math.abs(temp)) / 10) * 10;
    return [`${line}${marks}<circle class="thin" cx="${n1(px(0.19783))}" cy="${n1(py(0.31221))}" r="5"/>${dot(px(4 * X / d), py(6 * Y / d))}`,
      temp > 0 ? `Grey at ${kelvin} K` : temp < 0 ? `${kelvin} K light is neutral` : tint ? 'Tint only' : 'D65'];
  },
};

/** The wheels, left to right, and their size. Red stands where a vectorscope has it. */
const ORDER = /** @type {const} */ (['lift', 'gamma', 'gain', 'offset']), R = 37, CY = 43, RED = 103, RAD = Math.PI / 180;
const cx = (/** @type {number} */ i) => 44 + i * 88;
const ring = ORDER.map((_, i) => many(36, (/** @type {number} */ j) => {
  const at = (/** @type {number} */ h) => `${n1(cx(i) + Math.cos((h + RED) * RAD) * (R + 3))} ${n1(CY - Math.sin((h + RED) * RAD) * (R + 3))}`;
  return `<path d="M${at(j * 10 - 5.5)}L${at(j * 10 + 5.5)}" fill="none" stroke="hsl(${j * 10} 70% 55%)" stroke-width="3"/>`;
}).join('')).join('');
const nearest = (/** @type {number} */ x, /** @type {number} */ y) => { const i = ORDER.findIndex((_, j) => Math.hypot(x - cx(j), y - CY) < R + 5); return i < 0 ? null : i; };
const spot = (/** @type {Values} */ v, /** @type {string} */ k) => { const a = (v[`${k}H`] + RED) * RAD, r = clamp(v[`${k}C`], 0, 1) * R; return [Math.cos(a) * r, -Math.sin(a) * r]; };
const wheels = {
  name: 'Wheels', h: 106, parts: true, tip: 'Drag in a wheel to tint its range; a double click centres it. The hues stand as on a vectorscope. A name leads to its level.',
  draw: (/** @type {Values} */ v) => [ring + ORDER.map((k, i) => {
    const [x, y] = spot(v, k), c = cx(i), name = `${k[0].toUpperCase()}${k.slice(1)}`;
    return `<circle class="wheel" cx="${c}" cy="${CY}" r="${R}"/><path class="grid" d="M${c - R} ${CY}H${c + R}M${c} ${CY - R}V${CY + R}" pointer-events="none"/><g pointer-events="none">${path([[c, CY], [c + x, CY + y]], 'now-line')}${dot(c + x, CY + y, 4.5)}</g><g data-go="${k}" role="button" tabindex="0" aria-label="${name}">${text(c, 99, name)}</g>`;
  }).join(''), ''],
  grab: (/** @type {Values} */ v, /** @type {number} */ x, /** @type {number} */ y) => {
    const i = nearest(x, y);
    if (i == null) return null;
    const [a, b] = spot(v, ORDER[i]);
    // The puck keeps its distance from the pointer, so a press moves nothing.
    return { k: ORDER[i], h: v[`${ORDER[i]}H`], dx: a - x, dy: b - y };
  },
  drag: (/** @type {{ k: string, h: number, dx: number, dy: number }} */ held, /** @type {number} */ x, /** @type {number} */ y) => {
    const a = x + held.dx, b = y + held.dy, c = Math.round(Math.min(1, Math.hypot(a, b) / R) * 100) / 100;
    // The centre has no hue, so the last one stays.
    if (c) held.h = Math.round((Math.atan2(-b, a) / RAD - RED + 720) % 360);
    return { [`${held.k}C`]: c, [`${held.k}H`]: held.h };
  },
  home: (/** @type {number} */ x, /** @type {number} */ y) => { const i = nearest(x, y); return i == null ? null : { [`${ORDER[i]}C`]: 0, [`${ORDER[i]}H`]: 0 }; },
};

const levels = {
  name: 'Levels', h: 110, tip: 'Light after the wheels and contrast against light before them, in stops from 18 % grey. The dot is the pivot.',
  draw: (/** @type {Values} */ v) => {
    const look = gradeLook(v), f = gradeBefore({ ...look, temp: 0, tint: 0, sat: 1, vib: 0 }) ?? (c => c);
    const p = plot(-8, 8, -8, 8, STOPS, [[-8, '\u22128'], [0, '0'], [8, '+8']], { l: 32, r: 336, t: 7, b: 92 });
    const out = (/** @type {number} */ s, /** @type {number} */ i) => Math.log2(Math.max(1e-9, f([grey(s), grey(s), grey(s)])[i]) / 0.18), at = look.contrast === 1 ? 0 : look.pivot;
    const tinted = WHEELS.some(k => look[`${k}C`] > 0);
    return [p.grid + p.line((/** @type {number} */ s) => s, 'thin') + (tinted ? [0, 1, 2].map(i => p.line((/** @type {number} */ s) => out(s, i), `line c${i}`)).join('') : p.line((/** @type {number} */ s) => out(s, 1), 'line')) + dot(p.X(at), p.Y(out(at, 1))),
      `Contrast ${look.contrast.toFixed(2)}`];
  },
};
const chroma = {
  name: 'Chroma', tip: 'Chroma after against chroma before, as a share of lightness. The thin line has no grade, the dashed one is the hue of skin.',
  draw: (/** @type {Values} */ v) => {
    const look = gradeLook(v), p = plot(0, 0.3, 0, 0.6, [[0, '0'], [0.1, '10'], [0.2, '20'], [0.3, '30 %']], [[0, '0'], [0.3, '30'], [0.6, '60']]);
    const out = (/** @type {number} */ hue) => (/** @type {number} */ c) => c * chromaGain(look, c, hue);
    return [p.grid + p.line((/** @type {number} */ c) => c, 'thin') + (look.vib ? `<g stroke-dasharray="4 3">${p.line(out(SKIN_HUE), 'line')}</g>` : '') + p.line(out(SKIN_HUE + 180), 'line'),
      `Weak colours \u00d7${chromaGain(look, 0.03, SKIN_HUE + 180).toFixed(2)}`];
  },
};
/** By section of GRADE_FX. @type {Record<string, import('./figs.js').Fig[]>} */
export const GRADE_FIGS = { 'Tone mapping': [curve], 'White balance': [white], Primaries: [wheels], 'Contrast and saturation': [levels, chroma] };
