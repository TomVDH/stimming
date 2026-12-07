// Planetarium: Earth's air tables, after Hillaire (2020) and Bruneton (2017).
// Run: node --test tests/planetarium-air.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { RG, RT, TW, TH, MS, tUV, tRMu, transmittance, transmittanceTable, sampleT, multiScatterTable } from '../planetarium/src/world/airtables.ts';

const close = (a, b, rel) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} is not within ${rel} of ${b}`);

test('transmittance: straight up from the ground matches the optical depths', () => {
  // Rayleigh 8 km, Mie 1.2 km, ozone a tent of area 15 km.
  const T = transmittance(RG, 1);
  close(T[0], 0.94036, 0.003);
  close(T[1], 0.86762, 0.003);
  close(T[2], 0.76226, 0.003);
});

test('transmittance: the horizon is red and dim', () => {
  const T = transmittance(RG, 0);
  assert.ok(T[2] < 0.01, `blue ${T[2]}`);
  assert.ok(T[0] > 5 * T[2]);
});

test('tUV and tRMu round trip above the horizon', () => {
  for (const r of [RG + 0.5, RG + 10, RG + 60, RT - 1]) {
    const muH = -Math.sqrt(1 - (RG / r) ** 2);
    for (const mu of [muH + 0.01, 0, 0.3, 1]) {
      const [u, v] = tUV(r, mu), [r2, mu2] = tRMu(u, v);
      close(r2, r, 1e-6);
      assert.ok(Math.abs(mu2 - mu) < 1e-6, `mu ${mu2} is not ${mu}`);
    }
  }
});

test('the transmittance table agrees with the direct sum', () => {
  const table = transmittanceTable();
  assert.equal(table.length, TW * TH * 4);
  for (const [r, mu] of [[RG, 1], [RG + 5, 0.5], [RG + 30, 0.1]]) {
    const a = sampleT(table, r, mu), b = transmittance(r, mu);
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(a[c] - b[c]) < 0.01, `${r} ${mu} ${c}: ${a[c]} vs ${b[c]}`);
  }
  // Below the horizon, Earth's shadow.
  assert.deepEqual(sampleT(table, RG + 1, -0.5), [0, 0, 0]);
});

test('the multiple-scatter table is small, positive and blue by day', () => {
  const ms = multiScatterTable(transmittanceTable());
  assert.equal(ms.length, MS * MS * 4);
  // Sun overhead, low in the air: the last column, the first row.
  const i = (MS - 1) * 4;
  assert.ok(ms[i + 2] > ms[i], 'blue over red');
  for (let c = 0; c < 3; c++) assert.ok(ms[i + c] > 0 && ms[i + c] < 0.1, `channel ${c}: ${ms[i + c]}`);
  // Sun well under the horizon: almost nothing.
  assert.ok(ms[2] < ms[i + 2] * 0.05);
});
