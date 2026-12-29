// Grade: each tone curve against its published reference, the table against the maths, and the knobs at rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REC709, bradford, fromSrgb, invert3, luma, mul3, toSrgb, toXYZ } from '../shared/colourspace.js';
import { aces2, aces2Nits, aces2Tone } from '../shared/aces2.js';
import { SRGB_AP0, agxFit, agxSigmoid, toneCurve } from '../shared/tonemap.js';
import { CURVE_KEYS, CURVE_NAMES, GRADE_FX, GRADE_OFF, GRADE_RANGE, CURVES, WHEELS, curveOn, gradeBaked, gradeFromOutput, gradeIdle, gradeLook, gradeOn } from '../shared/grade-fx.js';
import { CURVE_AT, HUE_AT, SKIN_HUE, WHEEL_STOP, balance, chromaGain, fromCct, fromOklab, gradeBefore, gradeCurve, hueGain, monotone, planckUv, toCct, toOklab, splitAt, toWheel, uvToXy, whiteUv } from '../shared/gradecolour.js';
import { LUT_N, gradeColour, gradePixels, gradeTable, lutAt, lutLight, makeGradeLut, readTable, toHalf } from '../shared/gradelut.js';
import { GRADE_FIGS } from '../shaderbench/gradefigs.js';
import { CLIP_COLOURS, FALSE_BANDS, gradeCheck } from '../shared/gradecheck.js';
import { LEVELS, REACH, SCOPES, SKIN_LINE, cbcr, clipped, histogram, vectors, waveform } from '../shaderbench/scopes.js';
import { PATCHES } from '../shaderbench/testchart.js';

const near = (a, b, tol, say = '') => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= tol, `${say} ${i}: ${x} is not ${b[i]}`));
const sdr = aces2(100, REC709);
const curve = o => toneCurve(gradeLook(o), sdr);
/** Half floats back to numbers. */
const float = h => { const e = h >> 10 & 31, m = h & 1023, s = h & 0x8000 ? -1 : 1; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : m / 1024 * 2 ** -14); };
/** A small seeded generator. */
const dice = (a = 7) => () => { a = Math.imul(a ^ a >>> 15, 1 | a) + 0x6d2b79f5 | 0; return (a >>> 0) / 4294967296; };

/* ---------- the curves against their sources ---------- */
test('ACES 2.0 gives OpenColorIO\u2019s published values', () => {
  // OpenColorIO, FixedFunctionOpCPU_tests.cpp: aces_output_transform_20, P3 D65 at 1000 nits.
  const hdr = aces2(1000, [0.68, 0.32, 0.265, 0.69, 0.15, 0.06, 0.3127, 0.329]);
  for (const [i, o] of [
    [[2.781808965, 0.179178253, -0.02210353], [4.966013432, -0.033002287, 0.041583523]], [[0.562714786, 3.438684474, 0.016100841], [-0.075460039, 3.689072609, 0.270235062]],
    [[0.655476249, 0.382137273, 4.006002689], [-0.028881177, 0.19647342, 2.796123743]], [[3.437285214, 0.561315526, 3.983899159], [4.900828362, -0.064385533, 3.838270903]],
    [[0.11, 0.02, 0.04], [0.096890487, -0.001135427, 0.018971475]], [[0.11877, 0.08709, 0.05895], [0.115475342, 0.050812997, 0.030212998]],
    [[0.08732, 0.07443, 0.27274], [0.01180624, 0.021665439, 0.19959487]], [[0.21742, 0.0707, 0.0513], [0.300064713, 0.023416281, 0.030360531]],
    [[0.18, 0.18, 0.18], [0.145115077, 0.145115703, 0.14511548]], [[0.97784, 0.97784, 0.97784], [1.041565537, 1.04156661, 1.041566253]],
  ]) near(hdr(i), o, 2e-5, String(i));
  // The same source, Rec.709 at 100 nits: one colour through the transform, one to CIE XYZ.
  near(sdr([0.742242277, 0.0931933373, 0.321542144]), [0.74736571, -0.00193525, 0.19451357], 1e-4);
  near(mul3(toXYZ(REC709), sdr([0.5, 0.4, 0.3])), [0.26260215, 0.2520746, 0.20617345], 1e-4);
});
test('ACES 2.0 puts 18 % grey at 10 nits, and keeps grey grey', () => {
  assert.ok(Math.abs(aces2Nits(18, aces2Tone(100)) - 10) < 0.02);
  for (const x of [0.001, 0.18, 1, 20]) { const c = curve({ curve: 6 })([x, x, x]); assert.ok(Math.max(...c) - Math.min(...c) < 2e-3, `${x}: ${c}`); }
});
test('AgX follows Sobotka\u2019s published contrast table', () => {
  // sobotka/AgX, AgX_Default_Contrast.spi1d: index of 4096, value.
  for (const [i, y] of [[0, 0], [512, 0.0111792], [1024, 0.0390305], [1536, 0.1154386], [2048, 0.2928964], [2482, 0.5000888], [2816, 0.6622087], [3072, 0.7776929], [3328, 0.871361], [3584, 0.9361831], [3840, 0.9763042], [4095, 1]]) {
    assert.ok(Math.abs(agxFit(i / 4095) - y) < 0.0075, `fit ${i}: ${agxFit(i / 4095)} is not ${y}`);
    assert.ok(Math.abs(agxSigmoid(i / 4095, 10 / 16.5, 0.5, 2, 3, 3.25) - y) < 0.0075, `sigmoid ${i}: ${agxSigmoid(i / 4095, 10 / 16.5, 0.5, 2, 3, 3.25)} is not ${y}`);
  }
});
test('PBR Neutral gives Khronos\u2019s published table', () => {
  // KhronosGroup/ToneMapping, pbrNeutral.cube: 57 steps over log2 -9 to 10.
  const f = curve({ curve: 8 }), x = i => 2 ** (-9 + 19 * i / 56);
  for (const [i, o] of [
    [[10, 10, 10], [0.0026305, 0.0026305, 0.0026305]], [[20, 10, 5], [0.2094136, 0.0144359, 0.0002504]], [[28, 28, 28], [0.9325696, 0.9325696, 0.9325696]],
    [[40, 30, 20], [0.9975189, 0.7925488, 0.7730352]], [[50, 20, 10], [0.9997689, 0.9736916, 0.9736712]], [[30, 56, 56], [0.9934833, 0.9999437, 0.9999437]], [[44, 44, 46], [0.9751513, 0.9751513, 0.9994057]],
  ]) near(f(i.map(x)), o, 1e-4, String(i));
});
test('Reinhard, Hable and the fits hit their own marks', () => {
  near(curve({ curve: 2, white: 4 })([4, 0, 1]), [1, 0, 17 / 32], 1e-12);
  // Hable's W maps to white; his example doubles the light first.
  near(curve({ curve: 3 })([5.6, 0, 5.6]), [1, 0, 1], 1e-12);
  near(curve({ curve: 4 })([1, 0.18, 0]), [2.54 / 3.16, 0.0867240 / 0.3249320, 0], 1e-6);
  // ACES puts 18 % grey at 10 nits; the 1 / 0.6 of three.js lifts it, so 10.8 % lands there.
  const g = curve({ curve: 5 })([0.108, 0.108, 0.108]);
  assert.ok(Math.max(...g) - Math.min(...g) < 1e-4 && Math.abs(g[1] - 0.1055) < 0.001, String(g));
  assert.deepEqual(curve({ curve: 1, knee: 0.8 })([0.5, 0.79, 0]), [0.5, 0.79, 0]);
});
test('the matrices agree with ACES and sRGB', () => {
  // ACES' own input transform for sRGB, by Bradford: its first row.
  near(SRGB_AP0.slice(0, 3), [0.4397010, 0.3829780, 0.1773350], 1e-3);
  near(mul3(SRGB_AP0, [1, 1, 1]), [1, 1, 1], 1e-3);
  near(mul3(invert3(toXYZ(REC709)), mul3(toXYZ(REC709), [0.2, 0.5, 0.7])), [0.2, 0.5, 0.7], 1e-12);
  near(bradford([0.3127, 0.329], [0.3127, 0.329]), [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12);
  for (let i = 0; i < 256; i++) assert.equal(Math.round(toSrgb(fromSrgb(i / 255)) * 255), i);
});

/* ---------- the grading before the curve ---------- */
const grade = o => gradeBefore(gradeLook(o)) ?? (c => c), COLOURS = [[0.18, 0.18, 0.18], [0.5, 0.2, 0.1], [0.02, 0.3, 0.6], [3, 1, 0.4], [0, 0.4, 0], [0.001, 0.002, 0.001]];
test('each amount at rest adds no step, whatever its own settings hold', () => {
  assert.equal(gradeBefore(gradeLook()), null);
  assert.equal(gradeBefore(gradeLook({ pivot: 2, liftH: 90, gammaH: 10, gainH: 200, offsetH: 359 })), null);
  assert.equal(gradeBaked(gradeLook({ pivot: 2, liftH: 90 })), false);
  // A hair off rest is a hair off the picture: no step jumps.
  for (const [k, d] of [['temp', 0.01], ['tint', 0.01], ['offset', 1e-5], ['lift', 1e-5], ['gain', 1e-5], ['gamma', 1e-5], ['liftC', 1e-5], ['gammaC', 1e-5], ['gainC', 1e-5], ['offsetC', 1e-5], ['contrast', 1e-5], ['sat', 1e-5], ['vib', 1e-5], ...CURVES.map(k => [k, 1e-5]), ['hueSat', 1e-5], ['shC', 1e-5], ['hiC', 1e-5]]) {
    const v = { [k]: GRADE_OFF[k] + d };
    assert.equal(gradeBaked(gradeLook(v)), true, k);
    for (const c of COLOURS) near(grade(v)(c), c, 2e-3 * Math.max(...c), k);
  }
});
test('white balance: the blackbody line, published cones, and a shift that undoes itself', () => {
  // CIE illuminant A is a 2856 K blackbody.
  near(uvToXy(planckUv(2856)), [0.44757, 0.40745], 5e-4);
  for (const [temp, tint] of [[80, 0], [-120, 15], [200, -40]]) {
    assert.ok(Math.abs(luma(mul3(balance(temp, tint), [0.18, 0.18, 0.18])) - 0.18) < 1e-12, 'grey keeps its luminance');
    const back = mul3(balance(-temp, 0), mul3(balance(temp, 0), [0.2, 0.5, 0.7])), k = 0.5 / back[1];
    near(back.map(x => x * k), [0.2, 0.5, 0.7], 1e-9);
  }
  const warm = grade({ temp: 60 })([0.18, 0.18, 0.18]), pink = grade({ tint: 20 })([0.18, 0.18, 0.18]);
  assert.ok(warm[0] > warm[1] && warm[1] > warm[2] && pink[1] < pink[0] && pink[1] < pink[2]);
  // A grey card under 3200 K light comes back to grey.
  const lit = mul3(invert3(toXYZ(REC709)), mul3(bradford([0.3127, 0.329], uvToXy(whiteUv(1e6 / 3200 - 1e6 / 6504, 0))), mul3(toXYZ(REC709), [0.18, 0.18, 0.18])));
  const back = mul3(balance(-(1e6 / 3200 - 1e6 / 6504), 0), lit);
  near(back.map(x => x / back[1]), [1, 1, 1], 1e-6);
});
test('ACEScct and the wheels hold their published values', () => {
  assert.ok(Math.abs(toCct(0.18) - 0.4135884) < 1e-6 && Math.abs(toCct(0) - 0.0729055) < 1e-6 && Math.abs(toCct(222.86094420380761) - 1) < 1e-9);
  for (const x of [-0.01, 0, 0.004, 0.0078125, 0.18, 50]) assert.ok(Math.abs(fromCct(toCct(x)) - x) < 1e-9 * Math.max(1, x));
  // OpenColorIO's GradingPrimary, video style, written out.
  const ocio = (t, { offset = 0, lift = 0, gamma = 1, gain = 1 }) => ((t + offset + lift) / (1 / gain + lift)) ** (1 / gamma);
  for (const o of [{ lift: 0.1 }, { gain: 1.3 }, { gamma: 0.8 }, { offset: 0.07 }, { lift: -0.05, gain: 1.1, gamma: 1.2, offset: 0.1 }]) for (const x of [0.05, 0.18, 1, 4]) {
    const y = grade(o)([x, x, x]);
    near(y.map(toWheel), Array(3).fill(ocio(toWheel(x), o)), 1e-9, JSON.stringify(o));
  }
  assert.equal(toWheel(0.18), 0.5);
});
test('each wheel moves its own range, and a tint keeps the luminance of grey', () => {
  const stops = (o, s) => Math.log2(luma(grade(o)(Array(3).fill(0.18 * 2 ** s))) / 0.18) - s;
  assert.ok(stops({ lift: 0.1 }, -4) > 3 * stops({ lift: 0.1 }, 3), 'lift');
  assert.ok(stops({ gain: 1.2 }, 3) > 3 * stops({ gain: 1.2 }, -4), 'gain');
  assert.ok(stops({ gamma: 1.2 }, 0) > stops({ gamma: 1.2 }, 4), 'gamma');
  assert.ok(Math.abs(stops({ offset: 0.05 }, -1) - stops({ offset: 0.05 }, 3)) < 0.01, 'offset');
  for (const k of WHEELS) for (const h of [0, 60, 120, 180, 240, 300]) for (const C of [0.4, 1]) {
    const c = grade({ [`${k}C`]: C, [`${k}H`]: h })([0.18, 0.18, 0.18]), top = [0, 1, 2].filter(i => c[i] > Math.max(...c) - 1e-6);
    assert.ok(Math.abs(luma(c) - 0.18) < 1e-6, `${k} at ${h}: ${luma(c)}`);
    assert.ok(top.includes(Math.round(h / 120) % 3) || h % 120, `${k} at ${h} gives ${c}`);
  }
});
test('contrast turns about its pivot, in stops', () => {
  for (const pivot of [-2, 0, 1.5]) {
    const f = grade({ contrast: 1.5, pivot }), p = 0.18 * 2 ** pivot;
    near(f([p, p, p]), [p, p, p], 1e-9);
    near(f([p * 2, p * 2, p * 2]).map(x => Math.log2(x / p)), [1.5, 1.5, 1.5], 1e-9);
  }
});
test('saturation holds hue and lightness; vibrance moves weak colours most and skin less', () => {
  // Ottosson's published pair.
  near(toOklab([1, 1, 1]), [1, 0, 0], 1e-6);
  near(fromOklab(toOklab([0.3, 0.1, 0.7])), [0.3, 0.1, 0.7], 1e-9);
  const lch = c => { const [L, a, b] = toOklab(c); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; };
  for (const c of COLOURS) { const [x, y, z] = grade({ sat: 0 })(c); assert.ok(Math.max(x, y, z) - Math.min(x, y, z) < 1e-6, 'monochrome'); }
  const c = [0.3, 0.22, 0.2], a = lch(c), b = lch(grade({ sat: 1.4 })(c));
  assert.ok(b[1] > a[1] * 1.25 && Math.abs(a[2] - b[2]) < 1.5 && Math.abs(a[0] - b[0]) < 0.01, `${a} to ${b}`);
  const V = { sat: 1, vib: 0.5 };
  assert.ok(chromaGain(V, 0.03, 240) > 1.4 && chromaGain(V, 0.4, 240) < 1.01 && chromaGain(V, 0.03, SKIN_HUE) < 1.25);
  for (const vib of [-1, 1]) for (let r = 0, last = -1; r < 0.7; r += 0.005) { const y = r * chromaGain({ sat: 1, vib }, r, 240); assert.ok(y >= last - 1e-9, 'chroma never falls'); last = y; }
});
test('no grade sends a colour out of sRGB, and grey ramps rise under every knob', () => {
  const rnd = dice(11), keys = ['temp', 'tint', 'sat', 'vib'];
  for (let i = 0; i < 400; i++) {
    const o = Object.fromEntries(keys.map(k => [k, GRADE_RANGE[k][0] + rnd() * (GRADE_RANGE[k][1] - GRADE_RANGE[k][0])])), c = grade(o)([rnd(), rnd() * 2, rnd() * 4]);
    assert.ok(c.every(x => Number.isFinite(x) && x > -1e-6), `${JSON.stringify(o)}: ${c}`);
  }
  for (const k of Object.keys(GRADE_OFF)) for (const x of GRADE_RANGE[k]) {
    const f = grade({ [k]: x, ...(k.endsWith('H') ? { [k.replace('H', 'C')]: 1 } : {}) });
    for (let s = -12, last = -1; s <= 8; s += 0.25) { const y = f(Array(3).fill(0.18 * 2 ** s)); assert.ok(y.every(Number.isFinite) && y[1] >= last - 1e-9, `${k} = ${x} at ${s}`); last = y[1]; }
  }
});

/* ---------- curves and split tone ---------- */
const flat = k => Object.fromEntries(CURVE_AT.map((_, i) => [`${k}${i}`, 0]));
test('a monotone cubic meets its points, keeps their order and is exact on a line', () => {
  const xs = [0, 1, 2.5, 4, 5], f = monotone(xs, [0, 0.1, 3, 3, 4], 1);
  xs.forEach((x, i) => assert.ok(Math.abs(f(x) - [0, 0.1, 3, 3, 4][i]) < 1e-12));
  for (let x = -1, last = -Infinity; x < 6; x += 0.01) { const y = f(x); assert.ok(y >= last - 1e-12, `at ${x}`); last = y; }
  // Fritsch and Carlson never overshoot: between two equal points it is level.
  for (let x = 2.5; x <= 4; x += 0.1) assert.ok(Math.abs(f(x) - 3) < 1e-12);
  const line = monotone(xs, xs.map(x => 2 * x + 1), 2);
  for (const x of [-3, 0.3, 2, 4.7, 9]) assert.ok(Math.abs(line(x) - 2 * x - 1) < 1e-12);
});
test('a curve acts with an amount and a point off its line, and never turns back', () => {
  for (const k of CURVES) {
    assert.equal(gradeBefore(gradeLook({ [k]: 1, ...flat(k) })), null);
    assert.equal(curveOn(gradeLook({ [`${k}1`]: 2 }), k), false);
  }
  const rnd = dice(5);
  for (let n = 0; n < 200; n++) {
    const v = gradeLook({ curY: rnd(), ...Object.fromEntries(CURVE_AT.map((_, i) => [`curY${i}`, rnd() * 6 - 3])) }), f = gradeCurve(v, 'curY');
    for (let t = -0.1, last = -Infinity; t < 1.2; t += 0.01) { const y = f(t); assert.ok(y >= last - 1e-12, JSON.stringify(v)); last = y; }
  }
  // Half the amount is half the shift.
  const at = a => gradeCurve(gradeLook({ curY: a }), 'curY')(0.25) - 0.25;
  assert.ok(Math.abs(at(1) + 0.5 * WHEEL_STOP) < 1e-12 && Math.abs(at(0.5) - at(1) / 2) < 1e-12);
});
test('the luma curve moves luminance by its stops and holds chromaticity; lifted black is grey', () => {
  const up = grade({ curY: 1, ...flat('curY'), curY2: 1 }), c = [0.2, 0.18, 0.1], k = 0.18 / luma(c), a = c.map(x => x * k), b = up(a);
  near(b.map((x, i) => Math.log2(x / a[i])), [1, 1, 1], 1e-9);
  const matte = grade({ curY: 1, ...flat('curY'), curY0: 1 }), black = matte([0, 0, 0]);
  assert.ok(black[0] > 0 && black[0] === black[1] && black[1] === black[2]);
  near(matte([1e-7, 0, 0]), black, 1e-5);
});
test('a channel\u2019s curve moves that channel alone', () => {
  for (const [i, k] of ['curR', 'curG', 'curB'].entries()) {
    const o = grade({ [k]: 1, ...flat(k), [`${k}2`]: -1 })([0.18, 0.18, 0.18]);
    near(o, [0, 1, 2].map(j => (j === i ? 0.09 : 0.18)), 1e-9, k);
  }
});
test('hue against saturation meets its points, closes on itself and leaves the other hues', () => {
  const v = gradeLook({ hueSat: 1, hueSat0: 0, hueSat1: 0, hueSat2: -1, hueSat3: 0, hueSat4: 0.5, hueSat5: 0 }), f = hueGain(v);
  near(HUE_AT.map(f), [1, 1, 0, 1, 1.5, 1], 1e-9);
  assert.ok(HUE_AT.every((h, i) => !i || h > HUE_AT[i - 1]));
  assert.ok(Math.abs(f(0) - f(360)) < 1e-12 && Math.abs(f(-10) - f(350)) < 1e-12);
  const g = grade({ ...v })([0, 0.5, 0]);
  assert.ok(Math.max(...g) - Math.min(...g) < 1e-4, `green goes grey: ${g}`);
  near(grade({ ...v })([0.5, 0.05, 0.05]), [0.5, 0.05, 0.05], 1e-3);
});
test('split tone tints each end its own hue, holds luminance, and the balance moves the place they meet', () => {
  const f = grade({ shC: 1, shH: 240, hiC: 1, hiH: 60 }), of = s => f(Array(3).fill(0.18 * 2 ** s));
  for (let s = -8; s <= 6; s += 0.5) assert.ok(Math.abs(luma(of(s)) / (0.18 * 2 ** s) - 1) < 1e-9, `luminance at ${s}`);
  const dark = of(-4), light = of(4);
  assert.ok(dark[2] > dark[0] * 1.1 && light[0] > light[2] * 1.1);
  // Opposite tints meet near grey.
  const mid = of(0);
  assert.ok(Math.max(...mid) / Math.min(...mid) < 1.12, String(mid));
  for (const split of [-2, 0, 2]) assert.ok(Math.abs(splitAt({ split }, 0.18 * 2 ** split) - 0.5) < 1e-9);
  near(f([0, 0, 0]), [0, 0, 0], 0);
});
test('an amount hides its own settings at 0, and the balance stays with either tint', () => {
  for (const [by, k] of [['curY', 'curY1'], ['curB', 'curB4'], ['hueSat', 'hueSat3'], ['shC', 'shH'], ['hiC', 'hiH'], ['shC', 'split'], ['hiC', 'split']]) {
    assert.equal(gradeIdle(k, GRADE_OFF), true, k);
    assert.equal(gradeIdle(k, { ...GRADE_OFF, [by]: 0.1 }), false, `${k} under ${by}`);
  }
});
test('a drag on a curve starts from a straight line, meets the pointer and stops at its neighbours', () => {
  const [luma5, rgb, hue] = GRADE_FIGS.Curves, start = { ...GRADE_OFF };
  // Mid-grey stands at the centre of the plot.
  const x = 184, y = 64.5, held = luma5.grab(start, x, y);
  assert.deepEqual(luma5.drag(held, x, y), { curY: 1, ...flat('curY') });
  const up = luma5.drag(held, x, y - 115 * WHEEL_STOP);
  assert.equal(up.curY2, 1);
  assert.ok(luma5.drag(held, x, y - 300).curY2 <= 3);
  const v = { ...start, ...up }, hit = luma5.grab(v, x, y - 115 * WHEEL_STOP);
  assert.equal(hit.i, 2);
  assert.deepEqual(luma5.home(x, y - 115 * WHEEL_STOP, v), { curY2: 0 });
  assert.equal(luma5.home(x, y, start), null);
  assert.equal(rgb.grab(start, 176, 53).f.key, 'curG');
  assert.equal(hue.grab(start, 5, 5), null);
});

/* ---------- every curve ---------- */
test('every curve rises with the light, starts at black and holds no bad number', () => {
  for (let c = 0; c < CURVE_NAMES.length; c++) for (const mid of [0, 0.18]) {
    const f = curve({ curve: c, mid });
    let last = -1;
    for (let s = -14; s <= 10; s += 0.125) {
      const x = 0.18 * 2 ** s, y = f([x, x, x])[1];
      assert.ok(Number.isFinite(y) && y >= last - 1e-6, `${CURVE_NAMES[c]} falls at ${s} stops`);
      last = y;
    }
    assert.ok(Math.abs(f([0, 0, 0])[1]) < 0.002, `${CURVE_NAMES[c]}: black is ${f([0, 0, 0])}`);
    for (const p of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [64, 0, 0], [0, 0, 64], [1e-6, 0, 0]]) assert.ok(f(p).every(Number.isFinite), `${CURVE_NAMES[c]} at ${p}`);
  }
});
test('every curve keeps grey grey', () => {
  for (let c = 0; c < CURVE_NAMES.length; c++) for (const x of [0.002, 0.02, 0.18, 1, 6]) {
    const y = gradeColour(gradeLook({ curve: c }), sdr)([x, x, x]);
    assert.ok((Math.max(...y) - Math.min(...y)) * 255 < 0.5, `${CURVE_NAMES[c]} at ${x}: ${y}`);
  }
});
test('mid-grey lands on the level asked for', () => {
  for (let c = 1; c < CURVE_NAMES.length; c++) assert.ok(Math.abs(luma(curve({ curve: c, mid: 0.12 })([0.18, 0.18, 0.18])) - 0.12) < 1e-4, CURVE_NAMES[c]);
});
test('each setting moves its own curve and no other', () => {
  for (let c = 0; c < CURVE_NAMES.length; c++) for (const k of CURVE_KEYS.flat()) {
    const [lo, hi] = GRADE_RANGE[k], at = o => [0.02, 0.18, 0.9, 2, 5].flatMap(x => curve({ curve: c, ...o })([x, x * 0.6, x * 0.2]));
    const moved = [lo, hi].some(x => at({ [k]: x }).some((y, i) => Math.abs(y - at({})[i]) > 1e-3));
    assert.equal(moved, CURVE_KEYS[c].includes(k), `${CURVE_NAMES[c]}: ${k}`);
    assert.equal(gradeIdle(k, { ...GRADE_OFF, curve: c }), !CURVE_KEYS[c].includes(k));
  }
});

/* ---------- the table ---------- */
test('the table reads 99 colours of 100 within 1.35 steps of 255', () => {
  for (let c = 1; c < CURVE_NAMES.length; c++) {
    const v = gradeLook({ curve: c }), f = gradeColour(v, sdr), t = Array.from(toHalf(gradeTable(v, LUT_N, sdr)), float), rnd = dice();
    const off = [];
    for (let i = 0; i < 6000; i++) {
      const k = 2 ** (rnd() * 14 - 9), p = [k * rnd(), k * rnd(), k * rnd()], a = readTable(t, LUT_N, p), b = f(p).map(x => Math.min(1, Math.max(0, x)));
      off.push(Math.max(...a.map((x, j) => Math.abs(x - b[j]) * 255)));
    }
    off.sort((a, b) => a - b);
    // The rest have one channel near black beside a bright one.
    assert.ok(off[5940] < 1.35 && off.at(-1) < 7, `${CURVE_NAMES[c]}: ${off[5940].toFixed(2)} steps, ${off.at(-1).toFixed(2)} at most`);
  }
});
test('the table keeps up with a whole grade', () => {
  const G = { temp: 40, liftC: 0.4, liftH: 210, gainC: 0.3, gainH: 45, contrast: 1.2, sat: 1.15, vib: 0.3 }, H = { curY: 0.6, curR: 0.5, curB: 0.5, hueSat: 0.5, shC: 0.4, hiC: 0.3 };
  for (const c of [0, 5, 7]) for (const o of [G, H]) {
    const v = gradeLook({ ...o, curve: c }), f = gradeColour(v), t = Array.from(toHalf(gradeTable(v)), float), rnd = dice(), off = [];
    for (let i = 0; i < 4000; i++) { const k = 2 ** (rnd() * 14 - 9), p = [k * rnd(), k * rnd(), k * rnd()], a = readTable(t, LUT_N, p), b = f(p).map(x => Math.min(1, Math.max(0, x))); off.push(Math.max(...a.map((x, j) => Math.abs(x - b[j]) * 255))); }
    off.sort((a, b) => a - b);
    assert.ok(off[3600] < 0.6 && off[3960] < 2.5, `${CURVE_NAMES[c]}: ${off[3600].toFixed(2)}, ${off[3960].toFixed(2)}`);
  }
});
test('the read follows the six tetrahedra', () => {
  // A linear table: the read is exact, so each corner has its own weight.
  const n = 5, t = new Float32Array(n ** 3 * 4);
  for (let b = 0, k = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++, k += 4) { t[k] = r / 4; t[k + 1] = g / 4; t[k + 2] = b / 4; }
  const rnd = dice(3);
  for (let i = 0; i < 400; i++) { const p = [rnd(), rnd(), rnd()]; near(readTable(t, n, p.map(lutLight)), p, 1e-6); }
  // Grey reads the diagonal alone.
  for (let k = 0; k < t.length; k += 4) if (t[k] !== t[k + 1] || t[k] !== t[k + 2]) t[k] = t[k + 1] = t[k + 2] = 9;
  for (const x of [0, 0.1, 0.3, 0.62, 1]) near(readTable(t, n, [x, x, x].map(lutLight)), [x, x, x], 1e-6, 'grey');
});
test('the log axis runs from 0 to 1 and back', () => {
  assert.ok(Math.abs(lutAt(0)) < 1e-12 && Math.abs(lutAt(64) - 1) < 1e-12 && lutAt(1e6) === 1);
  for (const x of [0.001, 0.18, 1, 30]) assert.ok(Math.abs(lutLight(lutAt(x)) / x - 1) < 1e-9);
});
test('half floats keep the sign, small values and the next float up', () => {
  for (const x of [0, 1, -1, 0.5, -0.33, 1 / 255, 5e-6, -3e-5, 1.9999, 12.5]) assert.ok(Math.abs(float(toHalf(new Float32Array([x]))[0]) - x) <= Math.max(3e-8, Math.abs(x) / 2048), String(x));
});

/* ---------- at rest ---------- */
test('neutral keeps every patch of the chart, and needs no table', () => {
  const v = gradeLook(), f = gradeColour(v);
  assert.equal(gradeOn(v), false);
  assert.equal(makeGradeLut({}).table, null);
  assert.equal(makeGradeLut({ ev: 2, dither: 1 }).table, null, 'exposure is one multiply');
  for (const p of PATCHES) assert.deepEqual(f(p.map(x => fromSrgb(x / 255))).map(x => Math.round(x * 255)), p);
});
test('the front: each key has a range, and bad numbers fall back', () => {
  assert.deepEqual(Object.keys(GRADE_RANGE).sort(), Object.keys(GRADE_OFF).sort());
  assert.deepEqual(gradeLook({ ev: NaN, curve: 99, white: -3, dither: undefined }), { ...GRADE_OFF, curve: CURVE_NAMES.length - 1, white: 1 });
  for (const [k, , lo, hi, , d] of GRADE_FX.rows) { assert.deepEqual([lo, hi], [...GRADE_RANGE[k]]); assert.ok(d >= lo && d <= hi, k); }
  assert.deepEqual(GRADE_FX.sections.flatMap(s => s[1]).sort(), Object.keys(GRADE_OFF).sort());
});
test('a change gives a quick table at once, then the full one; exposure gives none', async () => {
  let told = 0;
  const lut = makeGradeLut({ curve: 7 }, () => { told++; }), n0 = lut.version;
  assert.equal(lut.table.n, LUT_N);
  lut.set({ ev: 1.5 });
  assert.equal(lut.version, n0);
  lut.set({ agxSlope: 2.5 });
  assert.ok(lut.table.n < LUT_N);
  await lut.ready;
  assert.equal(lut.table.n, LUT_N);
  assert.equal(told, 1);
  lut.set({ curve: 6 });
  await lut.ready;
  const half = float(lut.table.data[((0 * LUT_N + 0) * LUT_N + 24) * 4]), want = gradeColour(gradeLook({ curve: 6 }), sdr)([lutLight(24 / (LUT_N - 1)), 0, 0])[0];
  assert.ok(Math.abs(half - want) < 1e-3, `${half} is not ${want}: ACES 2.0 did not bake`);
  lut.set({ curve: 0 });
  assert.equal(lut.table, null);
  lut.dispose();
});

/* ---------- today's toys ---------- */
test('a toy\u2019s call of output.js loads with its own picture', () => {
  assert.deepEqual(gradeFromOutput({ exposure: 2, curve: 'ouFilm' }), { curve: 4, ev: 1 });
  assert.equal(gradeFromOutput({ exposure: 1, curve: 'ouFilmAgx' }), null);
  assert.deepEqual(gradeFromOutput({ exposure: { expr: 'k' }, curve: 'knee' }), { curve: 1 });
  assert.equal(gradeFromOutput({ curve: 'parts' }), null);
  // The knee of output.js, written out.
  const knee = c => c < 0.8 ? c : 0.8 + 0.2 * (1 - Math.exp(-(c - 0.8) * 5));
  for (const x of [0.2, 0.8, 1, 3]) near(curve({ curve: 1 })([x, x, x]), [knee(x), knee(x), knee(x)], 1e-12);
});

/* ---------- overlays and scopes ---------- */
test('false colour marks grey and one stop over it, and its bands never meet', () => {
  const band = n => FALSE_BANDS.find(b => b[0] === n)[3], at = x => Array(3).fill(toSrgb(x));
  assert.deepEqual(gradeCheck(1, at(0.18)), band('18 % grey'));
  assert.deepEqual(gradeCheck(1, at(0.36)), band('+1 stop'));
  assert.deepEqual(gradeCheck(1, [0, 0, 0]), band('Black clip'));
  assert.deepEqual(gradeCheck(1, [1, 1, 1]), band('White clip'));
  near(gradeCheck(1, [0.3, 0.3, 0.3]), [0.3, 0.3, 0.3], 1e-12);
  FALSE_BANDS.forEach((b, i) => assert.ok(b[2] > b[1] && (!i || b[1] >= FALSE_BANDS[i - 1][2])));
});
test('clipping marks the levels that an 8-bit screen cannot pass', () => {
  for (const [c, k] of [[[1, 1, 1], 'white'], [[1, 0.5, 0], 'high'], [[0, 0, 0], 'black'], [[0.5, 0.5, 0.001], 'low']]) assert.deepEqual(gradeCheck(2, c), CLIP_COLOURS[k], k);
  near(gradeCheck(2, [254 / 255, 0.5, 1 / 255]), Array(3).fill(luma([254 / 255, 0.5, 1 / 255])), 1e-3);
});
test('an overlay shows on a neutral grade and needs no table', () => {
  assert.equal(gradeOn(gradeLook({ check: 1 })), true);
  assert.equal(gradeBaked(gradeLook({ check: 2 })), false);
  assert.equal(gradeLook({ check: 9 }).check, 2);
  const lut = makeGradeLut({ curve: 7 }), was = lut.version;
  lut.set({ check: 1 });
  assert.equal(lut.version, was);
  lut.dispose();
});
test('the scopes read the table as the shaders do', () => {
  const rnd = dice(21), v = gradeLook({ curve: 7, liftC: 0.4, sat: 1.2 }), data = toHalf(gradeTable(v)), n = 3000;
  const light = toHalf(Float32Array.from({ length: n * 4 }, () => rnd() * 2 ** (rnd() * 12 - 8))), got = gradePixels(light, 1.5, { n: LUT_N, data }), table = Array.from(data, float);
  // Equal channels and black walk the table's edges.
  for (let i = 0; i < n; i++) near(got.slice(i * 3, i * 3 + 3), readTable(table, LUT_N, [0, 1, 2].map(c => float(light[i * 4 + c]) * 1.5)), 2e-5, String(i));
  const greys = toHalf(Float32Array.from([0, 0, 0, 1, 0.18, 0.18, 0.18, 1, 900, 900, 900, 1]));
  near(gradePixels(greys, 1, { n: LUT_N, data }), [0, 0.18, 900].flatMap(x => readTable(table, LUT_N, Array(3).fill(float(toHalf(Float32Array.of(x))[0])))), 2e-5);
  near(gradePixels(greys, 1, null), [0, 0, 0, ...Array(3).fill(toSrgb(0.18)), 1, 1, 1], 1e-4);
});
test('a scope counts every pixel once, where its level and colour stand', () => {
  // Two columns: black then white on the left, red then 50 % grey on the right.
  const px = Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 1, 0.5, 0.5, 0.5]), sum = a => a.reduce((x, y) => x + y, 0);
  const y = waveform(px, 2, 3, 2), row = x => (LEVELS - 1 - Math.round(x * (LEVELS - 1))) * 2;
  assert.equal(sum(y), 4);
  for (const [x, c] of [[0, 0], [1, 0], [0.2126, 1], [0.5, 1]]) assert.equal(y[row(x) + c], 1, `${x} in column ${c}`);
  assert.equal(waveform(px, 2, 0, 2)[row(1) + 1], 1);
  const h = histogram(px);
  assert.deepEqual([h[0][0], h[0][128], h[0][255], h[1][0], sum(h[2])], [1, 1, 2, 2, 4]);
  assert.deepEqual(clipped(px), [0.5, 0.5]);
  const n = 101, d = vectors(px, n), at = (cb, cr) => Math.round((1 - cr / REACH) / 2 * (n - 1)) * n + Math.round((1 + cb / REACH) / 2 * (n - 1));
  assert.equal(d[at(0, 0)], 3);
  assert.equal(d[at(...cbcr(1, 0, 0))], 1);
});
test('the vectorscope has Rec.709\u2019s axes, and skin lies along its line', () => {
  near(cbcr(0, 0, 1), [0.5, -0.0458], 1e-4);
  near(cbcr(1, 0, 0), [-0.1146, 0.5], 1e-4);
  for (const c of [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]]) assert.ok(Math.hypot(...cbcr(...c)) < REACH);
  // The chart's dark and light skin patches.
  for (const p of PATCHES.slice(0, 2)) { const [cb, cr] = cbcr(...p.map(x => x / 255)), a = Math.atan2(cr, cb) * 180 / Math.PI; assert.ok(Math.abs(a - SKIN_LINE) < 12, `${a}`); }
});
test('one scope shows at a time, and each draws with no picture and with one', () => {
  const px = Float32Array.from({ length: 30 }, (_, i) => i / 29), live = { scope: { w: 5, px: () => px } };
  for (let scope = 0; scope <= 4; scope++) {
    const up = SCOPES.filter(f => !f.hide({ scope, check: 0 }));
    assert.equal(up.length, scope ? 1 : 0);
    for (const f of up) for (const l of [{}, live]) assert.doesNotMatch(f.draw({ scope }, l).join(), /NaN|undefined|Infinity/, f.name);
  }
  for (const check of [1, 2]) assert.doesNotMatch(SCOPES[0].draw({ check }).join(), /NaN|undefined|Infinity/);
});

test('AgX stays finite where its run meets its room', () => {
  for (const o of [{ agxWhite: 3.2 }, { agxWhite: 5, agxSlope: 1.5 }, { agxBlack: 4, agxWhite: 10, agxSlope: 1.5 }]) {
    const t = gradeTable(gradeLook({ curve: 7, ...o }), 17);
    assert.ok(t.every(Number.isFinite), JSON.stringify(o));
  }
});
