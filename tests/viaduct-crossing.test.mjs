import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const source = readFileSync(new URL('../viaduct/src/crossing.ts', import.meta.url), 'utf8');
const { code } = await transform(source, { loader: 'ts', format: 'esm' });
const { crossing } = await import(`data:text/javascript,${encodeURIComponent(code)}`);

function clearTrack(service, pace) {
  for (let i = 0; i < 10000 && !service.run.gone; i++) service.advance(1 / 30, pace);
  assert.ok(service.run.gone, 'the train must clear the track');
}

test('a requested return waits for the last car, then runs once through idle', () => {
  const service = crossing(-140, 870, 320, 120, 13, 8);
  const { run, advance, dispatch, lively } = service;
  dispatch();
  clearTrack(service, 0);
  assert.equal(run.s - 320, 870);
  assert.equal(lively(), true);
  advance(1 / 60, 0);
  assert.equal(run.dir, -1);
  assert.equal(run.s, 870);
  assert.equal(run.queued, false);
  clearTrack(service, 0);
  assert.equal(run.s + 320, -140);
  assert.equal(lively(), false);
  advance(10, 0);
  assert.equal(run.gone, true);
});

test('cancelling a return keeps the scheduled pause; a new request skips it', () => {
  const service = crossing(-160, 1300, 95, 175, 80, 6);
  const { run, advance, dispatch } = service;
  dispatch();
  advance(0.05, 1);
  dispatch();
  clearTrack(service, 1);
  advance(5, 1);
  assert.ok(run.gone);
  dispatch();
  advance(1 / 60, 0);
  assert.equal(run.gone, false);
  assert.equal(run.dir, -1);
});

test('reduced motion sends just the frozen train, without ambient movement', () => {
  const service = crossing(0, 700, 320, 120, 13, 8);
  const { run, advance, dispatch, lively } = service;
  advance(0, 0);
  assert.equal(lively(), false);
  assert.equal(run.s, 120);
  dispatch();
  assert.equal(lively(), true);
  assert.equal(run.queued, false);
  clearTrack(service, 0);
  assert.equal(lively(), false);
});
