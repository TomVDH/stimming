import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConditions, makeWeatherSequence, aloft } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { pfProfile, pfRain, PF_KINDS } from '../shared/precipfield.js';
import { WEATHER_LOOKS, weatherSheet, weatherTuning } from '../shared/weather-tuning.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { fxJson } from '../shared/fx-presets.js';
import { SKY_TUNING as bench } from '../shaderbench/sky-tuning.js';
import { WEATHER as vista, viewAir } from '../eastvan/view-dev.js';
import { inletFog } from '../eastvan/weather.js';

test('each sky holds, eases, and returns exactly, even across multiple cycles', () => {
  const clock = makeWeatherSequence(), stops = [{ storm: 0, fog: 1 }, { storm: 1, fog: 0 }, { storm: 0.5, fog: 0.5 }];
  const step = (dt, loop = true) => clock.step(dt, stops, 4, 2, loop);
  assert.deepEqual(step(2), stops[0]);
  assert.deepEqual(step(1), { storm: 0.15625, fog: 0.84375 });
  assert.deepEqual(step(3), stops[1]);
  assert.deepEqual(step(6), stops[2]);
  assert.deepEqual(step(4), { storm: 0.25, fog: 0.75 });
  assert.deepEqual(step(2), stops[0]);
  assert.deepEqual(step(18 * 20 + 6), stops[1]);
  clock.reset();
  assert.deepEqual(step(30, false), stops[0]);
  assert.deepEqual(step(6, false), stops[0]);
  assert.throws(() => clock.step(1, [], 2, 0, true), RangeError);
  assert.throws(() => clock.step(1, stops, 0, 0, true), RangeError);
});

test('the bench and Vista share sequence controls and accept old static JSON', () => {
  const section = m => m.front.sections.find(([name]) => name === 'Weather sequence')?.[1];
  assert.equal(section(weatherTuning([])), undefined);
  assert.deepEqual(section(bench), section(vista));
  for (const k of section(bench)) {
    const control = m => [m.front.rows.find(r => r[0] === k), m.front.units[k], m.front.names[k]];
    assert.deepEqual(control(bench), control(vista));
  }
  for (const model of [bench, vista]) {
    const v = model.parse('{"skyweather":{"storm":0.3,"fog":0}}');
    assert.equal(model.sequence()(v, 10), null);
    for (const patch of [{ sequence: 4 }, { fadeTime: 0 }, { holdTime: -1 }, { firstSky: 0.5 }, { secondSky: model.front.names.secondSky.length }]) {
      assert.throws(() => model.load(patch), RangeError);
    }
  }
});

test('pause holds the front, Off rewinds and separate views never share a clock', () => {
  const sample = vista.sequence(), other = vista.sequence();
  const v = vista.load({ ...WEATHER_LOOKS['Passing shower'], fadeTime: 2, holdTime: 0 });
  const start = other(v, 0), middle = sample(v, 3);
  assert.deepEqual(start, { storm: 0, fog: 0 });
  assert.deepEqual(middle, { storm: 0.52, fog: 0.06 });
  v.sequence = 3;
  assert.deepEqual(sample(v, 40), middle);
  v.fadeTime = 4;
  v.holdTime = 2;
  assert.deepEqual(sample(v, 0), middle);
  v.fadeTime = 2;
  v.holdTime = 0;
  v.sequence = 2;
  assert.deepEqual(sample(v, 0), middle);
  assert.deepEqual(sample(v, 1), { storm: 0.74, fog: 0.12 });
  assert.deepEqual(other(v, 0), start);
  v.sequence = 0;
  assert.equal(sample(v, 5), null);
  v.sequence = 1;
  assert.deepEqual(sample(v, 0), start);
  assert.deepEqual(sample(v, 3), middle);
  assert.deepEqual(sample(v, 9), start);
  Object.assign(v, vista.load(WEATHER_LOOKS['Fog rolls in']));
  assert.deepEqual(sample(v, 0), { storm: 0.04, fog: 0 });
});

test('a front crosses both systems without copying live readings into the preset', () => {
  const source = bench.load({ ...WEATHER_LOOKS['Passing shower'], speed: 0, fadeTime: 2, holdTime: 1 });
  for (const model of [bench, vista]) {
    const v = model.parse(bench.json(source)), before = model.json(v), sample = model.sequence();
    const weather = makeConditions({ air: model === vista ? viewAir : undefined });
    const env = makeSkyWeather({ weather }), sheet = weatherSheet(model, v, () => {});
    weather.set({ tune: model.tune(v) });
    const run = dt => {
      const sky = sample(v, dt);
      weather.set(sky);
      env.to(weather.time + dt);
      sheet.sync(weather.wet, sky);
      assert.equal(v.amount, env.now.rain);
      assert.equal(v.clouddeck_cover, env.now.cover);
      assert.equal(v.wet, env.now.wet);
      assert.equal(weather.speed, 0);
      assert.equal(model.json(v), before);
    };
    for (let i = 0; i < 70; i++) run(0.1);
    const wet = weather.wet;
    assert.ok(wet > 0 && env.now.rain > 0.5);
    run(2.01);
    assert.equal(env.now.rain, 0);
    assert.ok(weather.wet > 0 && weather.wet < wet);
    assert.deepEqual([v.storm, v.fog], [0, 0]);
    assert.deepEqual(sheet.rows.find(r => r.fxExport).fxExport(), JSON.parse(before));
  }
});

test('a manual zero survives a storm change, then Auto follows the scene recipe', () => {
  const v = vista.load({ storm: 0.7, fog: 0.2 }), sheet = weatherSheet(vista, v, () => {});
  const row = id => sheet.rows.find(r => r.id === id);
  for (const id of ['weather.speed', 'weather.amount', 'clouddeck.cover', 'weather.wet']) row(id).onInput(0);
  row('weather.storm').onInput(1);
  assert.deepEqual([v.speed, v.amount, v.clouddeck_cover, v.wet], [0, 0, 0, 0]);
  row('weather.speed').auto.toggle();
  assert.equal(v.speed, viewAir(1, 0.2).wind);
  assert.equal(v.upper, aloft(v.speed));
  assert.equal(vista.tune(v).speed, undefined);
  assert.equal(vista.tune(v).clouddeck_cover, 0);
  const copy = sheet.rows.find(r => r.fxExport).fxExport();
  assert.deepEqual(JSON.parse(fxJson('eastvan', [], [], [copy])).eastvan, JSON.parse(vista.json(v)));
});

test('all looks round-trip with static edits and only their manual signals', () => {
  for (const model of [bench, vista]) for (const look of Object.values(WEATHER_LOOKS)) {
    const v = model.load({ ...look, clouddeck_pattern: 8, precip_rate: 2.3 });
    for (const [k, , lo, hi] of model.front.rows) assert.ok(v[k] >= lo && v[k] <= hi, k);
    assert.deepEqual(model.parse(model.json(v)), v);
    for (const k of model.driven) assert.equal(model.manual(v, k), Object.hasOwn(look, k) || k === 'precip_rate', k);
  }
  assert.throws(() => bench.parse('{"skyweather":{"storm":1,"fog":0,"amount":2}}'));
  assert.throws(() => bench.parse('{"skyweather":{"storm":1,"fog":0,"kind":1.5}}'));
  assert.throws(() => bench.parse('{}'));
});

test('the shared looks cover every fall type and keep dry snow off wet surfaces', () => {
  assert.deepEqual(new Set(Object.values(WEATHER_LOOKS).map(p => p.kind ?? 0)), new Set([0, 1, 2, 3, 4, 5, 6]));
  for (const name of ['Dry flurries', 'Windblown snow']) {
    const json = bench.json(bench.load(WEATHER_LOOKS[name]));
    for (const model of [bench, vista]) {
      const v = model.parse(json), air = model.air(v);
      assert.equal(v.kind, 5);
      assert.ok(air.air > 0);
      assert.deepEqual([v.wet, air.rings], [0, 0]);
      if (model === bench) assert.equal(air.rain, 0);
    }
  }
});

test('a copied sky reaches the Vista with the pane and bay left behind', () => {
  const v = bench.load({ ...WEATHER_LOOKS['Wet after rain'], paneOn: 1, glass_wet: 1, water_chop: 0.2 });
  const next = vista.parse(bench.json(v)), weather = makeConditions({ air: viewAir });
  weather.set({ storm: next.storm, fog: next.fog, tune: vista.tune(next) });
  const env = makeSkyWeather({ weather });
  env.to(0); env.to(60);
  const { wet, rain, wind, cover, rings } = env.now;
  assert.deepEqual([wet, rain, Math.hypot(wind.x, wind.z), cover, rings], [0.9, 0, 0, 0.42, 0]);
  for (const k of ['glass_wet', 'water_chop', 'paneOn']) assert.ok(!(k in next));
  assert.equal(next.fog_near, inletFog(0, { banks: 0.35, cover: 0.55, bankTop: 34 }).near);
});

test('all eight particle values and all seven deck values come from their own fronts', () => {
  for (const fx of [CLOUDDECK_FX, PRECIP_FX]) for (const [key, name, lo, hi, step, , hint] of fx.rows) {
    const k = `${fx.id}_${key}`;
    for (const { front } of [bench, vista]) {
      const row = front.rows.find(r => r[0] === k);
      assert.deepEqual([...row.slice(1, 5), row[6]], [name, lo, hi, step, hint]);
      assert.deepEqual(front.units[k], fx.units[key]);
    }
  }
  const wind = weatherTuning([]);
  assert.equal(wind.front.rows.some(([key]) => /clouddeck|precip|glass|upper/.test(key)), false);
});

test('precipitation takes the kind, continuous rain curve and per-drop overrides', () => {
  const auto = pfRain(0.45);
  assert.deepEqual(pfProfile(0.45), { ...auto, flutter: 0, rate: 0, rateVar: 0 });
  for (const [i, name] of ['rain', 'drizzle', 'downpour', 'sleet', 'snow', 'hail'].entries()) {
    const p = pfProfile(0.45, { kind: i + 1, precip_radius: 0.002 });
    assert.equal(p.count, 0.45 * PF_KINDS[name].count);
    assert.equal(p.radius, 0.002);
    assert.equal(p.fall, PF_KINDS[name].fall);
    assert.equal(p.gain, PF_KINDS[name].gain);
    assert.equal(p.flutter, PF_KINDS[name].flutter);
    assert.equal(pfProfile(0, { kind: i + 1 }).count, 0);
  }
});

test('a turn preserves cloud position, wind feeds the field and the ground keeps drying under a hold', () => {
  const wx = makeConditions({ storm: 1 });
  wx.to(1);
  const old = { ...wx.travel.low };
  wx.set({ tune: { speed: 10, bearing: 90, upper: 18, gustStrength: 0, amount: 0, wet: 1, dries: 1, mist: 0.003 } });
  assert.deepEqual(wx.travel.low, old);
  wx.to(11);
  assert.equal(wx.wind().x, 10);
  assert.equal(wx.travel.low.x, old.x + 180);
  assert.equal(wx.air.vis, 1000);
  assert.equal(wx.wet, 1);
  wx.set({ tune: { amount: 0 } });
  assert.equal(wx.wet, 0);
});
