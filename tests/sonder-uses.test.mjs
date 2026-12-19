import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, MeshStandardMaterial } from 'three';
import { makeRoomBook, ROOM_FS } from '../shared/megacity/near/rooms.js';
import { OFFICE_ROW, SETS, SHOP_LIST } from '../shared/megacity/near/sets.js';
import { layRoom } from '../shared/megacity/near/layout.js';
import { HOME_WARES, shaderFor, UNSEEN, useAt } from '../shared/megacity/near/uses.js';
import { makeVanTower, vanLayout, vanPlans, VAN_TOWERS } from '../shared/megacity/vancouver.js';
import { bayShape } from '../sonder/van-bay-shape.js';
import { dressTower } from '../sonder/field.js';
import { makeLife } from '../sonder/life.js';

// The painter that draws a material, as `rmRoom` picks it.
const painter = m => m > 98.975 && m < 99.97 ? ['rmShopKit', `rmShop${Math.floor((m - 99) * 20 + 0.01)}`] : m > 98.55 && m < 98.975 ? ['rmBedKit'] : m > 97.95 && m < 98.55 ? ['rmOfficeKit']
  : m > 95.5 && m < 96.5 ? ['rmDoor'] : m > 89.95 && m < 95.5 ? ['rmFurnPaint'] : m > 49.5 && m < 89.95 ? ['rmTurned'] : m > 44.5 && m < 49.5 ? ['rmGadget'] : m > 39.5 && m < 44.5 ? ['rmPlants']
  : m > 36.5 && m < 39.5 ? ['rmMirror'] : m > 34.5 && m < 36.5 ? ['rmDrawers'] : m > 30.5 && m < 34.5 ? ['rmKitchen'] : [];

test('no program loses a painter that its sets need', () => {
  const street = new Set(SHOP_LIST.flatMap(c => Array.from({ length: c % 8 }, (_, i) => Math.floor(c / 8) + i))), office = new Set([72, 73, 74, ...[0, 1, 2, 3].map(i => OFFICE_ROW + i)]);
  const rows = { street: [...street], office: [...office], home: SETS.map((_, i) => i).filter(i => !street.has(i) && !office.has(i)) };
  for (const use of Object.keys(rows)) for (const r of rows[use]) for (const b of SETS[r]) for (const p of painter(b[6])) assert.ok(!UNSEEN[use].includes(p), `${use}, set ${r}: ${p}`);
  for (const r of rows.home) for (const b of SETS[r]) if (b[6] > 98.975 && b[6] < 99.05) assert.ok(HOME_WARES.includes(Math.floor((b[6] - 99) * 500 + 0.5)), `set ${r}`);
});

test('living rooms and bedrooms only take sets that their program draws', () => {
  for (const kind of [...Object.keys(VAN_TOWERS), 'bay']) for (let seed = 1; seed <= 12; seed++) {
    vanPlans(vanLayout(kind, seed, 0, kind === 'bay' ? bayShape() : undefined), seed).homes.forEach((room, i) => {
      const use = useAt(1 + 32 * room.use);
      for (const it of layRoom(room, 1, seed * 7 + i).items) for (const b of SETS[it.row]) for (const p of painter(b[6])) assert.ok(!UNSEEN[use].includes(p), `${use}, set ${it.row}: ${p}`);
    });
  }
});

test('each program keeps the window and drops the tests of its use', () => {
  for (const use of /** @type {const} */ (['living', 'bedroom', 'home', 'street', 'office'])) {
    const s = shaderFor(ROOM_FS, use);
    assert.ok(s.length < ROOM_FS.length && s.includes('vec4 rmWindow('), use);
    if (use === 'office') assert.ok(!/rmUse [<>] \d\.5/.test(s), use);
  }
  assert.deepEqual([-1, 4, 4 + 32, 4 + 32 * 5 + 256, 13 + 32 * 6, 12 + 32 * 7].map(useAt), ['street', 'street', 'living', 'bedroom', 'street', 'office']);
});

test('every window draws with the program of its use', () => {
  const U = { uRoomT: { value: 0 }, uSheen: { value: new Color() } }, keep = o => o;
  for (const [kind, extra, shape] of [...Object.keys(VAN_TOWERS).map(k => [k, 14, null]), ['bay', 0, bayShape()]]) {
    const book = makeRoomBook(), life = makeLife(book, Math.random), t = makeVanTower(keep, kind, 3, { extra, shape }), before = t.faces.map(f => f.width);
    dressTower(t, U, keep, book, life);
    t.faces.forEach((f, i) => {
      const g = f.mesh.geometry, n = f.cols.length, mats = [f.full].flat(), ix = g.index.array, pos = g.attributes.position, seen = new Map();
      assert.equal(f.mesh.material, f.full);
      assert.ok(mats.every(m => m instanceof MeshStandardMaterial));
      const uses = mats.map(m => m.customProgramCacheKey().replace(/rooms-near-\d+/, ''));
      // A bent face with two uses keeps the whole shader.
      assert.ok(f.bend || uses.every(Boolean), `${kind} face ${i} has a program`);
      const parts = mats.length > 1 ? g.groups : [{ start: 0, count: ix.length, materialIndex: 0 }];
      if (mats.length > 1) {
        for (const p of parts) for (let k = p.start; k < p.start + p.count; k += 6) {
          const xs = [0, 1, 2, 3, 4, 5].map(j => pos.getX(ix[k + j])), ys = [0, 1, 2, 3, 4, 5].map(j => pos.getY(ix[k + j]));
          const c = Math.floor((Math.min(...xs) + Math.max(...xs)) / 2 / f.pitch), y = Math.floor((Math.min(...ys) + Math.max(...ys)) / 2 / f.floorH);
          seen.set(y * n + c, uses[p.materialIndex]);
          // The glass faces out.
          const a = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]);
          assert.ok(a > 0);
        }
        assert.equal(seen.size, n * f.floors);
        assert.ok(Math.abs(Math.max(...Array.from({ length: pos.count }, (_, k) => pos.getX(k))) - before[i]) < 1e-4);
      }
      if (f.bend && !uses[0]) return;
      for (let y = 0; y < f.floors; y++) for (let c = 0; c < n; c++) assert.equal(mats.length > 1 ? seen.get(y * n + c) : uses[0], useAt(t.plans[(y * t.cols + f.col0 + c) * 4 + 2]), `${kind} face ${i}, floor ${y}, column ${c}`);
    });
  }
});
