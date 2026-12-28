// The catalog kit's object switch. Run: node --test tests/catalog-switch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSwitch } from '../shared/catalog/switch.ts';

const wait = ms => new Promise(done => setTimeout(done, ms));
// A stand-in canvas and toy: the toy shows one object at a time.
const rig = (o = {}) => {
  const canvas = { style: { opacity: '', transition: '' } };
  const toy = { now: 'a', swaps: [] };
  const swit = makeSwitch({ canvas, now: () => toy.now, swap: id => { toy.swaps.push(id); toy.now = id; }, down: 20, up: 30, ...o });
  return { canvas, toy, swit };
};

test('a pick goes dark, swaps at black, then brings the light back', async () => {
  const { canvas, toy, swit } = rig();
  swit.to('b');
  assert.equal(canvas.style.opacity, '0');
  assert.equal(toy.now, 'a');
  assert.equal(swit.at(), 'b');
  assert.equal(swit.busy, true);
  await wait(220);
  assert.deepEqual(toy.swaps, ['b']);
  assert.equal(canvas.style.opacity, '');
  assert.equal(swit.busy, false);
});

test('a second pick in the dip wins, and the first never shows', async () => {
  const { toy, swit } = rig();
  swit.to('b');
  await wait(5);
  swit.to('c');
  await wait(240);
  assert.deepEqual(toy.swaps, ['c']);
});

test('a pick back to the shown object swaps nothing', async () => {
  const { canvas, toy, swit } = rig();
  swit.to('b');
  swit.to('a');
  await wait(240);
  assert.deepEqual(toy.swaps, []);
  assert.equal(canvas.style.opacity, '');
});

test('a pick of the shown object does nothing', () => {
  const { canvas, swit } = rig();
  swit.to('a');
  assert.equal(canvas.style.opacity, '');
  assert.equal(swit.busy, false);
});

test('reduced motion swaps with no fade', async () => {
  const { canvas, toy, swit } = rig({ calm: () => true });
  swit.to('b');
  assert.equal(canvas.style.opacity, '');
  await wait(10);
  assert.deepEqual(toy.swaps, ['b']);
});

test('the black holds until the object is ready', async () => {
  let done;
  const { canvas, toy, swit } = rig({ ready: () => new Promise(r => { done = r; }) });
  swit.to('b');
  await wait(220);
  assert.equal(canvas.style.opacity, '0');
  assert.deepEqual(toy.swaps, []);
  done();
  await wait(5);
  assert.deepEqual(toy.swaps, ['b']);
  assert.equal(canvas.style.opacity, '');
});

test('the swap waits for the fade to end, not for a clock', async () => {
  const { canvas, toy, swit } = rig();
  let end;
  canvas.addEventListener = (_n, f) => { end = f; };
  canvas.removeEventListener = () => {};
  swit.to('b');
  await wait(5);
  assert.deepEqual(toy.swaps, []);
  end({ propertyName: 'opacity' });
  await wait(5);
  assert.deepEqual(toy.swaps, ['b']);
});
