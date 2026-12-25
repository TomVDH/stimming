import test from 'node:test';
import assert from 'node:assert/strict';
import { BAY, bayWeather, makeBayLight } from '../shared/bay-light.js';
import { SEA_WIND, windAt } from '../shared/weather.js';
import { pfRain, pfMotion } from '../shared/precipfield.js';
import * as gl from '../shared/atmosphere-gl.js';
import * as tsl from '../shared/atmosphere-tsl.js';
import { seaState } from '../shared/ocean-recipe.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { fxValues } from '../shared/fxrows.js';
import { BENCH } from '../shaderbench/cards.js';
import { sideValues, startValues } from '../shaderbench/values.js';

test('Albedo and the three cards open on the same dry afternoon', () => {
  const air = bayWeather(), deck = fxValues(CLOUDDECK_FX, 'albedo');
  assert.deepEqual([air.drops, air.dimples, air.fogD, air.thick], [0, 0, 0, 1]);
  assert.equal(air.cover, 0.254);
  assert.equal(deck.cover, air.cover);
  for (const name of ['weather', 'daytime', 'clouds']) {
    const v = startValues(name), toy = sideValues(BENCH[name], 'toy:albedo', v).values;
    assert.equal(v.hour, 17 + 10 / 60);
    assert.equal(toy.hour, v.hour);
    const keys = name === 'clouds' ? deck : name === 'weather' ? { storm: 0.13, fog: 0 } : {};
    for (const [key, x] of Object.entries(keys)) assert.deepEqual([v[key], toy[key]], [x, x]);
  }
});

test('fog stills the storm sea without clearing the deck or stopping rain', () => {
  const storm = bayWeather(1), fog = bayWeather(1, BAY.fogMax);
  assert.equal(storm.sea, 0.6);
  assert.equal(fog.cover, storm.cover);
  assert.equal(fog.drops, 1);
  assert.ok(fog.thick > storm.thick && fog.sunK < storm.sunK && fog.wind < storm.wind);
  const breaking = w => seaState(w.sea, { stormFft: 0.1 }).break;
  assert.equal(breaking(bayWeather(0.5)), 0);
  assert.ok(breaking(storm) > breaking(fog) && breaking(fog) > 0);
});

test('bay fog reduces the sideways rain speed once, without changing fall', () => {
  const storm = bayWeather(1), fog = bayWeather(1, BAY.fogMax);
  const sample = (air, t) => pfMotion()(1, windAt(air.wind, { t, direction: BAY.direction }), pfRain(air.drops));
  const mean = sample(storm);
  // 80 percent of a 14 m/s wind, the way the sea rolls.
  assert.ok(Math.abs(mean.x - 11.2 * SEA_WIND.x) < 1e-12 && Math.abs(mean.z - 11.2 * SEA_WIND.z) < 1e-12);
  for (const t of [0, BAY.time, BAY.time + 8]) {
    const a = sample(storm, t), b = sample(fog, t);
    assert.equal(a.fall, b.fall);
    assert.ok(Math.abs(b.vx / a.vx - 0.68) < 1e-12);
    assert.ok(Math.abs(b.vz / a.vz - 0.68) < 1e-12);
  }
});

// Exercise each renderer's CPU transmission without a GPU.
function lighting(backend) {
  let sky;
  const bake = { render: v => { sky = v; }, sunShare: () => [1, 1, 1] };
  const light = makeBayLight([0.6, -0.8], bake, backend.hazeSun, backend.smokeSun);
  return (hour, summer, air) => {
    const { expo, haze, smoke } = BAY;
    const frame = light({ hour, summer, expo, haze, smoke }, air);
    return { ...frame, bake: sky };
  };
}

test('the sky, deck and shadow box agree across both sun paths and night', () => {
  const toy = lighting(gl), lab = lighting(tsl);
  for (const [hour, summer] of [[BAY.hour, 0], [18.24, 0], [21.29, 1], [0, 0]]) {
    for (const w of [bayWeather(), bayWeather(1, 0.4)]) {
      const l = toy(hour, summer, w);
      assert.deepEqual(lab(hour, summer, w), l);
      assert.ok(Math.abs(l.bake.eyeKm - 0.06162) < 1e-12);
      assert.equal(l.bake.haze, l.cloud.haze);
      assert.ok([...l.shadeBox, ...l.key, ...l.fogLight, l.cloud.gain].every(Number.isFinite));
      assert.deepEqual(l.cloud.dir, hour === 0 ? l.moon : l.sun);
    }
  }
  assert.ok(toy(20, 0, bayWeather()).sun[1] < 0);
  assert.ok(toy(20, 1, bayWeather()).sun[1] > 0);
  assert.equal(toy(0, 0, bayWeather()).lamp, 1);
});
