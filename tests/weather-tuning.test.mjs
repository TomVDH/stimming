import test from 'node:test';
import assert from 'node:assert/strict';
import { makeConditions, aloft } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { pfProfile, pfRain, PF_KINDS } from '../shared/precipfield.js';
import { WEATHER_LOOKS, weatherSheet, weatherTuning } from '../shared/weather-tuning.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { fxJson } from '../shared/fx-presets.js';
import { SKY_TUNING as bench } from '../shaderbench/sky-tuning.js';
import { WEATHER as vista, viewAir } from '../eastvan/view-dev.js';
import { inletFog } from '../eastvan/weather.js';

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
