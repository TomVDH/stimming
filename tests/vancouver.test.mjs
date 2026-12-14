import test from 'node:test';
import assert from 'node:assert/strict';
import { VAN_TOWERS, makeVanTower, vanTowerFar, FLOOR_H } from '../shared/megacity/vancouver.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';

const keep = o => o;
const noNaN = geo => {
  const a = geo.attributes.position.array;
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
};

for (const kind of Object.keys(VAN_TOWERS)) {
  test(`${kind}: builds clean, faces fit, height adds up`, () => {
    const t = makeVanTower(keep, kind, 7);
    t.group.traverse(o => { if (o.geometry) assert.ok(noNaN(o.geometry), `NaN in ${o.name}`); });
    const tower = t.faces.filter(f => !f.podium);
    // Four faces a stack, and two more for each notched corner.
    const spec0 = VAN_TOWERS[kind], stacks = (spec0.pair ? 2 : 1) + (spec0.upper ? 1 : 0);
    const notched = spec0.notch ? (spec0.notches ?? []).reduce((a, b) => a + b, 0) * (spec0.pair ? 2 : 1) : 0;
    assert.equal(tower.length, stacks * 4 + notched * 2);
    // A notch face is one glass door; a wall bay sits only on a wide face.
    for (const f of tower) if (f.nook) assert.deepEqual(f.cols.map(c => c.kind), ['glass']);
    for (const f of t.faces) {
      const last = f.cols[f.cols.length - 1];
      assert.ok(f.cols[0].at - f.cols[0].w / 2 > 0.13, 'first column clears the frame');
      assert.ok(last.at + last.w / 2 < f.width - 0.13, 'last column clears the frame');
      assert.ok(f.col0 + f.cols.length <= t.cols, 'face lies inside the slot');
    }
    const spec = VAN_TOWERS[kind];
    const floors = spec.floors + (spec.pair ? 3 : 0) + (spec.upper ?? 0);
    assert.ok(Math.abs(t.height - (t.podiumH + floors * FLOOR_H)) < 0.5, `height ${t.height}`);
    assert.ok(t.balconies.length > 0, 'it has balconies');
    // Every tower fits the room book.
    const book = makeRoomBook(512);
    const slot = book.alloc(t.cols, t.floors);
    assert.ok(slot.cols === t.cols);
  });

  test(`${kind}: far model is lean and carries cells`, () => {
    const far = vanTowerFar(keep, kind, 7);
    const tris = far.geometry.index ? far.geometry.index.count / 3 : far.geometry.attributes.position.count / 3;
    assert.ok(tris < 2000, `${tris} triangles`);
    assert.ok(far.geometry.attributes.aCell, 'aCell attribute');
    assert.ok(noNaN(far.geometry));
    assert.equal(far.cols, makeVanTower(keep, kind, 7).cols);
  });
}
