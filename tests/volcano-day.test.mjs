// Volcano's time of day (volcano/day.js): the opening is the blue hour, and the hour moves every light.
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDay, colours, dreaded, OPEN, sunlight, sunOver, volcanoDay } from '../volcano/day.js';
import { STORM0, volcanoConditions } from '../volcano/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';

const vec = () => { const v = { a: [0, 0, 0], set: (...c) => { v.a = c; }, setRGB: (...c) => { v.a = c; } }; return v; };
const VECS = ['uTop', 'uLow', 'uWarm', 'uPale', 'uLand', 'uWest', 'uCSky', 'uCGlow', 'uRainSky', 'uKeyC', 'uDisc', 'uKeyD', 'uSunD', 'uGlowD', 'uHorizon'];
function at(hour, storm = STORM0) {
  const U = Object.fromEntries([...VECS.map(k => [k, { value: vec() }]), ...['uDay', 'uLampK', 'uEven', 'uDim', 'uDread'].map(k => [k, { value: 0 }])]);
  const ash = { uExSky: { value: vec() }, uExSun: { value: vec() }, uExSunD: { value: vec() } };
  const wx = volcanoConditions(storm), env = makeSkyWeather({ day: volcanoDay(hour), weather: wx });
  env.join({ daytime: now => applyDay(U, now, wx.air.closed, ash) });
  return { U, ash, now: env.now, v: k => (U[k] ?? ash[k]).value.a };
}
const near = (a, b, msg) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-6, `${msg}: ${a} is not ${b}`));
const sum = a => a.reduce((x, y) => x + y);

test('the page opens in the blue hour that the toy was made with', () => {
  const s = at(OPEN);
  near(s.v('uTop'), [0.006, 0.010, 0.030], 'sky overhead');
  near(s.v('uLow'), [0.030, 0.042, 0.075], 'sky low down');
  near(s.v('uWarm'), [0.30, 0.12, 0.05], 'afterglow');
  near(s.v('uPale'), [0.07, 0.07, 0.10], 'pale band');
  near(s.v('uHorizon'), [0.16, 0.12, 0.13], 'haze');
  near(s.v('uLand'), [0.020, 0.025, 0.040], 'land');
  near(s.v('uWest'), [0.03, 0.018, 0.014], 'west lift');
  near(s.v('uCSky'), [0.026, 0.034, 0.062], 'clouds');
  near(s.v('uCGlow'), [0.20, 0.085, 0.045].map(c => c * 0.07), 'glow on the clouds');
  near(s.v('uRainSky'), [0.010, 0.012, 0.019], 'rain');
  near(s.v('uExSky'), [0.085, 0.1, 0.155], 'ash');
  for (const k of ['uKeyC', 'uDisc', 'uExSun']) near(s.v(k), [0, 0, 0], k);
  const l = Math.hypot(0.06, 1);
  near(s.v('uGlowD'), [0, 0.06 / l, -1 / l], 'glow direction');
  near([s.U.uDay.value, s.U.uLampK.value, s.U.uEven.value, s.U.uDim.value], [0, 1, 0, 1], 'fields, lamps, haze, stars');
});

test('the sun rises behind the village and sets ahead, beside the cone', () => {
  assert.ok(sunOver(6.5)[2] > 0.9 && sunOver(17.5)[2] < -0.9);
  assert.ok(sunOver(12)[1] > 0.9 && sunOver(0)[1] < -0.9);
  assert.equal(sum(sunlight(-0.05)), 0);
  const low = sunlight(0.05), high = sunlight(0.95);
  assert.ok(low[0] / low[2] > 5 * high[0] / high[2], 'the low sun is orange');
});

test('noon lights the land and the ash and puts out the lamps and stars; night does the reverse', () => {
  const noon = at(12), night = at(0);
  assert.deepEqual([noon.U.uLampK.value, noon.U.uDim.value, noon.U.uDay.value], [0, 0, 1]);
  assert.ok(night.U.uLampK.value === 1 && night.U.uDim.value > 1 && night.U.uDay.value === 0);
  for (const k of ['uTop', 'uLand', 'uCSky', 'uRainSky', 'uExSky', 'uKeyC', 'uExSun']) assert.ok(sum(noon.v(k)) > 5 * sum(night.v(k)), k);
  assert.ok(sum(night.v('uKeyC')) > 0 && sum(night.v('uDisc')) === 0, 'the moon lights the land and draws no sun');
});

test('a storm hides the sun', () => {
  const dry = at(12), wet = at(12, 1);
  assert.ok(sum(wet.v('uKeyC')) < 0.2 * sum(dry.v('uKeyC')));
  assert.ok(sum(wet.v('uLand')) < sum(dry.v('uLand')));
});

test('the colours run on without a jump, all day', () => {
  for (let h = 0; h < 24; h += 0.05) {
    const a = colours(h), b = colours(h + 0.05);
    for (const k of Object.keys(a)) [a[k]].flat().forEach((x, i) => assert.ok(Math.abs(x - [b[k]].flat()[i]) < 0.1, `${k} at ${h}`));
  }
});

test('dread turns every hour red, and none of it changes nothing', () => {
  for (let h = 0; h < 24; h += 1.5) {
    const c = colours(h), red = dreaded(c, 1);
    assert.equal(dreaded(c, 0), c);
    for (const k of ['top', 'low', 'air', 'cloud', 'land']) assert.ok(red[k][0] > red[k][1] * 2 && red[k][0] > red[k][2] * 2, `${k} at ${h}: ${red[k]}`);
    assert.ok(red.stars <= c.stars);
  }
});
