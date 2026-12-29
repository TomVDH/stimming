// Explosion: the kinds' numbers and the blast's timeline (shared/explosion.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { billowWeight } from '../shared/billows-fx.js';
import { blastAt, giantVent, GIANT_TIME, shockAt, ventJet, ventTime } from '../shared/explosion.js';
import { EXPLOSION_FX, EXPLOSION_KINDS, EXPLOSION_V1, kindValues, paceOf } from '../shared/explosion-fx.js';

test('each kind sets known knobs, inside their range', () => {
  const rows = new Map(EXPLOSION_FX.rows.map(r => [r[0], r]));
  for (const [id, kind] of Object.entries(EXPLOSION_KINDS)) {
    for (const [k, x] of Object.entries(kind.values)) {
      const r = rows.get(k);
      assert.ok(r, `${id}: ${k}`);
      assert.ok(x >= r[2] && x <= r[3], `${id}.${k} = ${x}`);
    }
    assert.deepEqual(Object.keys(kindValues(id)).sort(), [...rows.keys()].sort());
  }
});

import { BENCH } from '../shaderbench/cards.js';

test('the card has moments and a preset for each kind', () => {
  const card = BENCH.explosion, loads = card.picks[0].loads;
  for (const kind of Object.keys(EXPLOSION_KINDS)) {
    const jump = card.chips({ kind, goes: 0, rate: 1, light: 0, pitch: 1, zoom: 1, show: 0 })[0][2];
    assert.ok(jump.length >= 4, kind);
    for (const k of ['light', 'zoom', 'pitch']) assert.equal(typeof loads[kind][k], 'number', `${kind}.${k}`);
  }
});

test('the card switches between the versions of the kinds that have two', () => {
  const card = BENCH.explosion, rows = new Map(EXPLOSION_FX.rows.map(r => [r[0], r]));
  for (const kind of Object.keys(EXPLOSION_KINDS)) {
    const v = { kind, goes: 0, rate: 1, light: 0, pitch: 1, zoom: 1, show: 0, version: 2 }, row = card.chips(v).find(r => r[0] === 'Version');
    assert.equal(!!row, kind in EXPLOSION_V1, kind);
    if (!row) continue;
    for (const [k, x] of Object.entries(EXPLOSION_V1[kind].values)) assert.ok(x >= rows.get(k)[2] && x <= rows.get(k)[3] && x !== kindValues(kind)[k], `${kind}.${k}`);
    row[2].forEach(([, , patch], i) => assert.deepEqual(patch, { version: i + 1, ...kindValues(kind, i + 1) }, kind));
    assert.deepEqual(card.model({ ...v, version: 1 }), kindValues(kind, 1), kind);
  }
  assert.equal(paceOf('ocean', 1), 0.5);
  assert.ok(blastAt('underwater', 5, 0.7, 70, 1).tube[0] > 2 * blastAt('underwater', 5, 0.7).tube[0]);
});

const BLASTS = Object.keys(EXPLOSION_KINDS).filter(k => k !== 'eruption' && k !== 'giant');

test('each blast flashes once, cools and ends', () => {
  for (const kind of BLASTS) {
    const full = Object.keys(blastAt('desert', 0, 0.7)).sort();
    assert.deepEqual(Object.keys(blastAt(kind, 1, 0.7)).sort(), full, `${kind}: a frame with a part missing`);
    let last = blastAt(kind, 0, 0.7), rises = last.flash > 0 ? 1 : 0;
    for (let t = 0.1; t < 120; t += 0.1) {
      const b = blastAt(kind, t, 0.7);
      if (b.flash > last.flash) { rises++; assert.ok(t >= b.start && last.flash === 0, `${kind}: a second flash at ${t}`); }
      last = b;
    }
    assert.equal(rises, 1, kind);
    assert.ok(last.flash < 1e-6 && last.heat < 1e-3, kind);
    assert.equal(last.on + last.dust + last.push + last.tube[2] + last.tube[3] + last.dome[2], 0, kind);
    assert.equal(last.jet, null, kind);
  }
});

test('a shock front slows to the speed of sound and fades', () => {
  const speed = t => (shockAt(t + 0.01, 0.7).radius - shockAt(t, 0.7).radius) / 0.01;
  assert.ok(speed(0) > 700 && Math.abs(speed(20) - 340) < 1);
  assert.equal(shockAt(0, 0.7).dust, 0);
  assert.ok(shockAt(2, 0.7).dust > 0.5 && shockAt(26, 0.7).dust === 0);
  assert.ok(shockAt(15, 0.7).shell < shockAt(2, 0.7).shell);
});

test('more yield makes a bigger blast and a longer eruption', () => {
  assert.ok(BLASTS.every(k => blastAt(k, 0, 1).radius > blastAt(k, 0, 0.2).radius));
  assert.ok(ventTime(1) > ventTime(0.2));
  assert.ok(ventJet(1, 1).speed > ventJet(0.2, 1).speed && ventJet(1, 1).speed > ventJet(1, 0).speed);
});

test('the two noise sets keep one strength through a turn, and a fresh set is hidden', () => {
  for (let t = 0; t <= 1; t += 0.05) assert.ok(Math.abs(billowWeight(t) ** 2 + billowWeight((t + 0.5) % 1) ** 2 - 1) < 1e-9, `at ${t}`);
  assert.ok(billowWeight(0) < 1e-9 && billowWeight(1) < 1e-9);
});

test('the card draws a kind on WebGPU only when the module has every part for it', async () => {
  const { NOT_YET } = await import('../shared/explosion-tsl.js');
  const card = BENCH.explosion, gpu = Object.keys(EXPLOSION_KINDS).filter(kind => !card.hide('backend', { kind }));
  assert.ok(gpu.includes(card.start.kind), 'it opens on WebGPU');
  for (const kind of gpu) assert.ok(!NOT_YET.includes(kind), kind);
  for (const kind of NOT_YET) assert.ok(kind in EXPLOSION_KINDS, kind);
});

test('a giant eruption opens wide, sinks and ends, in any unit', () => {
  const at = t => giantVent(1, t, 190);
  assert.ok(at(20).radius > 800 && at(20).radius > at(0).radius * 3);
  assert.ok(at(200).speed < at(20).speed && at(GIANT_TIME).smoke === 0);
  // Real columns of this kind left the vent at a few hundred m/s.
  let top = 0;
  for (let t = 0; t < GIANT_TIME; t++) top = Math.max(top, at(t).speed * EXPLOSION_KINDS.giant.pace);
  assert.ok(top > 150 && top < 300, `${top} m/s`);
  assert.ok(Math.abs(giantVent(1, 30, 70).radius / 70 - at(30).radius / 190) < 1e-9);
});
