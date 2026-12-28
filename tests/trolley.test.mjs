// Transit hub, the trolley wires of any place: the cross wires, the sag, and where the poles reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { COACH } from '../shared/vehicles/sizes.ts';
import { cross, lineOver, onLine, platesOf, reach, spansOver, WIRE } from '../transit/src/trolley.ts';
import { polesTo } from '../transit/src/scene/trolley.ts';

const straight = (s, p) => Object.assign(p, { x: s, z: 0, dx: 1, dz: 0 }), flat = () => 0;
const POSTS = [0.4, 30, 60].flatMap(x => [[x, -8], [x, 8]]), SPANS = spansOver(POSTS, [[[-10, 0], [80, 0]]]);
const line = lineOver({ long: 70, pose: straight, street: flat, spans: SPANS });

test('each cross wire joins two posts over the street', () => {
  assert.deepEqual(SPANS, [[[0.4, -8], [0.4, 8]], [[30, -8], [30, 8]], [[60, -8], [60, 8]]]);
  // Two posts on one side make no pair.
  assert.deepEqual(spansOver([[0, 8], [5, 8]], [[[-10, 0], [80, 0]]]), []);
  assert.equal(cross([0, 0], [2, 0], [1, -1], [1, 1]), 0.5);
  assert.equal(cross([0, 0], [2, 0], [3, -1], [3, 1]), -1);
});

test('a pair hangs under each cross wire, and sags between two', () => {
  assert.deepEqual(line.hung, [1, 30, 60]);
  assert.ok(line.hung.every(s => Math.abs(line.y[s] - WIRE.high) < 1e-9));
  const mid = line.y[45];
  assert.ok(mid < WIRE.high - 0.05 && mid > WIRE.high - WIRE.sag - 1e-9, `${mid}`);
  const l = onLine(line, 45, -1, [0, 0, 0]), r = onLine(line, 45, 1, [0, 0, 0]);
  assert.ok(Math.abs(Math.hypot(l[0] - r[0], l[2] - r[2]) - 2 * WIRE.apart) < 1e-9);
  // The pair lies to the left of the way.
  assert.ok((l[2] + r[2]) / 2 < 0);
});

test('the poles end on the wires, at their own length, behind their foot', () => {
  for (const s of [20, 33.3, 45, 58]) {
    const foot = [s, COACH.pole.pivot, 0], tip = reach(line, s, foot, [0, 0, 0]);
    assert.ok(Math.abs(Math.hypot(...tip.map((v, i) => v - foot[i])) - COACH.pole.long) < 0.02, `${s}`);
    assert.ok(tip[0] < s - 4);
  }
});

test('a plate lies where two pairs cross: four on a square crossing', () => {
  const over = lineOver({ long: 40, pose: (s, p) => Object.assign(p, { x: 40.3, z: s - 20.4, dx: 0, dz: 1 }), street: flat, spans: [] }), plates = platesOf([line, over]);
  assert.equal(plates.length, 4);
  for (const p of plates) assert.ok(Math.abs(p.x - 41) < 1 && Math.abs(p.z + 0.7) < 0.5, `${p.x}, ${p.z}`);
});

test('the shape of the poles ends on the wires, with its foot on the roof', () => {
  for (const turn of [0, 0.4, -0.3]) {
    // A bus that stands a little askew under the line.
    const body = new Matrix4().makeRotationY(turn).setPosition(45, 0.1, 0.3), foot = new Vector3(-2, COACH.pole.pivot, 0).applyMatrix4(body), m = polesTo(line, foot.x, body, -2);
    assert.ok(new Vector3(0, COACH.pole.pivot, 0).applyMatrix4(m).distanceTo(foot) < 1e-6);
    // As built the poles reach back from their foot to the height of the wires.
    const back = Math.sqrt(COACH.pole.long ** 2 - (COACH.pole.wire - COACH.pole.pivot) ** 2), end = new Vector3(-back, COACH.pole.wire, 0).applyMatrix4(m), wire = onLine(line, end.x, 0, [0, 0, 0]);
    assert.ok(end.distanceTo(new Vector3(...wire)) < 0.03, `${turn}: ${end.toArray()} and ${wire}`);
    assert.ok(Math.abs(m.determinant() - 1) < 1e-6);
  }
});
