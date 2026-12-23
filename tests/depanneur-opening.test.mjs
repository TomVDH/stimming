// The dépanneur's opening: its cuts, a pan that ends on the home view, and a skip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUTS, OPENING, createOpening, flicker } from '../depanneur/src/opening.ts';
import { SHOTS } from '../depanneur/src/shots.ts';
import { groundAt, inside } from '../depanneur/src/snow/grid.ts';

const home = SHOTS[0];
function set(still = false) {
  const cuts = [], held = [], taken = [];
  const view = { cut(s) { cuts.push(s); }, take(s) { taken.push(s); }, rig: { hold(on) { held.push(on); } } };
  let done = 0;
  const opening = createOpening(view, home, { word: null, dip: null }, still, () => { done++; });
  return { opening, cuts, held, taken, done: () => done };
}
const CUTTING = CUTS.reduce((sum, c) => sum + c.hold, 0);
const run = (o, sec) => { for (let t = 0; t < sec; t += 1 / 60) o.step(1 / 60); };

test('the first cut stands until play, then the cuts lead to the pan', () => {
  const s = set();
  assert.ok(s.opening.on);
  assert.deepEqual(s.cuts[0].pos, CUTS[0].pos);
  run(s.opening, 5);
  assert.equal(s.cuts.length, 1);
  s.opening.play();
  run(s.opening, CUTTING + .2);
  assert.equal(s.cuts.length, CUTS.length + 1);
  assert.deepEqual(s.cuts.at(-1).pos, home.pos);
  assert.notDeepEqual(s.cuts.at(-1).aim, home.aim);
});

test('the pan ends on the home view and gives the camera back', () => {
  const s = set();
  s.opening.play();
  run(s.opening, CUTTING + OPENING.black + OPENING.pan - .3);
  const pan = s.cuts[CUTS.length];
  assert.ok(Math.hypot(pan.aim[0] - home.aim[0], pan.aim[2] - home.aim[2]) < .15);
  run(s.opening, .8);
  assert.equal(s.opening.on, false);
  // The handover is no cut.
  assert.equal(s.cuts.length, CUTS.length + 1);
  assert.deepEqual(s.taken, [home]);
  pan.aim.forEach((v, i) => assert.ok(Math.abs(v - home.aim[i]) < 1e-9));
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
  for (const { pos, drift = [0, 0, 0] } of CUTS) for (const k of [0, .5, 1]) {
    const [x, y, z] = pos.map((v, i) => v + drift[i] * k);
    assert.ok(!inside(x, z) && y > groundAt(x, z) + .2);
  }
});

test('the storm comes in with the street lamp, and the neon flickers only in its own cut', () => {
  const levels = [], view = { cut() {}, rig: { hold() {} } };
  let storms = 0;
  const opening = createOpening(view, home, { word: null, dip: null, storm: () => { storms++; }, neon: k => levels.push(k) }, false, () => {});
  opening.play();
  const at = CUTS.findIndex(c => c.neon), before = CUTS.slice(0, at).reduce((sum, c) => sum + c.hold, 0);
  run(opening, before - .1);
  assert.equal(storms, 1);
  assert.ok(levels.every(k => k === 1));
  run(opening, CUTS[at].hold);
  assert.ok(Math.min(...levels) < .1);
  opening.skip();
  assert.equal(levels.at(-1), 1);
});

test('the neon never flashes more than twice in a second, and ends lit', () => {
  const dips = [];
  for (let t = 0, was = 1; t < 5; t += .01) { const k = flicker(t); if (k < .5 && was >= .5) dips.push(t); was = k; }
  for (const d of dips) assert.ok(dips.filter(o => o >= d && o < d + 1).length <= 2);
  assert.equal(flicker(CUTS.find(c => c.neon).hold), 1);
});

test('the last cut is dark before the camera goes to the shop', () => {
  const log = [], on = new Set();
  const dip = { style: {}, classList: { contains: c => on.has(c), toggle(c, show) { if (show) on.add(c); else on.delete(c); log.push([show, dip.style.transitionDuration]); } } };
  const view = { cut(s) { log.push(s.pos); }, take() {}, rig: { hold() {} } };
  const opening = createOpening(view, home, { word: null, dip }, false, () => {});
  opening.play();
  run(opening, CUTTING + OPENING.black + 1);
  const shop = log.findIndex(e => e.length === 3 && e.every((v, i) => v === home.pos[i]));
  assert.deepEqual(log[shop - 1], [true, `${OPENING.dark}s`]);
  assert.deepEqual(log[shop + 1], [false, `${OPENING.up}s`]);
});

test('slow frames never show the shop before the picture is dark', () => {
  for (const dt of [1 / 60, .1, .4, 1, 1.5]) {
    let now = 0, dark = null, moved = null;
    const on = new Set();
    const dip = { style: {}, classList: { contains: c => on.has(c), toggle(c, show) { if (show) { on.add(c); if (now) dark = now; } else on.delete(c); } } };
    const view = { cut(s) { if (s.pos.every((v, i) => v === home.pos[i])) moved ??= now; }, take() {}, rig: { hold() {} } };
    const opening = createOpening(view, home, { word: null, dip }, false, () => {});
    opening.play();
    while (moved === null && now < 60) { now += dt; opening.step(dt); }
    assert.ok(moved - dark >= OPENING.dark, `${dt}: ${moved - dark}`);
  }
});
