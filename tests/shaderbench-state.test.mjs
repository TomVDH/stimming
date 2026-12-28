// The state over a card's picture (shaderbench/frame.js): loading, cannot draw, did not load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frameStatus } from '../shaderbench/frame.js';

const slot = (state, o = {}) => ({ state, title: 'Fog', note: '', why: '', ...o });

test('a ready card and an empty frame have no state', () => {
  assert.equal(frameStatus([slot('ready'), null]), null);
  assert.equal(frameStatus([null, null]), null);
});

test('a loading card names what loads and has no button', () => {
  assert.deepEqual(frameStatus([slot('loading', { title: 'Fog on Albedo' }), null]), { kind: 'loading', title: 'Loading Fog on Albedo', text: '', action: null });
});

test('a failed card shows the error and a retry; a second failure asks for a new page load', () => {
  const s = slot('failed', { note: 'Fog did not load: no file', why: 'no file' });
  assert.deepEqual(frameStatus([s, null], 1), { kind: 'failed', title: 'Fog did not load', text: 'no file', action: 'retry' });
  assert.equal(frameStatus([s, null], 2)?.action, 'reload');
});

test('a card with no backend says why and has no button', () => {
  const st = frameStatus([slot('missing', { note: 'Fog needs WebGPU. This browser has none.' })]);
  assert.deepEqual([st?.kind, st?.text, st?.action], ['missing', 'Fog needs WebGPU. This browser has none.', null]);
});

test('a failure of either copy stands before a copy that loads', () => {
  assert.equal(frameStatus([slot('loading'), slot('failed')], 1)?.kind, 'failed');
  assert.equal(frameStatus([slot('ready'), slot('loading')])?.kind, 'loading');
});

test('the page has the state box, its button and a still bar under reduced motion', () => {
  const page = readFileSync(new URL('../shaderbench/index.html', import.meta.url), 'utf8');
  for (const id of ['state', 'stateTitle', 'stateText', 'stateAct']) assert.ok(page.includes(`id="${id}"`), id);
  assert.match(readFileSync(new URL('../shaderbench/page.css', import.meta.url), 'utf8'), /prefers-reduced-motion: reduce\) \{ \.state \.run::before \{ animation: none/);
  assert.ok(!/__fail/.test(readFileSync(new URL('../shaderbench/frame.js', import.meta.url), 'utf8')));
});
