import test from 'node:test';
import assert from 'node:assert/strict';
import { vanLayout, vanPlans, VAN_TOWERS } from '../shared/megacity/vancouver.js';
import { layRoom } from '../shared/megacity/near/layout.js';
import { fits, households } from '../sonder/lives.js';
import { STORIES } from '../sonder/lives-text.js';

const towerOf = (kind, seed) => {
  const L = vanLayout(kind, seed), plans = vanPlans(L, seed);
  return { slot: { cols: L.cols, floors: L.floors }, faces: L.faces, plans, homes: plans.homes.map(room => ({ room, layout: layRoom(room, 1, seed) })) };
};
const told = h => [h.names, h.people, h.lit, h.dark];

test('a home keeps its people and its story', () => {
  for (const kind of Object.keys(VAN_TOWERS)) {
    const a = households(towerOf(kind, 11)), t = towerOf(kind, 11);
    // The order of the rooms does not matter.
    t.homes.reverse();
    const b = households(t);
    assert.equal(a.size, b.size);
    for (const [id, h] of a) assert.deepEqual(told(h), told(b.get(id)));
  }
});

test('every window of a flat leads to one home, from each side', () => {
  for (const kind of Object.keys(VAN_TOWERS)) {
    const t = towerOf(kind, 23), homes = households(t);
    let sides = 0;
    for (const h of homes.values()) {
      assert.ok(h.windows.length, `${kind} ${h.id} has no window`);
      for (const w of h.windows) assert.equal(t.plans[(h.f * t.slot.cols + w.col) * 4 + 3] % 1024, w.room);
      if (new Set(h.windows.map(w => w.face)).size > 1) sides++;
    }
    assert.ok(sides, `${kind} has no corner home`);
  }
});

test('a flat has one household, and its story fits the main room', () => {
  for (const kind of Object.keys(VAN_TOWERS)) {
    const t = towerOf(kind, 37), homes = households(t), by = new Map(), flats = new Map();
    for (const h of homes.values()) for (const w of h.windows) by.set(h.f * 1024 + w.room, h);
    let shared = 0;
    for (const { room, layout } of t.homes) {
      const h = by.get(room.f * 1024 + room.col);
      assert.ok(room.suite, `${kind}: a room has no flat`);
      if (!h) { assert.ok(room.use > 5 || room.use < 1, `${kind}: nobody lives in a room of use ${room.use}`); continue; }
      if (h.col === room.col) assert.ok(fits(STORIES[h.story], room.use, layout.who[0]));
      const floor = flats.get(room.f) ?? flats.set(room.f, new Map()).get(room.f);
      if (floor.has(room.suite)) { assert.equal(floor.get(room.suite), h); shared++; }
      floor.set(room.suite, h);
    }
    assert.ok(shared, `${kind} has no flat with two rooms`);
    // Two flats of a floor never share their people.
    for (const floor of flats.values()) assert.equal(new Set(floor.values()).size, floor.size);
  }
});

test('each story has a line for light, for dark, and for each person', () => {
  for (const s of STORIES) {
    assert.ok(s.lit && s.dark && s.lit !== s.dark);
    assert.deepEqual(Object.keys(s.more), [...s.home]);
    for (const line of [s.lit, s.dark, ...Object.values(s.more)]) assert.doesNotMatch(line, /[—!]/);
    for (const line of Object.values(s.more)) for (const m of line.match(/\{.*?\}/g) ?? []) assert.ok(s.home.includes(m[1]) && m.length === 3, line);
  }
});
