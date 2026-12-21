import test from 'node:test';
import assert from 'node:assert/strict';
import { makeVanTower, bendAt, bendSpan } from '../shared/megacity/vancouver.js';
import { bayShape } from '../sonder/van-bay-shape.js';

const shape = bayShape(), t = makeVanTower(o => o, 'bay', 11, { shape });

test('bay tower: slab light meets across strips and normals follow the curve', () => {
  const { position: p, normal: n, aRoom: r } = t.group.getObjectByName('slabs').geometry.attributes;
  let prev = -1, joins = 0, curved = 0;
  for (let i = 0; i < p.count; i += 4) {
    if (r.getX(i) < 0 || n.getY(i) !== 0) continue;
    const span = Math.abs(r.getX(i) - r.getX(i + 1));
    assert.ok(span < 2, 'a strip crosses unrelated rooms');
    if (Math.abs(n.getX(i) - n.getX(i + 1)) > 0.001) curved++;
    if (prev >= 0 && p.getX(i) === p.getX(prev) && p.getY(i) === p.getY(prev) && p.getZ(i) === p.getZ(prev)) {
      const jump = Math.abs(r.getX(i) - r.getX(prev));
      // The last column meets the first at the back.
      assert.ok(jump === 0 || jump > 40, `light jumped ${jump} columns`);
      joins++;
    }
    prev = i + 1;
  }
  assert.ok(joins > 1000 && curved > 100);
});

test('bay tower: the walls close round each plan', () => {
  for (const st of shape.stacks) st.faces.forEach((f, i) => {
    const g = st.faces[(i + 1) % st.faces.length];
    const end = (w, u) => { const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][w.turn], t = [[1, 0], [0, -1], [-1, 0], [0, 1]][w.turn], o = bendAt(w, u); return [w.a[0] + t[0] * u + n[0] * o, w.a[1] + t[1] * u + n[1] * o]; };
    const p = end(f, bendSpan(f)[1]), q = end(g, bendSpan(g)[0]);
    assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02, `gap after wall ${i}: ${p} to ${q}`);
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
