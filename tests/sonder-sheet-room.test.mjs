import test from 'node:test';
import assert from 'node:assert/strict';
import { sheetRoom, sofas } from '../sonder/sheet-room.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { itemBoxes, REC } from '../shared/megacity/near/layout.js';
import { SETS } from '../shared/megacity/near/sets.js';
import { apartment, surfacePlan } from '../sonder/gpu/spike-surface.js';

test('the sofa comparison gives the shader and mesh the same furniture', () => {
  assert.deepEqual(sofas.map(it => it.row), [75, 75, 106, 106, 107, 107]);
  const addresses = new Set();
  for (const item of sofas) {
    const book = makeRoomBook(64);
    const { slot, home } = sheetRoom(book, item);
    const { width, depth } = home.room;
    const face = { width, pitch: width, origin: { x: 0, z: 0 }, rotY: 0, floors: 1, cols: [0], col0: 0 };
    const [record] = surfacePlan({ homes: [home], faces: [face] }, book, slot);
    assert.equal(record.front.face, face);
    assert.equal(record.glass.length, 1);
    assert.equal(book.get(slot, 0, 0).level, 1);
    addresses.add(`${item.row}/${slot.x0}/${slot.y0}`);
    const offset = (slot.y0 * book.size + slot.x0) * 4;
    const [left, right, plan, owner] = book.plan.image.data.slice(offset, offset + 4);
    assert.deepEqual([left, right, plan, owner % 1024], [0, width, 32 + depth + 0.12, slot.x0]);
    const at = Math.floor(owner / 1024) * REC * 4;
    const data = book.layouts.image.data;
    const [x, span, z, code] = data.slice(at + 24, at + 28);
    assert.equal(code, item.row + 400);
    assert.equal(data[at + 31], -1);
    const boxes = itemBoxes({ x, span, z, row: code % 200, y: 0, turn: true, mir: false }, depth);
    const { geometry, contacts } = apartment(home, face);
    assert.equal(contacts.length, SETS[item.row].length);
    contacts.forEach((box, i) => {
      assert.equal(box[6], SETS[item.row][i][6]);
      assert.ok(boxes[i].every((v, k) => Math.abs(v - box[k]) < 1e-6));
    });
    geometry.dispose();
  }
  assert.equal(addresses.size, sofas.length);
});
