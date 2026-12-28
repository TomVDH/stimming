import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createDrive } from '../shared/explosion-drive.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';
import { SURGE_FX } from '../shared/surge-fx.js';
import { BURSTS, SHOTS, STEP, desertAt, emit, framing, pulse } from '../shaderbench/spikes/explosion-shot.js';
import { smokeValues } from '../shaderbench/spikes/explosion-controls.js';
import { GRID, OIL, RIM, oilExposure, oilFrame, oilWind, rebuildOil, startOil, tuneOil } from '../shaderbench/spikes/explosion-oil.js';
import { ground } from '../shaderbench/spikes/explosion-land.js';

function drive(kind) {
  const ex = createDrive(THREE, { unit: 70, floor: 0, cell: 70 }, {
    gas() {}, lobes() {}, move() {}, wipe() {},
  });
  ex.start();
  if (kind === 'oil') startOil(ex, smokeValues({}, kind), false);
  else ex.set(SHOTS[kind].gas);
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

test('oil: the initial ball clears and the tank keeps feeding the fire', () => {
  const ex = drive('oil');
  ex.step(GRID.step);
  assert.ok(ex.light.flash > 0 && ex.G.uBallK.value.w > 0);
  assert.equal(ex.G.uJetP.value[0].y, RIM);
  const first = ex.G.uJetK.value[0].z;
  for (let i = 1; i < OIL.end / GRID.step; i++) ex.step(GRID.step);
  assert.equal(ex.G.uBallK.value.w, 0);
  assert.ok(ex.G.uJetK.value[0].z > 0 && ex.G.uJetK.value[0].z < first);
  ex.clear();
  startOil(ex, {}, true);
  ex.step(GRID.step);
  assert.equal(ex.light.flash, 0);
  assert.equal(ex.G.uJetK.value[0].z, first);
});

test('oil: settings round trip independently and appearance edits keep the clock', () => {
  const defaults = { wind: OIL.wind, ...OIL.gas, ...OIL.smoke };
  assert.deepEqual(smokeValues(defaults, 'oil'), defaults);
  assert.equal(smokeValues({ wind: 31 }, 'oil').wind, OIL.wind);
  assert.equal(smokeValues().wind, SHOTS.desert.crown.wind);
  const ex = drive('oil');
  ex.step(GRID.step);
  const age = ex.age;
  assert.ok(rebuildOil('wind') && rebuildOil('life'));
  assert.ok(!rebuildOil('absorb') && !rebuildOil('flame'));
  const glare = ex.uniforms.uExK.value.y;
  tuneOil(ex, { albedo: 0.25 }, false);
  assert.equal(ex.uniforms.uExK.value.y, glare);
  tuneOil(ex, { flame: 0, absorb: 0 }, false);
  assert.equal(ex.uniforms.uExK.value.y, 0);
  assert.equal(ex.uniforms.uExSm.value.x, 0);
  assert.equal(ex.age, age);
});

test('oil: the camera pulls back as the column rises', () => {
  assert.equal(oilWind(0), 0);
  assert.ok(oilWind(OIL.wind) > 0);
  assert.ok(oilExposure(OIL.marks.Ignition) < oilExposure(OIL.marks.Plume));
  for (const aspect of [0.6, 1.6, 3]) {
    let last = oilFrame(0, aspect, false);
    for (const t of Object.values(OIL.marks)) {
      const f = oilFrame(t, aspect, false);
      assert.ok(Number.isInteger(t / GRID.step) && t <= OIL.end);
      assert.ok(f.span > last.span && f.target > last.target);
      assert.ok(f.target - f.span / 2 < 0);
      last = f;
    }
    assert.deepEqual(oilFrame(OIL.end, aspect, false), oilFrame(0, aspect, true));
  }
});

test('desert: the rise holds until Cap and the wind carries a quieter Crown', () => {
  const { marks, gas, wind, crown, end } = SHOTS.desert;
  const initial = desertAt(marks.Cap);
  assert.deepEqual(desertAt(0), initial);
  assert.equal(initial.wind, wind);
  for (const k of Object.keys(initial.gas)) assert.equal(initial.gas[k], gas[k]);
  const last = desertAt(marks.Crown);
  assert.deepEqual({ ...last.gas, wind: last.wind }, crown);
  assert.deepEqual(desertAt(end), last);
  assert.ok(last.wind > wind && last.gas.life > gas.life);
  for (const k of ['boil', 'turbulence', 'vorticity']) assert.ok(last.gas[k] < gas[k]);
  let previous = initial;
  for (let i = marks.Cap / STEP + 1; i <= marks.Crown / STEP; i++) {
    const next = desertAt(i * STEP);
    assert.ok(next.wind > previous.wind && next.gas.life > previous.gas.life);
    for (const k of ['boil', 'turbulence', 'vorticity']) assert.ok(next.gas[k] < previous.gas[k]);
    previous = next;
  }
});

test('desert: stored overrides round-trip, respect limits and leave the preset alone', () => {
  const defaults = smokeValues();
  assert.deepEqual(defaults, { ...SHOTS.desert.crown, albedo: SHOTS.desert.gas.albedo });
  const edited = { wind: 0, boil: 0, vorticity: 0, turbulence: 0, life: 60, albedo: 0.1 };
  assert.deepEqual(smokeValues(JSON.parse(JSON.stringify(edited))), edited);
  assert.deepEqual(smokeValues({ wind: -1, life: 61, albedo: '0', flame: 2, boil: NaN }), defaults);
  assert.equal(smokeValues({ vorticity: 0.517 }).vorticity, 0.5);
  assert.deepEqual(desertAt(13, edited), desertAt(13));
  assert.deepEqual(desertAt(38, edited), { wind: 0, gas: { boil: 0, vorticity: 0, turbulence: 0, life: 60 } });
  assert.deepEqual(smokeValues(), defaults);
});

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
