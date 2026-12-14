import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { makeVanTower } from '../shared/megacity/vancouver.js';
import { cellAt, gestureOf } from '../sonder/pick.js';

const keep = o => o;
const tower = makeVanTower(keep, 'point', 11);
// The wide front face; the short faces either side of it are notches.
const fi = tower.faces.findIndex(f => !f.podium && !f.nook && Math.abs(f.rotY) < 0.01);
const front = tower.faces[fi];
// A point on the front face, in the tower's frame: u across, y up.
const onFace = (u, y) => front.origin.clone().addScaledVector(front.tangent, u).setY(y).addScaledVector(front.normal, 0.01);

test('a point in a window gives its floor and column', () => {
  const c = 3, f = 10;
  // Off centre: a thin mullion splits each pane.
  const hit = cellAt(tower.faces, onFace(front.cols[c].at + 0.3, front.origin.y + f * front.floorH + 1.2));
  assert.deepEqual(hit && { face: hit.face, floor: hit.floor, col: hit.col }, { face: fi, floor: f, col: front.col0 + c });
});

test('a point on the slab band or a frame gives nothing', () => {
  const f = 10, y = front.origin.y + f * front.floorH;
  assert.equal(cellAt(tower.faces, onFace(front.cols[3].at, y + 0.02)), null, 'slab');
  assert.equal(cellAt(tower.faces, onFace(front.pitch * 3, y + 1.2)), null, 'frame between panes');
  assert.equal(cellAt(tower.faces, new Vector3(0, -5, 0)), null, 'off the tower');
});

test('a gesture keeps the kind it started as', () => {
  // Down on a window, then along the floor: a wave, even if it leaves the tower.
  assert.equal(gestureOf(true, [[0, 0], [30, 2]]), 'wave');
  assert.equal(gestureOf(true, [[0, 0], [30, 2], [200, 4]]), 'wave');
  // Up or down first: a scan, wherever it started.
  assert.equal(gestureOf(true, [[0, 0], [2, 30]]), 'scan');
  assert.equal(gestureOf(false, [[0, 0], [30, 2]]), 'scan');
  // Under the slop: a tap.
  assert.equal(gestureOf(true, [[0, 0], [3, 2]]), 'tap');
});
