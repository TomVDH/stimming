// shared/atmosphere.js: the sky's colours and levels behave as the real sky does.
// Run: node --test tests/atmosphere.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { skyLight, moonBright, atmosphereAt, atmosphereFor, SUN_E, MOON_RATIO, ATMOSPHERE, ATMOSPHERE_MULTI } from '../shared/atmosphere.js';
import { AIR, AIR_FIT, FIT, sunLight } from '../shared/air.js';
import { PLACES } from '../shared/sunmoon.js';

const RAD = Math.PI / 180;
const at = (alt, az = 180) => [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD), -Math.cos(alt * RAD) * Math.cos(az * RAD)];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const [VLAT, VLON] = PLACES.vancouver;

test('the day sky is blue overhead and brighter at the horizon', () => {
  const sun = at(50), z = skyLight([0, 1, 0], sun, SUN_E), h = skyLight(at(3, 0), sun, SUN_E);
  assert.ok(z[2] > z[1] && z[1] > z[0], `zenith is blue: ${z}`);
  assert.ok(lum(h) > lum(z), 'the horizon is brighter');
  assert.ok(h[2] / h[0] < z[2] / z[0], 'the horizon is paler');
});

test('the low sun reddens the sky near it and the light on the ground', () => {
  const sun = at(1), near = skyLight(at(2, 180), sun, SUN_E), far = skyLight(at(60, 0), sun, SUN_E);
  assert.ok(near[0] > near[2], `the sky by the low sun is warm: ${near}`);
  assert.ok(far[2] > far[0], `the sky away from it stays blue: ${far}`);
  const a = atmosphereAt(new Date(Date.UTC(2026, 5, 22, 4, 5)), VLAT, VLON);
  assert.ok(a.sun.altitude * 180 / Math.PI < 3 && a.sun.altitude > 0, 'the sun is low');
  assert.ok(a.sunLight[0] > a.sunLight[1] && a.sunLight[1] > a.sunLight[2], `low sunlight is red: ${a.sunLight}`);
});

test('twilight fades as the sun goes down', () => {
  const z = alt => lum(skyLight([0, 1, 0], at(alt), SUN_E));
  const day = z(40), civil = z(-6), astro = z(-18);
  assert.ok(civil > 0 && civil < day * 0.02, `civil twilight: ${civil} against ${day}`);
  assert.ok(z(-3) > civil && civil > z(-10), 'it darkens step by step');
  assert.ok(astro < day * 1e-5, `night: ${astro}`);
});

test('a ray into the ground gives the air in front of it only', () => {
  const sun = at(40), down = skyLight(at(-20, 0), sun, SUN_E), level = skyLight(at(0.5, 0), sun, SUN_E);
  assert.ok(lum(down) > 0 && lum(down) < lum(level));
});

test('the moon is dim, and a quarter moon far dimmer than half a full one', () => {
  assert.equal(moonBright(1), 1);
  assert.ok(moonBright(0.5) > 0.06 && moonBright(0.5) < 0.13, `quarter: ${moonBright(0.5)}`);
  assert.ok(moonBright(0.02) < 0.01);
  const full = atmosphereAt(new Date(Date.UTC(2000, 0, 21, 8)), VLAT, VLON);
  assert.ok(full.moon.fraction > 0.99 && full.moon.altitude > 0.3, 'a high full moon');
  assert.ok(Math.abs(full.moonE / full.sunE / MOON_RATIO - 1) < 0.2);
  assert.equal(full.sunLight.reduce((s, v) => s + v, 0), 0);
  assert.ok(lum(full.moonLight) > 0 && lum(full.moonLight) < SUN_E * MOON_RATIO * 1.01);
});

test('noon, a moonlit night and a dark night differ by many stops', () => {
  const noon = atmosphereAt(new Date(Date.UTC(2026, 5, 21, 20, 14)), VLAT, VLON);
  const moonlit = atmosphereAt(new Date(Date.UTC(2000, 0, 21, 8)), VLAT, VLON);
  const dark = atmosphereAt(new Date(Date.UTC(2000, 0, 6, 9)), VLAT, VLON);
  assert.equal(noon.night, 0);
  assert.equal(moonlit.night, 1);
  assert.ok(noon.zenith[2] > noon.zenith[0], 'noon zenith is blue');
  assert.ok(lum(noon.ambient) / lum(moonlit.ambient) > 1e5, 'day against moonlight');
  assert.ok(lum(moonlit.ambient) > lum(dark.ambient) * 20, 'moonlight against a moonless night');
  assert.ok(noon.exposure < moonlit.exposure && moonlit.exposure <= dark.exposure);
  // The suggested exposure brings a moonlit sky into view, but keeps it darker than day.
  const seen = a => lum(a.ambient) * a.exposure;
  assert.ok(seen(moonlit) < seen(noon) && seen(moonlit) > seen(noon) * 0.02, `${seen(moonlit)} against ${seen(noon)}`);
});

test('the GLSL names what the docs say', () => {
  for (const name of ['atSky', 'atSun', 'atMoon', 'atCity']) assert.ok(ATMOSPHERE.includes(name + '('));
  for (const name of ['arScatter', 'arSphere', 'AR_R']) assert.ok(AIR.includes(name) && ATMOSPHERE.includes(name));
});

test('atmosphereFor gives the lights of atmosphereAt from the two directions', () => {
  const [lat, lon] = PLACES.brussels;
  for (const hr of [2, 12, 19.5, 22]) {
    const a = atmosphereAt(new Date(Date.UTC(2026, 2, 15) + hr * 3600e3), lat, lon);
    const b = atmosphereFor(a.sun.dir, a.moon.dir, { fraction: a.moon.fraction });
    for (const k of ['sunLight', 'moonLight', 'zenith', 'ambient']) a[k].forEach((v, i) => assert.ok(Math.abs(v - b[k][i]) <= 1e-9 * Math.max(1, Math.abs(v)), k));
    assert.equal(b.moonE, a.moonE);
    assert.ok(Math.abs(b.night - a.night) < 1e-9);
    assert.ok(Math.abs(b.exposure - a.exposure) <= 1e-9 * a.exposure);
  }
});

test('with every bounce, sunsets go warm and the high sky stays blue', () => {
  const sun = at(0.5), near = skyLight(at(3, 180), sun, SUN_E, 0.02, [0, 0, 0], true), was = skyLight(at(3, 180), sun, SUN_E);
  assert.ok(near[2] / near[0] < 0.6 * was[2] / was[0], `warmer than the short cut: ${near} against ${was}`);
  const top = skyLight([0, 1, 0], at(3), SUN_E, 0.02, [0, 0, 0], true);
  assert.ok(top[2] > top[1] && top[1] > top[0], `the zenith at 3 degrees: ${top}`);
  const day = atmosphereFor(at(60), at(-60), { multi: true }), old = atmosphereFor(at(60), at(-60));
  assert.ok(Math.abs(day.exposure / old.exposure - 1) < 0.06, 'day exposure holds');
  const diffuse = Math.PI * lum(day.ambient), direct = lum(day.sunLight) * Math.sin(60 * RAD);
  assert.ok(diffuse / (diffuse + direct) > 0.08 && diffuse / (diffuse + direct) < 0.2, 'the sky gives 8 to 20 percent of clear daylight');
});

test('ATMOSPHERE_MULTI keeps the names and drops the short cut', () => {
  for (const name of ['atOne', 'atSecond', 'atSky', 'atSun', 'atMoon', 'atCity']) assert.equal(ATMOSPHERE_MULTI.split(`${name}(vec3 dir`).length, 2, name);
  assert.ok(!ATMOSPHERE_MULTI.includes('AT_UP') && ATMOSPHERE.includes('AT_UP'));
});

test('the fitted air keeps the twilight zenith blue, as a full spectrum does', () => {
  const up = d => { const c = skyLight([0, 1, 0], at(d), 1, 0.02, [0, 0, 0], true); return c[0] / c[2]; };
  assert.ok(up(-3) < 0.65, `3 degrees down: ${up(-3)}`);
  assert.ok(up(-6) < 0.55, `6 degrees down: ${up(-6)}`);
});

test('the fitted sunlight matches 69 wavelengths', () => {
  // Linear sRGB, summed over 390 to 730 nm.
  for (const [d, want] of [[60, [0.889, 0.848, 0.737]], [10, [0.581, 0.452, 0.228]], [2, [0.195, 0.076, 0.001]]]) {
    const got = sunLight([0, 6371.02, 0], at(d), [0, 0, 0], FIT);
    // At the ground the Earth's soft shadow edge takes half: compare the colour, by green.
    got.forEach((v, c) => assert.ok(Math.abs(v * want[1] / got[1] - want[c]) < 0.02, `${d} degrees, channel ${c}: ${v}`));
  }
});

test('AIR_FIT carries the fitted numbers', () => {
  assert.ok(AIR_FIT.includes(`vec3(${FIT.gas.join(', ')})`) && AIR_FIT.includes(`vec3(${FIT.ozone.join(', ')})`));
  assert.ok(!AIR_FIT.includes('5.802e-3') && !AIR_FIT.includes('1.881e-3'));
});
