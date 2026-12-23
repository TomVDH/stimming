// The dépanneur's opening: three cuts, a pan that ends on the home view, and a skip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUTS, OPENING, createOpening } from '../depanneur/src/opening.ts';
import { SHOTS } from '../depanneur/src/shots.ts';
import { groundAt, inside } from '../depanneur/src/snow/grid.ts';

const home = SHOTS[0];
function set(still = false) {
  const cuts = [], held = [];
  const view = { cut(s) { cuts.push(s); }, rig: { hold(on) { held.push(on); } } };
  let done = 0;
  const opening = createOpening(view, home, { word: null, dip: null }, still, () => { done++; });
  return { opening, cuts, held, done: () => done };
}
const CUTTING = CUTS.reduce((sum, c) => sum + c.hold, 0);
const run = (o, sec) => { for (let t = 0; t < sec; t += 1 / 60) o.step(1 / 60); };

test('the first cut stands until play, then three cuts lead to the pan', () => {
  const s = set();
  assert.ok(s.opening.on);
  assert.deepEqual(s.cuts[0].pos, CUTS[0].pos);
  run(s.opening, 5);
  assert.equal(s.cuts.length, 1);
  s.opening.play();
  run(s.opening, CUTTING + .2);
  assert.equal(s.cuts.length, 4);
  assert.deepEqual(s.cuts[3].pos, home.pos);
  assert.notDeepEqual(s.cuts[3].aim, home.aim);
});

test('the pan ends on the home view and gives the camera back', () => {
  const s = set();
  s.opening.play();
  run(s.opening, CUTTING + OPENING.black + OPENING.pan - .3);
  const pan = s.cuts[3];
  assert.ok(Math.hypot(pan.aim[0] - home.aim[0], pan.aim[2] - home.aim[2]) < .15);
  run(s.opening, .8);
  assert.equal(s.opening.on, false);
  assert.equal(s.cuts.at(-1), home);
  assert.deepEqual(s.held, [true, false]);
  assert.equal(s.done(), 1);
});

test('a skip ends at once, and only once', () => {
  const s = set();
  s.opening.play();
  run(s.opening, 1);
  s.opening.skip(); s.opening.skip();
  assert.equal(s.cuts.at(-1), home);
  assert.equal(s.done(), 1);
  run(s.opening, 20);
  assert.equal(s.cuts.at(-1), home);
});

test('with reduced motion there is no cut', () => {
  const s = set(true);
  assert.equal(s.opening.on, false);
  s.opening.play();
  run(s.opening, 20);
  assert.equal(s.cuts.length, 0);
});

test('every cut stands outside the walls and over the ground', () => {
  for (const { pos } of CUTS) assert.ok(!inside(pos[0], pos[2]) && pos[1] > groundAt(pos[0], pos[2]) + .2);
});
