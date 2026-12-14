import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRoomBook, KIND, tvLevel } from '../shared/megacity/near/rooms.js';

test('alloc packs three 4-face towers without overlap', () => {
  const book = makeRoomBook(256);
  const slots = [0, 1, 2].map(() => book.alloc(40, 35));
  for (const s of slots) {
    assert.ok(s.x0 + s.cols <= 256 && s.y0 + s.floors <= 256);
  }
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const a = slots[i], b = slots[j];
    const apart = a.x0 + a.cols <= b.x0 || b.x0 + b.cols <= a.x0 || a.y0 + a.floors <= b.y0 || b.y0 + b.floors <= a.y0;
    assert.ok(apart, `slots ${i} and ${j} overlap`);
  }
});

test('alloc throws when the book is full', () => {
  const book = makeRoomBook(64);
  book.alloc(60, 60);
  assert.throws(() => book.alloc(10, 10));
});

test('set then get round-trips each field and marks dirty', () => {
  const book = makeRoomBook(128);
  const s = book.alloc(10, 10);
  assert.equal(book.dirty, false);
  book.set(s, 3, 4, { kind: KIND.tv, blind: 0.5, curtain: 0.25, level: 1 });
  assert.equal(book.dirty, true);
  const r = book.get(s, 3, 4);
  assert.equal(r.kind, KIND.tv);
  assert.ok(Math.abs(r.blind - 0.5) < 0.01);
  assert.ok(Math.abs(r.curtain - 0.25) < 0.01);
  assert.ok(Math.abs(r.level - 1) < 0.01);
  // A partial set keeps the other fields.
  book.set(s, 3, 4, { level: 0 });
  assert.equal(book.get(s, 3, 4).kind, KIND.tv);
  book.flush();
  assert.equal(book.dirty, false);
});

test('a TV room flickers gently: no jumps, few cuts, a narrow band', () => {
  for (const seed of [0.13, 4.7, 19.2]) {
    let prev = tvLevel(10, seed), lo = prev, hi = prev, maxStep = 0;
    for (let i = 1; i <= 100; i++) {
      const v = tvLevel(10 + i / 100, seed);
      maxStep = Math.max(maxStep, Math.abs(v - prev));
      lo = Math.min(lo, v); hi = Math.max(hi, v);
      prev = v;
    }
    assert.ok(lo >= 0.7 && hi <= 1.0, `band ${lo}..${hi}`);
    assert.ok(maxStep <= 0.03, `step ${maxStep}`);
  }
});

test('the book tracks its changed rows', () => {
  const book = makeRoomBook(64);
  const s = book.alloc(8, 8);
  book.set(s, 2, 1, { level: 1 });
  book.set(s, 5, 1, { level: 1 });
  assert.deepEqual(book.rows, [s.y0 + 2, s.y0 + 5]);
  book.flush();
  assert.equal(book.rows[1] < book.rows[0], true);
});
