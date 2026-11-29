// Salmon run: where a female may dig a redd. Run: node --test tests/salmonrun-redds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EGGS, makeRedds, reddSiteOk } from '../salmonrun/src/keeper/redds.ts';

test('a good site: gravel, 15 to 50 cm deep, 0.3 to 0.8 m/s', () => {
  assert.equal(reddSiteOk(0.3, 0.5, 1, false), true);
  assert.equal(reddSiteOk(0.15, 0.3, 0.5, false), true);
  assert.equal(reddSiteOk(0.5, 0.8, 1, false), true);
});

test('each bound refuses just outside it', () => {
  assert.equal(reddSiteOk(0.14, 0.5, 1, false), false);
  assert.equal(reddSiteOk(0.51, 0.5, 1, false), false);
  assert.equal(reddSiteOk(0.3, 0.29, 1, false), false);
  assert.equal(reddSiteOk(0.3, 0.81, 1, false), false);
  assert.equal(reddSiteOk(0.3, 0.5, 0.49, false), false);
  assert.equal(reddSiteOk(0.3, 0.5, 1, true), false);
});

test('a new redd starts empty and alive', () => {
  const r = makeRedds();
  const a = r.add(10, 20);
  assert.equal(a.eggs, 0);
  assert.equal(a.alive, true);
  assert.equal(a.dug, 0);
  assert.equal(r.all().length, 1);
  assert.ok(EGGS === 2500);
});

test('near finds a redd within its reach only', () => {
  const r = makeRedds();
  const a = r.add(10, 20);
  r.add(14, 20);
  assert.equal(r.near(10.5, 20.2, 1), a);
  assert.equal(r.near(12, 20, 1), null);
});

test('clear empties the creek', () => {
  const r = makeRedds();
  r.add(1, 1); r.add(2, 2);
  r.clear();
  assert.equal(r.all().length, 0);
});
