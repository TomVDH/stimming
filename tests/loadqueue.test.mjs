// loadbench/queue.js: order, retry of a dropped load, noisy rows.
// Run: node --test tests/loadqueue.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../loadbench/queue.js';

const good = id => ({ id, ff: 500, libs: 100, programs: 2 });
const dropped = id => ({ id, ff: null, libs: null, programs: 0 });

// Fakes: probes and refs come from per-toy lists, the last item repeats.
function fakes({ probes = {}, refs = [1600] } = {}) {
  const calls = { probe: [], ref: 0 };
  const seen = {};
  return {
    calls,
    probe: async id => {
      calls.probe.push(id);
      const list = probes[id] ?? [good(id)];
      const i = seen[id] = (seen[id] ?? -1) + 1;
      return { ...list[Math.min(i, list.length - 1)] };
    },
    reference: async () => refs[Math.min(calls.ref++, refs.length - 1)],
  };
}
async function runAll(q) {
  let guard = 0;
  while (await q.step()) if (++guard > 50) throw new Error('queue never ends');
}

test('rows come in toy order with ref and noisy 0', async () => {
  const f = fakes();
  const q = createQueue({ ids: ['a', 'b'], ...f });
  await runAll(q);
  assert.deepEqual(q.log.map(r => r.id), ['a', 'b']);
  assert.equal(q.log[0].ref, 1600);
  assert.equal(q.log[0].noisy, 0);
  assert.equal(q.done, true);
});

test('a dropped load runs once more and logs only its second row', async () => {
  const f = fakes({ probes: { a: [dropped('a'), good('a')] } });
  const q = createQueue({ ids: ['a'], ...f });
  await runAll(q);
  assert.deepEqual(f.calls.probe, ['a', 'a']);
  assert.equal(q.log.length, 1);
  assert.equal(q.log[0].ff, 500);
});

test('a load dropped twice logs its second row and no third try', async () => {
  const f = fakes({ probes: { a: [dropped('a')] } });
  const q = createQueue({ ids: ['a'], ...f });
  await runAll(q);
  assert.equal(f.calls.probe.length, 2);
  assert.equal(q.log.length, 1);
  assert.equal(q.log[0].ff, null);
});

test('a row with libs only is never retried', async () => {
  const f = fakes({ probes: { a: [{ id: 'a', ff: null, libs: 50, programs: 0 }] } });
  await runAll(createQueue({ ids: ['a'], ...f }));
  assert.equal(f.calls.probe.length, 1);
});

test('a row with ff only is never retried', async () => {
  const f = fakes({ probes: { a: [{ id: 'a', ff: 400, libs: null, programs: 0 }] } });
  await runAll(createQueue({ ids: ['a'], ...f }));
  assert.equal(f.calls.probe.length, 1);
});

test('a row with programs only is never retried', async () => {
  const f = fakes({ probes: { a: [{ id: 'a', ff: null, libs: null, programs: 3 }] } });
  await runAll(createQueue({ ids: ['a'], ...f }));
  assert.equal(f.calls.probe.length, 1);
});

test('a dropped load times the reference again before its second try', async () => {
  const f = fakes({ probes: { a: [dropped('a'), good('a')] }, refs: [3000, 1600] });
  const q = createQueue({ ids: ['a'], ...f });
  await runAll(q);
  assert.equal(q.log[0].ref, 1600);
});

test('a busy first ref runs again against the lowest ref of the run', async () => {
  // Refs in order: a busy, b quiet, c quiet, a again quiet.
  const f = fakes({ refs: [3000, 1600, 1600, 1600] });
  const q = createQueue({ ids: ['a', 'b', 'c'], ...f });
  await runAll(q);
  assert.deepEqual(q.log.map(r => r.id), ['a', 'b', 'c', 'a']);
  assert.deepEqual(q.log.map(r => r.ref), [3000, 1600, 1600, 1600]);
  assert.deepEqual(q.log.map(r => r.noisy), [0, 0, 0, 0]);
});

test('a toy that stays busy is rerun twice, then logged noisy once', async () => {
  const f = fakes({ refs: [1600, 3000] });
  const q = createQueue({ ids: ['a', 'b'], ...f });
  await runAll(q);
  const b = q.log.filter(r => r.id === 'b');
  assert.deepEqual(b.map(r => r.noisy), [0, 0, 0, 1]);
  assert.equal(q.log.filter(r => r.id === 'a').length, 1);
});

test('a null ref never marks a row noisy', async () => {
  const f = fakes({ refs: [1600, null] });
  const q = createQueue({ ids: ['a', 'b'], ...f });
  await runAll(q);
  assert.deepEqual(q.log.map(r => r.noisy), [0, 0]);
  assert.equal(q.log[1].ref, null);
});

test('done is false until the last check finds nothing to do', async () => {
  const f = fakes({ refs: [1600, 3000] });
  const q = createQueue({ ids: ['a', 'b'], ...f });
  assert.equal(q.done, false);
  await q.step();
  await q.step();
  assert.equal(q.done, false);
  await runAll(q);
  assert.equal(q.done, true);
});

test('logged rows never change after a later run', async () => {
  const f = fakes({ refs: [3000, 1600] });
  const q = createQueue({ ids: ['a', 'b'], ...f });
  await q.step();
  const first = JSON.stringify(q.log[0]);
  await runAll(q);
  assert.equal(JSON.stringify(q.log[0]), first);
});

test('an empty id list is done at once', async () => {
  const q = createQueue({ ids: [], ...fakes() });
  assert.equal(await q.step(), false);
  assert.equal(q.done, true);
  assert.equal(q.log.length, 0);
});

test('onStart names the toy that runs now', async () => {
  const seen = [];
  const q = createQueue({ ids: ['a'], ...fakes(), onStart: id => seen.push(id) });
  await runAll(q);
  assert.deepEqual(seen, ['a']);
});
