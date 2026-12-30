// Tests for the alley's weather: a clear sky changes nothing, and each sky brings what its name says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKIES, airOver, inletFog, makeWeather, weatherLook } from '../weather.js';
import { VIEW, WEATHER, viewFog } from '../view-dev.js';

const airOf = name => airOver(SKIES[name].storm, SKIES[name].fog);

test('the inlet and Dev sheet change only automatic step counts during motion', t => {
  const previous = VIEW.moving;
  t.after(() => { VIEW.moving = previous; });
  for (const sky of [SKIES.clear, SKIES.fog]) {
    for (const manual of [{}, { fog_steps: 23 }, { fog_tailSteps: 0 }, { fog_steps: 9, fog_tailSteps: 5 }]) {
      const v = WEATHER.load({ ...sky, ...manual }), json = WEATHER.json(v);
      for (const moving of [false, true, false]) {
        VIEW.moving = moving;
        WEATHER.follow(v);
        const actual = { ...viewFog(v.fog), ...WEATHER.part(WEATHER.tune(v), 'fog') };
        const expected = [manual.fog_steps ?? (moving ? 12 : 16), manual.fog_tailSteps ?? (moving ? 6 : 8)];
        assert.deepEqual([actual.steps, actual.tailSteps], expected);
        assert.deepEqual([v.fog_steps, v.fog_tailSteps], expected);
        assert.equal(WEATHER.json(v), json);
      }
    }
  }
});

test('a clear sky keeps the approved picture', () => {
  const air = airOf('clear');
  for (const key of ['clouds', 'high', 'air', 'murk']) assert.equal(air[key], 0, key);
  const { ev, fill, temp, sat, contrast, disc, dark } = weatherLook(air, 1, 7.5);
  assert.deepEqual([ev, fill, sat, contrast, disc, dark].map(v => v + 0), [0, 1, 1, 1, 1, 0]);
  assert.equal(Math.abs(temp), 0);
  const fog = inletFog(0);
  assert.ok(['puff', 'drift', 'curtain', 'bank'].every(k => fog[k] === 0));
});

test('clouds stay dry, rain is grey and wet, and fog lies past the houses', () => {
  const clouds = airOf('clouds'), rain = airOf('rain');
  assert.ok(clouds.clouds > 0.3 && clouds.air === 0);
  assert.ok(rain.clouds > 0.85 && rain.air > 0.6);
  assert.ok(inletFog(SKIES.fog.fog).near >= 1000);
  assert.ok(airOf('fog').air === 0);
});

test('more storm never brings less cloud or less rain', () => {
  let last = airOver(0, 0);
  for (let k = 0.01; k <= 1; k += 0.01) {
    const now = airOver(k, 0);
    assert.ok(now.clouds >= last.clouds - 1e-9 && now.air >= last.air - 1e-9, `at ${k}`);
    last = now;
  }
});

test('the lane wets in the rain and dries after it', () => {
  const wx = makeWeather('clear');
  assert.equal(wx.wet, 0);
  wx.set(SKIES.rain);
  wx.to(20);
  assert.ok(wx.wet > 0.7);
  wx.set(SKIES.clear);
  wx.to(120);
  assert.ok(wx.wet < 0.02);
});

test('rain brings the lamps on in a dark evening, not at noon', () => {
  assert.ok(weatherLook(airOf('rain'), 1, 7.5).dark > 0.55);
  assert.equal(weatherLook(airOf('rain'), 1, 58).dark, 0);
});
