// Tilt maze: the roll, the wall bounce, the hole rule and the board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { accel, BALL_R, bounce, capture, HOLE_R, MAX_TILT, roll, ROLL, STEP } from '../tiltmaze/src/roll.ts';
import { BOARDS, HX, HZ, RAILS } from '../tiltmaze/src/boards.ts';
import { beats, clock, parseBest } from '../tiltmaze/src/score.ts';

const wall = { x0: 1, x1: 1.1, z0: -1, z1: 1 };

test('a rolling ball takes 5/7 of the slope pull', () => {
  assert.ok(Math.abs(accel(MAX_TILT) - 5 / 7 * 98.1 * Math.sin(MAX_TILT)) < 1e-9);
});

test('a tilt rolls the ball toward the low edge', () => {
  const b = { x: 0, z: 0, vx: 0, vz: 0 };
  for (let i = 0; i < 60; i++) roll(b, MAX_TILT, 0, [], STEP);
  assert.ok(b.x > 0 && b.vx > 0);
  assert.equal(b.z, 0);
});

test('a wall bounce keeps 0.3 of the speed into it', () => {
  const b = { x: 1 - BALL_R + 0.01, z: 0, vx: 2, vz: 0.5 };
  assert.equal(bounce(b, wall), 2);
  assert.ok(Math.abs(b.vx + 2 * ROLL.bounce) < 1e-9);
  assert.equal(b.vz, 0.5);
  assert.ok(Math.abs(b.x - (1 - BALL_R)) < 1e-9);
});

test('a slow touch does not bounce', () => {
  const b = { x: 1 - BALL_R + 0.001, z: 0, vx: 0.05, vz: 0 };
  bounce(b, wall);
  assert.equal(b.vx, 0);
});

test('a ball at full tilt does not pass through a wall', () => {
  const b = { x: -1.3, z: 0, vx: 0, vz: 0 };
  for (let i = 0; i < 2000; i++) roll(b, MAX_TILT, 0, [wall], STEP);
  assert.ok(b.x <= wall.x0 - BALL_R + 1e-9);
});

test('a hole takes a slow ball over it, not a fast one', () => {
  const holes = [{ x: 0, z: 0 }];
  assert.equal(capture({ x: HOLE_R * 0.5, z: 0, vx: 1, vz: 0 }, holes), holes[0]);
  assert.equal(capture({ x: 0, z: 0, vx: ROLL.capture + 1, vz: 0 }, holes), null);
  assert.equal(capture({ x: HOLE_R * 1.1, z: 0, vx: 0, vz: 0 }, holes), null);
});

test('the clock reads in tenths, with minutes from 60 s', () => {
  assert.equal(clock(12.46), '12.4');
  assert.equal(clock(59.99), '59.9');
  assert.equal(clock(62.4), '1:02.4');
});

test('a best time is the lowest, and bad storage counts as none', () => {
  assert.ok(beats(20, null) && beats(19, 20) && !beats(21, 20));
  assert.equal(parseBest('18.20'), 18.2);
  for (const bad of [null, '', 'x', '-3']) assert.equal(parseBest(bad), null);
});

BOARDS.forEach((BOARD, n) => {
test(`board ${n + 1}: no hole lies under a wall`, () => {
  for (const h of [...BOARD.holes, BOARD.goal]) {
    for (const w of [...BOARD.walls, ...RAILS]) {
      const d = Math.hypot(h.x - Math.min(w.x1, Math.max(w.x0, h.x)), h.z - Math.min(w.z1, Math.max(w.z0, h.z)));
      assert.ok(d >= HOLE_R, `hole ${h.x}, ${h.z}`);
    }
  }
});

test(`board ${n + 1}: the printed route stays clear of walls and holes`, () => {
  const walls = [...BOARD.walls, ...RAILS];
  const r = BOARD.route;
  assert.deepEqual(r[0], BOARD.start);
  assert.deepEqual(r[r.length - 1], BOARD.goal);
  for (let i = 1; i < r.length; i++) {
    for (let t = 0; t <= 1; t += 0.02) {
      const x = r[i - 1].x + (r[i].x - r[i - 1].x) * t, z = r[i - 1].z + (r[i].z - r[i - 1].z) * t;
      for (const h of BOARD.holes) assert.ok(Math.hypot(x - h.x, z - h.z) > HOLE_R + 0.02, `hole near ${x}, ${z}`);
      for (const w of walls) {
        const d = Math.hypot(x - Math.min(w.x1, Math.max(w.x0, x)), z - Math.min(w.z1, Math.max(w.z0, z)));
        assert.ok(d >= BALL_R, `wall near ${x}, ${z}`);
      }
    }
  }
});

test(`board ${n + 1} has a clear way from the start to the goal`, () => {
  const STEPS = 0.02;
  // The path stays this far outside each hole.
  const clear = HOLE_R + 0.02;
  const walls = [...BOARD.walls, ...RAILS];
  const free = (x, z) => Math.abs(x) <= HX && Math.abs(z) <= HZ
    && BOARD.holes.every(h => Math.hypot(x - h.x, z - h.z) > clear)
    && walls.every(w => Math.hypot(x - Math.min(w.x1, Math.max(w.x0, x)), z - Math.min(w.z1, Math.max(w.z0, z))) >= BALL_R);
  const seen = new Set(['0,0']);
  const queue = [[0, 0]];
  let found = false;
  while (queue.length && !found) {
    const [i, j] = queue.pop();
    for (const [a, c] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const x = BOARD.start.x + a * STEPS, z = BOARD.start.z + c * STEPS;
      if (seen.has(`${a},${c}`) || !free(x, z)) continue;
      seen.add(`${a},${c}`);
      queue.push([a, c]);
      if (Math.hypot(x - BOARD.goal.x, z - BOARD.goal.z) < HOLE_R) found = true;
    }
  }
  assert.ok(found);
});
});
