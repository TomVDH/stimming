// The Grade card's figures. Each one computes from the module's own maths (figs.js holds the parts).
import { aces2 } from '../shared/aces2.js';
import { REC709, luma, mul3, toSrgb, toXYZ } from '../shared/colourspace.js';
import { GRADE_OFF, GRADE_RANGE, HUE_POINTS, WHEELS, gradeLook } from '../shared/grade-fx.js';
import { CURVE_AT, D65_MIRED, HUE_AT, SKIN_HUE, WHEEL_STOP, balance, chromaGain, gradeBefore, gradeCurve, hueGain, planckUv, splitAt } from '../shared/gradecolour.js';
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

/** A wheel's size. Red stands where a vectorscope has it. */
const R = 37, CY = 43, RED = 103, RAD = Math.PI / 180;
/**
 * A row of wheels, each with a name that leads to a knob. A puck sets the keys <key>C and <key>H.
 * @param {readonly (readonly [key: string, name: string, go: string])[]} list
 */
function wheelRow(list) {
  const cx = (/** @type {number} */ i) => 44 + i * 88, keys = list.map(w => w[0]);
  const ring = list.map((_, i) => many(36, (/** @type {number} */ j) => {
    const at = (/** @type {number} */ h) => `${n1(cx(i) + Math.cos((h + RED) * RAD) * (R + 3))} ${n1(CY - Math.sin((h + RED) * RAD) * (R + 3))}`;
    return `<path d="M${at(j * 10 - 5.5)}L${at(j * 10 + 5.5)}" fill="none" stroke="hsl(${j * 10} 70% 55%)" stroke-width="3"/>`;
  }).join('')).join('');
  const nearest = (/** @type {number} */ x, /** @type {number} */ y) => { const i = keys.findIndex((_, j) => Math.hypot(x - cx(j), y - CY) < R + 5); return i < 0 ? null : i; };
  const spot = (/** @type {Values} */ v, /** @type {string} */ k) => { const a = (v[`${k}H`] + RED) * RAD, r = clamp(v[`${k}C`], 0, 1) * R; return [Math.cos(a) * r, -Math.sin(a) * r]; };
  return {
    draw: (/** @type {Values} */ v) => ring + list.map(([k, name, go], i) => {
      const [x, y] = spot(v, k), c = cx(i);
      return `<circle class="wheel" cx="${c}" cy="${CY}" r="${R}"/><path class="grid" d="M${c - R} ${CY}H${c + R}M${c} ${CY - R}V${CY + R}" pointer-events="none"/><g pointer-events="none">${path([[c, CY], [c + x, CY + y]], 'now-line')}${dot(c + x, CY + y, 4.5)}</g><g data-go="${go}" role="button" tabindex="0" aria-label="${name}">${text(c, 99, name)}</g>`;
    }).join(''),
    grab: (/** @type {Values} */ v, /** @type {number} */ x, /** @type {number} */ y) => {
      const i = nearest(x, y);
      if (i == null) return null;
      const [a, b] = spot(v, keys[i]);
      // The puck keeps its distance from the pointer, so a press moves nothing.
      return { k: keys[i], h: v[`${keys[i]}H`], dx: a - x, dy: b - y };
    },
    drag: (/** @type {{ k: string, h: number, dx: number, dy: number }} */ held, /** @type {number} */ x, /** @type {number} */ y) => {
      const a = x + held.dx, b = y + held.dy, c = Math.round(Math.min(1, Math.hypot(a, b) / R) * 100) / 100;
      // The centre has no hue, so the last one stays.
      if (c) held.h = Math.round((Math.atan2(-b, a) / RAD - RED + 720) % 360);
      return { [`${held.k}C`]: c, [`${held.k}H`]: held.h };
    },
    home: (/** @type {number} */ x, /** @type {number} */ y) => { const i = nearest(x, y); return i == null ? null : { [`${keys[i]}C`]: 0, [`${keys[i]}H`]: GRADE_OFF[/** @type {keyof typeof GRADE_OFF} */ (`${keys[i]}H`)] }; },
  };
}
const row = wheelRow([['lift', 'Lift', 'lift'], ['gamma', 'Gamma', 'gamma'], ['gain', 'Gain', 'gain'], ['offset', 'Offset', 'offset']]);
const wheels = {
  name: 'Wheels', h: 106, parts: true, tip: 'Drag in a wheel to tint its range; a double click centres it. The hues stand as on a vectorscope. A name leads to its level.',
  ...row, draw: (/** @type {Values} */ v) => [row.draw(v), ''],
};

const tints = wheelRow([['sh', 'Shadows', 'shC'], ['hi', 'Highlights', 'hiC']]);
const split = {
  ...tints, name: 'Split tone', h: 106, parts: true, tip: 'Drag in a wheel to tint its range; a double click centres it. The plot is the share of each tint against scene light, in stops from 18 % grey.',
  draw: (/** @type {Values} */ v) => {
    const look = gradeLook(v), p = plot(-6, 6, 0, 1, [[-6, '\u22126'], [0, '0'], [6, '+6']], [[0, '0'], [1, '1']], { l: 206, r: 340, t: 7, b: 85 });
    const hi = (/** @type {number} */ s) => splitAt(look, grey(s)), hue = (/** @type {number} */ h) => `style="stroke: hsl(${h} 70% 55%)"`;
    const line = (/** @type {(s: number) => number} */ f, /** @type {number} */ c, /** @type {number} */ h) => `<g ${c ? hue(h) : ''}>${path(many(49, (/** @type {number} */ i) => [p.X(i / 4 - 6), p.Y(f(i / 4 - 6))]), c ? 'tinted' : 'thin')}</g>`;
    return [tints.draw(v) + p.grid + line(s => 1 - hi(s), look.shC, look.shH) + line(hi, look.hiC, look.hiH), `Balance ${look.split > 0 ? '+' : look.split < 0 ? '\u2212' : ''}${Math.abs(look.split).toFixed(2)} EV`];
  },
};

/* ---------- the curves ---------- */
/** @typedef {{ key: string, at: readonly number[], lo: number, hi: number, l: number, r: number, t: number, b: number, size: number, step: number, rise: number }} Field */
/** A point's value where the drawing has it: the curve keeps the order of its points. @param {Field} f @param {Values} v */
const heights = (f, v) => { let top = -Infinity; return f.at.map((x, i) => { const d = v[`${f.key}${i}`] * f.size; if (!f.rise) return d; top = Math.max(top, x + d); return top - x; }); };
const fieldX = (/** @type {Field} */ f, /** @type {number} */ x) => f.l + (x - f.lo) / (f.hi - f.lo) * (f.r - f.l);
/** A field spans 0 to 1 for a curve, and -1 to 1 for a gain. */
const fieldY = (/** @type {Field} */ f, /** @type {number} */ y) => f.b - (f.rise ? y : (y + 1) / 2) * (f.b - f.t);
/** The handles of a field, in the drawing's units. @param {Field} f @param {Values} v */
const spots = (f, v) => heights(f, v).map((d, i) => [fieldX(f, f.at[i]), fieldY(f, (f.rise ? f.at[i] : 0) + v[f.key] * d)]);
/** Drags for the points of curves. With the amount at 0 a drag starts from a straight line. @param {readonly Field[]} fields */
function handles(fields) {
  const near = (/** @type {Values} */ v, /** @type {number} */ x, /** @type {number} */ y) => {
    let best = 24, hit = null;
    for (const f of fields) spots(f, v).forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y); if (d < best) { best = d; hit = { f, i, dy: b - y }; } });
    return /** @type {{ f: Field, i: number, dy: number } | null} */ (hit);
  };
  return {
    grab: (/** @type {Values} */ v, /** @type {number} */ x, /** @type {number} */ y) => {
      const hit = near(v, x, y);
      if (!hit) return null;
      const { f } = hit, on = v[f.key] > 0, d = heights(f, v).map(q => (on ? q : 0));
      return { ...hit, a: on ? v[f.key] : 1, d };
    },
    drag: (/** @type {{ f: Field, i: number, dy: number, a: number, d: number[] }} */ held, /** @type {number} */ _x, /** @type {number} */ y) => {
      const { f, i, a, d } = held, up = (f.b - y - held.dy) / (f.b - f.t), [lo, hi] = GRADE_RANGE[/** @type {keyof typeof GRADE_RANGE} */ (`${f.key}${i}`)];
      let q = (f.rise ? up - f.at[i] : up * 2 - 1) / a;
      if (f.rise) q = clamp(q, i ? f.at[i - 1] + d[i - 1] - f.at[i] : -Infinity, i < d.length - 1 ? f.at[i + 1] + d[i + 1] - f.at[i] : Infinity);
      d[i] = clamp(Math.round(q / f.size / f.step) * f.step, lo, hi) * f.size;
      return { [f.key]: a, ...Object.fromEntries(d.map((q, j) => [`${f.key}${j}`, Math.round(q / f.size * 100) / 100])) };
    },
    home: (/** @type {number} */ x, /** @type {number} */ y, /** @type {Values} */ v) => { const hit = near(v, x, y); return hit && v[hit.f.key] > 0 ? { [`${hit.f.key}${hit.i}`]: 0 } : null; },
  };
}
const FIELD = { at: CURVE_AT, lo: 0, hi: 1, size: WHEEL_STOP, step: 0.05, rise: 1 };
const lumaField = { ...FIELD, key: 'curY', l: 32, r: 336, t: 7, b: 122 };
const pad = (/** @type {Field} */ f) => `<rect class="field" x="${f.l}" y="${f.t}" width="${f.r - f.l}" height="${f.b - f.t}"/>`;
/** One curve with its straight line and its points. @param {Field} f @param {Values} v @param {string} cls */
function drawn(f, v, cls) {
  const g = gradeCurve(gradeLook(v), /** @type {'curY'} */ (f.key)), at = (/** @type {number} */ t) => fieldX(f, t);
  const wall = f.at.map(t => `M${n1(at(t))} ${f.t}V${f.b}`).join('');
  return `${pad(f)}<g pointer-events="none"><path class="grid" d="${wall}M${f.l} ${f.t}H${f.r}M${f.l} ${f.b}H${f.r}"/>${path([[f.l, f.b], [f.r, f.t]], 'thin')}${path(many(65, (/** @type {number} */ i) => [at(i / 64), clamp(fieldY(f, g(i / 64)), f.t - 4, f.b + 4)]), cls)}${spots(f, v).map(([x, y]) => dot(x, clamp(y, f.t - 3, f.b + 3))).join('')}</g>`;
}
const percent = (/** @type {number} */ x) => (x ? `${Math.round(x * 100)} %` : 'Off');
const lumaCurve = {
  name: 'Luma curve', h: 140, parts: true, tip: 'Luminance out against luminance in, on the ACEScct log scale. Drag a point up or down; a double click sets it back on the line.',
  ...handles([lumaField]),
  draw: (/** @type {Values} */ v) => [drawn(lumaField, v, 'line') + ['Black', '\u22123 EV', '0', '+3 EV', '+6 EV'].map((s, i) => text(fieldX(lumaField, CURVE_AT[i]), 136, s, i ? i === 4 ? 'end' : 'middle' : 'start')).join(''), percent(v.curY)],
};
const RGB_FIELDS = ['curR', 'curG', 'curB'].map((key, i) => ({ ...FIELD, key, l: 10 + i * 114, r: 114 + i * 114, t: 9, b: 97 }));
const rgbCurves = {
  name: 'RGB curves', h: 118, parts: true, tip: 'Each channel out against in, on the ACEScct log scale from black to 6 stops over 18 % grey. Drag a point up or down; a double click sets it back on the line. A name leads to its amount.',
  ...handles(RGB_FIELDS),
  draw: (/** @type {Values} */ v) => [RGB_FIELDS.map((f, i) => {
    const name = ['Red', 'Green', 'Blue'][i];
    return `${drawn(f, v, `line c${i}`)}<g data-go="${f.key}" role="button" tabindex="0" aria-label="${name}">${text((f.l + f.r) / 2, 113, name)}</g>`;
  }).join(''), ''],
};
const HUE_FIELD = { key: 'hueSat', at: HUE_AT, lo: 0, hi: 360, l: 42, r: 340, t: 8, b: 88, size: 1, step: 0.01, rise: 0 };
const hueCurve = {
  name: 'Hue vs saturation', h: 118, parts: true, tip: 'Chroma gain of each hue, in Oklab. Drag a point up or down; a double click sets it back to 100 %. The dashed line is the hue of skin.',
  ...handles([HUE_FIELD]),
  draw: (/** @type {Values} */ v) => {
    const f = HUE_FIELD, g = hueGain(gradeLook(v)), skin = fieldX(f, SKIN_HUE);
    const strip = many(60, (/** @type {number} */ i) => `<rect x="${n1(fieldX(f, i * 6))}" y="${f.b + 3}" width="5.4" height="5" fill="oklch(0.72 0.15 ${i * 6 + 3})"/>`).join('');
    return [`${pad(f)}<g pointer-events="none">${[[-1, '0'], [0, '100'], [1, '200 %']].map(([y, s]) => `<path class="grid" d="M${f.l} ${n1(fieldY(f, +y))}H${f.r}"/>${text(f.l - 5, fieldY(f, +y) + 4, s, 'end')}`).join('')}${path([[skin, f.t], [skin, f.b]], 'axis')}${path(many(121, (/** @type {number} */ i) => [fieldX(f, i * 3), fieldY(f, g(i * 3) - 1)]), 'line')}${spots(f, v).map(([x, y]) => dot(x, y)).join('')}${strip}</g>${HUE_POINTS.map(i => text(fieldX(f, HUE_AT[i]), 110, 'RYGCBM'[i])).join('')}`, percent(v.hueSat)];
  },
};

const levels = {
  name: 'Levels', h: 110, tip: 'Light after the wheels and contrast against light before them, in stops from 18 % grey. The dot is the pivot.',
  draw: (/** @type {Values} */ v) => {
    const look = gradeLook(v), f = gradeBefore({ ...look, temp: 0, tint: 0, sat: 1, vib: 0, curY: 0, curR: 0, curG: 0, curB: 0, hueSat: 0, shC: 0, hiC: 0 }) ?? (c => c);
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
export const GRADE_FIGS = { 'Tone mapping': [curve], 'White balance': [white], Primaries: [wheels], 'Contrast and saturation': [levels, chroma], Curves: [lumaCurve, rgbCurves, hueCurve], 'Split tone': [split] };
