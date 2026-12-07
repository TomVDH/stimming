// shared/daytime.js: the values match sky.js, the clock eases as Lanterns does.
// Run: node --test tests/daytime.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { HOURS, dayAt, dayClock, wrapHour, photocell } from '../shared/daytime.js';
import { skyAt } from '../shared/sky.js';

test('dayAt gives the sky.js sun, day, stars and zenith bit for bit', () => {
  for (let h = -30; h < 50; h += 0.137) {
    const a = skyAt(h), b = dayAt(h);
    assert.deepEqual(b.sun, a.sun);
    assert.equal(b.day, a.day);
    assert.equal(b.stars, a.stars);
    assert.deepEqual(b.ambient, a.zen);
    assert.equal(b.lamps, 1 - a.day);
  }
});

test('the presets hold the toys\' own hours', () => {
  assert.deepEqual({ ...HOURS }, { dawn: 6.2, day: 12.5, afternoon: 16, golden: 18.3, dusk: 19.3, blue: 20.6, night: 23 });
});

test('wrapHour keeps an hour in 0 to 24 exact', () => {
  for (const h of [0, 6.2, 19.3, 23.999]) assert.equal(wrapHour(h), h);
  assert.equal(wrapHour(-1), 23);
  assert.equal(wrapHour(25), 1);
});

test('the moon stands opposite the sun', () => {
  for (const h of [0, 7, 12.5, 19.3]) {
    const d = dayAt(h), m = dayAt(h + 12).sun;
    d.moon.forEach((v, i) => assert.ok(Math.abs(v - m[i]) < 1e-12));
  }
});

test('the key light runs from the sun by day to the moon by night', () => {
  assert.equal(dayAt(HOURS.day).level, 1);
  assert.ok(Math.abs(dayAt(HOURS.night).level - 0.16) < 1e-12);
  const g = dayAt(HOURS.golden).light;
  assert.ok(g[0] > g[2], 'golden hour is warm');
});

test('the clock eases as Lanterns does, bit for bit', () => {
  const c = dayClock({ hour: 19.8 });
  c.to(22.5);
  let L = 19.8;
  for (let i = 0; i < 300; i++) {
    c.step(1 / 60);
    L += (22.5 - L) * (1 - Math.exp(-1 / 60 / 0.6));
    assert.equal(c.hour, L);
  }
});

test('the clock takes the short way round midnight', () => {
  const c = dayClock({ hour: 'night' });
  c.to('dawn');
  let hours = [];
  while (c.step(1 / 60)) hours.push(c.hour);
  assert.ok(hours.every(h => h >= 23 || h <= 6.2), 'it never passes through the day');
  assert.ok(!c.moving);
});

test('an unknown preset changes nothing; snap jumps', () => {
  const c = dayClock({ hour: 'dusk' });
  // @ts-ignore: the name is wrong on purpose.
  c.to('teatime');
  assert.equal(c.target, HOURS.dusk);
  c.to('night');
  c.snap();
  assert.equal(c.hour, HOURS.night);
});

test('photocell switches between its mark and the mark plus its width', () => {
  assert.equal(photocell(0.2, 0.28), 0);
  assert.equal(photocell(0.4, 0.28), 1);
  assert.ok(photocell(0.2925, 0.28) > 0 && photocell(0.2925, 0.28) < 1);
});

test('night runs from 0 by day to 1 at night, on the key light\'s swap', () => {
  assert.equal(dayAt(HOURS.day).night, 0);
  assert.equal(dayAt(HOURS.night).night, 1);
  const d = dayAt(19);
  assert.ok(d.night > 0 && d.night < 1);
  for (let h = 0; h < 24; h += 0.25) assert.ok(Math.abs(dayAt(h).night - (1 - Math.min(1, dayAt(h).day / 0.3) ** 2 * (3 - 2 * Math.min(1, dayAt(h).day / 0.3)))) < 1e-12);
});

test('the key is the sun by day and the moon by night, a unit vector', () => {
  const noon = dayAt(HOURS.day), late = dayAt(HOURS.night);
  noon.key.forEach((v, i) => assert.ok(Math.abs(v - noon.sun[i]) < 1e-12));
  late.key.forEach((v, i) => assert.ok(Math.abs(v - late.moon[i]) < 1e-12));
  for (let h = 0; h < 24; h += 0.25) for (const moon of /** @type {const} */ (['full', 'high'])) {
    const k = dayAt(h, { moon }).key;
    assert.ok(Math.abs(Math.hypot(k[0], k[1], k[2]) - 1) < 1e-12);
  }
});

test('the high moon keeps the full moon\'s bearing, never under 0.3', () => {
  for (let h = 0; h < 24; h += 0.25) {
    const f = dayAt(h).moon, m = dayAt(h, { moon: 'high' }).moon;
    assert.ok(m[1] >= 0.3 - 1e-12);
    assert.ok(Math.abs(Math.hypot(m[0], m[1], m[2]) - 1) < 1e-12);
    assert.ok(Math.abs(Math.atan2(m[0], m[2]) - Math.atan2(f[0], f[2])) < 1e-9);
    if (f[1] >= 0.3) m.forEach((v, i) => assert.ok(Math.abs(v - f[i]) < 1e-12));
    assert.equal(dayAt(h, { moon: 'high' }).moonUp, 1);
  }
});

test('the default moon option gives the same values as no option', () => {
  for (let h = 0; h < 24; h += 0.5) assert.deepEqual(dayAt(h, { moon: 'full' }), dayAt(h));
});

test('the night lifts are Buoy Business\'s numbers', () => {
  assert.deepEqual(dayAt(HOURS.day).lift, { expo: 1, water: 1, glow: 1 });
  const n = dayAt(HOURS.night).lift;
  assert.ok(Math.abs(n.expo - 1.4) < 1e-12 && Math.abs(n.water - 0.22) < 1e-12 && n.glow === 5);
});

test('the clock passes its options to dayAt', () => {
  const c = dayClock({ hour: 'night' });
  assert.deepEqual(c.at({ moon: 'high' }), dayAt(HOURS.night, { moon: 'high' }));
});
