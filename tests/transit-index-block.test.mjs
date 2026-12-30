import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry } from 'three';
import { indexBlock } from '../transit/src/indexBlock.ts';

// Two triangles per panel. Neighbouring panels share positions but differ in finish.
function panels(count) {
  const g = new BufferGeometry();
  for (const [key, w] of [['position', 3], ['normal', 3], ['color', 3], ['aTone', 1]]) {
    g.setAttribute(key, new BufferAttribute(new Float32Array(count * 6 * w), w));
  }
  const { position, normal, color, aTone } = g.attributes;
  const corners = [0, 1, 2, 2, 1, 3];
  for (let i = 0; i < count * 6; i++) {
    const panel = Math.floor(i / 6), corner = corners[i % 6];
    position.setXYZ(i, panel + (corner & 1), corner >> 1, 0);
    normal.setXYZ(i, 0, 0, panel % 4 === 1 ? -1 : 1);
    color.setXYZ(i, 0.3, panel % 4 === 2 ? 0.400001 : 0.4, 0.5);
    aTone.setX(i, panel % 4 === 3 ? 3 : 0);
  }
  return g;
}

for (const count of [64, 16384]) {
  test(`block: ${count} panels retain every corner and hard edge`, () => {
    const geometry = panels(count), before = { ...geometry.attributes };
    indexBlock([{ geometry }]);
    assert.equal(geometry.index.array.constructor, count === 64 ? Uint16Array : Uint32Array);
    assert.equal(geometry.attributes.position.count, count * 4);
    const restored = geometry.toNonIndexed();
    for (const [key, attr] of Object.entries(before)) assert.deepEqual(restored.attributes[key].array, attr.array);
    const index = geometry.index;
    indexBlock([{ geometry }]);
    assert.equal(geometry.index, index);
  });
}

test('block: leave meshes with unique corners or extra attributes alone', () => {
  const unique = panels(64), extra = panels(64);
  for (let i = 0; i < unique.attributes.position.count; i++) unique.attributes.position.setX(i, i);
  extra.setAttribute('uv', new BufferAttribute(new Float32Array(64 * 12), 2));
  indexBlock([{ geometry: unique }, { geometry: extra }]);
  assert.equal(unique.index, null);
  assert.equal(extra.index, null);
});
