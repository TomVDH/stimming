// The dépanneur's Slow TV: quiet frames in a loop, and a clean way in and out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createReel, FADE, REEL } from '../depanneur/src/reel.ts';
import { groundAt, inside } from '../depanneur/src/snow/grid.ts';

function set(open = true) {
  const cuts = [], held = [], on = new Set();
  const dip = { style: {}, classList: { contains: c => on.has(c), toggle(c, show) { if (show) on.add(c); else on.delete(c); } } };
  const view = { cut(s) { cuts.push(s); }, rig: { hold(h) { held.push(h); } } };
  return { reel: createReel(view, dip, () => open), cuts, held, dark: () => on.has('on') };
}
const run = (reel, secs, dt = .1) => { for (let t = 0; t < secs; t += dt) reel.step(dt); };
const ROUND = REEL.reduce((sum, f) => sum + f.hold, 0);

test('the first frame comes only after the fade to black', () => {
  const s = set();
  s.reel.start();
  assert.ok(s.dark());
  run(s.reel, FADE.dark);
  assert.equal(s.cuts.length, 0);
  run(s.reel, FADE.black + .3);
  assert.equal(s.cuts.length, 1);
  assert.ok(!s.dark());
});

test('the reel loops, and a stop gives the camera back', () => {
  const s = set();
  s.reel.start();
  run(s.reel, ROUND + 20);
  assert.ok(s.cuts.length > REEL.length);
  assert.deepEqual(s.cuts[REEL.length].aim, REEL[0].aim);
  s.reel.stop(); s.reel.stop();
  assert.deepEqual(s.held, [true, false]);
  const n = s.cuts.length;
  run(s.reel, 60);
  assert.equal(s.cuts.length, n);
});

test('a stop in the fade leaves no black', () => {
  const s = set();
  s.reel.start();
  run(s.reel, .5);
  s.reel.stop();
  assert.ok(!s.dark());
});

test('a closed shop has no neon frame', () => {
  const s = set(false), neon = REEL.find(f => f.open);
  s.reel.start();
  run(s.reel, ROUND * 2);
  assert.ok(s.cuts.length > REEL.length);
  assert.ok(s.cuts.every(c => c.aim[0] !== neon.aim[0] || c.aim[1] !== neon.aim[1]));
});

test('every frame holds for 12 s or more, moves slowly and stands clear', () => {
  for (const { hold, pos, drift = [0, 0, 0] } of REEL) {
    assert.ok(hold >= 12 && Math.hypot(...drift) / hold < .15);
    for (const k of [0, .5, 1]) {
      const [x, y, z] = pos.map((v, i) => v + drift[i] * k);
      assert.ok(!inside(x, z) && y > groundAt(x, z) + .2);
    }
  }
});
