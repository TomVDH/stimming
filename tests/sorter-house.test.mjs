// The house-size box: its way down, the bridge that opens, and the belts that stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, BRIDGES, CORE, DRAW, giants, isDraw, lengthOf } from '../sorter/src/hub/mega.ts';
import {
  CABLE, DECK_Y, END, FREE, GO, HEAD, HOUSE, PIT, PRE, SHUT, STAY, askHouse, boxAt, climbAt, holdHouse, house, houseEye, housing, leafAt, resetHouse, seekHouse, stepHouse, timeLeft,
} from '../sorter/src/hub/house.ts';

const DT = 1 / 30, TALL = 2 * HOUSE.half[1];
// Runs the event from a belt place, and gives each frame.
function run(speed, belt, { cut = false, until = END + 1, pace = () => speed } = {}) {
  resetHouse(); house.wait = 0;
  const out = [];
  for (let n = 0; n < 9000; n++) {
    const v = pace(n * DT), move = stepHouse(DT, belt, v, true, cut);
    belt += move;
    // A cut hides the first move.
    if (cut && !n) continue;
    out.push({ t: house.t, belt, move, v, phase: house.phase });
    if (house.phase === 'idle' || house.t > until) break;
  }
  return out;
}

test('the box comes down without a jump, at a real speed', () => {
  let last = boxAt(-PRE), v = 0;
  for (let t = -PRE + DT; t < FREE; t += DT) {
    const y = boxAt(t), now = (last - y) / DT;
    assert.ok(now > -1e-6 && now < 3.6, `speed ${now} at ${t}`);
    assert.ok(Math.abs(now - v) < 0.2, `a jerk at ${t}`);
    last = y; v = now;
  }
  assert.ok(boxAt(-PRE) >= HEAD.low, 'it starts in the housing');
  assert.ok(boxAt(FREE) + TALL < -20, 'it ends deep in the pit');
});

test('the bridge is open while the box is in it', () => {
  for (let t = -PRE; t < END; t += DT) {
    const y = boxAt(t), near = y < DECK_Y + 13 && y + TALL > DECK_Y - 6;
    if (near && t < FREE) assert.ok(leafAt(t) > 1.5, `the leaves are at ${leafAt(t)} at ${t}`);
    if (t < 0 || t > GO) assert.ok(leafAt(t) < 1e-6, `the bridge is open at ${t} while the belts run`);
  }
  assert.ok(SHUT > 0 && GO > SHUT && STAY > GO && END > FREE);
});

test('the climbers hold the box, then go back up without a jump', () => {
  for (let t = -PRE; t < FREE; t += 0.5) assert.equal(climbAt(t), boxAt(t));
  let last = climbAt(FREE);
  for (let t = FREE + DT; t <= END; t += DT) {
    const y = climbAt(t);
    assert.ok(y - last > -1e-6 && y - last < 6.1 * DT);
    last = y;
  }
  assert.ok(Math.abs(climbAt(END) - boxAt(-PRE)) < 0.01);
});

test('the way down is free', () => {
  const x = CABLE.x + 1.3, z = CABLE.z + 1.3, [hx, , hz] = HOUSE.half;
  assert.ok(PIT.x > hx + 1 && PIT.z > hz + 1 && HEAD.x > x - 0.6 && HEAD.z > z - 0.6);
  // The core's belts, the pylons round it and the other bridges.
  const out = Math.hypot(HOUSE.x - CORE.x, HOUSE.z - z - CORE.z[0]);
  assert.ok(out > CORE.r + 5, `the box is ${out} m from the core`);
  for (const b of BRIDGES) if (b.z !== DRAW.z) assert.ok(Math.abs(b.z - HOUSE.z) > z + 7, `the bridge at ${b.z} is in the way`);
  assert.ok(DRAW.half > hx + 1.5, 'the open leaves stand clear of the box');
  });

test('no box is on the leaves when the belts stop', () => {
  const lines = ALL.map((n, i) => [n, i]).filter(([n]) => isDraw(n));
  assert.equal(lines.length, 2);
  const list = giants();
  for (const [n, i] of lines) {
    const long = lengthOf(n), on = list.filter(g => g.line === i || ALL[g.line] === n);
    assert.ok(on.length > 4);
    for (const belt of [4000, 4321, 5000]) {
      const stop = Math.ceil(belt / (long / 2)) * (long / 2);
      for (const g of on) {
        const at = (((g.d ?? g.at) + stop) % long + long) % long, off = Math.abs(at - long / 2);
        assert.ok(off > DRAW.half + 1.2, `a box stands ${off} m from the middle`);
      }
    }
  }
});

test('the belts and the box get to the stop together', () => {
  const turn = lengthOf(ALL.find(isDraw)) / 2;
  for (const speed of [1.2, 2.2, 3.6]) for (const from of [4000, 4017.3, 4055]) for (const cut of [true, false]) {
    const list = run(speed, from, { cut });
    let v = speed;
    for (const f of list) {
      const now = f.move / DT;
      assert.ok(now > -1e-6 && now <= speed + 1e-6);
      assert.ok(Math.abs(now - v) <= speed * DT * 0.7 + 1e-6, `the belts jerk at ${f.t}`);
      v = now;
      if (f.t > 0.1 && f.t < GO) assert.ok(f.move < 1e-9, `the belts move at ${f.t}`);
    }
    if (cut) assert.ok(list[0].t < -17 && list.find(f => f.t > 1), 'a cut shows the box at its full speed');
    const still = list.find(f => f.t > 1), share = still.belt / turn;
    assert.ok(Math.abs(share - Math.round(share)) < 1e-6);
    const i = list.findIndex(f => f.t >= 0);
    assert.ok(i > 0 && list[i].t - list[i - 1].t < 2 * DT, 'the box jumps at the stop');
    assert.equal(house.phase, 'idle');
  }
});

test('a change of pace before the stop still ends at the stop', () => {
  const turn = lengthOf(ALL.find(isDraw)) / 2;
  for (const [a, b] of [[1.2, 3.6], [3.6, 1.2]]) {
    const list = run(a, 4003, { pace: s => s < 6 ? a : b, until: 5 });
    const end = list[list.length - 1];
    assert.ok(end.t > 1 && Math.abs(end.belt / turn - Math.round(end.belt / turn)) < 1e-6);
    list.forEach((f, i) => { if (i) assert.ok(f.t - list[i - 1].t < 0.2, `the box jumps ${f.t - list[i - 1].t} s at ${f.t}`); });
  }
});

test('it waits for its time and for a free hall', () => {
  resetHouse();
  assert.equal(stepHouse(HOUSE.first - 1, 4000, 2, true, true), 2 * (HOUSE.first - 1));
  assert.equal(house.phase, 'idle');
  stepHouse(2, 4000, 2, false, true);
  assert.equal(house.phase, 'idle');
  holdHouse(20);
  assert.equal(house.wait, 20);
  askHouse(false);
  assert.equal(house.wait, HOUSE.rest);
  askHouse(true);
  stepHouse(DT, 4000, 2, true, true);
  assert.ok(housing());
  resetHouse();
});

test('a jump in time agrees with the free run', () => {
  const speed = 2.2, list = run(speed, 4010, { cut: true });
  for (const t of [-15, -3, -1, 4, 20, GO + 2, GO + 9]) {
    const f = list.find(v => v.t >= t);
    resetHouse();
    // The stop is the next but one, so only the metres from it count.
    const at = seekHouse(f.t, 4010, speed) - house.stop, turn = lengthOf(ALL.find(isDraw)) / 2;
    const stop = Math.round(list.find(v => v.t > 1).belt / turn) * turn;
    assert.ok(Math.abs(at - (f.belt - stop)) < 0.45, `at ${t}: ${at} and ${f.belt - stop}`);
  }
  assert.ok(timeLeft(0, speed) === 0);
  resetHouse();
});

test('the camera moves smoothly, and a calm one stands still', () => {
  const eye = [0, 0, 0], look = [0, 0, 0], old = [0, 0, 0];
  house.phase = 'on';
  for (let t = -PRE; t < END; t += DT) {
    house.t = t; houseEye(false, eye, look);
    if (t > -PRE) assert.ok(Math.hypot(eye[0] - old[0], eye[1] - old[1], eye[2] - old[2]) / DT < 5, `the eye is fast at ${t}`);
    old.splice(0, 3, ...eye);
  }
  house.t = -10; houseEye(true, eye, look); old.splice(0, 3, ...eye);
  house.t = 20; houseEye(true, eye, look);
  assert.deepEqual(eye, old);
  resetHouse();
});
