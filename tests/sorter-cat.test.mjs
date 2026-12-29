// The sleeping cat: its carrier, its ride, its shape and its camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAT, catArea, catAt, catEye, catWay, sleepAt } from '../sorter/src/hub/cat.ts';
import { catBody, catEar, EARS } from '../sorter/src/hub/catshape.ts';
import { boxOf, KINDS } from '../sorter/src/hub/goods.ts';
import { CARRIERS, LAP, LOOP, LOOPS, PERIOD, parcel } from '../sorter/src/hub/flow.ts';

const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

test('the cat has its carrier to itself on every lap', () => {
  for (const lap of [0, 1]) assert.ok(parcel(CAT.l, CAT.c, lap).chute < 0);
  // The timetable starts again after these laps.
  assert.ok(Math.abs(PERIOD - 2 * LAP) < 1e-6);
});

test('the cat rides the whole lap with no jump and no spin', () => {
  let last = { ...catAt(0) };
  for (let d = 0.1; d < LAP + 1; d += 0.1) {
    const now = { ...catAt(d) };
    assert.ok(Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) < 0.11, `place at ${d}`);
    assert.ok(turn(now.yaw, last.yaw) < 0.02, `heading at ${d}`);
    assert.equal(now.y, LOOP.y);
    last = now;
  }
});

test('the cat faces the way it rides', () => {
  for (let d = 0; d < LAP; d += 3.7) {
    const a = { ...catAt(d) }, b = { ...catAt(d + 0.05) }, long = Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok((-Math.sin(a.yaw) * (b.x - a.x) - Math.cos(a.yaw) * (b.z - a.z)) / long > 0.99, `at ${d}`);
  }
});

test('the breath, the ears and the tail move smoothly, and a calm cat only breathes', () => {
  const now = { breath: 0, ears: [0, 0], tail: 0 }, before = { breath: 0, ears: [0, 0], tail: 0 };
  let ears = 0, tail = 0;
  sleepAt(0, false, before);
  for (let t = 0.01; t < 300; t += 0.01) {
    sleepAt(t, false, now);
    assert.ok(now.breath >= 0 && now.breath <= 1 && Math.abs(now.breath - before.breath) < 0.02, `breath at ${t}`);
    for (const i of [0, 1]) assert.ok(Math.abs(now.ears[i] - before.ears[i]) < 0.21, `ear at ${t}`);
    assert.ok(Math.abs(now.tail - before.tail) < 0.02, `tail at ${t}`);
    ears = Math.max(ears, ...now.ears); tail = Math.max(tail, now.tail);
    before.breath = now.breath; before.ears = [...now.ears]; before.tail = now.tail;
  }
  assert.ok(ears > 0.9 && tail > 0.9);
  for (let t = 0; t < 100; t += 0.05) { sleepAt(t, true, now); assert.deepEqual([...now.ears, now.tail], [0, 0, 0]); }
});

const body = catBody(3000);
test('the cat lies on its belt and inside its carrier', () => {
  const ends = [0, 1, 2].map(k => { let low = 9, high = -9; for (let i = k; i < body.position.length; i += 3) { low = Math.min(low, body.position[i]); high = Math.max(high, body.position[i]); } return [low, high]; });
  // The belt is 0.8 m wide, and its cheeks stand 0.39 m from the middle.
  assert.ok(ends[0][0] > -0.4 && ends[0][1] < 0.4);
  assert.ok(ends[2][0] > -0.37 && ends[2][1] < 0.37);
  assert.ok(ends[1][0] >= 0 && ends[1][0] < 0.01 && ends[1][1] > 0.17 && ends[1][1] < 0.28);
});

test('each shape is whole', () => {
  for (const s of [body, catEar()]) {
    const count = s.position.length / 3;
    for (const list of [s.position, s.normal, s.color, s.move]) assert.ok(list.every(Number.isFinite));
    assert.equal(s.move.length, count * 4);
    assert.ok(s.index.every(i => i < count));
    assert.ok(s.skin > 0 && s.skin < s.index.length && s.skin % 3 === 0);
    for (let i = 0; i < s.normal.length; i += 3) assert.ok(Math.abs(Math.hypot(s.normal[i], s.normal[i + 1], s.normal[i + 2]) - 1) < 1e-3);
  }
  assert.equal(EARS.length, 2);
});

test('the skin faces out', () => {
  let out = 0;
  const at = (list, i) => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]];
  for (let i = 0; i < body.skin; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => at(body.position, body.index[i + k])), n = at(body.normal, body.index[i]);
    const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    if ((u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] > 0) out++;
  }
  assert.ok(out / (body.skin / 3) > 0.96);
});

test('no box comes between the eye and the cat', () => {
  // The eye is under two carriers ahead, so the next two boxes count.
  const eye = [0, 0, 0], look = [0, 0, 0];
  for (const t of [0, 14, 43]) for (let run = 4000; run < 4000 + LAP; run += 1.3) {
    catEye(false, run, t, eye, look);
    const far = Math.hypot(eye[0] - look[0], eye[2] - look[2]);
    assert.ok(far > 1 && far < 2 && eye[1] - LOOP.y > 0.6);
    const lap = Math.floor((CAT.c + run) / LAP) % 2;
    for (const next of [1, 2]) for (const at of [0, 1]) {
      const c = (CAT.c + next) % CARRIERS, p = parcel(CAT.l, c, (lap + at) % 2);
      if (p.chute < 0) continue;
      const near = Math.min(1, Math.max(0, (next - 0.3) / far)), sight = 0.15 + (eye[1] - LOOP.y - 0.15) * near;
      if (next < far) assert.ok(KINDS[boxOf(CAT.l, c, (lap + at) % 2).kind].h < sight, `box ${next} ahead`);
    }
  }
});

test('a calm eye stands still, then moves on, with the cat in its view', () => {
  const eye = [0, 0, 0], look = [0, 0, 0], places = new Set();
  let seen = 0, all = 0;
  for (let run = 4000; run < 4000 + LAP; run += 0.5) {
    catEye(true, run, run, eye, look);
    places.add(eye.map(v => v.toFixed(3)).join());
    const at = catAt(catWay(run)), a = look.map((v, i) => v - eye[i]), b = [at.x - eye[0], at.y + 0.1 - eye[1], at.z - eye[2]];
    all++;
    if ((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b) > Math.cos(0.33)) seen++;
  }
  assert.ok(places.size <= Math.ceil(LAP / 12) + 1, `${places.size} places`);
  // The far part of a turn is out of its view.
  assert.ok(seen / all > 0.93, `${seen / all} seen`);
});

test('the shadow floor holds the cat on the whole lap', () => {
  for (let run = 0; run < LAP; run += 2.3) {
    const [x0, x1, z0, z1] = catArea(run), at = catAt(catWay(run));
    assert.ok(at.x - 8 > x0 && at.x + 8 < x1 && at.z >= z0 + 23 && at.z <= z1 - 23);
    assert.equal((x0 + x1) / 2, LOOPS[CAT.l]);
  }
});
