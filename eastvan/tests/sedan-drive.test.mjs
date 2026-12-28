import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Mesh, Raycaster, Texture, TextureLoader, Vector3 } from 'three';
import { loadCompact } from '../../shared/vehicles/compactnear.js';
import { makeCar } from '../../shared/vehicles/car.js';
import { joinFaces } from '../alley.js';
import { downhill, sedanMotion, tyreTracks } from '../sedan-drive.js';
import { CAMERA, SEDAN, viewRows } from '../view-dev.js';

const raw = gunzipSync(readFileSync(new URL('../data/alley.bin.gz', import.meta.url)));
const end = 4 + raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, end));
const base = raw.byteOffset + end, buf = raw.buffer;
const road = joinFaces({ buf, base, take: (K, [at, n]) => new K(buf, base + at, n) }, head.still.filter(p => p.family === 'asphalt'));
const size = { wb: 2.62, track: 1.475 }, { ahead } = head.lane;
const height = tyreTracks(road, ahead, size.track);

test('the two tracks match rays against the actual asphalt', () => {
  const mesh = new Mesh(road), ray = new Raycaster();
  const [x, , z] = ahead;
  for (let d = 5; d < 172; d += 0.77) for (const i of [0, 1]) {
    const side = 0.55 + (i - 0.5) * size.track;
    ray.set(new Vector3(x * d - z * side, 60, z * d + x * side), new Vector3(0, -1, 0));
    const [hit] = ray.intersectObject(mesh);
    assert.ok(Math.abs(hit.point.y - height(i, d)) < 0.002, `wheel ${i} at ${d} m`);
  }
});

test('springs follow the grade, respond to uneven asphalt and settle before traffic', () => {
  const ride = downhill(height, size);
  let prev = ride.pose.d, roll = 0, pitch = 0, bounce = 0;
  for (let i = 0; i < 45 * 30 && !ride.done; i++) {
    ride.step(1 / 30);
    const { pose, sway } = ride;
    assert.ok(pose.d >= prev && pose.d - prev <= 4.51 / 30);
    assert.ok(Math.abs(sway.y) + 1.31 * Math.abs(sway.pitch) + 0.7375 * Math.abs(sway.roll) < 0.055);
    prev = pose.d;
    roll = Math.max(roll, Math.abs(sway.roll));
    pitch = Math.max(pitch, Math.abs(sway.pitch));
    bounce = Math.max(bounce, Math.abs(sway.y));
  }
  assert.ok(ride.done && ride.pose.d === 170 && ride.travel > 163);
  assert.ok(roll > 0.002 && pitch > 0.005 && bounce > 0.003);
  assert.ok(Math.abs(ride.sway.pitch) < 0.0005);
});

test('the drive keeps the same pose and wheel travel at different frame rates', () => {
  const runs = [20, 30, 60].map(fps => {
    const ride = downhill(height, size, undefined, 18);
    assert.equal(ride.pose.d, 25);
    for (let i = 0; i < 10 * fps; i++) ride.step(1 / fps);
    return [ride.pose, ride.sway, ride.travel];
  });
  assert.deepEqual(runs[0], runs[1]);
  assert.deepEqual(runs[1], runs[2]);
});

test('on a constant grade the nose lifts on launch and dips under braking', () => {
  const ride = downhill((i, d) => 40 - 0.1 * d, size);
  ride.step(2);
  assert.ok(ride.sway.pitch > 0);
  ride.step(15);
  assert.ok(Math.abs(ride.pose.pitch + Math.atan(0.1)) < 1e-6);
  assert.ok(Math.abs(ride.sway.pitch) + Math.abs(ride.sway.y) < 0.0001);
  ride.step(21);
  assert.ok(ride.sway.pitch < 0);
  assert.ok(Math.abs(ride.sway.roll) < 1e-10);
});

test('the near model keeps four rolling wheels and can park and replay', async t => {
  await loadCompact();
  t.mock.method(TextureLoader.prototype, 'load', () => new Texture());
  const context = new Proxy({
    createRadialGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 1 }),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  t.after(() => { delete globalThis.document; });
  const car = makeCar(x => x, { kind: 'compact', paint: 0x0a4638, seed: 58, rig: true });
  const driver = sedanMotion(car, road, ahead);
  driver.select(null);
  const wheels = driver.root.children.slice(1, 5);
  assert.equal(wheels.length, 4);
  assert.ok(wheels.every(w => w.children.length && w.visible));
  driver.run(3);
  assert.ok(wheels.every((w, i) => w.rotation.z < 0 && w.position.y === driver.ride.pose.hubs[i]));
  driver.select(() => {});
  assert.ok(wheels.every(w => !w.visible));
  assert.ok(car.group.children.every(m => m.visible && m.geometry.drawRange.count === Infinity));
  driver.select(null);
  assert.equal(driver.ride.travel, 0);
  assert.equal(driver.ride.pose.d, 7);
});

test('Dev can park in each direction and replay without moving the camera', () => {
  const rows = viewRows(), before = { ...CAMERA };
  const row = id => rows.find(r => r.id === `sedan.${id}`);
  for (let i = 0; i < 18; i++) {
    row('spot').onInput(i);
    assert.deepEqual(SEDAN, { spot: i, drive: false });
    row('drive').onClick();
    assert.equal(SEDAN.drive, true);
    row('park').onClick();
    assert.deepEqual(SEDAN, { spot: i, drive: false });
  }
  assert.deepEqual(CAMERA, before);
});
