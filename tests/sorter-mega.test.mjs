// The megastructure's belts: no jump, no overlap, and every belt keeps clear of the building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PERIOD, spot } from '../sorter/src/hub/flow.ts';
import { KINDS, ZONES, deckRoute, giantRoute, read } from '../sorter/src/hub/goods.ts';
import { STANDS, STRIP, FOOT, FIELD, KIND_IDS, SMALL_IDS, TAKEN, UNIT, UNITS } from '../sorter/src/hub/plan.ts';
import { ALL, BRIDGES, COIL, CORE, DECK, DECKS, GROUPS, MEGA, PYLON, giants, lengthOf, lineAt } from '../sorter/src/hub/mega.ts';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

test('the clock wraps on a whole number of laps of each giant belt', () => {
  for (const n of ALL) assert.ok(Number.isInteger(n.share) && Math.abs(lengthOf(n) * n.share - PERIOD) < 1e-9);
});

test('a giant box moves at the speed of its belt', () => {
  for (const n of ALL) {
    const long = lengthOf(n);
    for (const t of [0, 0.31 * long, 0.77 * long]) assert.ok(Math.abs(far(lineAt(n, t, spot()), lineAt(n, t + 0.01, spot())) - 0.01) < 1e-5);
  }
});

test('no two giant boxes on a belt touch', () => {
  const wide = Math.max(...KINDS.map(k => Math.hypot(k.w, k.d)));
  for (const n of ALL) assert.ok(n.gap > wide * n.scale * 0.92, `scale ${n.scale} at ${n.gap} m`);
  // The arm and lamp under a belt take 0.19 of its scale.
  const high = Math.max(...KINDS.map(k => k.h));
  for (const n of [...GROUPS.coils, ...GROUPS.cores]) {
    const strands = n.coil.r === CORE.r ? CORE.strands : 1;
    assert.ok(Math.abs(n.coil.y1 - n.coil.y0) / Math.abs(n.coil.turns) / strands > n.scale * (high + 0.19));
  }
});

test('the giant belts stay inside the building', () => {
  for (const n of ALL) for (let i = 0; i <= 40; i++) {
    const p = lineAt(n, lengthOf(n) * i / 40.001, spot());
    assert.ok(Math.abs(p.x) < MEGA.x && p.y > 0.9 && p.y < MEGA.roof && p.z <= MEGA.near + 1e-6 && p.z >= MEGA.far - 1e-6);
  }
});

test('a bridge clears the coils, the pylons, the cores and the other bridges', () => {
  for (const { z, deck, y } of BRIDGES) {
    const block = Math.floor(deck / DECK.block);
    for (const { coil } of GROUPS.coils) {
      if (y > Math.max(coil.y0, coil.y1) + 3 || y < Math.min(coil.y0, coil.y1) - 3) continue;
      assert.ok(Math.abs(coil.z - z) > COIL.r + 7, `bridge ${z} meets the coil at ${coil.z}`);
    }
    if (block) for (let q = PYLON.first; q > MEGA.far; q -= PYLON.step) assert.ok(Math.abs(q - z) > 8, `bridge ${z} meets the pylon at ${q}`);
    for (const q of CORE.z) assert.ok(Math.abs(q - z) > 76);
    for (const b of BRIDGES) if (b.z !== z && b.deck === deck) assert.ok(Math.abs(b.z - z) > 14);
  }
});

test('a bridge reaches the deck on both sides', () => {
  for (const { deck, share } of BRIDGES) assert.ok(PERIOD / share / 2 > DECKS[deck].edge && PERIOD / share / 2 < DECKS[deck].edge + DECK.deep);
});

test('a sorted deck holds one zone only', () => {
  const list = giants();
  assert.ok(list.length > 12000 && list.length < 18000, `${list.length} boxes`);
  for (const g of list) if (ALL[g.line].zone >= 0) assert.equal(g.zone, ALL[g.line].zone);
  for (const g of list.slice(0, 400)) assert.equal(read(giantRoute(g.zone, g.line).code)[0], ZONES[g.zone].letter);
  assert.equal(read(deckRoute(-1, 0).code).slice(0, 3), 'L01');
  assert.equal(read(deckRoute(1, 11).code).slice(0, 3), 'R12');
});

// Half the room of a machine along x and z, as it stands.
const reach = s => {
  const side = Math.abs(Math.sin(s.ry)) > 0.5;
  return [(side ? FOOT.z : FOOT.x) / 2 * s.scale, (side ? FOOT.x : FOOT.z) / 2 * s.scale];
};

test('every kind of machine stands in the hall, and most of them many times', () => {
  for (const id of KIND_IDS) assert.ok(STANDS.filter(s => s.kind === id).length > 100, id);
  for (const id of SMALL_IDS) assert.ok(UNITS.filter(u => u.kind === id).length > 50, id);
});

test('the works leave no bay of the strip empty', () => {
  const strip = STANDS.filter(s => s.x === STRIP.x).map(s => s.z).sort((a, b) => b - a);
  for (let i = 1; i < strip.length; i++) assert.ok(strip[i - 1] - strip[i] <= 16.5);
  assert.ok(strip.at(-1) < -330);
});

test('no two machines stand in one place', () => {
  const floor = STANDS.filter(s => s.y === 0);
  floor.forEach((a, i) => floor.slice(i + 1).forEach(b => {
    const [ax, az] = reach(a), [bx, bz] = reach(b);
    const apart = Math.abs(a.x - b.x) - ax - bx > -0.6 || Math.abs(a.z - b.z) - az - bz > -0.6;
    assert.ok(apart, `${a.kind} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)} meets ${b.kind} at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
  }));
  for (const s of floor) if (s.z < FIELD.from) for (const z of CORE.z) assert.ok(Math.hypot(s.x - CORE.x, s.z - z) > 26);
});

test('a small unit keeps off the aisles, the cages, the belts and the next unit', () => {
  UNITS.forEach((u, i) => {
    for (const [x0, x1, z0, z1] of TAKEN) assert.ok(u.x + UNIT.half <= x0 + 1e-6 || u.x - UNIT.half >= x1 - 1e-6 || u.z + UNIT.half <= z0 + 1e-6 || u.z - UNIT.half >= z1 - 1e-6);
    for (const v of UNITS.slice(i + 1)) assert.ok(Math.max(Math.abs(u.x - v.x), Math.abs(u.z - v.z)) > UNIT.step - 1e-6);
  });
});
