// The dépanneur's opening: its cuts, a turn that ends on the home view, and a skip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABOVE, CUTS, GUST, OPENING, blown, createOpening, flicker, turned } from '../depanneur/src/opening.ts';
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
/** Seconds from the last cut to the end of the turn. */
const LAST = OPENING.black + OPENING.name + OPENING.stay + OPENING.gone + OPENING.turn;
const run = (o, sec) => { for (let t = 0; t < sec; t += 1 / 60) o.step(1 / 60); };

test('the first cut stands until play, then the cuts lead to the street from above', () => {
  const s = set();
  assert.ok(s.opening.on);
  assert.deepEqual(s.cuts[0].pos, CUTS[0].pos);
  run(s.opening, 5);
  assert.equal(s.cuts.length, 1);
  s.opening.play();
  run(s.opening, CUTTING + .2);
  assert.equal(s.cuts.length, CUTS.length + 1);
  assert.deepEqual(s.cuts.at(-1).pos, ABOVE.pos);
  assert.deepEqual(s.cuts.at(-1).aim, ABOVE.aim);
});

test('the turn ends on the home view and gives the camera back', () => {
  const s = set();
  s.opening.play();
  run(s.opening, CUTTING + LAST - .3);
  const turn = s.cuts[CUTS.length];
  assert.ok(Math.hypot(...turn.pos.map((v, i) => v - home.pos[i])) < .15);
  run(s.opening, .9);
  assert.equal(s.opening.on, false);
  // The handover is no cut.
  assert.equal(s.cuts.length, CUTS.length + 1);
  assert.deepEqual(s.taken, [home]);
  for (const key of ['pos', 'aim']) turn[key].forEach((v, i) => assert.ok(Math.abs(v - home[key][i]) < 1e-9));
  assert.equal(turn.fov, home.fov);
  assert.deepEqual(s.held, [true, false]);
  assert.equal(s.done(), 1);
});

test('the camera turns only when the name fades, and no step jumps', () => {
  const s = set();
  s.opening.play();
  run(s.opening, CUTTING + .1 + OPENING.black + OPENING.name + OPENING.stay);
  const turn = s.cuts[CUTS.length], flat = p => [p[0], p[2]];
  assert.deepEqual(flat(turn.pos), flat(ABOVE.pos));
  let was = [...turn.pos], most = 0;
  while (s.opening.on) {
    s.opening.step(1 / 60);
    most = Math.max(most, Math.hypot(...turn.pos.map((v, i) => v - was[i])) * 60);
    was = [...turn.pos];
  }
  assert.ok(most < 4, `${most} m/s`);
});

test('the turn stays clear of the walls and the ground', () => {
  const live = { pos: [0, 0, 0], aim: [0, 0, 0] };
  for (let k = 0; k <= 1; k += .02) {
    turned(live, home, k, 2);
    const [x, y, z] = live.pos;
    assert.ok(!inside(x, z) && y > groundAt(x, z) + 2);
  }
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

test('every cut stands outside the walls and over the ground; the door is seen from the shop', () => {
  for (const { pos, drift = [0, 0, 0], door } of [...CUTS, ABOVE]) for (const k of [0, .5, 1]) {
    const [x, y, z] = pos.map((v, i) => v + drift[i] * k);
    // The shop's floor is 0.28 m high.
    if (door) assert.ok(inside(x, z) && y > .4);
    else assert.ok(!inside(x, z) && y > groundAt(x, z) + .2);
  }
});

test('a gust opens the door in its own cut, and the door is shut before and after', () => {
  const seen = [], view = { cut() {}, rig: { hold() {} } };
  const opening = createOpening(view, home, { word: null, dip: null, door: d => seen.push(d) }, false, () => {});
  opening.play();
  const at = CUTS.findIndex(c => c.door), before = CUTS.slice(0, at).reduce((sum, c) => sum + c.hold, 0);
  run(opening, before - .1);
  assert.ok(seen.every(d => d.angle === 0 && d.snow === 0));
  run(opening, CUTS[at].hold);
  const cut = seen.map(d => d.angle);
  // It overshoots a little, stays clear of the shelves and settles.
  assert.ok(Math.max(...cut) > GUST.wide && Math.max(...cut) < GUST.wide * 1.1);
  assert.ok(seen.at(-1).snow === 1 && seen.at(-1).reach === 1);
  // No snow comes through a shut door.
  assert.ok(seen.every(d => !d.snow || d.angle > 0));
  run(opening, .3);
  assert.deepEqual(seen.at(-1), blown(0));
  // A skip in the cut shuts it too.
  const other = createOpening(view, home, { word: null, dip: null, door: d => seen.push(d) }, false, () => {});
  other.play();
  run(other, before + 3);
  assert.ok(seen.at(-1).angle > 0);
  other.skip();
  assert.equal(seen.at(-1).angle, 0);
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

test('the last cut is dark before the camera goes up', () => {
  const log = [], on = new Set();
  const dip = { style: {}, classList: { contains: c => on.has(c), toggle(c, show) { if (show) on.add(c); else on.delete(c); log.push([show, dip.style.transitionDuration]); } } };
  const view = { cut(s) { log.push(s.pos); }, take() {}, rig: { hold() {} } };
  const opening = createOpening(view, home, { word: null, dip }, false, () => {});
  opening.play();
  run(opening, CUTTING + OPENING.black + 1);
  const shop = log.findIndex(e => e.length === 3 && e[1] >= ABOVE.pos[1]);
  assert.deepEqual(log[shop - 1], [true, `${OPENING.dark}s`]);
  assert.deepEqual(log[shop + 1], [false, `${OPENING.up}s`]);
});

test('slow frames never show the street before the picture is dark', () => {
  for (const dt of [1 / 60, .1, .4, 1, 1.5]) {
    let now = 0, dark = null, moved = null;
    const on = new Set();
    const dip = { style: {}, classList: { contains: c => on.has(c), toggle(c, show) { if (show) { on.add(c); if (now) dark = now; } else on.delete(c); } } };
    const view = { cut(s) { if (s.pos.every((v, i) => v === ABOVE.pos[i])) moved ??= now; }, take() {}, rig: { hold() {} } };
    const opening = createOpening(view, home, { word: null, dip }, false, () => {});
    opening.play();
    while (moved === null && now < 60) { now += dt; opening.step(dt); }
    assert.ok(moved - dark >= OPENING.dark, `${dt}: ${moved - dark}`);
  }
});
