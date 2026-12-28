import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStructure } from '../../../emmerich/src/sim/structures.js';
import { buildPlanGeometry } from '../../../emmerich/src/geom/structure.js';
import { chamferBox, wedge, cylinder, cone, lathe } from '../../../emmerich/src/geom/prims.js';

function checkMesh(g, label) {
  const vcount = g.pos.length / 3;
  for (const arr of [g.pos, g.nrm]) for (const v of arr) assert.ok(Number.isFinite(v), `${label}: NaN`);
  for (let i = 0; i < vcount; i++) {
    const l = Math.hypot(g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2]);
    assert.ok(Math.abs(l - 1) < 1e-3, `${label}: normal ${i} length ${l}`);
  }
  for (const i of g.idx) assert.ok(i < vcount, `${label}: index ${i} out of range`);
  assert.equal(g.idx.length % 3, 0);
}

test('primitives are valid meshes', () => {
  checkMesh(chamferBox(2, 3, 4, 0.2), 'chamferBox');
  checkMesh(wedge(3, 2, 5), 'wedge');
  checkMesh(cylinder(0.5, 3, 12), 'cylinder');
  checkMesh(cone(2, 5, 12), 'cone');
  checkMesh(lathe([[0.3, 0], [0.25, 2], [0, 2.4]], 10), 'lathe');
});

const LIMITS = { house: 1500, shop: 1500, pub: 1500, church: 4000, stall: 400 };
const SIZES = { house: [9, 8], shop: [10, 8], church: [12, 24], pub: [11, 9], stall: [3.4, 2.2] };

for (const [kind, max] of Object.entries(LIMITS)) {
  test(`${kind} geometry is valid and under ${max} triangles`, () => {
    for (const seed of [1, 2, 3]) {
      const g = buildPlanGeometry(planStructure(kind, seed, ...SIZES[kind]));
      checkMesh(g, `${kind} ${seed}`);
      assert.ok(g.idx.length / 3 <= max, `${kind}: ${g.idx.length / 3} triangles`);
      const n = g.pos.length / 3;
      assert.equal(g.col.length, n * 3);
      assert.equal(g.ao.length, n);
      assert.equal(g.part.length, n);
      for (const a of g.ao) assert.ok(a > 0 && a <= 1);
    }
  });
}
