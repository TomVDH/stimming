// Run: node tools/sonder-furniture.mjs [tower seed] [--rows]
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { Color } from 'three';
import { bendAt, makeVanTower } from '../shared/megacity/vancouver.js';
import { itemBoxes, MAX_BOXES } from '../shared/megacity/near/layout.js';
import { LAMP_FROM, LAMPS } from '../shared/megacity/near/lamps.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { SETS, SHOP_LIST, SHOP_ROW, SILL_ROW } from '../shared/megacity/near/sets.js';
import { PLACES, SHOPS } from '../shared/megacity/near/shop.js';
import { SILL_ALTS, SILL_SETS } from '../shared/megacity/near/sill.js';
import { KINDS, TURNED } from '../shared/megacity/near/turned.js';
import { dressTower } from '../sonder/field.js';
import { makeLife } from '../sonder/life.js';
import { bayShape } from '../sonder/van-bay-shape.js';
import { apartment, profilePlans, surfacePlan } from '../sonder/gpu/spike-surface.js';
import { BULB, LAMP, PROP } from '../sonder/gpu/spike-shading.js';
import { GROUPS } from '../sonder/sheet-items.js';

// A row can contain several families. Count each source part once.
function family(m) {
  if (m >= 100) return 'sphere';
  if (m >= 50 && m < 90) return m % 1 > 0.45 ? 'fixed profile' : 'seeded profile';
  if (m === 2 || (m >= 40 && m <= 44)) return 'plant';
  if (m === 37 || m === 38) return 'mirror';
  if ([90, 91, 95].includes(m)) return 'soft box';
  return 'box';
}

const hasContact = type => type === 'box' || type === 'soft box' || type === 'mirror';
const isProfile = type => type === 'seeded profile' || type === 'fixed profile';

// Only indexed vertices reach the draw. Box indices point into contacts.
function inspect(home, face, glass, label) {
  const { geometry, contacts } = apartment(home, face, false, glass);
  const { position, normal, aPiece, aSize } = geometry.attributes;
  const bounds = contacts.map(() => [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]);
  const profiles = new Set(), lamp = new Set();
  let generic = false, bulb = false;
  try {
    const seen = new Uint8Array(position.count);
    for (const i of geometry.index.array) {
      if (seen[i]) continue;
      seen[i] = 1;
      const m = aPiece.getW(i), k = aSize.getW(i);
      if (!Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)
        + normal.getX(i) + normal.getY(i) + normal.getZ(i) + m + k)) assert.fail(`${label}: bad vertex ${i}`);
      if (m === PROP) {
        if (aSize.getX(i)) profiles.add(aSize.getX(i));
        else generic = true;
      } else if (m === LAMP) lamp.add(aSize.getX(i));
      else if (m === BULB) bulb = true;
      else if (m >= 0 && k >= 0) {
        if (!contacts[k] || m !== Math.fround(contacts[k][6])) assert.fail(`${label}: wrong material at contact ${k}`);
        const b = bounds[k];
        for (let axis = 0; axis < 3; axis++) {
          const v = position.getComponent(i, axis), j = axis * 2;
          b[j] = Math.min(b[j], v);
          b[j + 1] = Math.max(b[j + 1], v);
        }
      }
    }
    bounds.forEach((b, k) => {
      assert.ok(b.every((v, j) => Math.abs(v - contacts[k][j]) < 1e-5), `${label}: bounds at contact ${k}`);
    });
    return { contacts, profiles, generic, lamp, bulb };
  } finally {
    geometry.dispose();
  }
}

const room = { col: 0, f: 0, width: 10, depth: 10, pitch: 2, gL: [0, 0], gR: [0, 0], fit: { ways: [] } };
const face = { width: room.width };
function isolated(items, fix = 9) {
  const layout = { items, sill: [], door: [0, 0, 0, 0], lamp: [fix, 5, 2, -5] };
  return inspect({ room, layout }, face, [], items.length ? `set ${items[0].row}` : `fixture ${fix}`);
}

/** Feed every row directly to the close mesh, including rows the tower never selects. */
export async function checkLibrary() {
  const names = new Map();
  for (const { items } of GROUPS) for (const it of items) {
    if (it.row != null && it.kind == null) names.set(it.row, it.name);
    if (it.sill && it.kind === 0) names.set(SILL_ROW + Number(it.id.split(' ')[1]), it.name);
  }
  SHOP_LIST.forEach((entry, i) => {
    for (let j = 0; j < (entry & 7); j++) {
      names.set((entry >> 3) + j, `${SHOPS[Math.floor(i / PLACES)]}, place ${i % PLACES + 1}, option ${j + 1}`);
    }
  });
  const items = SETS.map((_, row) => ({ row, x: 5, y: 0, z: -5, span: 5, mir: false, turn: false }));
  const rows = SETS.map((set, row) => {
    const parts = set.map(b => family(b[6]));
    const group = row >= SHOP_ROW ? 'street' : row >= SILL_ROW && row < SILL_ROW + SILL_SETS.length ? 'sill' : 'room';
    return { row, group, name: names.get(row), parts };
  });
  // Force every choice. Only the browser can reproduce the GPU seed.
  for (let kind = 0; kind < KINDS; kind++) {
    const [plan] = await profilePlans([{ room, layout: { items, sill: [] } }], { x0: 0, y0: 0 },
      async requests => new Uint8Array(requests.length / 8).fill(kind));
    for (const { row, parts } of rows) {
      if (kind && !parts.includes('seeded profile')) continue;
      const item = plan.items[row], actual = isolated([item]);
      const boxes = itemBoxes(item, room.depth), expected = [], paints = new Set();
      const label = `set ${row}, kind ${kind}`;
      parts.forEach((type, i) => {
        const m = SETS[row][i][6];
        if (isProfile(type)) {
          const fixed = type === 'fixed profile';
          assert.equal(item.kinds[i], fixed ? undefined : kind, `${label}: choice ${i}`);
          const variant = fixed ? Math.round(m % 1 * 10) - 5 : kind;
          for (const p of TURNED[Math.floor(m) - 50].kinds[variant]) paints.add(Math.fround(p.paint));
        } else if (hasContact(type)) expected.push([...boxes[i], m]);
      });
      assert.deepEqual(actual.contacts, expected, `${label}: contact boxes`);
      assert.deepEqual(actual.profiles, paints, `${label}: profile paints`);
      if (parts.includes('plant') || parts.includes('sphere')) assert.ok(actual.generic, `${label}: missing props`);
    }
  }
  for (let fix = 0; fix < LAMP_FROM + LAMPS.length; fix++) {
    const { lamp, bulb } = isolated([], fix);
    const fixture = LAMPS[fix - LAMP_FROM];
    if (fixture) assert.deepEqual(lamp, new Set(fixture.parts.map(p => Math.fround(p.paint))), fixture.name);
    else assert.ok(bulb, `fixture ${fix}: no bulb`);
  }
  return rows;
}

/** Count exposure to each path in the same layout as spike-tower.js. */
export function checkTower(visit) {
  let seed = visit;
  const book = makeRoomBook(512), keep = o => o;
  const life = makeLife(book, () => (seed = seed * 16807 % 2147483647) / 2147483647, { reduced: () => true });
  const tower = makeVanTower(keep, 'bay', visit + 4, { shape: bayShape({ floors: 65 }) });
  const slot = dressTower(tower, { uRoomT: { value: 3 }, uSheen: { value: new Color() } }, keep, book, life);
  const records = surfacePlan(tower, book, slot);
  const counts = new Map();
  let extraContacts = 0, clipped = 0, outside = 0;
  for (const { home, front, glass, row } of records) {
    const { layout, room } = home;
    const { contacts } = inspect(home, front.face, glass, `room ${row}`);
    const base = apartment(home, front.face, true, glass);
    base.geometry.dispose();
    // Only the distant mesh fills the GPU contact table.
    assert.ok(base.contacts.length <= MAX_BOXES);
    assert.deepEqual(contacts.slice(0, base.contacts.length), base.contacts, `room ${row}: contact order`);
    extraContacts += contacts.length - base.contacts.length;
    function count(path) {
      if (!counts.has(path)) counts.set(path, { rooms: new Set(), parts: 0 });
      const c = counts.get(path);
      c.rooms.add(row);
      c.parts++;
    }
    const expected = [];
    for (const it of layout.items) {
      itemBoxes(it, room.depth).forEach((box, i) => {
        const [a, b, , , back] = box, x = (a + b) / 2;
        if (x > 0 && x < room.width && back > bendAt(front.face, Math.max(0, a))) { outside++; return; }
        const m = SETS[it.row][i][6], type = family(m);
        count(type);
        if (hasContact(type)) expected.push([...box, m]);
        if (it.mir && m >= 31 && m <= 34) count('mirrored kitchen');
        if (it.mir && m >= 90 && m <= 95) count('mirrored furniture');
      });
    }
    assert.deepEqual(base.contacts, expected, `room ${row}: layout contacts`);
    layout.sill.forEach((code, i) => {
      const thing = code & 15;
      if (!thing) return;
      const x = (i + (code & 16 ? 0.71 : 0.29)) * room.pitch;
      if (bendAt(front.face, x) < -0.2) { clipped++; return; }
      count('sill arrangement');
      for (const b of SETS[SILL_ROW + (thing - 1) * SILL_ALTS]) count(`sill: ${family(b[6])}`);
    });
    count(layout.lamp[0] < LAMP_FROM ? 'simple fixture' : 'profile fixture');
  }
  return { rooms: records.length, extraContacts, clipped, outside, counts: Object.fromEntries(
    [...counts].map(([key, c]) => [key, { rooms: c.rooms.size, parts: c.parts }])) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), visit = Number(args.find(a => a !== '--rows') ?? 7);
  assert.ok(Number.isInteger(visit) && visit > 0 && visit < 1000000, 'Use a tower seed from 1 to 999999.');
  const rows = await checkLibrary();
  const totals = {};
  for (const { group, parts } of rows) {
    const bucket = totals[group] ??= { sets: 0, parts: 0 };
    bucket.sets++;
    bucket.parts += parts.length;
    for (const key of parts) bucket[key] = (bucket[key] ?? 0) + 1;
  }
  console.log(`Isolated inputs: ${rows.length} sets, ${LAMPS.length} profile fixtures, ${LAMP_FROM} simple fixtures.`);
  console.table(totals);
  const kinds = new Set();
  for (const { row, group, name, parts } of rows) {
    const labels = parts.map((type, i) => {
      if (!isProfile(type)) return type;
      const prop = TURNED[Math.floor(SETS[row][i][6]) - 50];
      if (group !== 'street' && type === 'seeded profile') kinds.add(prop.name);
      return `${type}: ${prop.name}`;
    });
    if (args.includes('--rows')) console.log(`${row}\t${name}\t${[...new Set(labels)].join(', ')}`);
  }
  console.log(`${kinds.size} profile families use seeded variants in room and sill definitions.`);
  const tower = checkTower(visit);
  console.log(`Tower ${visit}: ${tower.rooms} rooms. First variants only. Layout counts overlap. Street sets excluded.`);
  console.table(tower.counts);
  console.log(`${tower.outside} parts beyond glass; ${tower.clipped} recessed sills skipped; ${tower.extraContacts} close-only contact boxes.`);
}
