import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStructure, KINDS_B } from '../../../emmerich/src/sim/structures.js';
import { buildPlanGeometry } from '../../../emmerich/src/geom/structure.js';
import { buildWorld } from '../../../emmerich/src/sim/world.js';

const SIZES = { barn: [14, 20], windmill: [8, 8], lighthouse: [7, 7], pier: [4, 70], boat: [3, 7] };

function partCorners(p) {
  const [sx, , sz] = p.size, c = Math.cos(p.rotY), s = Math.sin(p.rotY);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.pos[0] + (u * sx / 2) * c + (v * sz / 2) * s, p.pos[2] - (u * sx / 2) * s + (v * sz / 2) * c]);
}

for (const kind of KINDS_B) {
  test(`${kind} plan has every tier, positive mass and stays in its footprint`, () => {
    for (const seed of [1, 5, 9]) {
      const [w, d] = SIZES[kind];
      const plan = planStructure(kind, seed, w, d);
      for (const tier of [1, 2, 3]) assert.ok(plan.parts.some((p) => p.tier === tier), `${kind} tier ${tier}`);
      for (const p of plan.parts) {
        assert.ok(p.mass > 0);
        if (p.name === 'sails') continue;
        for (const [x, z] of partCorners(p)) assert.ok(Math.abs(x) <= w / 2 + 0.5 + 1e-9 && Math.abs(z) <= d / 2 + 0.5 + 1e-9, `${kind} ${p.name} leaves the footprint`);
      }
      const g = buildPlanGeometry(plan);
      for (const v of g.pos) assert.ok(Number.isFinite(v));
    }
  });
}

test('the windmill has sails; boats float and stay light', () => {
  assert.ok(planStructure('windmill', 1, 8, 8).parts.some((p) => p.name === 'sails' && p.spin));
  const boat = planStructure('boat', 1, 3, 7);
  assert.ok(boat.floats);
  assert.ok(buildPlanGeometry(boat).idx.length / 3 <= 800);
});

test('structures include the pier and every boat', () => {
  const w = buildWorld('havoc-1');
  const kinds = w.structures.list.map((s) => s.kind);
  assert.equal(kinds.filter((k) => k === 'boat').length, w.layout.harbor.boats.length);
  assert.equal(kinds.filter((k) => k === 'pier').length, w.layout.harbor.piers.length);
});
