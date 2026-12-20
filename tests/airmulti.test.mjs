// shared/airmulti.js: the baked clean-air table, its lookups and its GLSL.
// Run: node --test tests/airmulti.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { MULTI_W, MULTI_H, MULTI_GLSL, multiAt, multiTable, SUN_H, SUN_W, heightY, sunTable, sunX } from '../shared/airmulti.js';

const sine = deg => Math.sin(deg * Math.PI / 180);

test('the baked table is the one multiTable() makes', () => {
  const t = multiTable();
  assert.equal(t.length, MULTI_W * MULTI_H * 3);
  for (let j = 0; j < MULTI_H; j++) for (let i = 0; i < MULTI_W; i++) {
    const s = i / (MULTI_W - 1) * 2 - 1, y = j / (MULTI_H - 1), got = multiAt(y * y * 100, s * Math.abs(s));
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(Math.log(got[c]) - t[(j * MULTI_W + i) * 3 + c]) < 0.006, `${i},${j},${c}`);
  }
});

test('low air is blue by day and loses its blue at sunset', () => {
  const noon = multiAt(0.05, sine(60)), set = multiAt(0.05, sine(0));
  assert.ok(noon[2] > noon[1] && noon[1] > noon[0], `noon: ${noon}`);
  assert.ok(set[0] / set[2] > 1.5 * noon[0] / noon[2], `sunset: ${set}`);
  assert.ok(multiAt(20, 0)[2] > multiAt(20, 0)[0], 'high air stays blue at sunset');
});

test('the light only falls as the sun goes down', () => {
  let was = Infinity;
  for (let d = 80; d >= -14; d -= 2) { const g = multiAt(0.05, sine(d))[1]; assert.ok(g <= was * 1.001, `${d}`); was = g; }
  assert.ok(was < 1e-7);
});

test('haze adds light to low air, and never an endless amount', () => {
  const t = multiTable({ haze: 1 / 8 }), clean = multiTable();
  assert.ok(t.every(Number.isFinite));
  const noon = (MULTI_W - 2) * 3;
  assert.ok(t[noon] > clean[noon] && t[noon] < Math.log(1 / (4 * Math.PI)));
});

test('the GLSL holds the whole table', () => {
  assert.ok(MULTI_GLSL.includes('vec3 arMulti(float h, float mu)'));
  assert.equal(MULTI_GLSL.match(/vec3\(-/g).length, MULTI_W * MULTI_H);
});

test('smoke reddens a low sun, and leaves high cloud lit', () => {
  const at = (smoke, deg, h) => {
    const t = sunTable({ smoke }), i = Math.round(sunX(sine(deg)) * (SUN_W - 1)), j = Math.round(heightY(h) * (SUN_H - 1));
    return [0, 1, 2].map(c => t[(j * SUN_W + i) * 3 + c]);
  };
  const clean = at(0, 4, 0.1), thick = at(0.2, 4, 0.1);
  assert.ok(thick[0] / thick[2] > 2 * clean[0] / clean[2], `${clean} ${thick}`);
  assert.ok(at(0.1, -1, 0.1)[0] < 0.01 && at(0.1, -1, 7)[0] > 0.04);
  assert.ok(multiTable({ smoke: 0.5 }).every(Number.isFinite));
});
