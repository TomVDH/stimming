// The Sky and weather system (shared/system-skyweather.ts): any subset of modules joins, and each gets its signals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSkyWeather, SKYWEATHER, systemRows } from '../shared/system-skyweather.js';
import { WETPANE } from '../shared/system-wetpane.js';
import { SEASTATE } from '../shared/system-seastate.js';
import { SIGNALS } from '../shared/signals.js';
import { makeConditions } from '../shared/conditions.js';
import { dayAt, dayClock } from '../shared/daytime.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { SEA_FX } from '../shared/water-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { GLASS_FX } from '../shared/glass-fx.js';
import { WETGROUND_FX } from '../shared/wetground-fx.js';
import { FOG_FX } from '../shared/fog-fx.js';

const FRONTS = { daytime: DAYTIME_FX, weather: WEATHER_FX, clouddeck: CLOUDDECK_FX, sea: SEA_FX, precip: PRECIP_FX, glass: GLASS_FX, wetground: WETGROUND_FX, fog: FOG_FX };
/** Stub modules that record their calls. */
const stubs = () => {
  const calls = { clouddeck: [], sea: [], precip: [], glass: [] };
  return {
    calls,
    clouddeck: { set: v => calls.clouddeck.push(['set', v]), move: (t, travel) => calls.clouddeck.push(['move', t, travel]), light: l => calls.clouddeck.push(['light', l]) },
    sea: { set: v => calls.sea.push(['set', v]) },
    precip: (now, dt) => calls.precip.push([now.wind, now.rain, dt]),
    glass: (now, dt) => calls.glass.push([now.paneRain, now.paneMist, dt]),
  };
};
const drivers = () => ({ day: dayClock({ hour: 18.3 }), weather: makeConditions({ storm: 0.7, fog: 0.1 }) });

test('the system names fronts that exist, and its roots are their rows', () => {
  for (const id of SKYWEATHER.modules) assert.equal(FRONTS[id]?.id, id, `${id}: no front`);
  for (const id of SKYWEATHER.drivers) assert.equal(FRONTS[id].role, 'driver', `${id}: not a driver`);
  for (const r of SKYWEATHER.roots) { const [id, key] = r.split('.'); assert.ok(FRONTS[id].rows.some(x => x[0] === key), r); }
});

test('every signal a module takes has a driver that gives it', () => {
  // Pane drops takes paneWet and paneSpeed in the Wet pane system only; the sea takes seaState in the Sea system only.
  const given = new Set(['dt', ...WETPANE.gives, ...SEASTATE.gives, ...SKYWEATHER.drivers.flatMap(id => FRONTS[id].gives)]);
  for (const id of SKYWEATHER.modules) for (const s of Object.keys(FRONTS[id].takes ?? {})) assert.ok(given.has(s), `${id} takes ${s}; no driver gives it`);
});

test('the drivers give every signal that their fronts name', () => {
  const env = makeSkyWeather(drivers());
  env.to(3);
  for (const id of SKYWEATHER.drivers) for (const s of FRONTS[id].gives) assert.notEqual(env.now[s], undefined, `${id} gives ${s}`);
  for (const s of Object.keys(env.now)) assert.ok(SIGNALS[s], `${s} is no signal`);
});

test('every subset of the modules joins, and only the joined ones get calls', () => {
  const ids = ['clouddeck', 'sea', 'precip', 'glass'];
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const s = stubs(), env = makeSkyWeather(drivers()), pick = ids.filter((_, i) => mask >> i & 1);
    env.join(Object.fromEntries(pick.map(id => [id, s[id]])));
    env.to(1); env.to(1.5);
    assert.deepEqual(env.joined, pick);
    for (const id of ids) assert.equal(s.calls[id].length > 0, pick.includes(id), `${pick.join('+') || 'none'}: ${id}`);
  }
});

test('the cloud deck gets the weather\u2019s cover and travel and the day\u2019s light; the sea gets the storm', () => {
  const s = stubs(), d = drivers(), env = makeSkyWeather(d);
  env.join({ clouddeck: s.clouddeck, sea: s.sea });
  env.to(10);
  const last = name => s.calls.clouddeck.filter(c => c[0] === name).at(-1);
  assert.equal(last('set')[1].cover, d.weather.air.clouds);
  assert.equal(last('move')[1], 10);
  assert.equal(last('move')[2], d.weather.travel);
  assert.deepEqual(last('light')[1].dir, d.day.at().key);
  assert.equal(s.calls.sea.at(-1)[1].weather, 0.7);
});

test('rain and the clouds go the same way as the wind', () => {
  const env = makeSkyWeather(drivers());
  env.to(0); env.to(20);
  const { wind, windDirection: dir, cloudTravel: travel } = env.now;
  assert.ok(wind.x * dir.x + wind.z * dir.z > 0, 'the wind blows downwind');
  assert.ok(travel.low.x * dir.x + travel.low.z * dir.z > 0, 'the clouds move downwind');
});

test('a missing driver gives no signals and no calls for them', () => {
  const s = stubs(), env = makeSkyWeather({ day: dayAt(12) });
  env.join({ clouddeck: s.clouddeck, sea: s.sea });
  env.to(1);
  assert.equal(env.now.storm, undefined);
  assert.equal(env.now.hour, 12);
  assert.deepEqual(s.calls.clouddeck.map(c => c[0]), ['light', 'light']);
  assert.equal(s.calls.sea.length, 0);
  const none = makeSkyWeather();
  none.to(1);
  assert.deepEqual(Object.keys(none.now), ['dt']);
});

test('a module with take() needs no adapter; an unknown id and a bare instance fail at join', () => {
  const got = [], env = makeSkyWeather(drivers());
  env.join({ precip: { take: (now, dt) => got.push([now.rain, dt]) } });
  env.to(2);
  assert.equal(got.length, 2);
  assert.throws(() => env.join({ lava: {} }), /no module/);
  assert.throws(() => env.join({ precip: {} }), /joins as a function/);
  env.leave('precip'); env.to(3);
  assert.equal(got.length, 2);
});

test('a toy\u2019s light recipe replaces the staged light', () => {
  const s = stubs(), env = makeSkyWeather({ ...drivers(), light: now => ({ dir: now.moon, gain: 2 }) });
  env.join({ clouddeck: s.clouddeck });
  assert.equal(s.calls.clouddeck.find(c => c[0] === 'light')[1].gain, 2);
});

test('the Dev rows hold the roots first, then one group for each joined front', () => {
  const values = {}, seen = [];
  const rows = systemRows(SKYWEATHER, { daytime: DAYTIME_FX, weather: WEATHER_FX, clouddeck: CLOUDDECK_FX }, values, (id, k, v) => seen.push([id, k, v]));
  assert.deepEqual(rows.slice(0, 3).map(r => r.id), ['daytime.hour', 'weather.storm', 'weather.fog']);
  const ids = rows.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length, 'no row twice');
  assert.ok(ids.some(id => id.startsWith('clouddeck.')));
  assert.ok(!ids.some(id => id.startsWith('sea.') || id.startsWith('precip.')), 'an absent front gives no rows');
  rows[1].onInput(0.9);
  assert.deepEqual(seen, [['weather', 'storm', 0.9]]);
  assert.equal(values.weather.storm, 0.9);
});

test('wet ground takes the water on the ground, the rain and the clock', () => {
  const got = [], weather = makeConditions({ storm: 0.7 });
  const env = makeSkyWeather({ weather }).join({ wetground: now => got.push([now.wet, now.rain, now.time]) });
  env.to(3);
  assert.deepEqual(got.at(-1), [weather.wet, weather.air.air, 3]);
  assert.ok(got.at(-1)[0] > 0.55);
});

test('fog takes the key light, the sky fill, the wind and the clock', () => {
  const got = [], weather = makeConditions({ storm: 0.7 }), day = dayClock({ hour: 18.3 });
  const env = makeSkyWeather({ day, weather }).join({ fog: (now, dt) => got.push([now.key, now.keyColour, now.ambient, now.wind, now.time, dt]) });
  env.to(2); env.to(5);
  const [key, colour, fill, wind, time, dt] = got.at(-1);
  assert.equal(key.length, 3); assert.equal(colour.length, 3); assert.equal(fill.length, 3);
  assert.ok(Math.hypot(wind.x, wind.z) > 0);
  assert.deepEqual([time, dt], [5, 3]);
});
