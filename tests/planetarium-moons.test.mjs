// Planetarium: moon sub-views past Earth's Moon: orbit records, places, the lock.
// Run: node --test tests/planetarium-moons.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOONS, WORLDS } from '../planetarium/src/world/bodies.ts';
import { noonStep, orbitAngle, placeMoons, rideFrame, satOf } from '../planetarium/src/world/moons.ts';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const same = v => v;
const subs = Object.values(MOONS).flat().filter(id => id !== 'moon');

test('every moon sub-view past the Moon has an orbit record and a world', () => {
  assert.ok(subs.length > 0);
  for (const id of subs) {
    const w = WORLDS[id];
    assert.ok(w.parent, `${id} has no world`);
    assert.ok(MOONS[w.parent].includes(id), `${id} is not in its world's list`);
    assert.ok(satOf(id), `${id} has no orbit record`);
  }
});

test("a locked moon's day is its orbit", () => {
  // dayH is signed for spin direction; the orbit's period is positive and its
  // direction is the inclination past 90°. Compare duration and direction apart.
  for (const id of subs) {
    const s = satOf(id);
    near(Math.abs(WORLDS[id].dayH) / 24, s.days, 1e-3);
    assert.equal(Math.sign(WORLDS[id].dayH), s.inc > 90 ? -1 : 1, `${id} spins against its orbit`);
  }
});

test('Titan: true radius, distance and period (Wikipedia)', () => {
  const s = satOf('titan');
  near(s.aKm, 1221870, 1);
  near(s.days, 15.945, 0.001);
  near(WORLDS.titan.rKm, 2575, 1);
  // Titan's axis is Saturn's, within its 0.35 degree tilt to Saturn's equator.
  near(WORLDS.titan.tilt, WORLDS.saturn.tilt, 0.5);
});

test('on its world the world stands at the origin, the moon on its orbit', () => {
  const p = placeMoons('saturn', 'saturn', 0, same);
  assert.deepEqual(p.saturn, { at: [0, 0, 0], scale: 1 });
  near(Math.hypot(...p.titan.at), satOf('titan').aKm / WORLDS.saturn.rKm, 1e-6);
  near(p.titan.scale, WORLDS.titan.rKm / WORLDS.saturn.rKm);
});

test('on the moon the moon stands at the origin and its world opposite', () => {
  const t = 123456, a = placeMoons('saturn', 'saturn', t, same), b = placeMoons('saturn', 'titan', t, same);
  assert.deepEqual(b.titan.at.map(v => v + 0), [0, 0, 0]);
  near(b.titan.scale, 1);
  near(b.saturn.scale, WORLDS.saturn.rKm / WORLDS.titan.rKm);
  // The same line in space, scaled to the focus's radii.
  const k = WORLDS.saturn.rKm / WORLDS.titan.rKm;
  for (let i = 0; i < 3; i++) near(b.saturn.at[i], -a.titan.at[i] * k, 1e-6);
});

test("a locked moon's longitude 0 faces its world", () => {
  for (const t of [0, 5e5, 3e6]) {
    const p = placeMoons('saturn', 'titan', t, same), s = p.titan.spin;
    // three's turn about y carries +x to (cos s, 0, -sin s).
    const face = [Math.cos(s), 0, -Math.sin(s)], to = p.saturn.at, d = Math.hypot(...to);
    const c = (face[0] * to[0] + face[2] * to[2]) / d;
    assert.ok(c > 0.9999, `t ${t}: ${c}`);
  }
});

test('the orbit runs one lap a period, the way the world turns', () => {
  const s = satOf('titan');
  near(orbitAngle(s, s.days * 86400) - orbitAngle(s, 0), 2 * Math.PI);
});

test('the ride frame holds the world at its screen point, its axis up', () => {
  const w = [3, -1, 2], n = [0.2, 1, 0.1], sx = 0.3, sy = 0.1;
  const [x, y, z] = rideFrame(w, n, sx, sy);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const [a, b] of [[x, y], [y, z], [z, x]]) near(dot(a, b), 0, 1e-12);
  for (const a of [x, y, z]) near(dot(a, a), 1, 1e-12);
  // In the camera's frame the world lies along (sx, sy, -1).
  const l = Math.hypot(...w), c = [dot(w, x), dot(w, y), dot(w, z)].map(v => v / l);
  const k = -c[2];
  near(c[0] / k, sx, 1e-12);
  near(c[1] / k, sy, 1e-12);
  // The world's axis points up the screen.
  assert.ok(dot(n, y) > 0);
});

test("the noon step brings a locked moon's spot under the Sun's meridian", () => {
  const sun = [-0.866, -0.082, 0.5];
  for (const t0 of [0, 1e5, 9e5]) {
    const dt = noonStep('titan', [71, 55], sun, t0), s = satOf('titan');
    assert.ok(dt >= 0 && dt < s.days * 86400);
    // The spot's azimuth after the step, on the turned globe.
    const phi = 2 * Math.PI * (0.5 + 55 / 360), spin = orbitAngle(s, t0 + dt) + Math.PI;
    const az = Math.atan2(-Math.cos(phi), Math.sin(phi)) + spin, want = Math.atan2(sun[0], sun[2]);
    near(Math.cos(az - want), 1, 1e-9);
  }
});
