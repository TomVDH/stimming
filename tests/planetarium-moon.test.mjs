// Planetarium: where the Moon stands, its phase today, and its face.
// Run: node --test tests/planetarium-moon.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SYNODIC, ageOf, angleOf, moonAngle, moonDir, placeSystem } from '../planetarium/src/world/system.ts';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SUN = [-Math.sin(Math.PI / 3), 0, Math.cos(Math.PI / 3)];

test('ageOf: 0 at a new moon, half a month at a full moon', () => {
  const nm = Date.UTC(2000, 0, 6, 18, 14);
  near(ageOf(nm), 0, 1e-9);
  // One month on, the age wraps to 0, or sits just under a month.
  const a = ageOf(nm + SYNODIC * 864e5);
  near(Math.min(a, SYNODIC - a), 0, 1e-6);
  // A full moon: 2025-01-13 22:27 UTC.
  near(ageOf(Date.UTC(2025, 0, 13, 22, 27)), SYNODIC / 2, 0.7);
});

test('moonAngle: toward the Sun at a new moon, away at a full moon', () => {
  const nm = Date.UTC(2000, 0, 6, 18, 14);
  assert.ok(dot(moonDir(moonAngle(angleOf(SUN), nm, 0)), SUN) > 0.99);
  assert.ok(dot(moonDir(moonAngle(angleOf(SUN), nm + SYNODIC / 2 * 864e5, 0)), SUN) < -0.99);
  // A day on Earth's clock moves it a sidereal month's share east.
  near(moonAngle(0, nm, 86400) - moonAngle(0, nm, 0), 2 * Math.PI / 27.321661, 1e-9);
});

test('moonDir: a unit vector on an orbit tilted 5.1 degrees', () => {
  for (const a of [0, 1, 2.5, 4]) {
    const d = moonDir(a);
    near(Math.hypot(...d), 1);
    assert.ok(Math.abs(d[1]) <= Math.sin(5.2 * Math.PI / 180));
    near(angleOf(d), Math.atan2(Math.sin(a), Math.cos(a)), 0.01);
  }
});

test('placeSystem: the focus stands at the origin at unit size', () => {
  const d = moonDir(1);
  const e = placeSystem('earth', d), m = placeSystem('moon', d);
  assert.deepEqual(e.earth.at, [0, 0, 0]);
  near(e.earth.scale, 1);
  near(Math.hypot(...e.moon.at), 384400 / 6378.137, 1e-6);
  near(e.moon.scale, 1738.1 / 6378.137, 1e-9);
  assert.deepEqual(m.moon.at, [0, 0, 0]);
  near(m.moon.scale, 1);
  near(Math.hypot(...m.earth.at), 384400 / 1738.1, 1e-6);
  // From the Moon, Earth stands opposite the Moon's direction.
  assert.ok(dot(m.earth.at, d) < 0);
});
