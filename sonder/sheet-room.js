// @ts-check
import { ORDER } from './sheet-order.js';
import { packRoom, REC } from '../shared/megacity/near/layout.js';

// These sets stand against a wall and face the window.
export const sofas = ORDER.map(o => o.item).filter(it => [75, 106, 107].includes(it.row ?? -1));

/**
 * One window owns one layout. Both renderers read that layout.
 * @param {ReturnType<typeof import('../shared/megacity/near/rooms.js').makeRoomBook>} book
 * @param {import('./sheet-items.js').Item} item
 */
export function sheetRoom(book, item) {
  if (!sofas.includes(item) || item.row === undefined) throw new Error('Choose a sofa on the contact sheet.');
  const width = 5, depth = 3 - 0.12, cx = width / 2;
  // The tower derives cloth from the window address.
  book.alloc(item.seed ?? 12, 1);
  const slot = book.alloc(1, 1);
  const room = {
    width, depth, pitch: width, col: 0, f: 0, use: 1,
    gL: [0, 0], gR: [0, 0], fit: { ways: [], frame: [0, 0, 0] },
  };
  const layout = {
    items: [{ row: item.row, x: cx, y: 0, z: -depth + 0.02, span: width - 0.24, turn: true, mir: false }],
    door: [0, 0, 0, 0], tv: [0, 0, 0, 0], lamp: [9, cx, 2.75, -depth / 2],
    art: [-1, cx], who: [-1, 0, 0, 1], sill: [], cat: 0, counter: cx - 0.12, disco: false, rare: '', claims: [],
  };
  // Record zero stays bare. The owner packs record one above bit nine.
  const shell = book.setPlan(slot, new Float32Array([0, width, 32 * room.use + depth + 0.12, 1024]));
  packRoom(layout, /** @type {Float32Array} */ (book.layouts.image.data), REC * 4);
  book.layouts.needsUpdate = true;
  book.set(slot, 0, 0, { kind: 2, level: 1 });
  book.flush();
  return { slot, shell, home: { room, layout } };
}
