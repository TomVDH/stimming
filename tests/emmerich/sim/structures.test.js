import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStructure, createStructures, KINDS_A } from '../../../emmerich/src/sim/structures.js';
import { buildWorld, hashWorld } from '../../../emmerich/src/sim/world.js';

const SIZES = { house: [9, 8], shop: [10, 8], church: [12, 24], pub: [11, 9], stall: [3.4, 2.2] };

// Corners of a part's footprint after its own Y rotation.
function partCorners(p) {
  const [sx, , sz] = p.size, c = Math.cos(p.rotY), s = Math.sin(p.rotY);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const lx = (u * sx) / 2, lz = (v * sz) / 2;
    return [p.pos[0] + lx * c + lz * s, p.pos[2] - lx * s + lz * c];
  });
}

for (const kind of KINDS_A) {
  test(`${kind} plan has every tier, positive mass and stays in its footprint`, () => {
    for (const seed of [1, 2, 3, 77]) {
      const [w, d] = SIZES[kind];
      const plan = planStructure(kind, seed, w, d);
      for (const tier of [1, 2, 3]) assert.ok(plan.parts.some((p) => p.tier === tier), `${kind} seed ${seed} tier ${tier}`);
      for (const p of plan.parts) {
        assert.ok(p.mass > 0, `${kind} ${p.name} mass`);
        for (const [x, z] of partCorners(p)) {
          assert.ok(Math.abs(x) <= w / 2 + 0.5 + 1e-9 && Math.abs(z) <= d / 2 + 0.5 + 1e-9, `${kind} ${p.name} leaves the footprint at ${x.toFixed(2)}, ${z.toFixed(2)}`);
        }
      }
      assert.deepEqual(planStructure(kind, seed, w, d), plan);
    }
  });
}

test('structures cover every building and stall with home poses', () => {
  const w = buildWorld('havoc-1');
  const s = w.structures;
  assert.equal(s.count, w.layout.buildings.length + w.layout.market.stalls.length + w.layout.harbor.piers.length + w.layout.harbor.boats.length);
  assert.ok(s.parts.count > s.count * 5);
  for (let i = 0; i < s.parts.count; i++) {
    const q = s.parts.home.subarray(i * 7 + 3, i * 7 + 7);
    assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-5, `part ${i} quaternion`);
    assert.equal(s.parts.attached[i], 1);
  }
  for (let i = 0; i < s.count; i++) assert.equal(s.hp[i], 100);
  assert.ok(Number.isInteger(hashWorld(w).parts.structures));
});

test('every building with a door part has a world door just outside its front', async () => {
  const { walkable, route } = await import('../../../emmerich/src/sim/nav.js');
  const { insideObb } = await import('../../../emmerich/src/sim/layout.js');
  const w = buildWorld('havoc-1');
  const S = w.structures;
  let checked = 0;
  S.list.forEach((s, i) => {
    if (!S.plans[i].parts.some((p) => p.name === 'door')) return;
    const doors = S.doors[i];
    assert.ok(doors.length >= 1, `${s.kind} ${i} has no door`);
    // Bodies can sit inset in their plot, so "outside" means in front of the door part.
    const doorPart = S.plans[i].parts.find((p) => p.name === 'door');
    assert.ok(S.plans[i].doors[0].z > doorPart.pos[2] + 0.5, `${s.kind} ${i} door behind its door part`);
    for (const d of doors) {
      const b = { x: s.x, z: s.z, w: s.w, d: s.d, yaw: s.yaw };
      assert.ok(insideObb(b, d.x, d.z, 2), `${s.kind} ${i} door ${d.x.toFixed(1)},${d.z.toFixed(1)} too far out`);
      if (s.kind !== 'stall') assert.ok(walkable(w.nav, d.x, d.z), `${s.kind} ${i} door cell blocked`);
    }
    checked++;
  });
  assert.ok(checked >= 60, `${checked} buildings with doors`);
  // Doors connect: a route from one house door to another exists.
  const houses = S.list.map((s, i) => [s, i]).filter(([s]) => s.kind === 'house');
  const [a, b] = [S.doors[houses[0][1]][0], S.doors[houses[houses.length - 1][1]][0]];
  assert.ok(route(w.nav, a.x, a.z, b.x, b.z), 'no route between two house doors');
});
