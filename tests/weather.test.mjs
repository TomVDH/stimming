// weather(): fog 0 keeps the storm's values; fog stills the air and thickens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weather } from '../shared/weather.js';

// The storm's values before fog came in (2026-12-06).
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const old = k => ({
  rain: 1.4 * ramp(0.08, 1, k), wind: 14 * k * k, fog: 0.5 * ramp(0.2, 0.85, k), patches: 0.5 * k,
  air: ramp(0.08, 0.8, k), rings: ramp(0.08, 0.7, k), chop: 0.08 + 0.26 * k, swell: 0.008 + 0.02 * k,
  sets: 0.3 + 0.5 * k, clouds: 0.15 + 0.8 * k, haze: 0.25 + 0.6 * k,
});

test('fog 0 gives the storm values exactly', () => {
  for (const k of [0, 0.1, 0.35, 0.5, 0.8, 1]) {
    const w = weather(k), w0 = weather(k, { fog: 0 });
    for (const [key, v] of Object.entries(old(k))) { assert.equal(w[key], v, key); assert.equal(w0[key], v, key); }
    assert.equal(w.fogD, 0);
    assert.equal(w.vis, 100000);
    assert.equal(w.sunK, 1);
  }
});

test('fog thickens, lies low, and stills the air', () => {
  let last = weather(0.3, { fog: 0 });
  for (const f of [0.25, 0.5, 0.75, 1]) {
    const w = weather(0.3, { fog: f });
    assert.ok(w.fogD > last.fogD, `density rises at ${f}`);
    assert.ok(w.vis < last.vis, `visibility drops at ${f}`);
    assert.ok(w.fogH < last.fogH && w.sunK < last.sunK && w.wind < last.wind && w.chop < last.chop);
    last = w;
  }
  const t = weather(0.3, { fog: 1 });
  assert.ok(Math.abs(t.vis - 3 / t.fogD) < 1e-6);
  assert.ok(t.vis > 55 && t.vis < 65, `thick fog: ${t.vis} m`);
  assert.equal(weather(0.3, { fog: 2 }).fogD, t.fogD);
});

test('the gust swings round 1 and leaves the other values alone', () => {
  assert.equal(weather(0.5).gust, 1);
  let sum = 0, low = 9, high = 0, last = weather(0.5, { t: 0 }).gust;
  const n = 60000, dt = 1 / 30;
  for (let i = 0; i < n; i++) {
    const { gust } = weather(0.5, { t: i * dt });
    assert.ok(Math.abs(gust - last) < 0.03, `no jump at ${i * dt} s`);
    sum += gust; low = Math.min(low, gust); high = Math.max(high, gust); last = gust;
  }
  assert.ok(Math.abs(sum / n - 1) < 0.01, `mean ${sum / n}`);
  assert.ok(low > 0.1 && low < 0.4 && high > 1.6 && high < 2, `${low} to ${high}`);
  const { gust, ...w } = weather(0.5, { fog: 0.3, t: 12 }), { gust: one, ...w0 } = weather(0.5, { fog: 0.3 });
  assert.deepEqual(w, w0);
  assert.ok(gust !== one);
});
