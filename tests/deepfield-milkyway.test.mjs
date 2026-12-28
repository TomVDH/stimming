import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../deepfield/src/objects.ts';
import { armAt, birthplace, milkyWay } from '../deepfield/src/objects/milkyway.ts';
import { BAR_SIZE, BAR_STEP, bakeBar, centralLight } from '../deepfield/src/objects/milkybar.ts';

const g = byId('milkyway').spec;
const map = await milkyWay(1024, 512, 1.15 * g.R);
const { data, width, height, radius } = map;
const row = r => Math.floor(height * r / radius) * width;
const young = (r, i) => data[4 * (row(r) + i) + 1];

test('the six spiral fits recover the Reid et al. Table 2 anchors and widths', () => {
  for (const [arm, beta, mid, sigma] of [
    ['norma', 18, 4.46, 0.14], ['scutum', 23, 4.91, 0.23],
    ['sagittarius', 24, 6.04, 0.27], ['local', 9, 8.26, 0.31],
    ['perseus', 40, 8.87, 0.35], ['outer', 18, 12.24, 0.65],
  ]) {
    const fit = armAt(arm, beta);
    assert.equal(fit.mid, mid);
    assert.equal(fit.sigma, sigma);
    assert.equal(fit.extrapolated, false);
    const i = Math.floor((beta + 330) % 360 / 360 * width);
    let peak = 0;
    for (let r = mid - sigma; r < mid + sigma; r += radius / height) peak = Math.max(peak, young(r, i));
    assert.ok(peak > 0, arm);
  }
});

test('the Sagittarius kink turns from a steep to a shallow inward spiral', () => {
  const before = armAt('sagittarius', 4), after = armAt('sagittarius', 44);
  assert.ok(Math.abs(before.mid - 6.725) < 0.01);
  assert.ok(Math.abs(after.mid - 6.003) < 0.01);
  assert.ok(before.sigma > 0.27 && after.sigma < 0.27);
});

test('the Sagittarius gap is dimmer than the arm to either side', () => {
  const light = beta => {
    const { mid, sigma } = armAt('sagittarius', beta);
    const i = Math.floor((beta + 330) % 360 / 360 * width);
    let sum = 0;
    for (let r = mid - sigma; r < mid + sigma; r += radius / height) sum += young(r, i);
    return sum;
  };
  assert.ok(light(24) < 0.5 * Math.min(light(12), light(36)));
});

test('the Local Arm reaches 10 kpc including its inferred quadrant III extension', () => {
  let length = 0;
  for (let b = -36; b < 34; b++) {
    const a = armAt('local', b), next = armAt('local', b + 1);
    assert.equal(a.extrapolated, b < -8);
    length += Math.hypot(a.mid - next.mid, a.mid * Math.PI / 180);
    const i = Math.floor((b + 330) % 360 / 360 * width);
    assert.ok(young(a.mid, i) > 0);
  }
  assert.ok(length >= 10);
});

test('the long lens aims at the solar radius inside the Local Arm ridge', () => {
  const [x, , z] = g.stops.long.at;
  assert.ok(Math.abs(Math.hypot(x, z) - 8.15) < 1e-6);
  assert.ok(Math.abs(Math.atan2(z, x) + Math.PI / 6) < 1e-6);
  assert.ok(Math.abs(armAt('local', 0).mid - 8.526) < 0.001);
  assert.ok(armAt('sagittarius', 0).mid < 8.15 && armAt('perseus', 0).mid > 8.526);
  const i = Math.floor((1 + Math.atan2(z, x) / (2 * Math.PI)) * width);
  assert.ok(young(Math.hypot(x, z), i) > 40);
});

test('the arm pattern meets continuously across zero turns', () => {
  let seam = 0, adjacent = 0;
  for (let i = 0; i < data.length; i += width * 4) {
    for (let c = 0; c < 3; c++) {
      seam += Math.abs(data[i + c] - data[i + (width - 1) * 4 + c]);
      adjacent += Math.abs(data[i + c] - data[i + 4 + c]);
    }
  }
  assert.ok(seam < 1.5 * adjacent);
});

test('clusters are born on the same light map as the clouds', () => {
  let seed = 103;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  for (let i = 0; i < 500; i++) {
    const { r, angle } = birthplace(map, rand);
    assert.ok(young(r, Math.floor(angle * width / (2 * Math.PI))) > 0);
  }
});

test('the thick inner bar tapers into a thin 5 kpc half-bar', () => {
  const at = (x, h) => centralLight(g, x, 0, h);
  assert.equal(g.bar.len, 5);
  assert.ok(at(1.15, 0.6) > at(0, 0.6));
  assert.ok(at(1.15, 0.6) / at(1.15, 0) > 4 * at(4, 0.6) / at(4, 0));
  assert.ok(at(5.6, 0) < 0.02 * at(5, 0));
  assert.ok(at(2, 0) > 4 * centralLight(g, 0, 2, 0));
});

test('the mirrored light volume preserves the centre and fades to zero at its bounds', () => {
  const data = bakeBar(g);
  const [nx, nz, nh] = BAR_SIZE;
  const [dx, dz, dh] = BAR_STEP;
  assert.equal(data.length, nx * nz * nh);
  for (let h = 0; h < nh; h++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const encoded = data[(h * nz + z) * nx + x];
    if (x === nx - 1 || z === nz - 1 || h === nh - 1) assert.equal(encoded, 0);
    else if (x % 7 === 0 && z % 5 === 0 && h % 3 === 0) {
      const actual = encoded / 255 * 2.5;
      assert.ok(Math.abs(actual - Math.sqrt(centralLight(g, x * dx, z * dz, h * dh))) < 0.005);
    }
  }
});

test('pink emission is sparse in the young light map', () => {
  let light = 0, pink = 0;
  for (let i = 0; i < data.length; i += 4) {
    light += data[i + 1];
    pink += data[i + 1] * data[i + 3] / 255;
  }
  assert.ok(pink > 0.01 * light && pink < 0.08 * light);
});
