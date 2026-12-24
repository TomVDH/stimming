import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRowStore, storageKeyOf } from '../emmerich/src/ui/rowstore.ts';

function memStore(init = {}) {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const T = 'emmerich.settings';

test('the old table moves to rows once, and unknown keys drop', () => {
  const raw = memStore({ [T]: JSON.stringify({ 'light.sun': 1.1, 'camera.mode': 'iso', 'hud.theme': 'dark' }) });
  const s = createRowStore(raw);
  assert.deepEqual(JSON.parse(s.getItem(T)), { 'camera.mode': 'iso', 'light.sun': 1.1 });
  assert.equal(raw.m.has(T), false);
  assert.equal(raw.m.size, 2);
});

test('a row the shell forgets is gone from the table', () => {
  const raw = memStore();
  const s = createRowStore(raw);
  s.setItem(T, JSON.stringify({ 'light.sun': 0.4, 'water.foam': 2 }));
  raw.removeItem(storageKeyOf('emmerich', 'light.sun'));
  assert.deepEqual(JSON.parse(s.getItem(T)), { 'water.foam': 2 });
});

test('a row back at its default leaves storage; other keys pass through', () => {
  const raw = memStore();
  const s = createRowStore(raw);
  s.setItem(T, JSON.stringify({ 'light.sun': 0.4 }));
  s.setItem(T, '{}');
  s.setItem('emmerich.settings.water.classic', '"new"');
  assert.deepEqual([...raw.m], [['emmerich.settings.water.classic', '"new"']]);
});

test('a broken row or table counts as unsaved', () => {
  const s = createRowStore(memStore({ [T]: '{oops', [storageKeyOf('emmerich', 'light.sun')]: 'NaNsense' }));
  assert.deepEqual(JSON.parse(s.getItem(T)), {});
});
