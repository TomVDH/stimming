// Soup cauldron, three.js build: Soup of the Night picks a recipe a night and knows when it is made.
// Run: node --test tests/cauldron-night.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES, recipeFor, dayKey, createNight } from '../cauldron/src/sim/night.ts';
import { KIND } from '../cauldron/src/things/kinds.ts';

const body = (kind, cook = 1) => ({ kind, cook, fly: null, gone: 0 });

test('every recipe names three real kinds, a heat band, a colour and a hint', () => {
  assert.ok(RECIPES.length >= 30);
  for (const r of RECIPES) {
    assert.equal(r.kinds.length, 3, r.name);
    for (const k of r.kinds) assert.ok(KIND[k], `${r.name}: ${k}`);
    assert.ok(['low', 'medium', 'high'].includes(r.heat), r.name);
    assert.equal(r.color.length, 3);
    assert.ok(r.hint.length > 10);
  }
});

test('one date gives one recipe; the next date may differ', () => {
  const a = recipeFor(new Date(2026, 10, 29, 22)), b = recipeFor(new Date(2026, 10, 29, 2));
  assert.equal(a.name, b.name);
  const names = new Set(Array.from({ length: 30 }, (_, i) => recipeFor(new Date(2026, 10, i + 1)).name));
  assert.ok(names.size > 10);
  assert.equal(dayKey(new Date(2026, 10, 29, 23)), '2026-11-29');
});

test('the soup takes after three seconds with all three cooked at the right heat', () => {
  const r = { name: 'T', kinds: ['carrot', 'bat', 'stone'], heat: 'low', color: [0.5, 0.1, 140], hint: 'a test recipe here' };
  const n = createNight(r, false);
  // A carrot broken into coins still counts; the moonstone never cooks.
  const pot = [body('coin'), body('bat', 0.9), body('stone', 0)];
  let served = false;
  for (let i = 0; i < 2 * 60; i++) served = n.step(1 / 60, pot, 0.2) || served;
  assert.equal(served, false);
  for (let i = 0; i < 2 * 60; i++) served = n.step(1 / 60, pot, 0.2) || served;
  assert.equal(served, true);
  assert.equal(n.served, true);
});

test('wrong heat or a raw ingredient holds it back', () => {
  const r = { name: 'T', kinds: ['carrot', 'bat', 'stone'], heat: 'low', color: [0.5, 0.1, 140], hint: 'a test recipe here' };
  const hot = createNight(r, false), raw = createNight(r, false);
  for (let i = 0; i < 5 * 60; i++) {
    hot.step(1 / 60, [body('carrot'), body('bat'), body('stone', 0)], 0.9);
    raw.step(1 / 60, [body('carrot', 0.2), body('bat'), body('stone', 0)], 0.2);
  }
  assert.equal(hot.served, false);
  assert.equal(raw.served, false);
});

test('a night already served stays served', () => {
  const n = createNight(RECIPES[0], true);
  assert.equal(n.served, true);
  assert.equal(n.step(1 / 60, [], 0.5), false);
});
