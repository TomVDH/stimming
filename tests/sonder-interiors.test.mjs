import test from 'node:test';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { makeVanTower } from '../shared/megacity/vancouver.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { bayShape } from '../sonder/van-bay-shape.js';
import { dressTower } from '../sonder/field.js';
import { makeLife } from '../sonder/life.js';
import { interiors } from '../sonder/gpu/spike-interiors.js';
import { roomLight } from '../sonder/gpu/spike-light.js';

test('only an open door to a lit room warms the floor', () => {
  const room = { width: 6, depth: 4, gL: [0, 0], gR: [0, 0] };
  const layout = { lamp: [1, 3, 2, -2] };
  const door = { side: 'b', from: 2.5, to: 3.5, next: {} };
  function floor(open, lit, x = 3) {
    const shade = roomLight(room, layout, new Color(0), 0xffffff, 0xffffff, [], [{ ...door, open, lit }]);
    return shade({ x, y: 0, z: -3.5 }, 0xffffff, 1, 0, 1, 0, true);
  }
  const spill = floor(true, true);
  assert.ok(spill.r > spill.b && spill.r > floor(true, true, 1).r);
  assert.ok(spill.r > floor(false, true).r);
  assert.deepEqual(floor(true, false), floor(false, true));
});

test('climbing keeps all floors, releases old detail and restores the same room light', () => {
  const keep = o => o, book = makeRoomBook(512);
  const tower = makeVanTower(keep, 'bay', 11, { shape: bayShape({ floors: 20 }) });
  const U = { uRoomT: { value: 0 }, uSheen: { value: new Color() } };
  const slot = dressTower(tower, U, keep, book, makeLife(book, () => 0.63));
  const maps = { floor: null, rug: null, tile: null, plaster: null, basket: null, timber: null, cushion: null };
  const model = interiors(tower, book, slot, 7, keep, maps);
  const blocks = model.group.children, base = new Set(blocks);
  const detailed = () => blocks.filter(block => !base.has(block));
  const levels = () => blocks.map(block => Math.round(block.userData.bounds.min.y)).sort((a, b) => a - b);
  const initial = levels();
  const low = initial[1] + 1, high = initial.at(-2) + 1;
  model.focus(low);
  assert.equal(detailed().length, 3);
  const meshes = detailed().flatMap(block => block.children);
  const colours = meshes[0].geometry.attributes.color.array.slice();
  const freed = new Set();
  for (const mesh of meshes) mesh.geometry.addEventListener('dispose', () => freed.add(mesh.geometry));
  model.focus(high);
  assert.deepEqual(levels(), initial);
  assert.equal(freed.size, meshes.length);
  assert.equal(detailed().length, 3);
  model.focus(low);
  assert.deepEqual(levels(), initial);
  assert.deepEqual(detailed()[0].children[0].geometry.attributes.color.array, colours);
  model.dispose();
});
