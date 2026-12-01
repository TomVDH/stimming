import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createStartup } from '../shared/menu/startup.js';

function harness() {
  let deadline, failures = 0, cancelled = false;
  const startup = createStartup({
    onFailure: () => failures++,
    schedule: fn => { deadline = fn; return 1; },
    cancel: () => { cancelled = true; },
  });
  return { startup, expire: () => deadline(), get failures() { return failures; }, get cancelled() { return cancelled; } };
}

test('loading remains pending until readiness is explicitly reported', async () => {
  const h = harness();
  await Promise.resolve();
  assert.equal(h.startup.pending, true);
  assert.equal(h.startup.ready(), true);
  assert.equal(h.cancelled, true);
  assert.equal(h.failures, 0);
});

test('immediate readiness needs no minimum animation duration', () => {
  const h = harness();
  assert.equal(h.startup.ready(), true);
  assert.equal(h.startup.pending, false);
});

test('timeout reveals the fallback once and rejects late readiness', () => {
  const h = harness();
  h.expire();
  assert.equal(h.startup.ready(), false);
  h.expire();
  h.startup.fail();
  assert.equal(h.failures, 1);
});

test('explicit failure cancels the deadline and rejects late work', () => {
  const h = harness();
  assert.equal(h.startup.fail(), true);
  assert.equal(h.cancelled, true);
  assert.equal(h.startup.pending, false);
  assert.equal(h.startup.ready(), false);
});

test('a ready menu cannot re-enter startup or fail on restoration', () => {
  const h = harness();
  assert.equal(h.startup.ready(), true);
  assert.equal(h.startup.ready(), false);
  assert.equal(h.startup.fail(), false);
  h.expire();
  assert.equal(h.failures, 0);
});

function pageBootstrap(search = '') {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const source = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  const root = { dataset: {}, classList: { remove() {} } };
  const timers = [], events = [];
  runInNewContext(source, {
    document: { documentElement: root }, location: { search },
    performance: { now: () => 0 }, URLSearchParams, Event,
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
    dispatchEvent: event => events.push(event.type),
  });
  return { root, events, expire: () => timers.find(t => t.ms === 8000).fn() };
}

test('the HTML watchdog covers a mounted but unfinished dial', () => {
  const h = pageBootstrap();
  h.root.dataset.dial = 'on';
  h.expire();
  assert.equal(h.root.dataset.view, undefined);
  assert.equal(h.root.dataset.dial, undefined);
  assert.equal(h.root.dataset.menuFailed, '');
  assert.deepEqual(h.events, ['menu-load-failed']);
});

test('the HTML watchdog leaves a ready menu alone', () => {
  const h = pageBootstrap();
  h.root.dataset.dial = 'on';
  h.root.dataset.menuReady = 'true';
  h.expire();
  assert.equal(h.root.dataset.view, 'dial');
  assert.equal(h.root.dataset.dial, 'on');
  assert.deepEqual(h.events, []);
});

test('the raw shelf never enters the loading fallback', () => {
  const h = pageBootstrap('?raw');
  h.expire();
  assert.equal(h.root.dataset.view, 'raw');
  assert.deepEqual(h.events, []);
});
