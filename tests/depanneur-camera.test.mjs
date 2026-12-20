// The dépanneur's camera: it leans after the cursor, holds for the shovel, and zooms in bounds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAM, createRig } from '../depanneur/src/camera.ts';
import { SHOTS } from '../depanneur/src/shots.ts';
import { groundAt, inside } from '../depanneur/src/snow/grid.ts';

const POSE = { pos: [8.4, 4.3, 15.4], aim: [-1.5, 2.1, -1.6], fov: 38 };
const camera = () => ({
  fov: 0, aspect: 1.5, at: null, aim: null, turns: [],
  position: { set(...p) { cam.at = p; } },
  lookAt(...p) { this.aim = p; this.turns = []; },
  rotateX(a) { this.turns.push(a); }, rotateY(a) { this.turns.push(a); }, rotateZ(a) { this.turns.push(a); },
  updateProjectionMatrix() {}, updateMatrixWorld() {},
});
let cam;
const run = (rig, sec) => { let moves; for (let t = 0; t < sec; t += 1 / 60) moves = rig.place(cam, POSE, 1 / 60); return moves; };

test('the eye leans after the cursor and settles', () => {
  cam = camera();
  const rig = createRig(false);
  rig.point(1, 0);
  assert.equal(run(rig, 0.2), true);
  assert.equal(run(rig, 12), false);
  assert.ok(Math.abs(Math.hypot(cam.at[0] - POSE.pos[0], cam.at[2] - POSE.pos[2]) - CAM.lean) < 0.01);
  assert.ok(cam.at[0] > POSE.pos[0], 'the cursor on the right takes the eye right');
});

test('the eye stays where it is while the hand shovels', () => {
  cam = camera();
  const rig = createRig(false);
  rig.point(1, 0); run(rig, 1);
  rig.hold(true);
  const was = cam.at[0];
  rig.point(-1, 0); run(rig, 3);
  assert.ok(Math.abs(cam.at[0] - was) < 0.02);
  rig.hold(false); run(rig, 12);
  assert.ok(cam.at[0] < POSE.pos[0]);
});

test('the zoom stays between the open lens and the closest zoom', () => {
  cam = camera();
  const rig = createRig(true), open = POSE.fov;
  rig.zoom(100); run(rig, 0.1);
  const close = Math.tan(open / 2 * Math.PI / 180) / Math.tan(cam.fov / 2 * Math.PI / 180);
  assert.ok(Math.abs(close - CAM.zoom) < 1e-6);
  rig.zoom(0.001); run(rig, 0.1);
  assert.ok(Math.abs(cam.fov - open) < 1e-9);
});

test('with reduced motion nothing sways or leans', () => {
  cam = camera();
  const rig = createRig(true);
  rig.point(1, 1);
  assert.equal(run(rig, 5), false);
  assert.deepEqual(cam.at, POSE.pos);
  assert.ok(cam.turns.every(a => Math.abs(a) === 0));
});

test('a cut opens the zoom and puts the eye in its place at once', () => {
  cam = camera();
  const rig = createRig(false);
  rig.point(1, 0); rig.zoom(2); run(rig, 1);
  rig.cut();
  assert.equal(rig.place(cam, POSE, 1 / 60), false);
  assert.ok(Math.abs(cam.fov - POSE.fov) < 1e-6);
});

test('every view has its own name, a clear eye, and the shop off the middle', () => {
  assert.equal(new Set(SHOTS.map(s => s.id)).size, SHOTS.length);
  assert.equal(SHOTS[0].id, 'crossing');
  for (const s of SHOTS) {
    const [x, y, z] = s.pos, l = s.loose ?? 1, side = CAM.lean * l, dx = s.aim[0] - x, dz = s.aim[2] - z, n = Math.hypot(dx, dz);
    // The lean, at its ends, keeps the eye out of the walls and over the snow.
    for (const k of [-side, 0, side]) {
      const ex = x - dz / n * k, ez = z + dx / n * k;
      assert.ok(!inside(ex, ez), `${s.id} stands in the house`);
      assert.ok(y - CAM.rise * l > groundAt(ex, ez) + 0.2, `${s.id} stands in the ground`);
    }
    if (s.id === 'crossing') continue;
    // The door's middle, across the frame: 0 is the middle, 1 the edge at 1.6 to 1.
    const ax = -0.95 - x, az = -0.95 - z, at = Math.atan2((dx * az - dz * ax) / n, (ax * dx + az * dz) / n);
    assert.ok(Math.abs(Math.tan(at) / (Math.tan(s.fov * Math.PI / 360) * 1.6)) > 0.12, `${s.id} holds the shop in the middle`);
  }
});
