// The Smoke, gas and fire system (shared/system-smokefire.ts): any subset of modules joins, and each gets the place's light and wind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSmokeFire, SMOKEFIRE } from '../shared/system-smokefire.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { makeConditions } from '../shared/conditions.js';
import { dayAt, dayClock } from '../shared/daytime.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { FIRE_FX } from '../shared/fire-fx.js';
import { JET_FX } from '../shared/jet-fx.js';
import { BILLOWS_FX } from '../shared/billows-fx.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';

const FRONTS = { daytime: DAYTIME_FX, weather: WEATHER_FX, fire: FIRE_FX, jet: JET_FX, billows: BILLOWS_FX, explosion: EXPLOSION_FX };
/** A value that records what it was set to. */
const cell = () => { const c = { v: null, set: (...v) => { c.v = v; }, setRGB: (...v) => { c.v = v; } }; return c; };
/** Stub modules with the real modules' own names. */
const stubs = () => {
  const gas = () => ({ u: { wind: { value: cell() } } });
  const billows = { u: { sunDir: { value: cell() }, sun: { value: cell() }, sky: { value: cell() } }, lit: 0, light() { billows.lit++; } };
  const explosion = { sunDir: cell(), sun: cell(), sky: cell(), wind: cell(), lit: 0, relight() { explosion.lit++; } };
  return { fire: gas(), jet: gas(), billows, explosion };
};
const drivers = () => ({ day: dayClock({ hour: 18.3 }), weather: makeConditions({ storm: 0.7 }) });
const touched = { fire: m => m.u.wind.value.v, jet: m => m.u.wind.value.v, billows: m => m.u.sunDir.value.v, explosion: m => m.sunDir.v };

test('the system names fronts that exist, and its roots are their rows', () => {
  for (const id of SMOKEFIRE.modules) assert.equal(FRONTS[id]?.id, id, `${id}: no front`);
  for (const id of SMOKEFIRE.drivers) assert.equal(FRONTS[id].role, 'driver', `${id}: not a driver`);
  for (const r of SMOKEFIRE.roots) { const [id, key] = r.split('.'); assert.ok(FRONTS[id].rows.some(x => x[0] === key), r); }
  for (const id of SMOKEFIRE.modules) assert.ok(SMOKEFIRE.use[id], `${id}: no code to copy`);
});

test('every signal a module takes has a driver that gives it', () => {
  const given = new Set(['dt', ...SMOKEFIRE.drivers.flatMap(id => FRONTS[id].gives)]);
  for (const id of SMOKEFIRE.modules) for (const s of Object.keys(FRONTS[id].takes ?? {})) assert.ok(given.has(s), `${id} takes ${s}; no driver gives it`);
});

test('every subset of the modules joins, and only the joined ones get values', () => {
  const ids = ['fire', 'jet', 'billows', 'explosion'];
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const s = stubs(), air = makeSmokeFire(drivers()), pick = ids.filter((_, i) => mask >> i & 1);
    air.join(Object.fromEntries(pick.map(id => [id, s[id]])));
    air.to(1); air.to(1.5);
    assert.deepEqual(air.joined, pick);
    for (const id of ids) assert.equal(touched[id](s[id]) !== null, pick.includes(id), `${pick.join('+') || 'none'}: ${id}`);
  }
});

test('a fire and a jet get the wind, flat; windGain scales it', () => {
  const s = stubs(), air = makeSmokeFire({ ...drivers(), windGain: 0.5 });
  air.join({ fire: s.fire, jet: s.jet });
  air.to(4);
  const { wind } = air.now;
  assert.ok(Math.hypot(wind.x, wind.z) > 0);
  assert.deepEqual(s.fire.u.wind.value.v, [wind.x * 0.5, 0, wind.z * 0.5]);
  assert.deepEqual(s.jet.u.wind.value.v, s.fire.u.wind.value.v);
});

test('smoke and an explosion get the key light and the sky; the explosion gets the wind', () => {
  const s = stubs(), d = drivers(), air = makeSmokeFire(d);
  air.join({ billows: s.billows, explosion: s.explosion });
  air.to(2);
  const { key, keyColour, keyLevel, sunShare, ambient, wind } = air.now, sun = keyColour.map(c => c * keyLevel * sunShare);
  assert.deepEqual(s.billows.u.sunDir.value.v, [...key]);
  assert.deepEqual(s.billows.u.sun.value.v, sun);
  assert.deepEqual(s.billows.u.sky.value.v, [...ambient]);
  assert.deepEqual(s.explosion.sunDir.v, [...key]);
  assert.deepEqual(s.explosion.sun.v, sun);
  assert.deepEqual(s.explosion.wind.v, [wind.x, wind.z]);
});

test('a module works out its shade again only when the light moved', () => {
  const s = stubs(), air = makeSmokeFire({ day: dayAt(12) });
  air.join({ billows: s.billows, explosion: s.explosion });
  air.to(1); air.to(2); air.to(3);
  assert.equal(s.billows.lit, 1);
  assert.equal(s.explosion.lit, 1);
});

test('a missing driver gives no call for its signals', () => {
  const s = stubs(), air = makeSmokeFire({ weather: makeConditions({ storm: 0.4 }) });
  air.join(s);
  air.to(1);
  assert.equal(s.billows.lit, 0);
  assert.equal(s.explosion.sunDir.v, null);
  assert.notEqual(s.explosion.wind.v, null);
  const still = stubs(), none = makeSmokeFire();
  none.join(still); none.to(1);
  assert.equal(still.fire.u.wind.value.v, null);
});

test('a toy\u2019s light recipe replaces the staged light', () => {
  const s = stubs(), air = makeSmokeFire({ ...drivers(), light: now => ({ dir: now.moon, sun: [3, 2, 1], sky: [0, 0, 1] }) });
  air.join({ explosion: s.explosion });
  assert.deepEqual(s.explosion.sun.v, [3, 2, 1]);
  assert.deepEqual(s.explosion.sunDir.v, [...air.now.moon]);
});

test('it reads another system\u2019s signals, and does not move that system\u2019s drivers again', () => {
  const d = drivers(), sky = makeSkyWeather(d), air = makeSmokeFire({ from: sky });
  sky.to(5); air.to(5);
  assert.equal(d.weather.time, 5);
  assert.deepEqual(air.now.wind, sky.now.wind);
  assert.deepEqual(air.now.key, sky.now.key);
  assert.throws(() => air.join({ sea: {} }), /smokefire: sea is no module/);
});
