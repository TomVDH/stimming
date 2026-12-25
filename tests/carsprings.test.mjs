// Shared vehicles: the body on its four springs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addTrack, bakeRide, BUS_SPRINGS, hangSway, makeRide, makeSway, stepRide, stepSway } from '../shared/vehicles/springs.ts';

const SIZE = { wb: 2.8, track: 1.5 };
const run = (s, t, a, u, l, road, dt = 1 / 60) => { let busy = true; for (let i = 0; i < t / dt; i++) busy = stepSway(s, SIZE, dt, a, u, l, road); return busy; };

test('the nose rises under power and dips under the brakes', () => {
  const go = makeSway(), stop = makeSway();
  run(go, 3, 2.5, 0, 0);
  run(stop, 3, -2.5, 0, 0);
  assert.ok(go.pitch > 0.004 && go.pitch < 0.04, `pitch ${go.pitch}`);
  assert.ok(Math.abs(go.pitch + stop.pitch) < 1e-9);
});

test('the body sinks as a lift starts and leans out of a turn', () => {
  const s = makeSway();
  run(s, 3, 0, 2, 0);
  assert.ok(s.y < -0.01, `height ${s.y}`);
  const t = makeSway();
  run(t, 3, 0, 0, 2);
  assert.ok(t.roll > 0, 'the side that it turns to comes up');
});

test('a body swings, then stands still', () => {
  const s = makeSway();
  run(s, 0.5, 3, 0, 0);
  assert.equal(run(s, 0.1, 0, 0, 0), true);
  assert.equal(run(s, 5, 0, 0, 0), false);
  assert.deepEqual(s, makeSway());
});

test('the stops hold the body, at any frame rate', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
    const s = makeSway();
    for (let i = 0; i < 4 / dt; i++) {
      stepSway(s, SIZE, dt, 50, -50, 50);
      const most = Math.abs(s.y) + 1.4 * Math.abs(s.pitch) + 0.75 * Math.abs(s.roll);
      assert.ok(most < 0.3, `a corner is ${most} m off at ${dt}`);
    }
  }
});

test('a bump under one wheel lifts that corner most', () => {
  const s = makeSway();
  run(s, 3, 0, 0, 0, [0.03, 0, 0, 0]);
  assert.ok(s.y > 0 && s.pitch > 0 && s.roll < 0);
});

const slide = t => { const u = Math.min(1, t / 2.6); return { x: 5.6 * u * u * (3 - 2 * u), y: 0, z: 0, h: Math.PI }; };

test('a baked move plays the same lean as the live springs', () => {
  const track = bakeRide(SIZE, 2.6, slide), live = makeRide();
  stepRide(live, SIZE, 1 / 60, slide(0));
  for (let i = 1; i < 240; i++) {
    stepRide(live, SIZE, 1 / 60, slide(i / 60));
    const s = makeSway();
    addTrack(s, track, i / 60);
    assert.ok(Math.abs(s.pitch - live.sway.pitch) < 1e-6, `frame ${i}`);
  }
});

test('a track starts and ends at rest', () => {
  const { data, time } = bakeRide(SIZE, 2.6, slide);
  assert.deepEqual([...data.slice(0, 3), ...data.slice(-3)], [0, 0, 0, 0, 0, 0]);
  assert.ok(time > 2.6 && time < 6, `${time} s`);
});

test('a trailer meets the body before it at the joint, whatever the two do', () => {
  const lead = { ...makeSway(), y: -0.01, pitch: 0.004 }, own = { ...makeSway(), y: 0.012, pitch: -0.003, roll: 0.01 }, out = makeSway(), half = 2.175, joint = -4.6;
  hangSway(out, own, half, lead, joint);
  assert.ok(Math.abs(out.y + out.pitch * half - (lead.y + lead.pitch * joint)) < 1e-12, 'the joint');
  assert.ok(Math.abs(out.y - out.pitch * half - (own.y - own.pitch * half)) < 1e-12, 'its axle');
  assert.equal(out.roll, own.roll);
});

test('a full stop and a tight bend move a bus by a few centimetres, inside its rubber stops', () => {
  const size = { wb: 5.9, track: 2.3 }, s = makeSway();
  let most = 0;
  for (let i = 0; i < 300; i++) { stepSway(s, size, 1 / 60, -1.5, 0, 1.5, null, BUS_SPRINGS); most = Math.max(most, Math.abs(s.pitch) * size.wb / 2 + Math.abs(s.roll) * size.track / 2); }
  assert.ok(most > 0.02 && most < 0.1, `${most} m`);
  for (let i = 0; i < 600; i++) stepSway(s, size, 1 / 60, 0, 0, 0, null, BUS_SPRINGS);
  assert.deepEqual([s.y, s.pitch, s.roll], [0, 0, 0]);
});
