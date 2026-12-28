// The Sea system (shared/system-seastate.ts): the open sea or the lake joins, and each gets its signals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSea, SEASTATE, SEA_GRAIN } from '../shared/system-seastate.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { makeConditions } from '../shared/conditions.js';
import { weather as weatherAt } from '../shared/weather.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { SEA_FX, WATER_FX } from '../shared/water-fx.js';
import { BLOCKWATER_FX } from '../shared/diorama/water-fx.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';

const FRONTS = { weather: WEATHER_FX, sea: SEA_FX, water: WATER_FX, blockwater: BLOCKWATER_FX };
/** A stub sea with the bundle's own call. */
const stub = () => ({ sets: [], set(v) { this.sets.push(v.weather); } });

test('the system names fronts that exist, and its roots are their rows', () => {
  for (const id of SEASTATE.modules) assert.equal(FRONTS[id]?.id, id, `${id}: no front`);
  for (const id of SEASTATE.drivers) assert.equal(FRONTS[id].role, 'driver', `${id}: not a driver`);
  for (const r of SEASTATE.roots) { const [id, key] = r.split('.'); assert.ok(FRONTS[id].rows.some(x => x[0] === key), r); }
  for (const id of SEASTATE.modules) assert.ok(SEASTATE.use[id], `${id}: no code to copy`);
});

test('every signal the water takes has the weather, the daytime or the system that gives it', () => {
  // The block water reads its light from the kit's lamps, which the daytime sets.
  const given = new Set(['dt', ...DAYTIME_FX.gives, ...SEASTATE.gives, ...SEASTATE.drivers.flatMap(id => FRONTS[id].gives)]);
  for (const id of SEASTATE.modules) for (const s of Object.keys(FRONTS[id].takes ?? {})) assert.ok(given.has(s), `${id} takes ${s}; nothing gives it`);
});

test('every subset of the waters joins, and only the joined ones get calls', () => {
  for (let mask = 0; mask < 4; mask++) {
    const sea = stub(), lake = [], sys = makeSea({ weather: makeConditions({ storm: 0.6 }) });
    if (mask & 1) sys.join({ sea });
    if (mask & 2) sys.join({ water: now => lake.push(now.seaTime) });
    sys.to(1); sys.to(2);
    assert.deepEqual(sys.joined, [mask & 1 && 'sea', mask & 2 && 'water'].filter(Boolean));
    assert.equal(sea.sets.length > 0, !!(mask & 1));
    assert.equal(lake.length > 0, !!(mask & 2));
  }
});

test('the block water joins as an object with its own take', () => {
  const got = [], sys = makeSea({ weather: makeConditions({ storm: 0.6 }) });
  sys.join({ blockwater: { take: now => got.push(now.seaTime) } });
  sys.to(1); sys.to(2);
  assert.ok(got.length >= 2);
});

test('with no weather the sea is calm', () => {
  const sea = stub(), sys = makeSea();
  sys.join({ sea });
  sys.to(1);
  assert.equal(sys.now.seaState, 0);
  assert.deepEqual(sea.sets, [0]);
});

test('the sea state is the storm, and a sea gets it once while it holds', () => {
  const weather = makeConditions({ storm: 0.7 }), sea = stub(), sys = makeSea({ weather });
  sys.join({ sea });
  for (let t = 1; t < 10; t++) sys.to(t);
  assert.equal(sys.now.seaState, 0.7);
  assert.deepEqual(sea.sets, [0.7], 'each set() builds the spectra again');
});

test('a change under the grain does not reach the sea; a larger one does', () => {
  const weather = makeConditions({ storm: 0.5 }), sea = stub(), sys = makeSea({ weather });
  sys.join({ sea });
  weather.set({ storm: 0.5 + SEA_GRAIN / 2 });
  sys.to(1);
  assert.equal(sea.sets.length, 1);
  weather.set({ storm: 0.5 + SEA_GRAIN * 2 });
  sys.to(2);
  assert.deepEqual(sea.sets, [0.5, 0.5 + SEA_GRAIN * 2]);
});

test('the toy\u2019s own recipe stands in for the storm, held to 0 and 1', () => {
  let shelter = 0.6;
  const sea = stub(), sys = makeSea({ weather: makeConditions({ storm: 0.8 }), state: now => now.storm * shelter });
  sys.join({ sea });
  assert.ok(Math.abs(sys.now.seaState - 0.48) < 1e-9);
  shelter = 5;
  sys.to(1);
  assert.equal(sys.now.seaState, 1);
});

test('the water clock runs at its pace', () => {
  const sys = makeSea({ pace: 0.6 });
  sys.to(10); sys.to(12);
  assert.ok(Math.abs(sys.now.seaTime - 1.2) < 1e-9, `the first to() sets the start: ${sys.now.seaTime}`);
});

test('the lake takes the weather\u2019s own slopes, grouping and rings', () => {
  const weather = makeConditions({ storm: 0.6, fog: 0.3 }), sys = makeSea({ weather }), w = weatherAt(0.6, { fog: 0.3 });
  let got;
  sys.join({ water: now => { got = now; } });
  sys.to(1);
  assert.equal(got.lakeSwell, w.swell);
  assert.equal(got.lakeChop, w.chop);
  assert.equal(got.lakeSets, w.sets);
  assert.equal(got.rings, w.rings);
  assert.ok(got.lakeSwell > 0 && got.lakeChop > 0);
});

test('from: the scene\u2019s Sky and weather gives its signals, and the sea state stays in this system', () => {
  const env = makeSkyWeather({ weather: makeConditions({ storm: 0.5 }) }), sys = makeSea({ from: env });
  env.to(3); sys.to(3);
  assert.equal(sys.now.seaState, 0.5);
  assert.equal(sys.now.lakeChop, env.now.lakeChop);
  assert.ok(env.now.lakeChop > 0);
  assert.equal(env.now.seaState, undefined);
});

test('a sea leaves, and no more calls reach it', () => {
  const weather = makeConditions({ storm: 0.2 }), sea = stub(), sys = makeSea({ weather });
  sys.join({ sea });
  sys.leave('sea');
  weather.set({ storm: 0.9 });
  sys.to(1);
  assert.deepEqual(sea.sets, [0.2]);
});
