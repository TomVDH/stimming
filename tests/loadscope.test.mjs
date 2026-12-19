// loadbench/scope.js: which toys the load bench visits, and in what order.
// Run: node --test tests/loadscope.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadScope } from '../loadbench/scope.js';

const root = new URL('../', import.meta.url);

test('the fixture gives the scope ids in bench order', () => {
  const toys = {
    lab: { number: null, version: null, tier: 'S' },
    slatey: { number: null, slate: true, tier: null, series: 'odd' },
    plain: { number: 9, version: '1.5', tier: null, series: 'odd' },
    star: { number: 3, version: '1.5', tier: 'S', series: 'vistas' },
    gone: { number: 4, version: '1.5', tier: 'S', archive: true },
    nopage: { number: 5, version: '1.5', tier: 'A' },
  };
  const rows = loadScope(toys, id => id !== 'nopage');
  assert.deepEqual(rows.map(r => r.id), ['star', 'plain', 'slatey']);
  assert.deepEqual(rows[0], { id: 'star', shelf: 'main', tier: 'S', series: 'vistas' });
  assert.deepEqual(rows[2], { id: 'slatey', shelf: 'slate', tier: null, series: 'odd' });
});

test('vistas come first and keep the tier order inside', () => {
  const toys = {
    a: { number: 1, version: '1', tier: 'S' },
    v2: { number: 2, version: '1', tier: 'A', series: 'vistas' },
    v1: { number: 3, version: '1', tier: 'S', series: 'vistas' },
    b: { number: 4, version: '1', tier: 'A' },
    s: { slate: true, tier: 'A' },
  };
  const ids = loadScope(toys, () => true).map(r => r.id);
  assert.deepEqual(ids, ['v1', 'v2', 'a', 'b', 's']);
});

test('the real toys.json gives a long list with a page for each toy', () => {
  const toys = JSON.parse(readFileSync(new URL('toys.json', root), 'utf8'));
  const rows = loadScope(toys, id => existsSync(new URL(`${id}/index.html`, root)));
  assert.ok(rows.length > 100, `only ${rows.length} toys`);
  const ids = new Set(rows.map(r => r.id));
  const t = toys.sonder;
  assert.equal(ids.has('sonder'), !!(t.number && t.version) && !t.archive);
  for (const id of ['whip', 'pizza']) assert.ok(!ids.has(id));
});
