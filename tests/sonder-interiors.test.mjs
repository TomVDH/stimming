import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, DoubleSide, Mesh, Raycaster, Vector3 } from 'three';
import { makeVanTower, VAN_TOWERS, vanLayout, vanPlans } from '../shared/megacity/vancouver.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { bayShape } from '../sonder/van-bay-shape.js';
import { dressTower, kindsAt, NEAR } from '../sonder/field.js';
import { makeLife } from '../sonder/life.js';
import { interiors } from '../sonder/gpu/spike-interiors.js';
import { roomLight } from '../sonder/gpu/spike-light.js';
import { apartment, surfacePlan } from '../sonder/gpu/spike-surface.js';
import { cityMaterial } from '../sonder/gpu/spike-city.js';
import { HALL, LAMP, PROP, hitKey } from '../sonder/gpu/spike-shading.js';
import { MAX_BOXES } from '../shared/megacity/near/layout.js';
import { TURNED } from '../shared/megacity/near/turned.js';
import { SETS, SILL_ROW } from '../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../shared/megacity/near/sill.js';

test('the trial retains the original shops on mixed apartment facades', () => {
  const uses = ['living', 'bedroom', 'street', 'office'];
  const mesh = { userData: { uses }, material: ['a', 'b', 'c', 'd'] };
  assert.deepEqual(cityMaterial(mesh, 'mesh'), ['mesh', 'mesh', 'c', 'd']);
  assert.deepEqual(mesh.material, ['a', 'b', 'c', 'd']);
  mesh.userData.uses = uses.slice(0, 2);
  assert.equal(cityMaterial(mesh, 'mesh'), 'mesh');
});

test('each visit maps all four towers to distinct rooms, including side and wing owners', () => {
  for (let visit = 0; visit < 5; visit++) {
    const book = makeRoomBook(1024);
    // Leave space for the far field, as in the full city.
    book.alloc(384, 30);
    const ids = new Set();
    for (const [i, { seed }] of NEAR.entries()) {
      const kind = kindsAt(visit)[i], spec = VAN_TOWERS[kind], own = spec.floors + (spec.upper ?? 0);
      const key = i ? seed + visit * 7 : seed;
      const tower = i === 0 ? vanLayout('bay', key, 0, bayShape())
        : vanLayout(kind, key, (i === 1 ? 27 : Math.min(own, 19)) - own);
      const slot = book.alloc(tower.cols, tower.floors);
      tower.plans = vanPlans(tower, key);
      book.setPlan(slot, tower.plans);
      tower.homes = book.furnish(slot, tower.plans);
      for (const { id, face, front, glass, frame, home: { room } } of surfacePlan(tower, book, slot)) {
        assert.ok(id > 0 && id <= 2048 && !ids.has(id));
        ids.add(id);
        assert.ok(front && face && frame.every(Number.isFinite));
        if (i) assert.ok(glass.some(([x, z, dx]) => Math.abs(z) < 1e-4 && dx > 0 && x + dx > 0 && x < room.width));
        for (const [, , , , a, b, pitch, start] of glass) {
          const col = start + Math.floor((a + b) / (2 * pitch));
          const at = ((slot.y0 + room.f) * book.size + col) * 4;
          assert.equal(Math.floor(book.plan.image.data[at + 3] / 1024), id);
        }
      }
    }
  }
});

test('the 70-floor plan gives each window the right room across corners and penthouse resets', () => {
  const keep = o => o, book = makeRoomBook(512);
  const tower = makeVanTower(keep, 'bay', 11, { shape: bayShape({ floors: 65 }) });
  const slot = dressTower(tower, { uRoomT: { value: 0 }, uSheen: { value: new Color() } }, keep, book, makeLife(book, () => 0.63));
  const records = surfacePlan(tower, book, slot);
  assert.equal(records.length, 923);
  const floors = new Set(), windows = new Map();
  for (const { home: { room }, face, front, glass } of records) {
    assert.ok(front && glass.length);
    floors.add(face.origin.y + room.f * face.floorH);
    for (const [x, z, du, dv, a, b, pitch, start] of glass) {
      const col = start + Math.floor((a + b) / (2 * pitch));
      assert.equal(book.planOwner(col, room.f), room.col);
      assert.ok(Number.isFinite(x + z) && Math.hypot(du, dv) > 0);
      windows.set(`${room.f}:${col}`, room);
    }
  }
  assert.equal(floors.size, 70);
  assert.equal(windows.get('35:26'), windows.get('35:29'));
  const corner = records.find(r => r.home.room === windows.get('35:26'));
  const { geometry } = apartment(corner.home, corner.front.face, false, corner.glass);
  const mesh = new Mesh(geometry);
  mesh.material.side = DoubleSide;
  const [hit] = new Raycaster(new Vector3(-1.2, 1.7, -2), new Vector3(1, 0, 0)).intersectObject(mesh);
  assert.ok(hit.distance > 0.2, 'the corner pane opens into the wing');
  const shared = apartment(corner.home, corner.front.face, false, corner.glass, undefined, true);
  // Both windows use the same record. Neither writes a hit in the furniture pass.
  assert.ok(corner.glass.some(g => g[8] !== 0) && corner.glass.some(g => g[8] === 0));
  const piece = shared.geometry.attributes.aPiece;
  for (let i = 0; i < piece.count; i++) assert.ok(piece.getW(i) >= 0 || piece.getW(i) === PROP);
  for (const { row, home: { room } } of records) {
    const at = ((slot.y0 + room.f) * book.size + slot.x0 + room.col) * 4;
    assert.equal(Math.floor(book.plan.image.data[at + 3] / 1024), row + 1);
  }
});

test('seed 7: the pendant occludes the doorway from one angle and clears it from another', () => {
  const keep = o => o, book = makeRoomBook(512);
  const tower = makeVanTower(keep, 'bay', 11, { shape: bayShape({ floors: 65 }) });
  let seed = 7;
  const life = makeLife(book, () => (seed = seed * 16807 % 2147483647) / 2147483647, { reduced: () => true });
  dressTower(tower, { uRoomT: { value: 0 }, uSheen: { value: new Color() } }, keep, book, life);
  const home = tower.homes.find(({ room: r }) => r.f === 35 && r.fit.frame[0] === 0 && r.width > 8);
  const face = tower.faces.find(f => f.col0 === home.room.col);
  const { geometry, contacts } = apartment(home, face);
  const mesh = new Mesh(geometry);
  mesh.material.side = DoubleSide;
  const hit = (from, to) => {
    const [h] = new Raycaster(from, to.clone().sub(from).normalize()).intersectObject(mesh);
    return { code: geometry.attributes.aPiece.getW(h.face.a), skip: geometry.attributes.aSize.getW(h.face.a), z: h.point.z };
  };
  const target = new Vector3(1.5, 1.92, -home.room.depth);
  const near = hit(new Vector3(1.82, 2.12, 0), target);
  const far = hit(new Vector3(3, 2.12, 0), target);
  assert.equal(near.code, LAMP);
  assert.equal(far.code, HALL);
  assert.ok(near.z - far.z > 3);
  const cabinet = hit(new Vector3(7, 1.8, 0), new Vector3(7, 1.8, -5));
  assert.equal(cabinet.code, 33);
  assert.equal(contacts[cabinet.skip][6], cabinet.code);
  const shared = apartment(home, face, false, [], undefined, true);
  mesh.geometry = shared.geometry;
  const through = new Raycaster(new Vector3(1.5, 1.92, 0), new Vector3(0, 0, -1)).intersectObject(mesh);
  assert.equal(through.length, 0, 'the glass shader owns the doorway and pendant');
});

test('all furniture hit keys fit the exact integer range of a half float', () => {
  const paints = new Set(TURNED.flatMap(t => t.kinds.flat().map(part => part.paint)));
  const keys = new Set();
  for (const paint of [0, ...paints]) for (let i = 0; i <= MAX_BOXES; i++) {
    const key = hitKey(paint ? PROP : 31, Math.fround(paint), i);
    assert.ok(Number.isInteger(key) && key > 0 && key <= 2048);
    assert.equal(key % (MAX_BOXES + 1), i);
    assert.ok(!keys.has(key));
    keys.add(key);
  }
  for (const m of SETS.flat().map(b => b[6]).filter(m => m >= 100)) {
    assert.ok(!keys.has(hitKey(m - 100, 0, -1)));
  }
});

test('both detail levels keep the same door, contact indices, profile turns and window choices', () => {
  const room = { width: 8, depth: 5, pitch: 2, gL: [0, 0], gR: [0, 0], sills: 2 };
  const layout = { items: [], door: [2, 2.85, 2], sill: [32, 14 | 32, 11 | 16, 0] };
  const row = SETS.findIndex(set => set.some(b => b[6] === 50));
  assert.ok(row >= 0);
  const it = { row, x: 4, y: 0, z: -2, span: 1, angles: SETS[row].map(() => Math.PI / 2) };
  const build = coarse => apartment({ room, layout }, { width: 8 }, coarse, [], { items: [it] }, true);
  const full = build(false), base = build(true);
  assert.deepEqual(full.contacts, base.contacts);
  assert.deepEqual(full.turns, base.turns);
  assert.equal(full.traceFrom, base.traceFrom);
  assert.equal(full.sillFrom, base.sillFrom);
  assert.deepEqual(full.shelves, base.shelves);
  assert.equal(full.contacts[0][6], 96);
  const { aPiece, aSize } = full.geometry.attributes;
  const profile = Array.from({ length: aPiece.count }, (_, i) => i)
    .find(i => aPiece.getW(i) === PROP && full.contacts[aSize.getW(i)][6] === 50);
  assert.ok(Math.abs(aPiece.getX(profile)) < 1e-6 && aPiece.getY(profile) === 1);
  for (let alt = 0; alt < SILL_ALTS; alt++) {
    assert.equal(full.shelves[alt], undefined, 'a star alone needs no object');
    for (const wi of [1, 2]) {
      const [offset, objects, total] = full.shelves[wi * SILL_ALTS + alt];
      const start = full.sillFrom + offset;
      const set = SETS[SILL_ROW + ((layout.sill[wi] & 15) - 1) * SILL_ALTS + alt];
      assert.deepEqual(full.contacts.slice(start, start + objects).map(b => b[6]), set.map(b => b[6]));
      assert.equal(total - objects, wi === 1 ? 0 : 5);
    }
  }
});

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
