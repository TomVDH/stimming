// loadbench/net.js: a dropped request never changes the run.
// Run: node --test tests/loadnet.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { pageExists, fetchText } from '../loadbench/net.js';

const fast = { wait: 0 };
const res = (status, body = '') => ({ ok: status >= 200 && status < 300, status, text: async () => body });
const script = (...steps) => {
  const f = async () => {
    f.calls++;
    const s = steps[Math.min(f.calls - 1, steps.length - 1)];
    if (s instanceof Error) throw s;
    return s;
  };
  f.calls = 0;
  return f;
};

test('a 404 means no page, with no retry', async () => {
  const f = script(res(404));
  assert.equal(await pageExists(f, '/x/', fast), false);
  assert.equal(f.calls, 1);
});

test('a 502 then a 200 means a page', async () => {
  const f = script(res(502), res(200));
  assert.equal(await pageExists(f, '/x/', fast), true);
  assert.equal(f.calls, 2);
});

test('a 502 every time keeps the toy in scope', async () => {
  const f = script(res(502));
  assert.equal(await pageExists(f, '/x/', fast), true);
  assert.equal(f.calls, 3);
});

test('a rejected fetch keeps the toy in scope', async () => {
  const f = script(new Error('reset'));
  assert.equal(await pageExists(f, '/x/', fast), true);
});

test('fetchText returns a good body', async () => {
  assert.equal(await fetchText(script(res(200, 'abc')), '/r', fast), 'abc');
});

test('fetchText retries a 502 and caches no bad body', async () => {
  const f = script(res(502, 'bad gateway'), res(200, 'good'));
  assert.equal(await fetchText(f, '/r', fast), 'good');
});

test('fetchText throws when every try fails', async () => {
  await assert.rejects(fetchText(script(res(502, 'bad')), '/r', fast), /502/);
  await assert.rejects(fetchText(script(new Error('reset')), '/r', fast), /reset/);
});
