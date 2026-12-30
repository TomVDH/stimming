import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createDrive } from '../shared/explosion-drive.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';
import { SURGE_FX } from '../shared/surge-fx.js';
import { BURSTS, SHOTS, STEP, desertAt, emit, framing, pulse } from '../shaderbench/spikes/explosion-shot.js';
import { smokeValues } from '../shaderbench/spikes/explosion-controls.js';
import {
  GRID, OIL, RIM, LAUNCH, RUPTURE, SECTIONS, sectionAt, directedShot, playbackBudget,
  oilExposure, oilFrame, shotWind, needsReplay, startShot, tuneShot,
} from '../shaderbench/spikes/explosion-directed.js';
import { ground } from '../shaderbench/spikes/explosion-land.js';

function drive(kind) {
  const ex = createDrive(THREE, { unit: 70, floor: 0, cell: 70 }, {
    gas() {}, lobes() {}, move() {}, wipe() {},
  });
  ex.start();
  if (directedShot(kind)) startShot(ex, directedShot(kind), smokeValues({}, kind), false);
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

test('minimum simulation keeps the world size, cue times and paused glare', () => {
  for (const original of [OIL, LAUNCH]) {
    const shot = directedShot(original.kind, true);
    const { grid } = shot;
    assert.equal(directedShot(original.kind), original);
    assert.equal(original.grid, GRID);
    assert.equal(grid.width, GRID.width);
    assert.equal(grid.up / grid.across, GRID.up / GRID.across);
    assert.ok(grid.across < GRID.across && grid.step > GRID.step && grid.pressure < GRID.pressure);
    for (const t of [shot.end, shot.still, ...Object.values(shot.marks)]) {
      assert.ok(Number.isInteger(t / grid.step));
    }
    const ex = drive(shot.kind);
    ex.clear();
    startShot(ex, shot, {}, false);
    const start = shot.kind === 'rocket' ? RUPTURE : 0;
    const steps = Math.ceil(start / grid.step) + 1;
    for (let i = 0; i < steps; i++) ex.step(grid.step);
    assert.ok(ex.light.flash > 0);
    const glare = ex.uniforms.uExK.value.y;
    tuneShot(ex, shot, { albedo: 0.3 }, false);
    assert.ok(Math.abs(ex.uniforms.uExK.value.y - glare) < 1e-8);
  }
  assert.equal(directedShot('eruption', true), null);
  assert.equal(directedShot('desert', true), null);
});

test('minimum playback adapts to slow frames and restores full resolution on pause', () => {
  assert.equal(playbackBudget(GRID), undefined);
  const grid = directedShot('rocket', true).grid;
  const draw = playbackBudget(grid);
  const first = draw(0, true, false, 1);
  for (let i = 1; i <= 30; i++) assert.equal(draw(i * 1000 / 30, true, false, 1), first);
  assert.equal(draw(3000, false, true, 1), first);
  assert.equal(draw(5000, true, false, 0.25), first);
  assert.equal(draw(6000, true, false, 1), first);
  const next = draw(6600, true, false, 1);
  assert.ok(next < first);
  assert.equal(draw(6800, false, false, 1), Infinity);
  assert.equal(draw(12000, true, false, 1), next);
  for (let i = 13; i <= 20; i++) assert.ok(draw(i * 1000, true, false, 1) > 0);
  assert.equal(draw(21000, true, false, 1), grid.budgets.at(-1));
});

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
  startShot(ex, OIL, {}, true);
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
  assert.ok(needsReplay('wind') && needsReplay('life'));
  assert.ok(!needsReplay('absorb') && !needsReplay('flame'));
  const glare = ex.uniforms.uExK.value.y;
  tuneShot(ex, OIL, { albedo: 0.25 }, false);
  assert.equal(ex.uniforms.uExK.value.y, glare);
  tuneShot(ex, OIL, { flame: 0, absorb: 0 }, false);
  assert.equal(ex.uniforms.uExK.value.y, 0);
  assert.equal(ex.uniforms.uExSm.value.x, 0);
  assert.equal(ex.age, age);
});

test('oil: the camera pulls back as the column rises', () => {
  assert.equal(shotWind(OIL, 0), 0);
  assert.ok(shotWind(OIL, OIL.wind) > 0);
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

test('launch pad: steam precedes rupture, then the jet feeds the wake', () => {
  const ex = drive('rocket');
  const { Steam, Rupture, Wake } = LAUNCH.marks;
  assert.ok(Steam < RUPTURE && RUPTURE < Rupture);
  for (let i = 0; i < Wake / GRID.step; i++) {
    ex.step(GRID.step);
    if (i * GRID.step < RUPTURE) {
      assert.equal(ex.light.flash, 0);
      assert.equal(ex.G.uBallK.value.w, 0);
    }
    if (i === Math.round(Steam / GRID.step)) assert.ok(ex.G.uGround.value.z > 0);
    if (i === Math.ceil(RUPTURE / GRID.step)) {
      assert.ok(ex.light.flash > 0 && ex.G.uBallK.value.w > 0);
      const glare = ex.uniforms.uExK.value.y;
      tuneShot(ex, LAUNCH, { albedo: 0.35 }, false);
      assert.ok(Math.abs(ex.uniforms.uExK.value.y - glare) < 1e-8);
    }
  }
  assert.equal(ex.G.uBallK.value.w, 0);
  assert.ok(ex.G.uJetK.value[0].z > 0);
  ex.clear();
  startShot(ex, LAUNCH, {}, true);
  for (let i = 0; i < Rupture / GRID.step; i++) {
    ex.step(GRID.step);
    assert.equal(ex.light.flash, 0);
  }
});

test('launch pad: replay puts every section back on its mount and the ground stops its fall', () => {
  for (const part of SECTIONS) {
    const mount = sectionAt(part, 0);
    assert.deepEqual(sectionAt(part, RUPTURE), mount);
    assert.equal(mount.y, part.y);
    const rest = sectionAt(part, LAUNCH.end);
    assert.ok(Math.abs(rest.y - part.radius) < 1e-6);
    assert.deepEqual(sectionAt(part, LAUNCH.marks.Wake), rest);
    for (let t = RUPTURE; t <= 8; t += GRID.step) {
      const { y, tilt } = sectionAt(part, t);
      assert.ok(y >= part.half * Math.abs(Math.cos(tilt)) + part.radius * Math.abs(Math.sin(tilt)));
    }
    assert.deepEqual(sectionAt(part, 0), mount);
  }
});

test('launch pad: independent controls, framing and exposure', () => {
  const defaults = { wind: LAUNCH.wind, ...LAUNCH.gas, ...LAUNCH.smoke };
  assert.deepEqual(smokeValues(defaults, 'rocket'), defaults);
  assert.equal(smokeValues({ wind: 0 }, 'rocket').wind, 0);
  assert.equal(smokeValues({}, 'oil').wind, OIL.wind);
  assert.ok(LAUNCH.exposure(LAUNCH.marks.Rupture) < LAUNCH.exposure(LAUNCH.marks.Steam));
  for (const aspect of [0.6, 1.6, 3]) {
    const wide = LAUNCH.frame(0, aspect, true);
    assert.deepEqual(wide, LAUNCH.frame(LAUNCH.end, aspect, false));
    for (const t of Object.values(LAUNCH.marks)) {
      const f = LAUNCH.frame(t, aspect, false);
      assert.ok(f.target + f.span / 2 > 1549 && f.target - f.span / 2 < 0);
      assert.ok(t <= LAUNCH.end && f.span <= wide.span);
    }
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
