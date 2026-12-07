// Lonely light: the signal's sequence and the night blink.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CYCLE, countdown, isNight, lampsAt, nextChange } from '../crossroads/src/signal.ts';

test('the day cycle runs green, amber, red', () => {
  assert.deepEqual(lampsAt(0, 23), { red: 0, amber: 0, green: 1 });
  assert.deepEqual(lampsAt(CYCLE.green + 0.5, 23), { red: 0, amber: 1, green: 0 });
  assert.deepEqual(lampsAt(CYCLE.green + CYCLE.amber + 0.5, 23), { red: 1, amber: 0, green: 0 });
  assert.deepEqual(lampsAt(CYCLE.green + CYCLE.amber + CYCLE.red, 23), { red: 0, amber: 0, green: 1 });
});

test('exactly one lamp shows at every time of the day cycle', () => {
  for (let t = 0; t < 200; t += 0.37) {
    const l = lampsAt(t, 14);
    assert.equal(l.red + l.amber + l.green, 1);
    assert.ok(!(l.red && l.amber), 'red and amber never show together');
  }
});

test('the amber lamp blinks from 00:00 to 06:00', () => {
  assert.ok(isNight(0) && isNight(3.5) && isNight(24 + 2));
  assert.ok(!isNight(6) && !isNight(23.9) && !isNight(12));
  assert.deepEqual(lampsAt(0.1, 2), { red: 0, amber: 1, green: 0 });
  assert.deepEqual(lampsAt(0.6, 2), { red: 0, amber: 0, green: 0 });
});

test('nextChange lands on the next lamp change', () => {
  assert.ok(Math.abs(nextChange(0, 23) - CYCLE.green) < 1e-9);
  assert.ok(Math.abs(nextChange(CYCLE.green + 1, 23) - (CYCLE.amber - 1)) < 1e-9);
  assert.ok(Math.abs(nextChange(0.2, 2) - 0.3) < 1e-9);
  for (let t = 0; t < 100; t += 0.71) {
    for (const h of [3, 23]) {
      const d = nextChange(t, h);
      assert.ok(d > 0);
      assert.notDeepEqual(lampsAt(t + d - 1e-6, h), lampsAt(t + d + 1e-6, h));
    }
  }
});

const REGIONS = ['be', 'nl', 'uk', 'van', 'jp', 'tw', 'tx', 'ru', 'cn', 'kr', 'de', 'fr', 'at', 'ch', 'ie', 'hk', 'mx', 'on', 'qc', 'is', 'au', 'es', 'vn', 'in', 'tram'];

test('the British light shows red and amber together before green', () => {
  const c = CYCLE.green + CYCLE.amber + CYCLE.red;
  assert.deepEqual(lampsAt(c - 0.5, 14, 'uk'), { red: 1, amber: 1, green: 0 });
  assert.deepEqual(lampsAt(c - 3, 14, 'uk'), { red: 1, amber: 0, green: 0 });
});

test('the Russian green flashes three times before amber', () => {
  let ons = 0, prev = 1;
  for (let t = CYCLE.green - 3; t < CYCLE.green; t += 0.05) {
    const g = lampsAt(t, 14, 'ru').green;
    if (g && !prev) ons++;
    prev = g;
  }
  assert.equal(ons, 2, 'two rises after the steady green: three flashes in all');
  assert.equal(lampsAt(CYCLE.green + 0.5, 14, 'ru').amber, 1);
});

test('the countdown counts whole seconds down to the next colour', () => {
  assert.deepEqual(countdown(0.2, 14, 'tw'), { lamp: 'green', secs: CYCLE.green });
  assert.deepEqual(countdown(CYCLE.green - 0.5, 14, 'tw'), { lamp: 'green', secs: 1 });
  assert.equal(countdown(CYCLE.green + 0.5, 14, 'tw'), null);
  assert.deepEqual(countdown(0.2, 14, 'ru'), { lamp: 'green', secs: CYCLE.green });
  assert.equal(countdown(0.2, 14, 'be'), null);
});

test('the Texan turn head shows one arrow at a time', () => {
  for (let t = 0; t < 120; t += 0.13) {
    const l = lampsAt(t, 14, 'tx');
    assert.ok(l.ared + l.aamber + l.afya + l.agreen <= 1);
    assert.equal(l.red + l.amber + l.green, 1);
  }
});

test('the Chinese arrow runs only while the through lamp is red', () => {
  for (let t = 0; t < 120; t += 0.13) {
    const l = lampsAt(t, 14, 'cn');
    assert.equal(l.ared + l.aamber + l.agreen, 1);
    assert.equal(l.red + l.amber + l.green <= 1, true);
    if (l.agreen || l.aamber) assert.equal(l.red, 1);
  }
  assert.equal(lampsAt(CYCLE.green - 1.25, 14, 'cn').green, 0, 'the green flashes before amber');
  assert.equal(countdown(CYCLE.green + CYCLE.amber + 0.2, 14, 'cn').lamp, 'red');
});

test('the Korean left arrow shows with red, between two ambers', () => {
  const t = CYCLE.green + CYCLE.amber + 1;
  assert.deepEqual(lampsAt(t, 14, 'kr'), { red: 1, amber: 0, agreen: 1, green: 0 });
  assert.deepEqual(lampsAt(t + 7, 14, 'kr'), { red: 0, amber: 1, agreen: 0, green: 0 });
});

test('the German red and amber last one second; the French never show together', () => {
  const c = CYCLE.green + CYCLE.amber + CYCLE.red;
  assert.deepEqual(lampsAt(c - 0.5, 14, 'de'), { red: 1, amber: 1, green: 0 });
  assert.deepEqual(lampsAt(c - 1.5, 14, 'de'), { red: 1, amber: 0, green: 0 });
  for (let t = 0; t < 100; t += 0.37) { const l = lampsAt(t, 14, 'fr'); assert.equal(l.red + l.amber + l.green, 1); }
});

test('the Austrian green flashes four times before amber', () => {
  let ons = 0, prev = 1;
  for (let t = CYCLE.green - 4; t < CYCLE.green; t += 0.05) {
    const g = lampsAt(t, 14, 'at').green;
    if (g && !prev) ons++;
    prev = g;
  }
  assert.equal(ons, 3, 'three rises after the steady green: four flashes in all');
});

test('the Irish light never shows red and amber; Ontario opens on a flashing green', () => {
  for (let t = 0; t < 100; t += 0.37) { const l = lampsAt(t, 14, 'ie'); assert.equal(l.red + l.amber + l.green, 1); }
  assert.equal(lampsAt(0.2, 14, 'on').green, 1);
  assert.equal(lampsAt(0.7, 14, 'on').green, 0);
  assert.equal(lampsAt(8.2, 14, 'on').green, 1);
});

test('the Australian red arrow shows with red and amber; the tram shows one bar', () => {
  for (let t = 0; t < 100; t += 0.37) {
    const a = lampsAt(t, 14, 'au');
    if (a.red || a.amber) assert.equal(a.ared, 1);
    const m = lampsAt(t, 14, 'tram');
    assert.equal(m.tstop + m.tprep + m.tgo, 1);
  }
});

test('nextChange lands on a change of lamps or digits in every region', () => {
  for (const r of REGIONS) for (let t = 0; t < 100; t += 0.71) {
    const d = nextChange(t, 14, r);
    assert.ok(d > 0, r);
    const a = [lampsAt(t + d - 1e-6, 14, r), countdown(t + d - 1e-6, 14, r)];
    const b = [lampsAt(t + d + 1e-6, 14, r), countdown(t + d + 1e-6, 14, r)];
    assert.notDeepEqual(a, b, `${r} at ${t}`);
  }
});
