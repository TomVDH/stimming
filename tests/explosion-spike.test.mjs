import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createDrive } from '../shared/explosion-drive.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';
import { SURGE_FX } from '../shared/surge-fx.js';
import { BURSTS, SHOTS, STEP, emit, framing, pulse } from '../shaderbench/spikes/explosion-shot.js';
import { ground } from '../shaderbench/spikes/explosion-land.js';

function drive(kind) {
  const ex = createDrive(THREE, { unit: 70, floor: 0, cell: 70 }, {
    gas() {}, lobes() {}, move() {}, wipe() {},
  });
  ex.start();
  ex.set(SHOTS[kind].gas);
  return ex;
}

for (const [kind, shot] of Object.entries(SHOTS)) {
  test(`${kind}: every preset fits its front and each mark is reachable`, () => {
    for (const [front, values] of [[EXPLOSION_FX, shot.gas], [SURGE_FX, shot.flow]]) {
      for (const [name, value] of Object.entries(values)) {
        const row = front.rows.find(r => r[0] === name);
        assert.ok(row && value >= row[2] && value <= row[3], name);
      }
    }
    for (const t of [shot.still, ...Object.values(shot.marks)]) {
      assert.ok(t >= 0 && t <= shot.end && Number.isInteger(t / STEP));
    }
    for (const aspect of [0.6, 1.6, 3]) {
      const wide = framing(kind, 0, aspect, true);
      assert.deepEqual(framing(kind, shot.end, aspect, false), wide);
      assert.ok(wide.span > framing(kind, 0, aspect, false).span);
    }
  });
}

test('desert: the flash respects reduced motion and the stem follows the ball', () => {
  const ex = drive('desert');
  emit(ex, 'desert', 0, false);
  assert.ok(ex.light.flash > 0 && ex.G.uBallK.value.w > 0);
  emit(ex, 'desert', 0, true);
  assert.equal(ex.light.flash, 0);
  emit(ex, 'desert', 5, true);
  assert.equal(ex.G.uBallK.value.w, 0);
  assert.ok(ex.G.uJetK.value[0].z > 0 && ex.shock.uExFrontK.value.y > 0);
  emit(ex, 'desert', SHOTS.desert.end, false);
  assert.equal(ex.G.uJetK.value[0].z, 0);
  assert.equal(ex.shock.uExFrontK.value.y, 0);
});

test('eruption: each burst feeds the vent, then the source shuts off', () => {
  const ex = drive('eruption');
  for (const t of BURSTS) {
    assert.ok(pulse(t) > pulse(t - STEP));
    emit(ex, 'eruption', t, false);
    assert.ok(ex.G.uJetK.value[0].z > 0);
    assert.equal(ex.light.flash, 0);
    const axis = ex.G.uJetA.value[0];
    assert.ok(Math.abs(Math.hypot(axis.x, axis.y, axis.z) - 1) < 1e-6);
  }
  emit(ex, 'eruption', SHOTS.eruption.end, false);
  assert.equal(ex.G.uJetK.value[0].z, 0);
  assert.equal(ex.light.heat, 0);
});

test('ground: a level basin for the shock and a raised rim around the vent', () => {
  const basin = ground('desert'), volcano = ground('eruption');
  for (let i = 0; i < 24; i++) {
    const x = Math.sin(i), z = Math.cos(i);
    assert.equal(basin(x * 3800, z * 3800), 0);
    assert.ok(volcano(260 * x, 260 * z) > volcano(0, 0));
    assert.ok(volcano(260 * x, 260 * z) > volcano(2100 * x, 2100 * z));
  }
});
