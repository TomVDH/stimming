// shared/sunmoon.js: almanac values for the sun and the moon.
// Run: node --test tests/sunmoon.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { julian, sunEcliptic, moonEcliptic, sunAt, moonAt, daysEvents, PLACES } from '../shared/sunmoon.js';

const DEG = 180 / Math.PI;
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: got ${got}, want ${want} within ${tol}`);
const [VLAT, VLON] = PLACES.vancouver;

test('julian day of J2000 and of a Meeus date', () => {
  assert.equal(julian(new Date(Date.UTC(2000, 0, 1, 12))), 2451545);
  near(julian(new Date(Date.UTC(1992, 9, 13))), 2448908.5, 1e-9, 'JD');
});

test('the sun on 1992 October 13 (Meeus, example 25.a)', () => {
  const d = new Date(Date.UTC(1992, 9, 13));
  near(sunEcliptic(d).lon, 199.90895, 0.01, 'longitude');
  const s = sunAt(d, 0, 0);
  near(s.ra * DEG, 198.38083, 0.01, 'right ascension');
  near(s.dec * DEG, -7.78507, 0.01, 'declination');
  near(sunEcliptic(d).dist / 149597870.7, 0.99766, 0.0001, 'distance in AU');
});

test('the moon on 1992 April 12 (Meeus, example 47.a)', () => {
  const d = new Date(Date.UTC(1992, 3, 12));
  const m = moonEcliptic(d);
  near(m.lon, 133.162655, 0.15, 'longitude');
  near(m.lat, -3.229126, 0.1, 'latitude');
  near(m.dist, 368409.7, 250, 'distance');
  const p = moonAt(d, 0, 0);
  near(p.ra * DEG, 134.68847, 0.2, 'right ascension');
  near(p.dec * DEG, 13.768368, 0.15, 'declination');
});

test('the lit share on 1992 April 12 (Meeus, example 48.a)', () => {
  const p = moonAt(new Date(Date.UTC(1992, 3, 12)), 0, 0);
  near(p.fraction, 0.6786, 0.01, 'lit share');
  assert.ok(p.phase > 0.25 && p.phase < 0.5, 'between first quarter and full');
});

test('new and full moons of early 2000', () => {
  const at = (...a) => moonAt(new Date(Date.UTC(...a)), 0, 0);
  assert.ok(at(2000, 0, 6, 18, 14).fraction < 0.003, 'new moon, 6 January');
  assert.ok(at(2000, 0, 21, 4, 40).fraction > 0.997, 'full moon, 21 January');
  assert.ok(at(2000, 1, 5, 13, 3).fraction < 0.003, 'new moon, 5 February');
  near(at(2000, 0, 14, 13, 34).phase, 0.25, 0.01, 'first quarter, 14 January');
});

test('the moon swings between perigee and apogee', () => {
  let lo = Infinity, hi = 0;
  for (let h = 0; h < 24 * 60; h += 6) { const d = moonEcliptic(new Date(Date.UTC(2026, 0, 1, h))).dist; lo = Math.min(lo, d); hi = Math.max(hi, d); }
  assert.ok(lo > 355000 && lo < 371000, `perigee ${lo}`);
  assert.ok(hi > 403000 && hi < 407500, `apogee ${hi}`);
});

test('the sun over Vancouver at the June solstice', () => {
  let best = { altitude: -9, azimuth: 0 }, when = 0;
  for (let m = 0; m < 1440; m += 2) { const s = sunAt(new Date(Date.UTC(2026, 5, 21, 12, m)), VLAT, VLON); if (s.altitude > best.altitude) { best = s; when = m; } }
  near(best.altitude * DEG, 90 - VLAT + 23.44, 0.15, 'noon height');
  near(best.azimuth * DEG, 180, 1.5, 'due south at noon');
  // Solar noon in Vancouver falls near 20:14 UTC.
  near(12 + when / 60, 20.23, 0.1, 'time of noon, UTC');
  near(Math.hypot(...best.dir), 1, 1e-12, 'unit vector');
  assert.ok(best.dir[2] > 0 && best.dir[1] > 0, 'south and up');
});

test('the sun rises due east at the equinox', () => {
  const e = daysEvents(new Date(Date.UTC(2026, 2, 20, 8)), VLAT, VLON);
  assert.ok(e.sunrise && e.sunset && e.dawn && e.dusk);
  near(sunAt(e.sunrise, VLAT, VLON).azimuth * DEG, 90, 1.5, 'sunrise bearing');
  near(sunAt(e.sunset, VLAT, VLON).azimuth * DEG, 270, 1.5, 'sunset bearing');
  near((e.sunset - e.sunrise) / 3600000, 12.15, 0.1, 'day length in hours');
  assert.ok(e.dawn < e.sunrise && e.sunset < e.dusk, 'twilight frames the day');
});

test('Vancouver day lengths at the solstices', () => {
  const len = (mo, d) => { const e = daysEvents(new Date(Date.UTC(2026, mo, d, 9)), VLAT, VLON); return (e.sunset - e.sunrise) / 3600000; };
  near(len(5, 21), 16.25, 0.1, 'June');
  near(len(11, 21), 8.18, 0.1, 'December');
});

test('the moon rises about 50 minutes later each day', () => {
  const rise = d => daysEvents(new Date(Date.UTC(2026, 0, d, 8)), VLAT, VLON).moonrise;
  const lags = [];
  for (let d = 5; d < 12; d++) { const a = rise(d), b = rise(d + 1); if (a && b) lags.push((b - a) / 60000 - 1440); }
  assert.ok(lags.length >= 4);
  const mean = lags.reduce((s, v) => s + v, 0) / lags.length;
  assert.ok(mean > 20 && mean < 85, `mean lag ${mean} minutes`);
});

test('a full moon stands opposite the sun', () => {
  const d = new Date(Date.UTC(2000, 0, 21, 4, 40));
  const s = sunAt(d, VLAT, VLON), m = moonAt(d, VLAT, VLON);
  const dot = s.dir[0] * m.dir[0] + s.dir[1] * m.dir[1] + s.dir[2] * m.dir[2];
  assert.ok(dot < -0.99, `sun and moon directions: ${dot}`);
});
