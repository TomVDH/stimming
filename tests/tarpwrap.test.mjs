// Tarp wrap sim: ties hold, the sheet stays bounded, a gust moves it.
// Run: node --test tests/tarpwrap.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTarp, settle, gust, stepTarp, windAt, COLS, ROWS, WIDE, TOP, H, BAY, BAYS, LIFT, LIFTS } from '../tarpwrap/sim.js';

const bounds = s => {
  let lo = Infinity, hi = -Infinity;
  for (let p = 0; p < s.n; p++) {
    assert.ok(Number.isFinite(s.x[p]) && Number.isFinite(s.y[p]) && Number.isFinite(s.z[p]), `point ${p} is finite`);
    lo = Math.min(lo, s.z[p]); hi = Math.max(hi, s.z[p]);
  }
  return [lo, hi];
};

test('the grid covers the face', () => {
  const s = makeTarp();
  assert.equal(s.n, COLS * ROWS);
  assert.ok(Math.abs(s.x[0] + WIDE / 2) < 1e-6);
  assert.ok(Math.abs(s.x[COLS - 1] - WIDE / 2) < 1e-5);
  assert.equal(s.y[0], TOP);
});

test('a storm keeps the sheet finite and near the scaffold', () => {
  const s = makeTarp();
  settle(s, 30 / H);
  const [lo, hi] = bounds(s);
  assert.ok(lo >= -0.3 - 1e-6, `sheet stays in front of the wall: ${lo}`);
  assert.ok(hi < 1.6, `sheet stays near the tubes: ${hi}`);
  assert.ok(hi > 0.08, `sheet fills: ${hi}`);
});

test('ties do not move and tubes stop the sheet', () => {
  const s = makeTarp();
  const tie = [];
  for (let p = 0; p < s.n; p++) if (!s.inv[p]) tie.push([p, s.x[p], s.y[p]]);
  assert.ok(tie.length >= 40);
  settle(s, 8 / H);
  for (const [p, x, y] of tie) assert.deepEqual([s.x[p], s.y[p], s.z[p]], [x, y, 0]);
});

// The deepest the sheet may sit over a tube's axis.
// The page draws the sheet 0.03 out; a tube's radius is 0.024.
const OVER = -0.006;
// The sheet's depth where a link crosses a tube line, or null.
const across = (a0, a1, z0, z1, line) => (a0 - line) * (a1 - line) > 0 || a0 === a1 ? null : z0 + (z1 - z0) * (line - a0) / (a1 - a0);
const behind = s => {
  const bad = [];
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
    const p = i * COLS + j;
    if (j < COLS - 1) for (let k = 0; k <= BAYS; k++) {
      const z = across(s.x[p], s.x[p + 1], s.z[p], s.z[p + 1], k * BAY - WIDE / 2);
      if (z !== null && z < OVER) bad.push(`standard ${k}: ${z.toFixed(3)}`);
    }
    if (i < ROWS - 1) for (let k = 1; k <= LIFTS + 1; k++) {
      const q = p + COLS;
      const z = across(s.y[p], s.y[q], s.z[p], s.z[q], k * LIFT);
      if (z !== null && z < OVER && Math.abs(s.x[p]) <= WIDE / 2) bad.push(`ledger ${k}: ${z.toFixed(3)}`);
    }
  }
  return bad;
};

test('the sheet never passes behind a tube', () => {
  const s = makeTarp();
  settle(s, 2 / H);
  for (let i = 0; i < 24; i++) {
    const a = i * 1.3;
    gust(s, Math.cos(a) * 6, 6 + Math.sin(a) * 3, -Math.cos(a), Math.sin(a * 2), 1);
    for (let f = 0; f < 6; f++) {
      settle(s, 0.12 / H);
      const bad = behind(s);
      assert.equal(bad.length, 0, `gust ${i}: ${bad.slice(0, 4).join(', ')}`);
    }
  }
});

test('hard gusts from every side stay bounded', () => {
  const s = makeTarp();
  settle(s, 2 / H);
  for (let i = 0; i < 12; i++) {
    const a = i * 1.3;
    gust(s, Math.cos(a) * 6, 6 + Math.sin(a) * 3, -Math.cos(a), Math.sin(a * 2), 1);
    settle(s, 0.7 / H);
    bounds(s);
  }
  assert.ok(s.gusts.length <= 4);
  const [, hi] = bounds(s);
  assert.ok(hi < 1.8, `gusts stay bounded: ${hi}`);
});

test('a gust raises the wall wind at its front, then dies', () => {
  const s = makeTarp();
  const calm = windAt(s, 0, 6)[2];
  gust(s, -4.5, 6, 1, 0, 1);
  s.t += 0.5;
  assert.ok(windAt(s, 0, 6)[2] > calm + 5);
  settle(s, 6 / H);
  assert.equal(s.gusts.length, 0);
});

test('stepTarp runs fixed steps and drops a long frame', () => {
  const s = makeTarp();
  assert.equal(stepTarp(s, 1 / 60), 2);
  assert.equal(stepTarp(s, 1), 5);
  assert.equal(s.acc, 0);
});
