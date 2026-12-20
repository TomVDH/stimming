// Grade: each tone curve against its published reference, the table against the maths, and the knobs at rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REC709, bradford, fromSrgb, invert3, luma, mul3, toSrgb, toXYZ } from '../shared/colourspace.js';
import { aces2, aces2Nits, aces2Tone } from '../shared/aces2.js';
import { SRGB_AP0, agxFit, agxSigmoid, toneCurve } from '../shared/tonemap.js';
import { CURVE_KEYS, CURVE_NAMES, GRADE_FX, GRADE_OFF, GRADE_RANGE, WHEELS, gradeBaked, gradeFromOutput, gradeIdle, gradeLook, gradeOn } from '../shared/grade-fx.js';
import { SKIN_HUE, balance, chromaGain, fromCct, fromOklab, gradeBefore, planckUv, toCct, toOklab, toWheel, uvToXy, whiteUv } from '../shared/gradecolour.js';
import { LUT_N, gradeColour, gradeTable, lutAt, lutLight, makeGradeLut, readTable, toHalf } from '../shared/gradelut.js';
import { PATCHES } from '../fxlab/testchart.js';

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
  for (const [k, d] of [['temp', 0.01], ['tint', 0.01], ['offset', 1e-5], ['lift', 1e-5], ['gain', 1e-5], ['gamma', 1e-5], ['liftC', 1e-5], ['gammaC', 1e-5], ['gainC', 1e-5], ['offsetC', 1e-5], ['contrast', 1e-5], ['sat', 1e-5], ['vib', 1e-5]]) {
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
  const G = { temp: 40, liftC: 0.4, liftH: 210, gainC: 0.3, gainH: 45, contrast: 1.2, sat: 1.15, vib: 0.3 };
  for (const c of [0, 5, 7]) {
    const v = gradeLook({ ...G, curve: c }), f = gradeColour(v), t = Array.from(toHalf(gradeTable(v)), float), rnd = dice(), off = [];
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
