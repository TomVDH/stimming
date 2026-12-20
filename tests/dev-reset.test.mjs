import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../shared/signal.ts', import.meta.url), 'utf8');

/** A localStorage over a Map. */
const storage = entries => {
  const map = new Map(Object.entries(entries));
  globalThis.localStorage = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k) };
  return map;
};

test('the Dev reset forgets the given rows of one toy alone', async () => {
  const { forgetRows } = await import('../shared/signal-core.js');
  const map = storage({ 'stimming.a.film.grain': '1', 'stimming.a.size': '2', 'stimming.a.look': 'film', 'stimming.b.size': '3' });
  forgetRows('a', [{ id: 'film.grain' }, { id: 'size' }, { id: 'never-stored' }]);
  assert.deepEqual([...map.keys()], ['stimming.a.look', 'stimming.b.size']);
});

test('the Dev reset survives a window that refuses storage', async () => {
  const { forgetRows } = await import('../shared/signal-core.js');
  globalThis.localStorage = { removeItem() { throw new Error('refused'); } };
  assert.doesNotThrow(() => forgetRows('a', [{ id: 'size' }]));
});

test('the shell draws the Dev reset for every toy, after a second press', () => {
  const at = source.indexOf("'All Dev values'");
  assert.ok(at > source.indexOf("has('dev')"), 'the row is not in the Dev sheet');
  const part = source.slice(source.indexOf('const tuned ='), at);
  assert.match(part, /spec\.dev/);
  assert.ok(part.indexOf("'Press again'") < part.indexOf('forget()'), 'one press clears the values');
  assert.match(part, /location\.reload\(\)/);
});
