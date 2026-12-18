import test from 'node:test';
import assert from 'node:assert/strict';
import { makeVanTower } from '../shared/megacity/vancouver.js';
import { bayShape } from '../sonder/van-bay-shape.js';

const shape = bayShape(), t = makeVanTower(o => o, 'bay', 11, { shape });

test('bay tower: the walls close round each plan', () => {
  for (const st of shape.stacks) st.faces.forEach((f, i) => {
    const g = st.faces[(i + 1) % st.faces.length], T = [[1, 0], [0, -1], [-1, 0], [0, 1]][f.turn];
    assert.ok(Math.hypot(f.a[0] + T[0] * f.width - g.a[0], f.a[1] + T[1] * f.width - g.a[1]) < 0.01, `gap after wall ${i}`);
  });
});

test('bay tower: every living room and bedroom has a window', () => {
  for (const st of shape.stacks) st.rooms.forEach((r, j) => {
    if (!['LIV', 'BED'].includes(r.name) || r.cont) return;
    assert.ok(st.faces.some(f => f.room === j && f.cols[0].kind !== 'wall'), `${r.suite.name} ${r.name}`);
  });
});

test('bay tower: each balcony has a door, and the slab clears its wall', () => {
  for (const st of shape.stacks) {
    assert.equal(st.doors.length, st.balconies.length);
    for (const d of st.doors) assert.ok(st.faces[d.face].cols[d.col].door);
    assert.ok(st.ring.every(r => r.p.every(Number.isFinite) && r.q.every(Number.isFinite)));
  }
  t.group.traverse(o => { if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
});
