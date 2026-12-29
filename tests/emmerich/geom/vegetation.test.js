import { test } from 'node:test';
import assert from 'node:assert/strict';
import { treeGeometry, TREE_KINDS } from '../../../emmerich/src/geom/vegetation.js';
import { bladeCell, cropAt } from '../../../emmerich/src/geom/crops.js';

for (const kind of TREE_KINDS) {
  test(`${kind} geometry is valid and small`, () => {
    const g = treeGeometry(kind, 1);
    const n = g.pos.length / 3;
    for (const v of g.pos) assert.ok(Number.isFinite(v));
    for (let i = 0; i < n; i++) assert.ok(Math.abs(Math.hypot(g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2]) - 1) < 1e-3);
    for (const i of g.idx) assert.ok(i < n);
    assert.equal(g.col.length, n * 3);
    assert.ok(g.idx.length / 3 <= 900, `${kind}: ${g.idx.length / 3} triangles`);
    assert.deepEqual(treeGeometry(kind, 1).pos, g.pos);
  });
}

test('a blade keeps its world cell when the focus moves', () => {
  const W = 512;
  for (const [fx, fz] of [[0, 0], [37.4, -12.9]]) {
    for (const i of [0, 1, 1000, 262143]) {
      const a = bladeCell(i, fx, fz, W);
      // The same world cell maps back to some index under another focus.
      const b = bladeCell(a.index(20, 30), 20, 30, W);
      if (b.inWindow) assert.deepEqual([b.cx, b.cz], [a.cx, a.cz]);
    }
  }
});

test('cropAt gives no blade on roads and water', () => {
  assert.equal(cropAt(0, 0.5, 0.05).height, 0);
  assert.equal(cropAt(1, -0.3, 0).height, 0);
  assert.ok(cropAt(1, 3, 0).height > 0.5);
  assert.equal(cropAt(5, 3, 0).height, 0);
});

test('tree faces wind outward (most faces agree with their normals)', () => {
  for (const kind of TREE_KINDS) {
    const g = treeGeometry(kind, 1);
    let agree = 0, total = 0;
    for (let i = 0; i < g.idx.length; i += 3) {
      const P = (k) => [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]];
      const [a, b, c] = [P(g.idx[i]), P(g.idx[i + 1]), P(g.idx[i + 2])];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = g.nrm.slice(g.idx[i] * 3, g.idx[i] * 3 + 3);
      total++;
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) agree++;
    }
    assert.ok(agree / total > 0.95, kind + ': ' + agree + '/' + total);
  }
});
