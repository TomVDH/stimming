import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirNorm, systemParams, specOf, modesAll, gpuLayout, PRESETS } from '../../../emmerich/src/view/aqua/spectrum.js';

const G = 9.81;
// The spread integral as spectrumOf sums it: a full turn in 0.001 steps.
const numericSpread = (s) => { let d = 0; for (let t = -Math.PI; t < Math.PI; t += 0.001) d += Math.cos(t / 2) ** (2 * s) * 0.001; return d; };
// JONSWAP as spectrumOf writes it.
function jonswap(w, wp, gamma) {
  const sigma = w <= wp ? 0.07 : 0.09, r = Math.exp(-((w - wp) ** 2) / (2 * sigma * sigma * wp * wp));
  return (G * G / w ** 5) * Math.exp(-1.25 * (wp / w) ** 4) * gamma ** r;
}
// The variance alpha gives, summed as spectrumOf sums it.
const numericVariance = (p) => { let v = 0; for (let w = 0.01; w < 12; w += 0.001) v += p.alpha * jonswap(w, p.wp, p.gamma) * 0.001; return v; };
const maxGap = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
const peak = (a) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return m; };

test('dirNorm matches the numeric spread integral within 0.5%', () => {
  for (const s of [2, 4, 6, 20, 40, 160]) assert.ok(Math.abs(dirNorm(s) * numericSpread(s) - 1) < 0.005, `s ${s}`);
});
test('dirNorm stays finite for a spread of 200', () => assert.ok(Number.isFinite(dirNorm(200))));
test('systemParams alpha holds (hs/4)^2 of variance within 0.5%', () => {
  for (const gamma of [1, 3.3, 8.1]) for (const tp of [4, 12, 22]) {
    const p = systemParams({ hs: 3, tp, dir: 0, gamma, spread: 4 });
    assert.ok(Math.abs(numericVariance(p) / (3 / 4) ** 2 - 1) < 0.005, `${gamma} ${tp}`);
  }
});
test('specOf with seedPairs matches modesAll within 1% of the peak', () => {
  const L = gpuLayout(64), ref = modesAll('rough', L), out = specOf(PRESETS.rough.systems, L);
  for (let c = 0; c < 3; c++) assert.ok(maxGap(out[c], ref[c].spec) < 0.01 * peak(ref[c].spec), `cascade ${c}`);
});
test('specOf of no systems is all zero', () => {
  assert.ok(specOf([], gpuLayout(64)).every((a) => a.every((v) => v === 0)));
});
