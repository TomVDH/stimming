import test from 'node:test';
import assert from 'node:assert/strict';
import { GIANT, giantBolt, giantDrive, OVER, strengthAt, THIN, tornAt } from '../volcano/giant.js';

/** Runs the drive at t with a stand-in for the plume. */
function drive(t, fresh = 0) {
  const out = { jets: [], choke: 0 };
  giantDrive({ jet: (i, at, axis, j) => { out.jets[i] = { at, axis, ...j }; }, choke: k => { out.choke = k; } }, t, [0, 1390, 0], fresh);
  return out;
}

test('the giant column rises, dies and hands the vent back', () => {
  assert.ok(drive(30).jets[0].smoke > 2);
  assert.equal(drive(OVER - 1).jets[0].smoke, 0);
  assert.ok(drive(30).choke === 0 && drive(OVER - 1).choke > 0);
  assert.ok(THIN < OVER && strengthAt(30) === 1 && strengthAt(OVER) === 0);
});

test('a blast of the hand feeds the column, also late', () => {
  assert.ok(drive(30, 1).jets[0].speed > drive(30).jets[0].speed);
  assert.ok(drive(OVER - 60, 1).jets[0].smoke > 0);
});

test('the side blast is short', () => {
  assert.ok(drive(6).jets[1].speed > 0);
  assert.equal(drive(25).jets[1].speed, 0);
});

test('the clouds tear open and close again', () => {
  assert.ok(tornAt(0) === 0 && tornAt(60) > 5000 && tornAt(OVER) === 0);
});

test('the vent and the jets stand in the gas box', () => {
  const { boxMin, cells, cell } = GIANT.gas;
  for (const t of [3, 30, 200]) for (const { at } of drive(t).jets) at.forEach((v, i) => assert.ok(v > boxMin[i] && v < boxMin[i] + cells[i] * cell, `${t} s, axis ${i}`));
});

test('an early bolt stays low, in the ash that stands by then', () => {
  for (let i = 0; i < 40; i++) {
    const W = { bolts: [], events: [] };
    giantBolt(W, 2000, 8);
    assert.ok(W.bolts[0].segs[0][0][1] < 2000 + 1100);
    assert.equal(W.events.length, 1);
  }
});
