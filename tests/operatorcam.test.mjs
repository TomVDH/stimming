// The operator camera keeps Ten seconds' numbers (shared/operatorcam.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OPERATOR_FX, aimAt, makeOperator } from '../shared/operatorcam.js';

const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} ${a} is not ${b}`);
/** Runs the operator in 1/60 s steps and keeps each frame. */
function run(op, s, subject = null, o) {
  const seen = [];
  for (let i = 0; i < Math.round(s * 60); i++) { op.update(1 / 60, subject, o); seen.push({ ...op.out }); }
  return seen;
}

test('the snap in passes 0.42 and 0.56 and lands on 0.5', () => {
  const op = makeOperator();
  op.snap(true);
  const z = run(op, 2).map(f => f.zoom);
  near(Math.min(...z), 0.42, 0.002, 'the push');
  near(z[Math.round(0.82 * 60)], 0.56, 0.004, 'the first correction');
  near(z.at(-1), 0.5, 1e-9, 'the mark');
});

test('the snap out passes 1.1 and 0.96 and lands on 1', () => {
  const op = makeOperator();
  op.snap(true); run(op, 2); op.snap(false);
  const z = run(op, 2).map(f => f.zoom);
  near(Math.max(...z), 1.1, 0.002);
  near(z[Math.round(0.82 * 60)], 0.96, 0.003);
  near(z.at(-1), 1, 1e-9);
});

test('a snap that breaks another starts from the zoom it finds', () => {
  const op = makeOperator();
  op.snap(true); run(op, 0.2);
  const was = op.out.zoom;
  op.snap(false);
  op.update(1 / 600, null);
  near(op.out.zoom, was, 0.03);
});

test('the focus hunts with the snap and comes to rest', () => {
  const op = makeOperator();
  op.snap(true);
  const f = run(op, 2);
  near(Math.max(...f.map(x => x.hunt)), 1, 0.03);
  assert.equal(f.at(-1).hunt, 0);
  near(f.at(-1).focus, 0, 1e-9);
});

test('the hand is small, and gone at 0', () => {
  const op = makeOperator();
  for (const f of run(op, 60)) assert.ok(Math.abs(f.yaw) < 0.0044 && Math.abs(f.pitch) < 0.0036 && Math.abs(f.roll) < 0.0019);
  op.set({ sway: 0 });
  op.update(1 / 60, null);
  near(op.out.yaw, 0, 1e-9); near(op.out.pitch, 0, 1e-9); near(op.out.roll, 0, 1e-9);
});

test('the follow is late, swings past by its knob, and lands', () => {
  const op = makeOperator();
  op.set({ sway: 0, high: 0, swing: 0.2 });
  const f = run(op, 6, { yaw: 0.5, pitch: 0.1, dist: 8 }).map(x => x.yaw);
  assert.ok(f[3] < 0.05, 'late');
  near(Math.max(...f), 0.6, 0.006, 'the swing');
  near(f.at(-1), 0.5, 1e-3, 'the landing');
  near(op.out.focus, 1 / 8, 1e-4, 'the focus');
  op.set({ swing: 0 });
  const back = run(op, 6).map(x => x.yaw);
  assert.ok(Math.min(...back) > -1e-3, 'no swing at 0');
});

test('the subject sits above the centre by its share of the half frame', () => {
  const op = makeOperator(), fov = 0.8;
  op.set({ sway: 0, swing: 0, high: 0.3 });
  run(op, 8, { yaw: 0, pitch: 0.2, dist: Infinity }, { fov });
  near(Math.tan(0.2 - op.out.pitch) / Math.tan(fov / 2), 0.3, 1e-3);
});

test('a long or a short frame step ends in the same place', () => {
  const ends = [1 / 120, 1 / 24].map(dt => {
    const op = makeOperator();
    op.set({ sway: 0 });
    for (let t = 0; t < 1 - 1e-9; t += dt) op.update(dt, { yaw: 0.4, pitch: 0, dist: 5 });
    return op.out.yaw;
  });
  near(ends[0], ends[1], 0.004);
});

test('reduced motion: no hand, no hunt, each change lands at once', () => {
  const op = makeOperator({ still: true });
  op.snap(true);
  assert.equal(op.update(1 / 60, { yaw: 0.3, pitch: 0, dist: 4 }), false);
  assert.equal(op.out.zoom, 0.5); assert.equal(op.out.yaw, 0.3); assert.equal(op.out.roll, 0); assert.equal(op.out.hunt, 0); assert.equal(op.out.focus, 0.25);
});

test('it reports rest, so a still page can stop', () => {
  const op = makeOperator();
  op.snap(true);
  assert.equal(op.update(1 / 60, null, { hand: false }), true);
  for (let i = 0; i < 600; i++) op.update(1 / 60, null, { hand: false });
  assert.equal(op.update(1 / 60, null, { hand: false }), false);
});

test('each section holds each knob once', () => {
  assert.deepEqual(OPERATOR_FX.sections.flatMap(s => s[1]).sort(), Object.keys(OPERATOR_FX.defaults).sort());
});

test('a point of the frame becomes angles from the rest view', () => {
  const a = aimAt([0, 0, -1], [-1, 1, -1]);
  near(a.yaw, Math.PI / 4, 1e-9, 'left is positive');
  near(a.pitch, Math.asin(1 / Math.sqrt(3)), 1e-9);
  near(a.dist, Math.sqrt(3), 1e-9);
  // Across the back the short way round wins.
  near(aimAt([0.1, 0, 1], [-0.1, 0, 1]).yaw, -2 * Math.atan(0.1), 1e-9);
  assert.equal(aimAt([0, 0, -1], [0, 0, -1], Infinity).dist, Infinity);
});

test('a new subject makes the focus hunt with no zoom', () => {
  const op = makeOperator();
  op.snap(true); run(op, 2); op.refocus();
  const f = run(op, 2);
  assert.ok(f.every(x => x.zoom === 0.5));
  near(Math.max(...f.map(x => x.hunt)), 1, 0.03);
  assert.equal(f.at(-1).hunt, 0);
});

test('the pan spring settles at the shortest lag and no overshoot', () => {
  const op = makeOperator();
  op.set({ lag: 0.01, swing: 0 });
  const yaw = run(op, 2, { yaw: 0.3, pitch: 0, dist: 20 }).map(f => f.yaw);
  near(yaw.at(-1), 0.3, 0.01);
});
