import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map(), on = {};
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
globalThis.addEventListener = (t, f) => { (on[t] ??= []).push(f); };
globalThis.setInterval = () => 0;
const el = () => ({ dataset: {}, setAttribute() {}, remove() {} });
globalThis.document = { createElement: el, body: { append() {} } };
const { loadWatch } = await import('../shared/loadwatch.js');

test('a page that dies mid-load is a crash on the next open', () => {
  loadWatch('a').step('Shaders');
  const next = loadWatch('a');
  assert.equal(next.crashed?.step, 'Shaders');
  next.done();
});

test('a page the visitor leaves mid-load is no crash', () => {
  const w = loadWatch('b');
  w.step('Shaders');
  for (const f of on.pagehide ?? []) f({ persisted: false });
  assert.equal(loadWatch('b').crashed, null);
  w.done();
});
