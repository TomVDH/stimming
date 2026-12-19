import test from 'node:test';
import assert from 'node:assert/strict';
import { vanLayout, vanPlans, VAN_TOWERS } from '../shared/megacity/vancouver.js';
import { layRoom, packRoom, itemBoxes, meets, MAX_ITEMS, MAX_BOXES, MAX_BALLS, REC } from '../shared/megacity/near/layout.js';
import { MAIN, SETS } from '../shared/megacity/near/sets.js';

// Every room of every tower kind, under each kind of light.
const SEEDS = Number(process.env.SEEDS ?? 8), RAYS = [];
for (const kind of Object.keys(VAN_TOWERS)) for (let seed = 1; seed <= SEEDS; seed++) {
  const P = vanPlans(vanLayout(kind, seed), seed);
  for (const room of P.homes) RAYS.push({ room, seed, light: 1 + (room.f * 7 + room.col) % 3, at: `${kind} seed ${seed} floor ${room.f} column ${room.col}` });
}
const all = RAYS.map(r => ({ ...r, lay: layRoom(r.room, r.light, r.seed) }));

test('no two things in a room share space', () => {
  for (const { lay, at } of all) for (let i = 0; i < lay.claims.length; i++) for (let j = i + 1; j < lay.claims.length; j++) {
    const a = lay.claims[i], b = lay.claims[j];
    // A lamp stands on its desk; a sitter sits in the chair.
    if (a.on === b.name || b.on === a.name) continue;
    for (const p of a.boxes) for (const q of b.boxes) assert.ok(!meets(p, q, 0.025), `${at}: ${a.name} in ${b.name}`);
  }
});

test('nothing leaves the room, and every set is whole', () => {
  for (const { room, lay, at } of all) {
    let boxes = lay.claims.some(c => c.name === 'door leaf') ? 1 : 0, balls = lay.disco ? 1 : 0;
    for (const it of lay.items) {
      for (const b of itemBoxes(it, room.depth)) {
        const [x0, x1, z0, z1] = room.wing ?? [0, 0, 0, 0], main = b[0] > 0.09 && b[1] < room.width - 0.09 && b[4] > -room.depth - 0.03 && b[5] < 0;
        assert.ok(b[3] < 2.75 && (main || b[0] > x0 + 0.09 && b[1] < x1 - 0.09 && b[4] > z0 + 0.09 && b[5] < z1 - 0.09), `${at}: set ${it.row}`);
      }
      for (const b of SETS[it.row]) if (b[6] >= 100) balls++; else boxes++;
    }
    assert.ok(lay.items.length <= MAX_ITEMS && boxes <= MAX_BOXES && balls <= MAX_BALLS, `${at}: ${boxes} boxes, ${balls} balls`);
  }
});

test('a doorway stays open, and so does the mouth of a wing', () => {
  for (const { room, lay, at } of all) {
    const ways = [];
    if (lay.door[2]) ways.push([lay.door[0], lay.door[1], 0, 2, -room.depth, -room.depth + 0.65]);
    if (room.wing && room.wing[1] < 0.1) ways.push([0.12, 0.8, 0, 2, room.wing[2], room.wing[3]]);
    if (room.wing && room.wing[0] > room.width - 0.1) ways.push([room.width - 0.8, room.width - 0.12, 0, 2, room.wing[2], room.wing[3]]);
    for (const c of lay.claims) if (!['door leaf', 'kitchen', 'pendant', 'art', 'disco ball'].includes(c.name) && !c.on) for (const b of c.boxes) for (const w of ways) assert.ok(!meets(b, w, 0.03), `${at}: ${c.name} in the way`);
  }
});

test('tall pieces and screens stand against a wall, not glass', () => {
  for (const { room, lay, at } of all) for (const it of lay.items) {
    if (it.turn || ![...MAIN.sofa, ...MAIN.tv, ...MAIN.bed, ...MAIN.desk, 91].includes(it.row)) continue;
    const g = it.x < 0.2 ? room.gL : it.x > room.width - 0.2 ? room.gR : null;
    if (!g || g[1] <= g[0]) continue;
    const b = itemBoxes(it, room.depth);
    for (const q of b) assert.ok(Math.min(-q[4], g[1]) - Math.max(-q[5], g[0]) < 0.06, `${at}: set ${it.row} on glass`);
  }
});

test('rooms are furnished, and most homes keep what they are for', () => {
  const share = (use, rows, pick = () => true) => { const of = all.filter(r => r.room.use === use && pick(r)); return of.filter(r => r.lay.rare || r.lay.items.some(i => rows.includes(i.row))).length / Math.max(1, of.length); };
  const got = { bed: share(2, MAIN.bed), seat: share(1, [...MAIN.sofa, ...MAIN.armchair, ...MAIN.dining, ...MAIN.desk]), kitchen: share(1, [79, 80, 100, 101], r => r.room.open), tv: share(1, MAIN.tv, r => r.light === 3), desk: share(5, MAIN.desk) };
  const bare = all.filter(r => !r.lay.items.length).length / all.length, home = all.filter(r => r.lay.who[0] >= 0).length / all.length;
  if (process.env.SHOW) {
    const n = {}; for (const r of all) for (const c of r.lay.claims) n[c.name] = (n[c.name] ?? 0) + 1;
    const gone = r => `${r.at} use ${r.room.use} ${r.room.width.toFixed(1)}x${r.room.depth.toFixed(1)} gL ${r.room.gL} gR ${r.room.gR} b ${r.room.behind} w ${r.room.wing?.map(v => v.toFixed(1))}`;
    console.log(all.length, got, { bare, home }, n, all.filter(r => r.room.use === 2 && !r.lay.items.some(i => i.row === 83)).slice(0, 6).map(gone), all.filter(r => r.room.use === 1 && !r.lay.rare && !r.lay.items.some(i => [75, 84, 86, 87, 88].includes(i.row))).slice(0, 6).map(gone));
  }
  assert.ok(got.bed > 0.9 && got.seat > 0.9 && got.kitchen > 0.9 && got.tv > 0.6 && got.desk > 0.8 && bare < 0.03 && home > 0.3, JSON.stringify({ ...got, bare, home }));
});

test('the same room always gets the same layout, and it survives the texture', () => {
  for (const { room, seed, light, lay } of all.slice(0, 400)) {
    assert.deepEqual(layRoom(room, light, seed), lay);
    const d = new Float32Array(REC * 4);
    packRoom(lay, d, 0);
    lay.items.forEach((it, i) => {
      const c = d[(6 + i) * 4 + 3];
      assert.deepEqual([c % 200, Math.floor(c / 200) % 2 === 1, Math.floor(c / 400) % 2 === 1, Math.floor(c / 800)], [it.row, it.mir, it.turn, Math.round(it.y * 100)]);
    });
    lay.sill.forEach((v, i) => assert.equal(Math.floor(d[20 + (i >> 2)] / 64 ** (i % 4)) % 64, v));
  }
});

test('few bedrooms hold the same pieces, and no bedroom is bare', () => {
  const beds = all.filter(r => r.room.use === 2), seen = new Map();
  for (const { lay, at } of beds) {
    const tower = at.split(' floor')[0], key = tower + lay.items.map(i => i.row).sort((a, b) => a - b).join();
    seen.set(key, (seen.get(key) ?? 0) + 1);
    assert.ok(lay.items.length > 1, at);
  }
  const twins = [...seen.values()].reduce((a, n) => a + (n > 1 ? n : 0), 0);
  assert.ok(twins < beds.length * 0.05, `${twins} of ${beds.length} bedrooms match another in their tower`);
});

test('a rug lies inside its room, and its number says where', () => {
  for (const { room, lay, at } of all) {
    const d = new Float32Array(REC * 4);
    packRoom(lay, d, 0);
    const code = d[REC * 4 - 1] - 1;
    if (!lay.rug) { assert.equal(code, -1); continue; }
    const [x, z, w, h] = [code % 128, -(Math.floor(code / 128) % 128), Math.floor(code / 16384) % 16 + 5, Math.floor(code / 262144) + 5].map(v => v / 10);
    for (const [a, b] of [[x, lay.rug[0]], [z, lay.rug[1]], [w, lay.rug[2]], [h, lay.rug[3]]]) assert.ok(Math.abs(a - b) < 0.0501, `${at}: ${a} for ${b}`);
    assert.ok(x - w > 0.02 && x + w < room.width - 0.02 && z + h < 0 && z - h > -room.depth - 0.06, `${at}: rug ${[x, z, w, h]}`);
  }
});
