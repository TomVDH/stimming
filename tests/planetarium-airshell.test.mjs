// Planetarium: thin air on the worlds, one scatter in a shell.
// Run: node --test tests/planetarium-airshell.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { AIR_LOOKS, EARTH_RAY, airmass, phaseHG, phaseRay } from '../planetarium/src/world/airlooks.ts';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('airmass: 1 at the zenith, the level path at the horizon, at most twice that below', () => {
  const h = 0.001, x0 = Math.sqrt(Math.PI / (2 * h));
  assert.ok(Math.abs(airmass(1, h) - 1) < 0.03);
  near(airmass(0, h), x0, 1e-9);
  assert.ok(airmass(-0.5, h) <= 2 * x0 && airmass(-0.5, h) > x0);
  for (let m = -1; m < 1; m += 0.1) assert.ok(airmass(m, h) >= airmass(m + 0.1, h));
});

test('phases: even at 1 on average; Rayleigh even fore and back; Mie leans forward', () => {
  const avg = f => { let s = 0; const n = 2000; for (let i = 0; i < n; i++) s += f(-1 + 2 * (i + 0.5) / n); return s / n; };
  near(avg(phaseRay), 1, 1e-4);
  near(avg(c => phaseHG(0.65, c)), 1, 2e-3);
  near(phaseRay(1), phaseRay(-1));
  assert.ok(phaseHG(0.65, 1) > 10 * phaseHG(0.65, -1));
});

test('Rayleigh is bluest; every look is thin, its top over its scale heights', () => {
  assert.ok(EARTH_RAY[2] > EARTH_RAY[1] && EARTH_RAY[1] > EARTH_RAY[0]);
  for (const [id, a] of Object.entries(AIR_LOOKS)) {
    assert.ok(a.ray[2] > a.ray[0], id);
    assert.ok(a.top > 3 * a.hRay && a.top > 3 * a.hMie && a.top < 0.3, id);
    assert.ok(a.g > -1 && a.g < 1 && a.mie >= 0, id);
  }
});
