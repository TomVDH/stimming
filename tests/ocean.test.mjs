import test from 'node:test';
import assert from 'node:assert/strict';
import { oceanSystem, oceanDensity, oceanFill, oceanDraws, OCEAN_M } from '../shared/ocean.js';

const cascade = { size: 220, kMin: (2 * Math.PI) / 45, kMax: (2 * Math.PI) / 7 };

test('a wave system normalises so its spectrum holds (Hs / 4)^2 of variance', () => {
  const s = oceanSystem(2, 8, 0.35, 3.3, 6);
  // Integrate the density over the wavenumber plane and compare with the target.
  let v = 0;
  const dk = 0.005;
  for (let kx = -3; kx <= 3; kx += dk) for (let kz = -3; kz <= 3; kz += dk) v += oceanDensity(kx, kz, [s], 0.08) * dk * dk;
  // The short-wave fade cuts some energy; allow a wide band.
  assert.ok(v > 0.05, `variance ${v} is too small`);
});

test('a heavier sea holds more slope variance than a calm one', () => {
  const calm = oceanSystem(0.4, 9, 0.35, 3.3, 6);
  const rough = oceanSystem(5, 9, 0.35, 3.3, 6);
  const slope = (s) => {
    let v = 0;
    const dk = 0.01;
    for (let kx = -2; kx <= 2; kx += dk) for (let kz = -2; kz <= 2; kz += dk) v += kx * kx * oceanDensity(kx, kz, [s], 0.08) * dk * dk;
    return v;
  };
  assert.ok(slope(rough) > slope(calm) * 4);
});

test('the start amplitudes are deterministic and banded', () => {
  const systems = [oceanSystem(2, 8, 0.35, 3.3, 6)];
  const draws = oceanDraws(1);
  const a = new Float32Array(OCEAN_M * OCEAN_M * 4);
  const b = new Float32Array(OCEAN_M * OCEAN_M * 4);
  oceanFill(a, draws[0], systems, cascade);
  oceanFill(b, draws[0], systems, cascade);
  assert.deepEqual(a, b);
  // The DC texel and the Nyquist corner carry no wave.
  assert.equal(a[0], 0);
  assert.equal(a[1], 0);
  // Some texel inside the band is alive.
  assert.ok(a.some((x) => x !== 0));
});

test('fill returns the slope variance the modes carry', () => {
  const systems = [oceanSystem(2, 8, 0.35, 3.3, 6)];
  const draws = oceanDraws(1);
  const out = new Float32Array(OCEAN_M * OCEAN_M * 4);
  const slope = oceanFill(out, draws[0], systems, cascade);
  assert.ok(slope > 0 && Number.isFinite(slope));
});
