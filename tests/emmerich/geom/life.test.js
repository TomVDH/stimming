import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cowGeometry, COW_RIG } from '../../../emmerich/src/geom/life.js';

const span = (g, axis) => {
  let lo = Infinity, hi = -Infinity;
  for (let i = axis; i < g.pos.length; i += 3) { lo = Math.min(lo, g.pos[i]); hi = Math.max(hi, g.pos[i]); }
  return [lo, hi];
};

test('every cow part has a colour per vertex and valid triangles', () => {
  for (const [name, g] of Object.entries(cowGeometry())) {
    assert.equal(g.col.length, g.pos.length, name);
    assert.equal(g.nrm.length, g.pos.length, name);
    assert.ok(g.idx.length > 0 && g.idx.every((i) => i < g.pos.length / 3), name);
  }
});

test('the hooves reach the ground and the legs meet the body', () => {
  const { body, leg } = cowGeometry();
  const [lo, hi] = span(leg, 1), [belly] = span(body, 1);
  for (const [, y] of COW_RIG.legs) {
    assert.ok(Math.abs(y + lo) < 0.02, `hoof at ${y + lo}`);
    assert.ok(y + hi > belly, 'a gap shows under the belly');
  }
});

test('the herd stays cheap to draw', () => {
  const g = cowGeometry(), tris = (k) => g[k].idx.length / 3;
  assert.ok(tris('body') + tris('head') + tris('tail') + 4 * tris('leg') < 1500);
});
