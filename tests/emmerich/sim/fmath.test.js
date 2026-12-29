import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fsin, fcos, fexp, flog, fpow, fatan2 } from '../../../emmerich/src/sim/fmath.js';

const N = 10000;
const span = (a, b, i) => a + (b - a) * (i / (N - 1));

test('fsin and fcos match Math within 1e-6 on [-100, 100]', () => {
  for (let i = 0; i < N; i++) {
    const x = span(-100, 100, i);
    assert.ok(Math.abs(fsin(x) - Math.sin(x)) < 1e-6, `sin ${x}`);
    assert.ok(Math.abs(fcos(x) - Math.cos(x)) < 1e-6, `cos ${x}`);
  }
});

test('fexp matches Math.exp within 1e-6 relative on [-20, 20]', () => {
  for (let i = 0; i < N; i++) {
    const x = span(-20, 20, i);
    assert.ok(Math.abs(fexp(x) / Math.exp(x) - 1) < 1e-6, `exp ${x}`);
  }
});

test('flog matches Math.log within 1e-6 on (1e-6, 1e6]', () => {
  for (let i = 0; i < N; i++) {
    const x = 1e-6 * Math.pow(1e12, i / (N - 1));
    const ref = Math.log(x);
    assert.ok(Math.abs(flog(x) - ref) < 1e-6 * Math.max(1, Math.abs(ref)), `log ${x}`);
  }
});

test('fpow matches Math.pow within 1e-6 relative', () => {
  for (let i = 0; i < N; i++) {
    const a = span(1e-3, 100, i);
    const b = span(-4, 4, (i * 7919) % N);
    assert.ok(Math.abs(fpow(a, b) / Math.pow(a, b) - 1) < 1e-6, `pow ${a} ${b}`);
  }
});

test('fatan2 matches Math.atan2 within 1e-6 on a grid with axes', () => {
  for (let y = -50; y <= 50; y++) {
    for (let x = -50; x <= 50; x++) {
      assert.ok(Math.abs(fatan2(y, x) - Math.atan2(y, x)) < 1e-6, `atan2 ${y} ${x}`);
    }
  }
  assert.equal(fatan2(0, 0), 0);
});
