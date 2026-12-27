import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../deepfield/src/objects.ts';
import { birthplace, milkyWay } from '../deepfield/src/objects/milkyway.ts';

const g = byId('milkyway').spec;
const map = milkyWay(1024, 512, 1.15 * g.R);
const { data, width, height, radius } = map;
const row = r => Math.floor(height * r / radius) * width;
const young = (r, i) => data[4 * (row(r) + i) + 1];

test('four separate star-forming arms cross the middle disc', () => {
  const sectors = Array.from({ length: 32 }, (_, i) => {
    let light = 0;
    for (let j = 0; j < 32; j++) light += young(7, i * 32 + j);
    return light / 32;
  });
  for (const start of [0, 8, 16, 23]) {
    assert.ok(Math.max(...sectors.slice(start, start + 4)) > 90);
  }
  for (const gap of [5, 14, 21, 30]) assert.ok(sectors[gap] < 15);
});

test('the long lens follows a luminous stretch of the Orion spur', () => {
  const [x, , z] = g.stops.long.at;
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
