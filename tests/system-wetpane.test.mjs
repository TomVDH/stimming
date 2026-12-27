// The Wet pane system (shared/system-wetpane.ts): either pane joins, and each gets its signals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWetPane, WETPANE, SIM_RATES, SIM_WIND, SIM_WIND_MAX } from '../shared/system-wetpane.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { makeConditions } from '../shared/conditions.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { GLASS_FX, WETGLASS_FX, wetRates } from '../shared/glass-fx.js';
import { wetGlassMotion } from '../shared/wetglass.js';

const FRONTS = { weather: WEATHER_FX, glass: GLASS_FX, wetglass: WETGLASS_FX };
/** Stub panes with the real modules' own names. */
const stubs = () => ({
  glass: { steps: [], step(dt, speed, snap) { this.steps.push({ dt, speed, snap }); } },
  wetglass: { drives: [], advance(dt, drive) { this.drives.push({ dt, ...drive }); } },
});
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

test('the system names fronts that exist, and its roots are their rows', () => {
  for (const id of WETPANE.modules) assert.equal(FRONTS[id]?.id, id, `${id}: no front`);
  for (const id of WETPANE.drivers) assert.equal(FRONTS[id].role, 'driver', `${id}: not a driver`);
  for (const r of WETPANE.roots) { const [id, key] = r.split('.'); assert.ok(FRONTS[id].rows.some(x => x[0] === key), r); }
  for (const id of WETPANE.modules) assert.ok(WETPANE.use[id], `${id}: no code to copy`);
});

test('every signal a pane takes has the weather or the system that gives it', () => {
  const given = new Set(['dt', ...WETPANE.gives, ...WETPANE.drivers.flatMap(id => FRONTS[id].gives)]);
  for (const id of WETPANE.modules) for (const s of Object.keys(FRONTS[id].takes ?? {})) assert.ok(given.has(s), `${id} takes ${s}; nothing gives it`);
});

test('every subset of the panes joins, and only the joined ones get calls', () => {
  const ids = ['glass', 'wetglass'];
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const s = stubs(), pane = makeWetPane({ weather: makeConditions({ storm: 0.6 }) }), pick = ids.filter((_, i) => mask >> i & 1);
    pane.join(Object.fromEntries(pick.map(id => [id, s[id]])));
    pane.to(1); pane.to(1.5);
    assert.deepEqual(pane.joined, pick);
    assert.equal(s.glass.steps.length > 0, pick.includes('glass'));
    assert.equal(s.wetglass.drives.length > 0, pick.includes('wetglass'));
  }
});

test('with no weather the pane is dry and still', () => {
  const s = stubs(), pane = makeWetPane();
  pane.join(s);
  pane.to(1); pane.to(2);
  assert.equal(pane.now.paneWet, 0);
  assert.equal(pane.now.paneSpeed, 0);
  assert.deepEqual(s.wetglass.drives.at(-1), { dt: 1, rain: 0, mist: 0, wind: 0, reduce: false, fog: 0, side: -1 });
});

test('a pane starts at the weather\u2019s rain, wets fast and dries slowly', () => {
  const weather = makeConditions({ storm: 1 }), pane = makeWetPane({ weather });
  const full = pane.now.paneWet;
  assert.ok(full > 0.5 && near(full, pane.now.paneRain), 'the first value is the rain itself');
  weather.set({ storm: 0 });
  pane.to(0); pane.to(1);
  const dry1 = pane.now.paneWet;
  assert.ok(dry1 < full && dry1 > full * 0.6, `after 1 s of dry air the pane still holds most of its water: ${dry1}`);
  weather.set({ storm: 1 });
  pane.to(2);
  assert.ok(pane.now.paneWet - dry1 > full - dry1 - (full - dry1) * 0.6, 'one second of rain wets it most of the way back');
  for (let t = 3; t < 40; t++) pane.to(t);
  assert.ok(near(pane.now.paneWet, pane.now.paneRain, 1e-3));
});

test('the toy\u2019s own rain and speed stand in for the weather\u2019s', () => {
  let tunnel = 1, v = 22;
  const s = stubs(), pane = makeWetPane({ weather: makeConditions({ storm: 0.8 }), rain: now => now.paneRain * (1 - tunnel), speed: () => v, wetIn: 0.001 });
  pane.join({ glass: s.glass });
  assert.equal(pane.now.paneWet, 0, 'in the tunnel no rain reaches the pane');
  assert.deepEqual(s.glass.steps[0], { dt: 0, speed: 22, snap: true }, 'the first step snaps to the speed');
  tunnel = 0; v = 30;
  pane.to(1); pane.to(2);
  assert.ok(near(pane.now.paneWet, pane.now.paneRain, 1e-6));
  assert.deepEqual(s.glass.steps.at(-1), { dt: 1, speed: 30, snap: false });
});

test('without a speed recipe the air speed is the wind\u2019s', () => {
  const pane = makeWetPane({ weather: makeConditions({ storm: 0.9 }) });
  pane.to(3);
  const { wind, paneSpeed } = pane.now;
  assert.ok(paneSpeed > 0 && near(paneSpeed, Math.hypot(wind.x, wind.z)));
});

test('the real pane motion flows and leans with the air', () => {
  const motion = wetGlassMotion(), pane = makeWetPane({ speed: () => 12 });
  pane.join({ glass: motion });
  pane.to(0); pane.to(1);
  assert.equal(motion.speed, 12);
  assert.ok(motion.flow > 1 && motion.m[0] < 0 && motion.m[1] < 0);
});

test('the simulated pane takes drops a second, a capped wind, the mist and the side', () => {
  const s = stubs(), weather = makeConditions({ storm: 0.7, fog: 0.5 });
  const pane = makeWetPane({ weather, speed: () => 60, side: 1, reduce: () => true });
  pane.join({ wetglass: s.wetglass });
  assert.equal(s.wetglass.drives.length, 0, 'no step at the join: no time has passed');
  pane.to(1); pane.to(1.25);
  const d = s.wetglass.drives.at(-1), { paneWet, paneMist } = pane.now;
  assert.equal(d.dt, 0.25);
  assert.ok(near(d.rain, SIM_RATES.rain * paneWet) && near(d.mist, SIM_RATES.mist * paneWet));
  assert.equal(d.wind, SIM_WIND_MAX);
  assert.ok(paneMist > 0 && d.fog === paneMist);
  assert.equal(d.side, 1);
  assert.equal(d.reduce, true);
  const slow = makeWetPane({ speed: () => 7.5 }), s2 = stubs();
  slow.join({ wetglass: s2.wetglass });
  slow.to(0); slow.to(1);
  assert.ok(near(s2.wetglass.drives.at(-1).wind, 7.5 / SIM_WIND));
});

test('the simulated rates are the front\u2019s own', () => {
  const r = wetRates({ ...WETGLASS_FX.defaults });
  assert.deepEqual(SIM_RATES, { rain: r.rain, mist: r.mist });
});

test('from: the scene\u2019s Sky and weather gives its signals, and its drivers move once', () => {
  const weather = makeConditions({ storm: 0.5 }), env = makeSkyWeather({ weather });
  const pane = makeWetPane({ from: env });
  env.to(4); pane.to(4);
  assert.equal(pane.now.paneRain, env.now.paneRain);
  assert.equal(pane.now.wind, env.now.wind);
  assert.ok(pane.now.paneWet > 0);
  assert.equal(env.now.paneWet, undefined, 'the pane\u2019s own signals stay in its system');
});

test('a pane leaves, and no more calls reach it', () => {
  const s = stubs(), pane = makeWetPane({ weather: makeConditions({ storm: 0.5 }) });
  pane.join(s);
  pane.to(1);
  pane.leave('glass');
  const n = s.glass.steps.length;
  pane.to(2);
  assert.equal(s.glass.steps.length, n);
  assert.deepEqual(pane.joined, ['wetglass']);
});
