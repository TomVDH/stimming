// The scene's weather state (shared/conditions.ts): rain, clouds and sea go one way, on one clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { flareConditions, sheetClock } from '../flarestack/src/sea/conditions.ts';
import { RAIN_SHARE, tarpConditions } from '../tarpwrap/conditions.js';
import { makeTarp, STORM, swellAt, windAt as faceWind } from '../tarpwrap/sim.js';
import { hubConditions } from '../transit/src/conditions.ts';
import { STORM0, strength, volcanoConditions } from '../volcano/conditions.js';
import { makeWeather } from '../eastvan/weather.js';
import { aloft, makeConditions, soak } from '../shared/conditions.js';
import { bayConditions } from '../shared/bay-light.js';
import { DECK_DRIFT, deckStand, deckTravel } from '../shared/clouddeck-fx.js';
import { ROLLERS } from '../shared/ocean-rollers.js';
import { pfMotion, pfRain } from '../shared/precipfield.js';
import { SEA_WIND, offshoreWind, weather } from '../shared/weather.js';

const unit = ({ x, z }) => { const l = Math.hypot(x, z); return { x: x / l, z: z / l }; };
const along = (a, b) => { const p = unit(a), q = unit(b); return p.x * q.x + p.z * q.z; };

/** Each toy that runs on the state: how it makes it, and its source folder. A toy joins this list when it moves over. */
const TOYS = {
  albedo: { make: bayConditions, src: 'albedo/src/', sea: true },
  flarestack: { make: flareConditions, src: 'flarestack/src/', sea: true },
  // It is always a storm there, in a street with no sea.
  tarpwrap: { make: (_storm, fog) => tarpConditions(undefined, fog), src: 'tarpwrap/' },
  transit: { make: hubConditions, src: 'transit/src/' },
  volcano: { make: storm => volcanoConditions(storm), src: 'volcano/' },
  eastvan: { make: (storm, fog) => { const now = makeWeather('clear'); now.set({ storm, fog }); return now; }, src: 'eastvan/' },
};

for (const [toy, { make, src, sea }] of Object.entries(TOYS)) {
  test(`${toy}: rain, clouds${sea ? ' and rollers' : ''} go the same way in every weather`, () => {
    for (const storm of [0.13, 0.5, 1]) for (const fog of [0, 0.4]) {
      const now = make(storm, fog), start = now.time, from = structuredClone(now.travel), rain = pfMotion();
      let drop;
      for (let t = 0; t <= 60; t += 0.5) { now.to(start + t); drop = rain(0.5, now.wind(), pfRain(1)); assert.ok(along({ x: drop.vx, z: drop.vz }, now.clouds) > 0.95, `rain at ${t} s, storm ${storm}`); }
      const gone = { x: now.travel.low.x - from.low.x, z: now.travel.low.z - from.low.z };
      assert.ok(along(gone, now.steady()) > 0.999, `clouds, storm ${storm}`);
      if (sea) assert.ok(along(gone, { x: ROLLERS[0][0], z: ROLLERS[0][1] }) > 0.999, `rollers, storm ${storm}`);
    }
  });
  test(`${toy}: no part keeps a wind or a cloud clock of its own`, () => {
    for (const f of readdirSync(new URL(`../${src}`, import.meta.url), { recursive: true }).filter(n => n.endsWith('.ts') || n.endsWith('.js'))) {
      const code = readFileSync(new URL(`../${src}${f}`, import.meta.url), 'utf8');
      assert.doesNotMatch(code, /import[^;]*\b(windAt|offshoreWind)\b[^;]*weather\.js/, `${f}: take wind() or steady() from the state`);
      for (const [call] of code.matchAll(/\bdeck\.move\([^)]*\)/g)) assert.match(call, /travel/, `${f}: ${call}`);
    }
  });
}

test('Flare stack\u2019s mirror sheet goes down the wind with its cloud volume', () => {
  const now = flareConditions(0.35);
  assert.equal(sheetClock(now, 900) + 0, 0);
  now.to(100);
  // skCloudsN() adds the clock to the pattern, so a clock that runs back moves the sheet downwind.
  const t = sheetClock(now, 900), metres = -t * Math.hypot(0.012, 0.004) / 1.2 * 900;
  assert.ok(t < 0 && Math.abs(metres - Math.hypot(now.travel.low.x, now.travel.low.z)) < 1);
  assert.ok(along({ x: 0.012, z: 0.004 }, SEA_WIND) > 0.999);
  const v = Math.hypot(now.clouds.x, now.clouds.z);
  assert.ok(v > 10 && v < 16, `clouds at ${v} m/s in a fresh breeze`);
});

test('Tarp wrap\u2019s rain swells with its sheet, and fog stills them and the clouds alike', () => {
  const now = tarpConditions(), s = makeTarp();
  assert.ok(Math.abs(now.speed - STORM) < 1e-9);
  for (let t = 0; t < 60; t += 1.7) {
    now.to(t);
    assert.ok(Math.abs(Math.hypot(now.wind(RAIN_SHARE).x, now.wind(RAIN_SHARE).z) - 5.5 * swellAt(t) / 0.72) < 0.01, `rain at ${t}`);
  }
  // The sheet's flow along the face goes the way the rain goes.
  s.t = 20;
  assert.ok(faceWind(s, 0, 6)[0] > 0 && now.wind().x > 0 && now.clouds.x > 0);
  const wet = tarpConditions(undefined, 1), share = wet.speed / STORM;
  assert.ok(share > 0.1 && share < 0.3);
  assert.ok(Math.abs(wet.clouds.x / now.clouds.x - share) < 1e-9);
});

test('Volcano opens dry, with the wind that it had, and a storm rains, closes the deck and bends the ash', () => {
  const now = volcanoConditions();
  assert.ok(now.air.wet === 0 && now.air.closed === 0 && Math.abs(strength(STORM0) - 0.45) < 1e-9);
  // The old Wind slider's 0.45 pushed the column at 11.8 m/s.
  assert.ok(Math.abs(now.column().x + 11.8) < 0.05);
  assert.equal(strength(0), 0);
  let last = -1;
  for (let k = 0; k <= 1; k += 0.05) { assert.ok(strength(k) > last); last = strength(k); }
  now.set({ storm: 1 });
  assert.ok(now.air.wet === 1 && now.air.closed > 0.9 && now.column().x < -25);
  assert.ok(along(now.column(), now.clouds) > 0.999 && along(now.wind(), now.column()) > 0.95);
});

test('a new storm changes the clouds\u2019 pace, never their place', () => {
  const now = makeConditions({ storm: 0.1 });
  now.to(100);
  const at = structuredClone(now.travel), slow = Math.hypot(now.clouds.x, now.clouds.z);
  now.set({ storm: 1 });
  assert.deepEqual(now.travel, at);
  assert.ok(Math.hypot(now.clouds.x, now.clouds.z) > slow + 10);
  now.to(100);
  assert.deepEqual(now.travel, at);
  now.to(130); now.to(100);
  assert.ok(Math.abs(now.travel.low.x - at.low.x) < 1e-6, 'a jump back');
});

test('the first frame keeps the sky that the deck\u2019s own clock gives', () => {
  const now = makeConditions({ time: 40 });
  assert.deepEqual(deckStand(1, now.travel), deckStand(1, deckTravel(40)));
  assert.ok(Math.abs(aloft(0) - Math.hypot(DECK_DRIFT.low.x, DECK_DRIFT.low.z)) < 1e-12);
});

test('the state gives weather()\u2019s values, and open sea its own wind', () => {
  const now = makeConditions({ storm: 0.6, fog: 0.2, mean: k => offshoreWind(k) });
  assert.deepEqual(now.air, weather(0.6, { fog: 0.2 }));
  assert.ok(Math.abs(Math.hypot(now.steady().x, now.steady().z) - offshoreWind(0.6) * Math.hypot(SEA_WIND.x, SEA_WIND.z)) < 1e-9);
});

test('the ground wets fast and dries slowly', () => {
  const now = makeConditions({ storm: 0 });
  assert.equal(now.wet, 0);
  now.set({ storm: 0.7 });
  const full = soak(now.air.air);
  now.to(5);
  const up = now.wet / full;
  assert.ok(up > 0.6 && up < 0.7, 'one time constant up');
  now.to(200);
  assert.equal(now.wet, full);
  now.set({ storm: 0 });
  now.to(205);
  assert.ok(now.wet / full > 0.6, 'it dries more slowly');
  now.to(400);
  assert.equal(now.wet, 0);
});

test('a scene that starts in rain starts wet, and set() can place the water', () => {
  const now = makeConditions({ storm: 0.7 });
  assert.equal(now.wet, soak(now.air.air));
  now.set({ wet: 0.2 });
  assert.equal(now.wet, 0.2);
});
