// Tests for the alley's hour: the real sun, the moon, and the approved golden look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { photocell } from '../../shared/daytime.js';
import { STOPS, clockText, dayOver, lookAt } from '../hour.js';

const bearing = ([x, , z]) => (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360;
const raw = gunzipSync(readFileSync(new URL('../data/alley.bin.gz', import.meta.url)));
const head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)));

test('golden keeps the sun and the look that Tom approved', () => {
  const d = dayOver(STOPS.golden), k = lookAt(d);
  const off = Math.acos(head.sun.reduce((s, v, i) => s + v * d.sun[i], 0)) * 180 / Math.PI;
  assert.ok(off < 1, `the sun stands ${off} degrees off`);
  for (const [key, want] of Object.entries({ ev: 0, screen: 1, temp: 0, tint: 0, fill: 1, contrast: 1, windows: 1, glow: 1 })) assert.ok(Math.abs(k[key] - want) < 0.01, `${key} is ${k[key]}`);
});

test('the sun rises behind the eye and sets in the picture', () => {
  assert.ok(Math.abs(bearing(dayOver(6).sun) - 66) < 4);
  assert.ok(Math.abs(bearing(dayOver(13).sun) - 176) < 6);
  assert.ok(Math.abs(bearing(dayOver(20.5).sun) - head.bearing) < 8);
});

test('at night the moon stands in the picture and casts the shadows', () => {
  const d = dayOver(STOPS.night);
  assert.ok(Math.abs(bearing(d.moon) - head.bearing) < 20 && d.moon[1] > 0.1);
  assert.equal(d.key, d.moon);
  assert.equal(dayOver(STOPS.noon).key.join(), dayOver(STOPS.noon).sun.join());
});

test('no level jumps from one minute to the next', () => {
  let last = null;
  for (let h = 0; h < 24; h += 1 / 60) {
    const d = dayOver(h), k = lookAt(d), now = [k.ev / 5, k.temp / 40, k.fill, k.windows / 5, k.glow, d.night, d.stars, d.lamps, d.key === d.moon ? d.level : 0];
    if (last) now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < 0.05, `value ${i} jumps at ${clockText(h)}`));
    last = now;
  }
});

test('the clock reads as a clock', () => {
  assert.deepEqual([0, 6.1, 19.73, 23.999, 24].map(clockText), ['00:00', '06:06', '19:44', '00:00', '00:00']);
});

test('the lamps are off by day and on from dusk to night', () => {
  const on = Object.fromEntries(Object.entries(STOPS).map(([k, h]) => [k, photocell(dayOver(h).lamps, 0.55)]));
  assert.deepEqual(on, { dawn: 0, noon: 0, golden: 0, dusk: 1, night: 1 });
});

test('Blender marks two street lamps, two corner lamps and two garage lamps, over the ground', () => {
  const lamps = Object.entries(head.places).filter(([k]) => k.startsWith('lamp '));
  assert.deepEqual(lamps.map(([k]) => k).sort(), ['lamp corner 0', 'lamp corner 1', 'lamp door 0', 'lamp door 1', 'lamp street 0', 'lamp street 1']);
  assert.ok(lamps.every(([, p]) => p.at.every(Number.isFinite)));
  // One byte names a paint, so the table holds 256 at most.
  assert.ok(head.materials.length <= 256);
  assert.ok(head.materials.filter(m => m.lamp).length >= 3);
});
