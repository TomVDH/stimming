import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld } from '../../../emmerich/src/sim/world.js';
import { route, roadRoute, nearestNode, walkable } from '../../../emmerich/src/sim/nav.js';
import { insideObb } from '../../../emmerich/src/sim/layout.js';

const w = buildWorld('havoc-1');
const { nav, layout: L } = w;

function front(b) {
  // The door faces the yaw direction.
  return { x: b.x + Math.sin(b.yaw) * (b.d / 2 + 3), z: b.z + Math.cos(b.yaw) * (b.d / 2 + 3) };
}

test('a route between two house doors stays walkable', () => {
  const houses = L.buildings.filter((b) => b.kind === 'house');
  const a = front(houses[0]), b = front(houses[houses.length - 1]);
  const path = route(nav, a.x, a.z, b.x, b.z);
  assert.ok(path && path.length >= 4, 'route found');
  for (let i = 0; i + 3 < path.length; i += 2) {
    const x0 = path[i], z0 = path[i + 1], x1 = path[i + 2], z1 = path[i + 3];
    const len = Math.hypot(x1 - x0, z1 - z0);
    for (let s = 0; s <= len; s += 1) {
      const x = x0 + (x1 - x0) * s / len, z = z0 + (z1 - z0) * s / len;
      assert.ok(walkable(nav, x, z), `blocked at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('a route into the sea returns null', () => {
  const h = L.points.square;
  assert.equal(route(nav, h.x, h.z, 0, 740), null);
});

test('the road graph links the church and the harbor', () => {
  const church = L.buildings.find((b) => b.kind === 'church');
  const a = nearestNode(nav, church.x, church.z), b = nearestNode(nav, L.harbor.x, L.harbor.z);
  const ids = roadRoute(nav, a, b);
  assert.ok(ids && ids.length >= 2 && ids[0] === a && ids[ids.length - 1] === b);
});

test('door-to-door routes never enter a building or a blocked cell (5 cm samples)', () => {
  const houses = L.buildings.filter((b) => b.kind === 'house');
  let checked = 0;
  for (let i = 0; i < houses.length; i += 3) {
    for (let j = i + 7; j < houses.length; j += 9) {
      const a = front(houses[i]), b = front(houses[j]);
      const path = route(nav, a.x, a.z, b.x, b.z);
      if (!path) continue;
      checked++;
      for (let k = 0; k + 3 < path.length; k += 2) {
        const x0 = path[k], z0 = path[k + 1], x1 = path[k + 2], z1 = path[k + 3];
        const len = Math.hypot(x1 - x0, z1 - z0);
        for (let s = 0; s <= len; s += 0.05) {
          const x = x0 + (x1 - x0) * s / len, z = z0 + (z1 - z0) * s / len;
          assert.ok(walkable(nav, x, z), `blocked cell at ${x.toFixed(2)}, ${z.toFixed(2)}`);
          for (const o of L.buildings) assert.ok(!insideObb(o, x, z), `inside ${o.kind} at ${x.toFixed(2)}, ${z.toFixed(2)}`);
        }
      }
    }
  }
  assert.ok(checked >= 10, `only ${checked} routes`);
});
