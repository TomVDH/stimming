// The box that falls off a bridge: no jump, nothing in its way, and a flat landing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOP, SPEEDS } from '../sorter/src/hub/flow.ts';
import { KINDS } from '../sorter/src/hub/goods.ts';
import { BRIDGES, GIRDER, giants, kindOf } from '../sorter/src/hub/mega.ts';
import { CROSSING } from '../sorter/src/hub/yard.ts';
import { END, FALL, HIT, RAIL, SPOT, corner, fall, fallAt, falling, hurry, letGo, pose, resetFall, stepFall } from '../sorter/src/hub/fall.ts';

const boxes = [1, 2].flatMap(kind => [-0.15, 0, 0.15].flatMap(skew => Object.values(SPEEDS).map(speed => {
  const k = KINDS[kind];
  return { i: 0, half: [k.w * 4, k.h * 4, k.d * 4], yaw: Math.PI / 2 + skew, speed, x0: letGo(speed) };
})));
const at = (b, t) => {
  const p = fallAt(b, t, pose());
  return { p, corners: Array.from({ length: 8 }, (_, i) => corner(p, b.half, i, [0, 0, 0]).map((v, k) => v + [p.x, p.y, p.z][k])) };
};
const OVER = FALL.slide + FALL.tip;

test('the box never jumps', () => {
  const dt = 0.02;
  for (const b of boxes) {
    let last = at(b, 0).corners;
    for (let t = dt; t < END; t += dt) {
      const now = at(b, t).corners;
      now.forEach((c, i) => {
        const v = Math.hypot(...c.map((x, k) => x - last[i][k])) / dt;
        assert.ok(v < 6.5, `${v.toFixed(1)} m/s at ${t.toFixed(2)} s, pace ${b.speed}`);
      });
      last = now;
    }
  }
});

test('the box falls slowly, and never goes up again', () => {
  for (const b of boxes) for (let t = OVER; t < HIT; t += 0.5) {
    const v = (at(b, t).p.y - at(b, t + 0.5).p.y) / 0.5;
    assert.ok(v > -0.01 && v < 4, `${v.toFixed(2)} m/s at ${t}`);
  }
});

// How deep a point of the steel sits in the box, in metres.
const deep = (b, corners, q) => {
  const [o, x, y, z] = [corners[0], corners[1], corners[2], corners[4]];
  return Math.min(...[x, y, z].map((e, k) => {
    const u = e.map((v, i) => (v - o[i]) / (2 * b.half[k])), d = q.reduce((sum, v, i) => sum + (v - o[i]) * u[i], 0);
    return Math.min(d, 2 * b.half[k] - d);
  }));
};
// The edges of a bridge's chords and rail: its height and its place along the hall.
const steel = ({ y, z }) => [-6, 6].flatMap(e => [[y + 1.06, 0.06], [y + 0.94, 0.06], [y - 0.75, 0.25], [y - 1.45, 0.25], [y - 5.75, 0.25], [y - 6.45, 0.25]]
  .flatMap(([h, w]) => [-w, w].map(o => [h, z + e + o])));

test('the box clears both bridges, the loops and the tugger road', () => {
  const bars = BRIDGES.filter(b => b.z === -336 || b.z === -308).flatMap(steel);
  for (const b of boxes) for (let t = FALL.slide; t < END; t += 0.1) {
    const { p, corners } = at(b, t);
    for (const [y, z] of bars) for (const x of [-1.5, 0, 1.5]) {
      const d = deep(b, corners, [p.x + x, y, z]);
      assert.ok(d < 0.15, `${d.toFixed(2)} m into the steel at ${t.toFixed(1)} s, y ${y.toFixed(1)} z ${z.toFixed(1)}`);
    }
    for (const [x, y, z] of corners) {
      assert.ok(Math.abs(x) < GIRDER.x[0] - 2, `x ${x} at ${t}`);
      if (y < 14) assert.ok(z < Math.min(CROSSING.far[1], LOOP.far - LOOP.r) - 5);
    }
  }
});

test('the box turns over the rail', () => {
  for (const b of boxes.filter(b => b.yaw === Math.PI / 2)) for (let t = FALL.slide; t < OVER; t += 0.1) {
    const { p } = at(b, t), z = RAIL.z - p.z, y = RAIL.y - p.y;
    // The rail lies on the outer side of the box.
    assert.ok(Math.abs(z * Math.cos(p.pitch) + y * Math.sin(p.pitch) + b.half[0]) < 1e-6);
  }
});

test('the box lands on one corner and ends flat on the floor', () => {
  for (const b of boxes) {
    for (let t = 0; t < END; t += 0.1) assert.ok(Math.min(...at(b, t).corners.map(c => c[1])) > -1e-6);
    assert.ok(Math.abs(Math.min(...at(b, HIT).corners.map(c => c[1]))) < 1e-6);
    const { p, corners } = at(b, END);
    assert.ok(Math.hypot(p.x - SPOT.x, p.z - SPOT.z) < 1.5);
    assert.ok(Math.abs(p.y - b.half[1]) < 1e-3 && corners.filter(c => Math.abs(c[1]) < 1e-3).length === 4);
  }
});

test('the event takes a real box off the belt, and its place comes back empty-handed', () => {
  for (const speed of Object.values(SPEEDS)) {
    const list = giants(), off = new Set(), taken = [];
    const show = (i, on) => { if (on) off.delete(i); else { off.add(i); taken.push(i); } };
    resetFall(show);
    let belt = 4000, wait = 0;
    const dt = 0.05;
    for (let t = 0; t < 600; t += dt) {
      belt += speed * dt;
      stepFall(dt, belt, speed, show);
      if (fall.phase === 'ride') { wait += dt; assert.ok(wait < 20, 'the box takes too long to come'); assert.ok(falling()); } else wait = 0;
    }
    assert.ok(taken.length >= 2 && taken.length <= 3, `${taken.length} falls`);
    assert.ok(taken.every(i => [1, 2].includes(kindOf(list[i]))));
    assert.ok(off.size <= 2);
    resetFall(show);
    assert.equal(off.size, 0);
  }
});

test('a request brings the next fall at once', () => {
  resetFall(() => {});
  hurry();
  stepFall(0.02, 4000, 2.2, () => {});
  assert.equal(fall.phase, 'ride');
});

test('the fall takes over the cuts, then the next cut follows', async () => {
  const { PerspectiveCamera } = await import('three');
  const { SHOTS, cut, frame, pickCut } = await import('../sorter/src/hub/cuts.ts');
  const camera = new PerspectiveCamera(54, 1.6, 1, 1700), last = SHOTS.findIndex(s => s.id === 'fall'), seen = [];
  resetFall(() => {});
  pickCut('wide'); pickCut('auto');
  let belt = 4000;
  const dt = 0.05, run = (seconds, calm = false) => {
    for (let t = 0; t < seconds; t += dt) {
      belt += 2.2 * dt;
      stepFall(dt, belt, 2.2, () => {});
      frame(camera, dt, calm);
      assert.equal(cut.at === last, falling() && !calm, 'the fall has its view only while it lasts');
      if (seen.at(-1) !== cut.at) seen.push(cut.at);
    }
  };
  run(460);
  // Two whole cuts and a part, the fall, then the cuts go on.
  assert.deepEqual(seen.slice(0, 5), [0, 1, 2, last, 3]);
  assert.equal(seen.filter(i => i === last).length, 2);
  resetFall(() => {}); pickCut('wide'); pickCut('auto');
  run(120, true);
  assert.equal(cut.at, 0);
  // With reduced motion the held view never turns, from the ride to the dust.
  resetFall(() => {}); pickCut('fall');
  frame(camera, 0, true);
  const pose = () => [...camera.position.toArray(), ...camera.quaternion.toArray()], first = pose();
  let far = 0;
  for (let t = 0; t < 90; t += dt) {
    belt += 2.2 * dt;
    stepFall(dt, belt, 2.2, () => {});
    frame(camera, dt, true);
    pose().forEach((v, i) => { far = Math.max(far, Math.abs(v - first[i])); });
  }
  assert.equal(far, 0, 'a calm eye stands still');
  resetFall(() => {}); pickCut('fall');
  stepFall(dt, belt, 2.2, () => {}); frame(camera, dt, false); stepFall(dt, belt, 2.2, () => {});
  assert.equal(fall.phase, 'ride');
  resetFall(() => {});
});
