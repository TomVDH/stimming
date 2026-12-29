// fxValues() moves a stored value off a key's old module.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.location = { search: '?dev' };
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { fxValues } = await import('../shared/fxrows.js');
const { LENS_FX } = await import('../shared/lens-fx.js');

test('a stored value under its old module moves to the new one', () => {
  store.set('stimming.rain.film.split', '0.1');
  assert.equal(fxValues(LENS_FX, 'rain').split, 0.1);
  assert.equal(store.get('stimming.rain.lens.split'), '0.1');
  assert.equal(store.has('stimming.rain.film.split'), false);
});

test('a value already under the new module wins, and the old one goes', () => {
  store.set('stimming.rain.lens.dirt', '0.2');
  store.set('stimming.rain.film.dirt', '0.9');
  assert.equal(fxValues(LENS_FX, 'rain').dirt, 0.2);
  assert.equal(store.has('stimming.rain.film.dirt'), false);
});
